import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { hasClaude } from "../_shared/claude.ts";
import {
  conferirFolha,
  lerPresenca,
  presencaPorVereador,
  type SessaoGravada,
  sessoesPendentes,
  type VereadorCadastro,
} from "../_shared/presenca-folha.ts";
import { exigirRotina } from "../_shared/service-role-auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// 2026-06: o portal SAPL (piracanjuba.go.leg.br WP API) saiu do ar. A Camara migrou
// pro Centi. As listas de presenca ficam em /atosadministrativos/{10|11}, mas a
// presenca POR VEREADOR esta dentro do PDF (lista escaneada). Lemos o PDF com IA
// (Claude, ~US$0.013/lista) pra extrair presentes/ausentes.
const CENTI_BASE = "https://camarapiracanjuba.centi.com.br/transparencia/atosadministrativos";
const TIPOS: Record<number, string> = { 10: "ordinária", 11: "extraordinária" };
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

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
  return null;
}

function toBase64(bytes: Uint8Array): string {
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(bin);
}

interface Sessao {
  titulo: string;
  data: string | null;
  tipo: string;
  documento_url: string | null;
}

async function scrapeSessoes(tipoCodigo: number): Promise<Sessao[]> {
  const resp = await fetch(`${CENTI_BASE}/${tipoCodigo}`, { headers: { "User-Agent": UA } });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const html = await resp.text();
  const tbody = html.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
  if (!tbody) return [];
  const rows = tbody[1].split(/<tr[^>]*>/i).filter((r) => r.includes("<td"));
  const out: Sessao[] = [];
  for (const row of rows) {
    const cells: string[] = [];
    const re = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    let m;
    while ((m = re.exec(row)) !== null) {
      cells.push(decodeEntities(m[1].replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim());
    }
    if (cells.length < 3 || !cells[0]) continue;
    const link =
      row.match(/href="([^"]*\/download\/[^"]*)"/i) || row.match(/href="([^"]*\.(?:pdf|PDF)[^"]*)"/i);
    const data = cells.find((c) => /\d{2}\/\d{2}\/\d{4}/.test(c)) || null;
    out.push({
      titulo: cells[0],
      data: toIsoDate(data),
      tipo: TIPOS[tipoCodigo],
      documento_url: link ? decodeEntities(link[1]) : null,
    });
  }
  return out;
}

async function baixarPdfBase64(url: string): Promise<string | null> {
  try {
    const resp = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(25000) });
    if (!resp.ok) return null;
    const buf = new Uint8Array(await resp.arrayBuffer());
    if (buf.length < 100 || buf.length > 15_000_000) return null;
    if (!new TextDecoder("latin1").decode(buf.subarray(0, 5)).startsWith("%PDF")) return null;
    return toBase64(buf);
  } catch (_e) {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const negado = exigirRotina(req, corsHeaders);
  if (negado) return negado;

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const body = await req.json().catch(() => ({}));
  const batchSize = Math.min(Number(body?.batch_size) || 6, 15);

  const { data: log } = await sb
    .from("sync_log")
    .insert({ tipo: "presenca-sessoes", status: "running", detalhes: {} })
    .select("id")
    .single();
  const logId = log?.id;

  const errors: string[] = [];
  const avisos: string[] = [];
  let sessoesProcessadas = 0;
  let registros = 0;

  try {
    // Sem a Claude nada é lido. A reserva no OpenRouter (Gemini) saiu em 2026-12-13: as leituras
    // pelo Gemini, aqui e na sync-presenca-centi, erraram a presença em 30 de 46 sessões conferidas
    // nas folhas.
    if (!hasClaude()) throw new Error("ANTHROPIC_API_KEY_VIAGGI não configurada");

    // vereadores pra casar nome -> id/nome canonico
    const { data: vereadores, error: erroVereadores } = await sb.from("vereadores").select("id, nome");
    if (erroVereadores || !vereadores?.length) throw new Error("cadastro de vereadores indisponível");
    const vlist = vereadores as VereadorCadastro[];

    // coleta sessoes do Centi (ordinarias + extraordinarias)
    let sessoes: Sessao[] = [];
    for (const codigo of Object.keys(TIPOS).map(Number)) {
      try {
        await delay(600);
        sessoes = sessoes.concat(await scrapeSessoes(codigo));
      } catch (e) {
        errors.push(`scrape tipo ${codigo}: ${(e as Error).message?.slice(0, 100)}`);
      }
    }

    // ja processadas: sessoes (titulo + data) que ja tem presenca por vereador real (ignora
    // placeholders). A leitura vem paginada e para em erro: a API devolve no maximo 1000 linhas
    // por pedido (em 2026-12-13 ja eram 1008), e uma leitura vazia ou cortada faria a rotina ler
    // de novo, apagar e regravar sessoes ja conferidas.
    const gravadas: SessaoGravada[] = [];
    for (let de = 0; ; de += 1000) {
      const { data, error } = await sb
        .from("presenca_sessoes")
        .select("id, sessao_titulo, sessao_data")
        .neq("vereador_nome", "SESSÃO")
        .not("vereador_id", "is", null)
        .order("id")
        .range(de, de + 999);
      if (error) throw new Error(`leitura das presencas gravadas: ${error.message}`);
      gravadas.push(...((data || []) as SessaoGravada[]));
      if (!data || data.length < 1000) break;
    }

    for (const s of sessoes) {
      if (s.documento_url && !s.data) errors.push(`sessao sem data: ${s.titulo.slice(0, 40)}`);
    }
    const todasPendentes = sessoesPendentes(sessoes, gravadas);
    const pendentes = todasPendentes.slice(0, batchSize);

    for (const sessao of pendentes) {
      try {
        const b64 = await baixarPdfBase64(sessao.documento_url!);
        if (!b64) {
          errors.push(`PDF nao baixou: ${sessao.titulo.slice(0, 40)}`);
          continue;
        }
        // Falha ou leitura incompleta deixa a sessão pendente para a próxima rodada.
        const lida = await lerPresenca(b64);
        if (!lida) {
          errors.push(`IA sem dados: ${sessao.titulo.slice(0, 40)}`);
          continue;
        }
        const conferencia = conferirFolha(lida, sessao.titulo, sessao.data!);
        if (conferencia.erro) {
          errors.push(`${sessao.titulo.slice(0, 40)}: ${conferencia.erro}`);
          continue;
        }
        if (conferencia.aviso) avisos.push(`${sessao.titulo.slice(0, 40)}: ${conferencia.aviso}`);
        const porVereador = presencaPorVereador(lida, vlist);
        if ("erro" in porVereador) {
          errors.push(`${sessao.titulo.slice(0, 40)}: ${porVereador.erro}`);
          continue;
        }

        const ano = parseInt(sessao.data!.slice(0, 4));
        const rows = porVereador.linhas.map((linha) => ({
          sessao_titulo: sessao.titulo,
          sessao_data: sessao.data,
          tipo_sessao: sessao.tipo,
          ano,
          vereador_id: linha.id,
          vereador_nome: linha.nome,
          presente: linha.presente,
          fonte_url: sessao.documento_url,
          fonte_tipo: "centi-ia",
          status_verificacao: "ia",
        }));

        // substitui as linhas dessa sessao (idempotente, limpa placeholder antigo). So as da
        // mesma data: o mesmo titulo em outro ano e outra sessao.
        const { error: apagar } = await sb
          .from("presenca_sessoes")
          .delete()
          .eq("sessao_titulo", sessao.titulo)
          .eq("sessao_data", sessao.data!);
        if (apagar) {
          errors.push(`delete ${sessao.titulo.slice(0, 30)}: ${apagar.message}`);
          continue;
        }
        const { error } = await sb.from("presenca_sessoes").insert(rows);
        if (error) {
          errors.push(`insert ${sessao.titulo.slice(0, 30)}: ${error.message}`);
        } else {
          sessoesProcessadas++;
          registros += rows.length;
        }
      } catch (e) {
        errors.push(`${sessao.titulo.slice(0, 30)}: ${(e as Error).message?.slice(0, 100)}`);
      }
      await delay(800);
    }

    const result = {
      sessoes_encontradas: sessoes.length,
      pendentes: todasPendentes.length,
      sessoes_processadas: sessoesProcessadas,
      registros,
      errors: errors.slice(0, 10),
      avisos,
    };
    if (logId) {
      await sb.from("sync_log").update({
        status: errors.length ? "partial" : "success",
        detalhes: result,
        finished_at: new Date().toISOString(),
      }).eq("id", logId);
    }
    return new Response(JSON.stringify({ success: true, ...result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    if (logId) {
      await sb.from("sync_log").update({
        status: "error",
        detalhes: { error: (error as Error).message, errors },
        finished_at: new Date().toISOString(),
      }).eq("id", logId);
    }
    return new Response(JSON.stringify({ success: false, error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
