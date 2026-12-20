import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { anosParaSubstituir, nomeDoParlamentar, semRepeticao, valorDaFonte } from "../_shared/emendas.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * sync-emendas: Fetches emendas parlamentares estaduais destinadas a Piracanjuba
 * from the Goiás Open Data (CKAN) API and upserts into emendas_parlamentares table.
 *
 * Data source: https://dadosabertos.go.gov.br/dataset/emendas-parlamentares
 * API: CKAN Datastore API (no authentication required)
 *
 * Strategy:
 * 1. Discover available datastore resources from the CKAN package
 * 2. For each resource with datastore_active=true, query for PIRACANJUBA
 * 3. Replace, year by year, only what the source brings complete (never lose payments already confirmed)
 */

const CKAN_BASE = "https://dadosabertos.go.gov.br/api/3/action";
const PACKAGE_ID = "emendas-parlamentares";
const MUNICIPALITY = "PIRACANJUBA";
const FONTE_URL_PREFIX = "https://dadosabertos.go.gov.br/dataset/emendas-parlamentares";

type CkanRecord = {
  "_id": number;
  "Exercicio (Ano)": string;
  "Numero Emenda": string;
  "Autor (Deputado)": string;
  "Objeto": string;
  "Municipio (Beneficiario)": string;
  "Beneficiario (Nome)": string;
  "Valor Empenho": string;
  "Liquidacao (Saldo)": string;
  "OP (Saldo)": string;
  "Funcao (Nome)": string;
  "Descricao Despesa": string;
  [key: string]: unknown;
};

function cleanObjeto(obj: string, descricao: string, funcao: string): string {
  // If objeto is vague ("A definir", "Custeio", etc.), enrich from descricao
  const vaguePatterns = /^(a definir|custeio|transferência especial)/i;
  let result = obj?.trim() || "";

  if (!result || vaguePatterns.test(result)) {
    // Try to extract meaningful info from Descricao Despesa
    const match = descricao?.match(/Objeto da Emenda[:\s]*(.+?)(?:\.|$)/i);
    if (match && match[1].trim().length > 5) {
      result = match[1].trim();
    }
  }

  // Prefix with area if informative
  if (funcao && !["ADMINISTRAÇÃO"].includes(funcao) && !result.toLowerCase().includes(funcao.toLowerCase())) {
    result = `${funcao} - ${result}`;
  }

  // Capitalize first letter
  if (result) {
    result = result.charAt(0).toUpperCase() + result.slice(1);
  }

  return result || "A definir";
}

async function fetchCkanRecords(resourceId: string): Promise<CkanRecord[]> {
  const allRecords: CkanRecord[] = [];
  let offset = 0;
  const limit = 100;

  while (true) {
    const url = `${CKAN_BASE}/datastore_search?resource_id=${resourceId}&filters=${encodeURIComponent(
      JSON.stringify({ "Municipio (Beneficiario)": MUNICIPALITY })
    )}&limit=${limit}&offset=${offset}`;

    console.log(`Fetching CKAN offset=${offset}...`);
    const resp = await fetch(url);
    if (!resp.ok) {
      console.error(`CKAN API error: ${resp.status}`);
      break;
    }

    const json = await resp.json();
    if (!json.success) {
      console.error("CKAN API returned success=false");
      break;
    }

    const records = json.result?.records || [];
    allRecords.push(...records);

    if (records.length < limit) break;
    offset += limit;
  }

  return allRecords;
}

