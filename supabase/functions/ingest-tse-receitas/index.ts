import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Ingestao das receitas de campanha (doadores) do TSE, ja casadas a pessoa_publica
// (matching por nome feito offline, pois a CPF do candidato vem mascarada nas receitas
// publicas). Recebe as linhas via JSON e grava em tse_doador_campanha. Idempotente:
// troca as linhas existentes do mesmo ano + pessoas.
// Quem chama é um script offline, com o segredo INGEST_TSE_SECRET em x-ingest-secret. Não usa o do cron.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const json = { ...corsHeaders, "Content-Type": "application/json" };

  // Fail-closed: so roda se o segredo estiver configurado E baterem o header.
  const secret = Deno.env.get("INGEST_TSE_SECRET");
  if (!secret || req.headers.get("x-ingest-secret") !== secret) {
    return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: json });
  }

  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const body = await req.json().catch(() => ({}));
    const rows = Array.isArray(body?.rows) ? body.rows : [];
    const pessoaIds = Array.isArray(body?.pessoa_publica_ids) ? body.pessoa_publica_ids : [];
    const ano = Number(body?.ano_eleicao) || 2024;
    if (!rows.length) {
      return new Response(JSON.stringify({ error: "rows vazio" }), { status: 400, headers: json });
    }

    // Idempotente: no mesmo pedido saem as linhas antigas das pessoas envolvidas (mesmo ano). Em pedidos separados, duas
    // execuções ao mesmo tempo somariam as receitas, e uma falha no meio deixaria a pessoa sem nenhuma.
    const { data: inserted, error } = await sb.rpc("gravar_carga", {
      p_tabela: "tse_doador_campanha",
      p_linhas: rows,
      p_escopo: pessoaIds.length ? { ano_eleicao: [ano], pessoa_publica_id: pessoaIds } : null,
    });
    if (error) return new Response(JSON.stringify({ error: error.message, inserted: 0 }), { status: 500, headers: json });
    return new Response(JSON.stringify({ success: true, inserted }), { headers: json });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "erro" }), { status: 500, headers: json });
  }
});
