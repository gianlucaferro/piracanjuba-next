// Sync trimestral de processos judiciais dos vereadores via Escavador API v2
// Token reutilizado do projeto Puft.Ai (escopo: acessar_api_paga)
//
// Cron: dia 1 de jan/abr/jul/out as 04:00 BRT (trimestral)
//
// Endpoint: GET /api/v2/envolvido/processos?cpf_cnpj=XXX
// Papel, ramo, sigilo e vinculo com a pessoa: ver _shared/escavador-processo.ts.
// Custo: 450 creditos (R$ 4,50) por pessoa consultada, mesmo sem resultado.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { checkCentiAuth } from "../_shared/centi-auth.ts";
import {
  colunasDoProcesso,
  desdobramentosDeFamilia,
  type ProcessoEscavador,
  seriaVisivel,
  vinculoForte,
} from "../_shared/escavador-processo.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, x-cron-secret, x-centi-ingest-secret",
};

const ESCAVADOR_BASE = "https://api.escavador.com/api/v2";

type EscavadorResp = { items?: ProcessoEscavador[]; links?: { next?: string | null } };

async function fetchProcessosEscavador(token: string, cpf: string, maxPages = 10) {
  const processos: ProcessoEscavador[] = [];
  let creditos = 0;
  let url: string | null = `${ESCAVADOR_BASE}/envolvido/processos?cpf_cnpj=${cpf}&limit=100`;

  for (let page = 0; page < maxPages && url; page++) {
    const resp: Response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "X-Requested-With": "XMLHttpRequest" },
    });
    if (!resp.ok) {
      throw new Error(`Escavador HTTP ${resp.status}: ${(await resp.text().catch(() => "")).slice(0, 300)}`);
    }
    creditos += Number(resp.headers.get("creditos-utilizados") ?? 0) || 0;
    const data: EscavadorResp = await resp.json();
    processos.push(...(data.items ?? []));
    url = data.links?.next ?? null;
  }
  return { processos, custoBrl: creditos / 100 };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (!checkCentiAuth(req)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const ESCAVADOR_TOKEN = Deno.env.get("ESCAVADOR_TOKEN");

  if (!ESCAVADOR_TOKEN) {
    return new Response(JSON.stringify({ error: "ESCAVADOR_TOKEN não configurado" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const startedAt = Date.now();

  // Filtros via query param (?cargo=vereador ou ?pessoa_id=UUID)
  const url = new URL(req.url);
  const cargoFilter = url.searchParams.get("cargo");
  const pessoaIdFilter = url.searchParams.get("pessoa_id");

  let query = supabase
    .from("pessoa_publica")
    .select("id, cpf, nome, cargo_categoria")
    .eq("ativo", true);
  if (cargoFilter) query = query.eq("cargo_categoria", cargoFilter);
  if (pessoaIdFilter) query = query.eq("id", pessoaIdFilter);

  const { data: pessoas, error: pessoasErr } = await query;
  if (pessoasErr) {
    return new Response(JSON.stringify({ error: pessoasErr.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const summary = {
    total_pessoas: pessoas?.length ?? 0,
    sucessos: 0,
    erros: 0,
    processos_total: 0,
    processos_novos: 0,
    processos_atualizados: 0,
    processos_filtrados: 0,
    detalhes: [] as Array<Record<string, unknown>>,
  };

  for (const pessoa of pessoas ?? []) {
    const cpfDigits = (pessoa.cpf || "").replace(/\D/g, "");
    if (cpfDigits.length !== 11) {
      summary.erros++;
      continue;
    }

    try {
      const { processos, custoBrl } = await fetchProcessosEscavador(ESCAVADOR_TOKEN, cpfDigits);
      const daFamilia = desdobramentosDeFamilia(processos, pessoa.nome);
      let novos = 0;
      let atualizados = 0;
      let filtrados = 0;

      for (const proc of processos) {
        // Vinculo so por homonimo no estado ou por advogado em comum nao prova que e a mesma pessoa.
        if (!proc.numero_cnj || !vinculoForte(proc)) {
          filtrados++;
          // Se uma coleta antiga já tinha gravado o processo, ele sai da exibição.
          if (proc.numero_cnj) {
            const { error: ocultaErr } = await supabase
              .from("processo_judicial")
              .update({ polo: "interessado" })
              .eq("pessoa_publica_id", pessoa.id)
              .eq("numero_processo", proc.numero_cnj);
            if (ocultaErr) throw new Error(`${proc.numero_cnj}: ${ocultaErr.message}`);
          }
          continue;
        }
        const colunas = colunasDoProcesso(proc);
        if (daFamilia.has(proc.numero_cnj)) colunas.tipo_categoria = "familia";
        if (!seriaVisivel(colunas)) filtrados++;

        const payload = {
          ...colunas,
          pessoa_publica_id: pessoa.id,
          source: "escavador",
          raw_payload: proc as unknown as Record<string, unknown>,
          atualizado_em: new Date().toISOString(),
        };

        const { data: existing, error: buscaErr } = await supabase
          .from("processo_judicial")
          .select("id")
          .eq("pessoa_publica_id", pessoa.id)
          .eq("numero_processo", proc.numero_cnj)
          .maybeSingle();
        if (buscaErr) throw new Error(buscaErr.message);

        const { error: gravaErr } = existing
          ? await supabase.from("processo_judicial").update(payload).eq("id", existing.id)
          : await supabase.from("processo_judicial").insert(payload);
        if (gravaErr) throw new Error(`${proc.numero_cnj}: ${gravaErr.message}`);
        if (existing) atualizados++;
        else novos++;
      }

      summary.sucessos++;
      summary.processos_total += processos.length;
      summary.processos_novos += novos;
      summary.processos_atualizados += atualizados;
      summary.processos_filtrados += filtrados;
      summary.detalhes.push({
        pessoa: pessoa.nome,
        total: processos.length,
        novos,
        atualizados,
        filtrados,
      });

      await supabase.from("processo_sync_log").insert({
        pessoa_publica_id: pessoa.id,
        status: "success",
        processos_encontrados: processos.length,
        processos_novos: novos,
        processos_atualizados: atualizados,
        processos_filtrados: filtrados,
        custo_brl: custoBrl,
      });
    } catch (err) {
      summary.erros++;
      summary.detalhes.push({ pessoa: pessoa.nome, erro: String(err) });
      await supabase.from("processo_sync_log").insert({
        pessoa_publica_id: pessoa.id,
        status: "error",
        erro: String(err),
      });
    }
  }

  return new Response(
    JSON.stringify({
      success: true,
      duration_ms: Date.now() - startedAt,
      ...summary,
    }),
    { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
});
