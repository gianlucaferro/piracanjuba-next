import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { exigirRotina } from "../_shared/service-role-auth.ts";

// Os indicadores de infraestrutura entram à mão. Esta rotina mensal só renova o updated_at deles e
// registra a execução em sync_log.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const negado = exigirRotina(req, corsHeaders);
  if (negado) return negado;

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: log } = await sb.from("sync_log").insert({
    tipo: "infraestrutura_mensal",
    status: "running",
    detalhes: { fonte: "snapshots-manuais" },
  }).select("id").single();

  const encerrar = async (status: "success" | "error", detalhes: Record<string, unknown>) => {
    if (log?.id) {
      await sb.from("sync_log").update({ status, detalhes, finished_at: new Date().toISOString() }).eq("id", log.id);
    }
    return new Response(JSON.stringify({ success: status === "success", ...detalhes }), {
      status: status === "success" ? 200 : 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  };

  try {
    const { data: existentes, error: leituraErr } = await sb.from("infraestrutura_indicadores").select("id");
    if (leituraErr) throw leituraErr;
    const total = existentes?.length ?? 0;

    if (total > 0) {
      const { error } = await sb
        .from("infraestrutura_indicadores")
        .update({ updated_at: new Date().toISOString() })
        .gte("id", "00000000-0000-0000-0000-000000000000"); // todas as linhas: o PostgREST exige um filtro
      if (error) throw error;
    }

    return await encerrar("success", {
      registros_existentes: total,
      acao: "timestamp_refresh",
      mensagem: "Indicadores inseridos à mão. Esta rotina só renova a data de atualização.",
    });
  } catch (e) {
    return await encerrar("error", { error: (e as Error).message });
  }
});
