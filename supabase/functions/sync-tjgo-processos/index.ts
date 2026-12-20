// TJ-GO: scrape processos onde Prefeitura/Camara de Piracanjuba aparecem como parte
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { firecrawlSearch, firecrawlScrape, limiteColeta } from "../_shared/firecrawl.ts";
import { exigirRotina } from "../_shared/service-role-auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const QUERY = 'site:tjgo.jus.br "Piracanjuba" (Prefeitura OR Camara OR Municipio)';

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const negado = exigirRotina(req, corsHeaders);
  if (negado) return negado;
  const url = new URL(req.url);
  const dryRun = url.searchParams.get("dry_run") === "1";
  const limit = limiteColeta(url.searchParams.get("limit"), 10);

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: log } = await sb.from("sync_log")
    .insert({ tipo: "tjgo_processos", status: "running", detalhes: { query: QUERY, limit } })
    .select("id").single();

  let creditsUsed = 0;
  try {
    const search = await firecrawlSearch(QUERY, { limit, scrape: false });
    creditsUsed += 1;
    if (!search.success) throw new Error(search.error);
    const results = (search.data ?? []) as Array<{ url: string; title?: string }>;

    const urls = results.map(r => r.url).filter(Boolean);
    const { data: existing } = await sb.from("tjgo_processos").select("fonte_url").in("fonte_url", urls);
    const existingSet = new Set((existing ?? []).map(r => r.fonte_url));
    const novas = results.filter(r => r.url && !existingSet.has(r.url));

    const upserted: string[] = [];
    for (const item of novas) {
      const scraped = await firecrawlScrape(item.url, { formats: ["markdown"], onlyMainContent: true });
      creditsUsed += 1;
      if (!scraped.success || !scraped.data) continue;
      const md = (scraped.data.markdown ?? "") as string;

      const numeroMatch = md.match(/\b(\d{7}-\d{2}\.\d{4}\.\d\.\d{2}\.\d{4})\b/);
      const numeroProc = numeroMatch ? numeroMatch[1] : `tjgo_${Date.now()}_${item.url.slice(-8)}`;

      const row = {
        numero_processo: numeroProc,
        comarca: "Piracanjuba",
        classe: null,
        assunto: item.title ?? null,
        fonte_url: item.url,
        status: null,
      };

      if (dryRun) { upserted.push(numeroProc); continue; }
      const { error } = await sb.from("tjgo_processos").upsert(row, { onConflict: "numero_processo" });
      if (!error) upserted.push(numeroProc);
    }

    const result = { search_results: results.length, novas: novas.length, upserted: upserted.length, credits_used: creditsUsed };
    if (log?.id) await sb.from("sync_log").update({ status: "success", detalhes: result, finished_at: new Date().toISOString() }).eq("id", log.id);
    return new Response(JSON.stringify({ success: true, dry_run: dryRun, ...result }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    const msg = (e as Error).message;
    if (log?.id) await sb.from("sync_log").update({ status: "error", detalhes: { error: msg, credits_used: creditsUsed }, finished_at: new Date().toISOString() }).eq("id", log.id);
    return new Response(JSON.stringify({ success: false, error: msg }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
