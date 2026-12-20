import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { exigirRotina } from "../_shared/service-role-auth.ts";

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
 * 3. Write fresh data over the existing estadual records, then delete the leftovers from the same sources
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

function parseNumber(val: unknown): number {
  if (val == null || val === "") return 0;
  const s = String(val).replace(/\./g, "").replace(",", ".");
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}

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

function formatAutorNome(raw: string): string {
  // CKAN uses uppercase: "AMAURI RIBEIRO" → "Amauri Ribeiro"
  if (!raw) return raw;
  return raw
    .split(" ")
    .map(w => {
      if (["DA", "DE", "DO", "DAS", "DOS", "E"].includes(w)) return w.toLowerCase();
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(" ");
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
      throw new Error(`CKAN API error: ${resp.status}`);
    }

    const json = await resp.json();
    if (!json.success) {
      throw new Error("CKAN API returned success=false");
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
  const negado = exigirRotina(req, corsHeaders);
  if (negado) return negado;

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

    // 3. Deduplicate by (Numero Emenda + Exercicio Ano) - keep latest
    const deduped = new Map<string, CkanRecord>();
    for (const r of allRecords) {
      const key = `${r["Numero Emenda"]}|${r["Exercicio (Ano)"]}`;
      deduped.set(key, r);
    }

    const uniqueRecords = [...deduped.values()];
    console.log(`Total unique records after dedup: ${uniqueRecords.length} (from ${allRecords.length} raw)`);

    // 4. Transform into our table format
    const agora = new Date().toISOString();
    const emendas = uniqueRecords.map(r => ({
      parlamentar_nome: formatAutorNome(r["Autor (Deputado)"]),
      parlamentar_esfera: "estadual" as const,
      ano: parseInt(r["Exercicio (Ano)"]) || new Date().getFullYear(),
      valor_empenhado: parseNumber(r["Valor Empenho"]),
      valor_pago: parseNumber(r["OP (Saldo)"]),
      objeto: cleanObjeto(r["Objeto"], r["Descricao Despesa"], r["Funcao (Nome)"]),
      fonte_url: FONTE_URL_PREFIX,
      atualizado_em: agora,
    }));

    // 5. Resposta vazia ou bem menor que a carga gravada é falha da fonte, não emenda cancelada.
    // Vale a maior carga, e não a soma, que a sobra de uma troca incompleta inflaria, nem a mais nova, que
    // pode ser uma linha avulsa. A folga de um segundo junta as linhas de uma mesma carga antiga, gravadas
    // com milissegundos diferentes.
    const fontes = "fonte_url.like.%dadosabertos.go.gov.br%,fonte_url.like.%sislog.go.gov.br%";
    const { data: gravadas, error: gravadasErr } = await supabase
      .from("emendas_parlamentares")
      .select("id, atualizado_em")
      .eq("parlamentar_esfera", "estadual")
      .or(fontes)
      .order("atualizado_em", { ascending: false });
    if (gravadasErr) throw gravadasErr;
    const antigas = gravadas ?? [];
    let atuais = 0;
    let carga = 0;
    let anterior = NaN;
    for (const { atualizado_em } of antigas) {
      const quando = Date.parse(atualizado_em);
      carga = anterior - quando <= 1000 ? carga + 1 : 1;
      atuais = Math.max(atuais, carga);
      anterior = quando;
    }
    if (emendas.length === 0 || emendas.length < atuais / 2) {
      throw new Error(`A fonte trouxe ${emendas.length} emendas e há ${atuais} gravadas: nada foi trocado`);
    }

    // 6. Grava por cima das linhas que já existem, num pedido só, que entra inteiro ou não entra: a tabela
    // nunca fica vazia nem com as duas cargas. Depois apaga o que sobrou, também num pedido só.
    const novas = emendas.map((emenda, i) => ({ ...emenda, id: antigas[i]?.id ?? crypto.randomUUID() }));
    const { error: gravarErr } = await supabase.from("emendas_parlamentares").upsert(novas, { onConflict: "id" });
    if (gravarErr) throw gravarErr;
    const inserted = novas.length;
    const apagarSobras = () =>
      supabase
        .from("emendas_parlamentares")
        .delete()
        .eq("parlamentar_esfera", "estadual")
        .or(fontes)
        .lt("atualizado_em", agora);
    let { error: apagarErr } = await apagarSobras();
    // A próxima coleta é só no trimestre seguinte: vale tentar de novo agora.
    if (apagarErr) ({ error: apagarErr } = await apagarSobras());
    if (apagarErr) throw apagarErr;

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
        parlamentares: [...new Set(emendas.map(e => e.parlamentar_nome))],
        message: "Emendas estaduais sincronizadas com sucesso via API CKAN Dados Abertos GO.",
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);

    await supabase.from("sync_log").insert({
      tipo: "emendas",
      status: "error",
      finished_at: new Date().toISOString(),
      detalhes: { error: (error as Error).message },
    });

    return new Response(
      JSON.stringify({ error: (error as Error).message || "Erro interno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
