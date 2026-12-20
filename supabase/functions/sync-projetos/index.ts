import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { exigirRotina } from "../_shared/service-role-auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// 2026-06: o portal SAPL (acessoainformacao.piracanjuba.go.leg.br) saiu do ar (403).
// A Camara migrou pro Centi. Projetos ficam em /transparencia/atosadministrativos/{codigo},
// uma tabela [Descricao, Observacao, Publicacao, Documento] por tipo de ato.
const CENTI_BASE = "https://camarapiracanjuba.centi.com.br/transparencia/atosadministrativos";
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

// codigo Centi -> {tipo logico, origem}
const TIPOS: Record<number, { tipo: string; origem: string }> = {
  21: { tipo: "Projeto de Lei", origem: "Executivo" },
  22: { tipo: "Projeto de Lei", origem: "Legislativo" },
  23: { tipo: "Projeto de Resolução", origem: "Legislativo" },
  30: { tipo: "Projeto de Decreto Legislativo", origem: "Legislativo" },
};

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function toIsoDate(d: string | null): string | null {
  if (!d) return null;
  const m = d.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  if (/^\d{4}-\d{2}-\d{2}/.test(d)) return d.split("T")[0];
  return null;
}

// Extrai o autor "- VER. WENNDER" / "- VEREADOR XXX" do fim da descricao, quando existe.
function extrairAutor(descricao: string): string | null {
  const m = descricao.match(/[-–]\s*(VER(?:EADOR|EADORA)?\.?\s*.+)$/i);
  if (m) return m[1].replace(/^VER(?:EADOR|EADORA)?\.?\s*/i, "").trim() || null;
  if (/poder\s+executivo/i.test(descricao)) return "Poder Executivo";
  if (/mesa\s+diretora/i.test(descricao)) return "Mesa Diretora";
  return null;
}

interface AtoRow {
  descricao: string;
  observacao: string;
  data: string | null;
  documento_url: string | null;
}

