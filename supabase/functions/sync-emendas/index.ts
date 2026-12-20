import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { exigirRotina } from "../_shared/service-role-auth.ts";
import {
  anoDaFonte,
  exigirColunas,
  nomeDoParlamentar,
  recursoConferido,
  semRepeticao,
  ULTIMO_ANO_CONFERIDO,
  valorDaFonte,
} from "../_shared/emendas.ts";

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
 * 1. Discover available datastore resources from the CKAN package, leaving out the years already checked by hand
 * 2. For each resource with datastore_active=true, query for PIRACANJUBA
 * 3. Replace each year after ULTIMO_ANO_CONFERIDO in one database transaction (trocar_emendas_estaduais)
 *
 * Any failure while reading the source stops the sync before it writes.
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
    if (!resp.ok) throw new Error(`CKAN respondeu ${resp.status} no recurso ${resourceId}`);

    const json = await resp.json();
    if (!json.success) throw new Error(`CKAN respondeu success=false no recurso ${resourceId}`);

    const records = json.result?.records || [];
    allRecords.push(...records);

    if (records.length < limit) {
      const total = json.result?.total;
      if (typeof total === "number" && total !== allRecords.length) {
        throw new Error(`CKAN informou ${total} registros e entregou ${allRecords.length} no recurso ${resourceId}`);
      }
      break;
    }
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
  const negado = exigirRotina(req, corsHeaders);
  if (negado) return negado;

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    // 1. Discover which CKAN resources have active datastores
    const resources = (await discoverResources()).filter((r) => !recursoConferido(r.name));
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

    // 3. Drop identical copies only
    const uniqueRecords = semRepeticao(allRecords);
    console.log(`Total unique records after dedup: ${uniqueRecords.length} (from ${allRecords.length} raw)`);

    // 4. Transform into our table format. Years already checked by hand stay as they are
    uniqueRecords.forEach(exigirColunas);
    const emendas = uniqueRecords.filter((r) => anoDaFonte(r["Exercicio (Ano)"]) > ULTIMO_ANO_CONFERIDO).map(r => ({
      parlamentar_nome: nomeDoParlamentar(r["Autor (Deputado)"]),
      parlamentar_esfera: "estadual" as const,
      ano: anoDaFonte(r["Exercicio (Ano)"]),
      valor_empenhado: valorDaFonte(r["Valor Empenho"]),
      valor_pago: valorDaFonte(r["OP (Saldo)"]),
      objeto: cleanObjeto(r["Objeto"], r["Descricao Despesa"], r["Funcao (Nome)"]),
      fonte_url: FONTE_URL_PREFIX,
      atualizado_em: new Date().toISOString(),
    }));

    // 5. Years we already have, to report the ones the source left out
    const anosDaFonte = [...new Set(emendas.map((e) => e.ano))].sort((a, b) => a - b);
    const { data: gravadas, error: gravadasErr } = await supabase
      .from("emendas_parlamentares")
      .select("ano")
      .eq("parlamentar_esfera", "estadual")
      .gt("ano", ULTIMO_ANO_CONFERIDO);
    if (gravadasErr) throw new Error(`Erro ao ler as emendas atuais: ${gravadasErr.message}`);

    // 6. Each newer year is replaced whole or not at all; the function returns 0 when the source has less than we do
    let inserted = 0;
    const trocados: number[] = [];
    const mantidos = [...new Set((gravadas || []).map((e) => e.ano as number))].filter((ano) => !anosDaFonte.includes(ano));
    for (const ano of anosDaFonte) {
      const { data: quantas, error } = await supabase.rpc("trocar_emendas_estaduais", {
        p_ano: ano,
        p_linhas: emendas.filter((e) => e.ano === ano),
      });
      if (error) throw new Error(`Erro ao trocar as emendas de ${ano}: ${error.message}`);
      inserted += quantas;
      (quantas > 0 ? trocados : mantidos).push(ano);
    }
    if (mantidos.length > 0) console.warn(`Fonte incompleta, anos mantidos como estão: ${mantidos.join(", ")}`);

    // 7. Log sync status: "success" only when every year was updated
    const completo = trocados.length > 0 && mantidos.length === 0;
    const { error: logError } = await supabase.from("sync_log").insert({
      tipo: "emendas",
      status: completo ? "success" : "partial",
      finished_at: new Date().toISOString(),
      detalhes: {
        resources_checked: resources.length,
        raw_records: allRecords.length,
        unique_records: uniqueRecords.length,
        inserted: inserted,
        anos_trocados: trocados,
        anos_mantidos: mantidos,
        source: "dadosabertos.go.gov.br CKAN API",
        parlamentares: [...new Set(emendas.map(e => e.parlamentar_nome))],
      },
    });
    if (logError) console.error("Sync log error:", logError);

    console.log(`Sync emendas ${completo ? "success" : "partial"}. Inserted: ${inserted} estadual emendas from CKAN.`);

    return new Response(
      JSON.stringify({
        success: completo,
        resources_checked: resources.length,
        raw_records: allRecords.length,
        unique_records: uniqueRecords.length,
        inserted,
        anos_trocados: trocados,
        anos_mantidos: mantidos,
        parlamentares: [...new Set(emendas.map(e => e.parlamentar_nome))],
        message: completo
          ? "Emendas estaduais sincronizadas com sucesso via API CKAN Dados Abertos GO."
          : "Nem todos os anos foram atualizados: conferir anos_mantidos.",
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
