import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { readAdminActionBody } from "../_shared/admin-session-auth.ts";
import { exigirRotina } from "../_shared/service-role-auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/** Depois disso, um PDF que o portal não entrega não deve voltar: o ato fica com o resumo dos dados. */
const DIAS_DE_ESPERA = 7;

// Pre-gera resumos de IA para atos da camara (default: Indicacoes, tipo 24) e guarda em
// camara_atos.resumo_ia, pra UI mostrar o resumo direto no card sem o cidadao clicar.
// Reutiliza summarize-generic (Claude, com o OpenRouter de reserva).
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const json = { ...corsHeaders, "Content-Type": "application/json" };
  const negado = exigirRotina(req, corsHeaders);
  if (negado) return negado;

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const sb = createClient(supabaseUrl, serviceKey);

    const body = await readAdminActionBody(req, 1_024);
    const tipoCodigo = Number(body?.tipo_codigo) || 24; // 24 = Indicacoes
    const batchSize = Math.min(Number(body?.batch_size) || 40, 60);

    const { data: alvos, error } = await sb
      .from("camara_atos")
      .select("id, data_publicacao")
      .eq("tipo_codigo", tipoCodigo)
      .is("resumo_ia", null)
      // Os novos primeiro: ato que falha todo dia não pode ocupar o lote inteiro.
      .order("data_publicacao", { ascending: false, nullsFirst: false })
      .limit(batchSize);
    if (error) throw error;

    if (!alvos?.length) {
      const { count } = await sb
        .from("camara_atos")
        .select("*", { count: "exact", head: true })
        .eq("tipo_codigo", tipoCodigo)
        .is("resumo_ia", null);
      return new Response(
        JSON.stringify({ success: true, gerados: 0, restantes: count ?? 0, message: "Nenhum ato pendente." }),
        { headers: json },
      );
    }

    let gerados = 0, erros = 0, quotaParou = false;
    const conc = 6;
    const limite = new Date(Date.now() - DIAS_DE_ESPERA * 86_400_000).toISOString().slice(0, 10);

    const processOne = async (a: { id: string; data_publicacao: string | null }) => {
      try {
        const resp = await fetch(`${supabaseUrl}/functions/v1/summarize-generic`, {
          method: "POST",
          headers: { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey, "Content-Type": "application/json" },
          // Sem data (a fonte traz data errada, e a coleta descarta), vale como antigo.
          body: JSON.stringify({ origem: "ato_camara", id: a.id, aceita_sem_documento: (a.data_publicacao ?? "") < limite }),
          signal: AbortSignal.timeout(90000),
        });
        if (resp.ok) {
          const d = await resp.json().catch(() => ({}));
          const r = d?.resumo;
          if (r && typeof r === "string") {
            const { error: falha } = await sb.from("camara_atos").update({
              resumo_ia: r,
              resumo_ia_gerado_em: new Date().toISOString(),
              resumo_ia_modelo: d?.modelo || "openrouter",
            }).eq("id", a.id);
            if (falha) erros++;
            else gerados++;
          } else { erros++; }
        } else if (resp.status === 429 || resp.status === 402) {
          quotaParou = true;
        } else { erros++; }
      } catch (_e) { erros++; }
    };

    for (let i = 0; i < alvos.length && !quotaParou; i += conc) {
      await Promise.all(alvos.slice(i, i + conc).map(processOne));
    }

    const { count: restantes } = await sb
      .from("camara_atos")
      .select("*", { count: "exact", head: true })
      .eq("tipo_codigo", tipoCodigo)
      .is("resumo_ia", null);

    return new Response(
      JSON.stringify({ success: gerados > 0, gerados, erros, quotaParou, restantes: restantes ?? null }),
      { headers: json },
    );
  } catch (e) {
    console.error("backfill-atos-resumos error:", e);
    return new Response(JSON.stringify({ success: false, error: e instanceof Error ? e.message : "erro" }), {
      status: 500,
      headers: json,
    });
  }
});