async function discoverResources(): Promise<{ id: string; name: string }[]> {
  const url = `${CKAN_BASE}/package_show?id=${PACKAGE_ID}`;
  const resp = await fetch(url);
  if (!resp.ok) {
    console.error(`Failed to discover resources: ${resp.status}`);
    return [];
  }
  const json = await resp.json();
  if (!json.success) return [];

  const resources = json.result?.resources || [];
  return resources
    .filter((r: any) => r.datastore_active === true)
    .map((r: any) => ({ id: r.id, name: r.name || r.description || "" }));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    // 1. Discover which CKAN resources have active datastores
    const resources = await discoverResources();
    console.log(`Found ${resources.length} active datastore resources:`, resources.map(r => r.name));

    if (resources.length === 0) {
      throw new Error("No active CKAN datastore resources found for emendas parlamentares");
    }

    // 2. Fetch all PIRACANJUBA records from each resource
    const allRecords: CkanRecord[] = [];
    for (const resource of resources) {
      console.log(`Fetching from resource: ${resource.name} (${resource.id})`);
      const records = await fetchCkanRecords(resource.id);
      console.log(`  → ${records.length} records for ${MUNICIPALITY}`);
      allRecords.push(...records);
    }

    // 3. Deduplicate by emenda, year and process - keep latest
    const uniqueRecords = semRepeticao(allRecords);
    console.log(`Total unique records after dedup: ${uniqueRecords.length} (from ${allRecords.length} raw)`);

    // 4. Transform into our table format
    const emendas = uniqueRecords.map(r => ({
      parlamentar_nome: nomeDoParlamentar(r["Autor (Deputado)"]),
      parlamentar_esfera: "estadual" as const,
      ano: parseInt(r["Exercicio (Ano)"]) || new Date().getFullYear(),
      valor_empenhado: valorDaFonte(r["Valor Empenho"]),
      valor_pago: valorDaFonte(r["OP (Saldo)"]),
      objeto: cleanObjeto(r["Objeto"], r["Descricao Despesa"], r["Funcao (Nome)"]),
      fonte_url: FONTE_URL_PREFIX,
      atualizado_em: new Date().toISOString(),
    }));

    // 5. Compare with what is stored and replace only the years the source brings complete
    const { data: atuais, error: atuaisErr } = await supabase
      .from("emendas_parlamentares")
      .select("id, ano, valor_pago")
      .eq("parlamentar_esfera", "estadual")
      .like("fonte_url", "%dadosabertos.go.gov.br%");
    if (atuaisErr) throw new Error(`Erro ao ler as emendas atuais: ${atuaisErr.message}`);

    const { trocar, manter } = anosParaSubstituir(atuais || [], emendas);
    if (manter.length > 0) console.warn(`Fonte incompleta, anos mantidos como estão: ${manter.join(", ")}`);

    // 6. Insert the new rows of each year first; the old ones leave only if the insert worked
    let inserted = 0;
    const falhas: string[] = [];
    for (const ano of trocar) {
      const novas = emendas.filter((e) => e.ano === ano);
      const { error: insertErr } = await supabase.from("emendas_parlamentares").insert(novas);
      if (insertErr) {
        console.error(`Insert error ${ano}:`, insertErr);
        falhas.push(`${ano}: ${insertErr.message}`);
        continue;
      }
      inserted += novas.length;

      const antigas = (atuais || []).filter((e) => e.ano === ano).map((e) => e.id);
      if (antigas.length === 0) continue;
      const { error: deleteErr } = await supabase.from("emendas_parlamentares").delete().in("id", antigas);
      if (deleteErr) {
        console.error(`Delete error ${ano}:`, deleteErr);
        falhas.push(`${ano}: ${deleteErr.message}`);
      }
    }
    if (falhas.length > 0) throw new Error(`Emendas gravadas em parte: ${falhas.join("; ")}`);

    // 7. Log sync status
    const { error: logError } = await supabase.from("sync_log").insert({
      tipo: "emendas",
      status: "completed",
      finished_at: new Date().toISOString(),
      detalhes: {
        resources_checked: resources.length,
        raw_records: allRecords.length,
        unique_records: uniqueRecords.length,
        inserted: inserted,
        anos_trocados: trocar,
        anos_mantidos: manter,
        source: "dadosabertos.go.gov.br CKAN API",
        parlamentares: [...new Set(emendas.map(e => e.parlamentar_nome))],
      },
    });
    if (logError) console.error("Sync log error:", logError);

    console.log(`Sync emendas completed. Inserted: ${inserted} estadual emendas from CKAN.`);

    return new Response(
      JSON.stringify({
        success: true,
        resources_checked: resources.length,
        raw_records: allRecords.length,
        unique_records: uniqueRecords.length,
        inserted,
        anos_trocados: trocar,
        anos_mantidos: manter,
        parlamentares: [...new Set(emendas.map(e => e.parlamentar_nome))],
        message: "Emendas estaduais sincronizadas com sucesso via API CKAN Dados Abertos GO.",
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    const mensagem = error instanceof Error ? error.message : String(error);

    const { error: logError } = await supabase.from("sync_log").insert({
      tipo: "emendas",
      status: "error",
      finished_at: new Date().toISOString(),
      detalhes: { error: mensagem },
    });
    if (logError) console.error("Sync log error:", logError);

    return new Response(
      JSON.stringify({ error: mensagem || "Erro interno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