async function scrapeCentiPage(tipoCodigo: number, pagina: number): Promise<AtoRow[]> {
  const resp = await fetch(`${CENTI_BASE}/${tipoCodigo}?pagina=${pagina}`, { headers: { "User-Agent": UA } });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const html = await resp.text();
  const tbody = html.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
  if (!tbody) return [];
  const rows = tbody[1].split(/<tr[^>]*>/i).filter((r) => r.includes("<td"));
  const out: AtoRow[] = [];
  for (const row of rows) {
    const cells: string[] = [];
    const re = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    let m;
    while ((m = re.exec(row)) !== null) {
      cells.push(decodeEntities(m[1].replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim());
    }
    if (cells.length < 3) continue;
    const link =
      row.match(/href="([^"]*\/download\/[^"]*)"/i) || row.match(/href="([^"]*\.(?:pdf|PDF)[^"]*)"/i);
    // a coluna Publicacao e a 3a (indice 2); fallback pra primeira celula com data
    const data =
      cells[2] && /\d{2}\/\d{2}\/\d{4}/.test(cells[2])
        ? cells[2]
        : cells.find((c) => /\d{2}\/\d{2}\/\d{4}/.test(c)) || null;
    out.push({
      descricao: cells[0] || "",
      observacao: cells[1] || "",
      data,
      documento_url: link ? decodeEntities(link[1]) : null,
    });
  }
  return out;
}

// Percorre TODAS as páginas (o portal pagina de 10 em 10; só a página 1 deixava
// a tabela com 10 itens por tipo).
async function scrapeCenti(tipoCodigo: number): Promise<AtoRow[]> {
  const out: AtoRow[] = [];
  for (let pagina = 1; pagina <= 60; pagina++) {
    const rows = await scrapeCentiPage(tipoCodigo, pagina);
    if (rows.length === 0) break;
    out.push(...rows);
    if (rows.length < 10) break;
    await delay(350);
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const negado = exigirRotina(req, corsHeaders);
  if (negado) return negado;

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: logEntry } = await supabase
    .from("sync_log")
    .insert({ tipo: "projetos", status: "running", detalhes: {} })
    .select()
    .single();
  const logId = logEntry?.id;

  const errors: string[] = [];
  let total = 0;

  try {
    // mapa de vereadores pra vincular o autor por nome (melhor esforco)
    const { data: vereadores } = await supabase.from("vereadores").select("id, nome");
    const vlist = (vereadores || []) as { id: string; nome: string }[];
    // Match pelo PRIMEIRO nome (único entre os 11 vereadores); o match antigo por
    // qualquer token casava errado ("SILVA" existe em vários nomes).
    const porPrimeiroNome = new Map<string, string>();
    for (const v of vlist) {
      const primeiro = (v.nome || "").toUpperCase().split(/\s+/)[0];
      if (primeiro) porPrimeiroNome.set(primeiro, v.id);
    }
    const matchVereador = (autor: string | null): string | null => {
      if (!autor) return null;
      for (const palavra of autor.toUpperCase().split(/[\s,/]+/)) {
        const limpa = palavra.replace(/[^A-ZÀ-Ú]/g, "");
        const id = porPrimeiroNome.get(limpa);
        if (id) return id;
      }
      return null;
    };

    for (const [codigoStr, info] of Object.entries(TIPOS)) {
      const codigo = Number(codigoStr);
      try {
        await delay(800);
        const atos = await scrapeCenti(codigo);
        const batch: any[] = [];
        for (const ato of atos) {
          const numMatch = ato.descricao.match(/(\d+)\s*\/\s*(\d{4})/);
          if (!numMatch) continue;
          const numero = numMatch[1];
          const ano = parseInt(numMatch[2]);
          const autorTexto = extrairAutor(ato.descricao);
          batch.push({
            tipo: info.tipo,
            numero,
            ano,
            origem: info.origem,
            data: toIsoDate(ato.data),
            ementa: (ato.observacao || ato.descricao).slice(0, 2000),
            autor_texto: autorTexto || "Não identificado",
            autor_vereador_id: matchVereador(autorTexto),
            fonte_visualizar_url: `${CENTI_BASE}/${codigo}`,
            fonte_download_url: ato.documento_url,
          });
        }
        // dedup por chave unica (a fonte pode repetir a mesma linha; o upsert em lote
        // falha com "ON CONFLICT ... cannot affect row a second time" se houver duplicata)
        const seen = new Set<string>();
        const deduped = batch.filter((b) => {
          const k = `${b.tipo}|${b.numero}|${b.ano}|${b.origem}`;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
        if (deduped.length) {
          const { error } = await supabase
            .from("projetos")
            // insere só os que faltam: preserva autor_texto/resumo já enriquecidos
            // (o portal novo não expõe autor completo; upsert sobrescrevia com pior)
            .upsert(deduped, { onConflict: "tipo,numero,ano,origem", ignoreDuplicates: true });
          if (error) errors.push(`${info.tipo}/${info.origem}: ${error.message}`);
          else total += deduped.length;
        }
      } catch (e) {
        errors.push(`tipo ${codigo}: ${(e as Error).message?.slice(0, 120)}`);
      }
    }

    if (logId) {
      await supabase.from("sync_log").update({
        status: errors.length ? "partial" : "success",
        detalhes: { upserted: total, errors: errors.slice(0, 20) },
        finished_at: new Date().toISOString(),
      }).eq("id", logId);
    }

    return new Response(JSON.stringify({ success: true, upserted: total, errors: errors.slice(0, 10) }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    if (logId) {
      await supabase.from("sync_log").update({
        status: "error",
        detalhes: { error: (e as Error).message },
        finished_at: new Date().toISOString(),
      }).eq("id", logId);
    }
    console.error("sync-projetos error:", e);
    return new Response(JSON.stringify({ success: false, error: e instanceof Error ? e.message : "erro" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
