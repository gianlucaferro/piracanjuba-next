import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  type DespesaCamaraExistente,
  indexarDespesasCamara,
  parseDespesasCamaraHtml,
  planejarDespesasCamara,
  ultimoDiaDoMes,
} from "../_shared/camara-despesas.ts";
import { exigirRotina } from "../_shared/service-role-auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Despesas (empenhos) da Camara Municipal. A API Centi nao tem endpoint de despesa
// pra camara (404), mas a pagina /despesas/orgao serve a tabela (idorgao=3). Mesmas
// colunas da prefeitura (Nr, Data, Credor, Valor, ...), porem sem <tbody> e com header.
const BASE_URL = "https://camarapiracanjuba.centi.com.br";
const FONTE_URL = `${BASE_URL}/despesas/orgao`;
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const ORGAO = 3; // camara
const COLUNAS_EXISTENTES = "id, descricao, credor, data_pagamento, valor, mes";
const PAGINA = 1000; // limite do PostgREST

// O ano inteiro, em páginas: o empenho é único no ano e pode mudar de mês quando a Câmara corrige a data.
async function carregarExistentes(sb: SupabaseClient, ano: number): Promise<DespesaCamaraExistente[]> {
  const linhas: DespesaCamaraExistente[] = [];
  for (let de = 0; ; de += PAGINA) {
    const { data, error } = await sb
      .from("camara_despesas")
      .select(COLUNAS_EXISTENTES)
      .eq("ano", ano)
      .order("id", { ascending: true })
      .range(de, de + PAGINA - 1);
    if (error) throw new Error(`existentes de ${ano}: ${error.message}`);
    linhas.push(...((data ?? []) as DespesaCamaraExistente[]));
    if (!data || data.length < PAGINA) return linhas;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const negado = exigirRotina(req, corsHeaders);
  if (negado) return negado;
  const json = { ...corsHeaders, "Content-Type": "application/json" };

  const body = await req.json().catch(() => ({}));
  const now = new Date();
  const anos = [...new Set<number>(
    Array.isArray(body?.years) && body.years.length
      ? body.years.map((y: unknown) => Number(y))
      : [body?.ano ? Number(body.ano) : now.getFullYear()],
  )];
  if (anos.length > 15 || !anos.every((ano) => Number.isInteger(ano) && ano >= 2013 && ano <= now.getFullYear())) {
    return new Response(JSON.stringify({ success: false, error: "anos inválidos" }), { status: 400, headers: json });
  }

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: log } = await sb
    .from("sync_log")
    .insert({ tipo: "camara-despesas", status: "running", detalhes: {} })
    .select("id")
    .single();
  const logId = log?.id;

  const errors: string[] = [];
  let newCount = 0;
  let updatedCount = 0;

  try {
    for (const ano of anos) {
      let existentes: Map<string, DespesaCamaraExistente>;
      try {
        existentes = indexarDespesasCamara(await carregarExistentes(sb, ano));
      } catch (e) {
        // Sem saber o que já existe, gravar duplicaria o ano inteiro: pula o ano.
        errors.push((e as Error).message?.slice(0, 160));
        continue;
      }

      const mesFim = ano < now.getFullYear() ? 12 : now.getMonth() + 1;
      for (let mes = 1; mes <= mesFim; mes++) {
        try {
          const [, , ultimoDia] = ultimoDiaDoMes(ano, mes).split("-");
          const mm = String(mes).padStart(2, "0");
          const reqBody = new URLSearchParams({
            idorgao: String(ORGAO),
            datainicio: `01/${mm}/${ano}`,
            datafim: `${ultimoDia}/${mm}/${ano}`,
            ano: String(ano),
            pagina: "1",
            itensporpagina: "500",
          });
          const resp = await fetch(FONTE_URL, {
            method: "POST",
            headers: {
              "User-Agent": UA,
              "Content-Type": "application/x-www-form-urlencoded",
              "X-Requested-With": "XMLHttpRequest",
            },
            body: reqBody.toString(),
          });
          if (!resp.ok) continue;
          const scraped = parseDespesasCamaraHtml(await resp.text());
          if (!scraped.length) continue;

          const { inserir, corrigir } = planejarDespesasCamara(scraped, existentes, ano, mes, FONTE_URL);

          if (inserir.length) {
            const { data: inseridas, error } = await sb
              .from("camara_despesas")
              .insert(inserir)
              .select(COLUNAS_EXISTENTES);
            if (error) {
              errors.push(`${ano}/${mes}: ${error.message}`);
            } else {
              newCount += inserir.length;
              for (const [chave, linha] of indexarDespesasCamara((inseridas ?? []) as DespesaCamaraExistente[])) {
                existentes.set(chave, linha);
              }
            }
          }

          for (const c of corrigir) {
            const { id, ...campos } = c;
            const { error } = await sb
              .from("camara_despesas")
              .update({ ...campos, updated_at: new Date().toISOString() })
              .eq("id", id);
            if (error) {
              errors.push(`${ano}/${mes} ${id}: ${error.message}`);
              continue;
            }
            updatedCount++;
            for (const [chave, linha] of existentes) {
              if (linha.id === id) existentes.set(chave, { ...linha, ...campos });
            }
          }
        } catch (e) {
          errors.push(`${ano}/${mes}: ${(e as Error).message?.slice(0, 120)}`);
        }
      }
    }

    const result = { new: newCount, updated: updatedCount, anos, errors: errors.slice(0, 10) };
    if (logId) {
      await sb.from("sync_log").update({
        status: errors.length ? "partial" : "success",
        detalhes: result,
        finished_at: new Date().toISOString(),
      }).eq("id", logId);
    }
    return new Response(JSON.stringify({ success: true, ...result }), { headers: json });
  } catch (error) {
    if (logId) {
      await sb.from("sync_log").update({
        status: "error",
        detalhes: { error: (error as Error).message },
        finished_at: new Date().toISOString(),
      }).eq("id", logId);
    }
    return new Response(JSON.stringify({ success: false, error: (error as Error).message }), {
      status: 500,
      headers: json,
    });
  }
});
