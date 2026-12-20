import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { aiGuard, guardBlockedResponse } from "../_shared/ratelimit.ts";
import { claudeText } from "../_shared/claude.ts";
import { readAdminActionBody } from "../_shared/admin-session-auth.ts";
import { fetchGemini, fetchOpenRouter } from "../_shared/orcamento-ia.ts";
import { baixarPdfOficial, type PdfOficial } from "../_shared/pdf-oficial.ts";
import { chaveSemDocumento } from "../_shared/resumo-registro.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Modelos em ordem de preferencia. Cada um do free tier tem cota separada, entao se
// o flash satura caimos no lite e o resumo continua funcionando. Todos aceitam PDF.
const MODELOS = ["gemini-2.5-flash", "gemini-2.5-flash-lite"];

// Versao da estrategia de resumo. Bump invalida o cache antigo (resumos sucintos so
// da ementa) e forca a regeneracao rica lendo o PDF.
const RESUMO_VERSAO = "pdf2";

/** Só o texto que terminou. Cortado ou vazio é falha: iria para o cache como resumo definitivo. */
function textoCompleto(d: { choices?: Array<{ finish_reason?: string; message?: { content?: string } }> }): string {
  const escolha = d?.choices?.[0];
  return escolha?.finish_reason === "stop" ? (escolha.message?.content ?? "").trim() : "";
}

// OpenRouter (reserva da Claude), com modelo, provedor e teto de gasto travados no módulo comum.
// `paginas` só quando o conteúdo leva o PDF.
async function chamarOpenRouter(content: unknown, paginas?: number): Promise<{ resumo: string } | { erro: number }> {
  try {
    const resp = await fetchOpenRouter("summarize-decreto", {
      messages: [{ role: "user", content }],
      ...(paginas ? { plugins: [{ id: "file-parser", pdf: { engine: "native" } }] } : {}),
      max_tokens: 700,
      temperature: 0.3,
    }, { timeoutMs: 45_000, paginas });
    if (resp.ok) {
      const txt = textoCompleto(await resp.json());
      if (txt) return { resumo: txt };
      return { erro: 500 };
    }
    return { erro: resp.status };
  } catch (_e) {
    return { erro: 503 };
  }
}

// Resumo lendo o PDF (Claude; OpenRouter multimodal e Gemini nativo de reserva).
async function resumirComPdf(
  documento: PdfOficial,
  prompt: string
): Promise<{ resumo: string } | { erro: number }> {
  const b64 = documento.base64;
  const claude = await claudeText({ fn: "summarize-decreto", prompt, pdfBase64: b64, paginas: documento.paginas });
  if (claude) return { resumo: claude };
  if (Deno.env.get("OPENROUTER_API_KEY")) {
    return chamarOpenRouter([
      { type: "text", text: prompt },
      { type: "file", file: { filename: "documento.pdf", file_data: "data:application/pdf;base64," + b64 } },
    ], documento.paginas);
  }
  let ultimo = 0;
  for (const model of MODELOS) {
    try {
      const resp = await fetchGemini("summarize-decreto", model, {
        contents: [
          { parts: [{ inline_data: { mime_type: "application/pdf", data: b64 } }, { text: prompt }] },
        ],
        generationConfig: { temperature: 0.3, maxOutputTokens: 700 },
      }, { formato: "nativo", paginas: documento.paginas, timeoutMs: 45_000 });
      if (resp.ok) {
        const d = await resp.json();
        const candidato = d?.candidates?.[0];
        const txt = (candidato?.content?.parts ?? [])
          .map((p: any) => p?.text ?? "")
          .join("")
          .trim();
        if (txt && candidato.finishReason === "STOP") return { resumo: txt };
      }
      ultimo = resp.status;
      if (resp.status === 402) break;
    } catch (_e) {
      ultimo = 503; // timeout/abort -> tenta proximo modelo
    }
  }
  return { erro: ultimo || 500 };
}

// Resumo so com os metadados/ementa (fallback quando nao ha PDF acessivel).
async function resumirComTexto(
  prompt: string
): Promise<{ resumo: string } | { erro: number }> {
  const claude = await claudeText({ fn: "summarize-decreto", prompt, timeoutMs: 20_000 });
  if (claude) return { resumo: claude };
  if (Deno.env.get("OPENROUTER_API_KEY")) {
    return chamarOpenRouter(prompt);
  }
  let ultimo = 0;
  for (const model of MODELOS) {
    try {
      const resp = await fetchGemini("summarize-decreto", model, {
        messages: [{ role: "user", content: prompt }],
        max_tokens: 500,
        temperature: 0.3,
      }, { timeoutMs: 30_000 });
      if (resp.ok) {
        const txt = textoCompleto(await resp.json());
        if (txt) return { resumo: txt };
      }
      ultimo = resp.status;
      if (resp.status === 402) break;
    } catch (_e) {
      ultimo = 503;
    }
  }
  return { erro: ultimo || 500 };
}

function respostaErro(status: number, headers: HeadersInit) {
  const msg =
    status === 402
      ? "O limite de resumos por IA foi atingido. Tente mais tarde ou consulte a fonte oficial."
      : "Muitas requisições no momento. Tente novamente em instantes.";
  return new Response(JSON.stringify({ error: msg }), {
    status: status === 402 ? 402 : 429,
    headers,
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const json = { ...corsHeaders, "Content-Type": "application/json" };

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const { decreto_id } = await readAdminActionBody(req, 1_024);
    if (!decreto_id) throw new Error("decreto_id is required");

    const { data: decreto, error } = await supabase
      .from("decretos")
      .select("*")
      .eq("id", decreto_id)
      .single();
    if (error || !decreto) throw new Error("Decreto não encontrado");

    // Cache por conteudo + versao da estrategia. fonte_url entra na chave: se o PDF
    // muda, regenera. RESUMO_VERSAO invalida os resumos antigos (so ementa).
    const cacheChave = `${decreto_id}:${decreto.numero ?? ""}:${decreto.data_publicacao ?? ""}:${decreto.fonte_url ?? "sem"}:${RESUMO_VERSAO}`;
    const cacheAno = decreto.data_publicacao
      ? Number(String(decreto.data_publicacao).slice(0, 4))
      : new Date().getFullYear();

    // Sem link de PDF, sync-decretos grava o endereço da lista de atos em fonte_url.
    const temPdf = /\/download\/|\.pdf\b/i.test(decreto.fonte_url ?? "");
    const chaveDoDia = chaveSemDocumento(cacheChave, new Date());
    for (const chave of temPdf ? [cacheChave, chaveDoDia] : [cacheChave]) {
      const { data: cached } = await supabase
        .from("resumos_ia_cache")
        .select("resumo")
        .eq("contexto", "decreto")
        .eq("chave", chave)
        .eq("ano", cacheAno)
        .maybeSingle();

      if (cached?.resumo) {
        return new Response(JSON.stringify({ success: true, resumo: cached.resumo, cached: true }), { headers: json });
      }
    }

    const promptPdf = `Você é um assistente de transparência pública municipal de Piracanjuba, GO.
Leia o decreto municipal em anexo (PDF) e gere um resumo claro para o cidadão comum, em 3 a 4 frases, explicando:
1. O que o decreto determina NA PRÁTICA (seja específico: cite nomes, cargos, valores, datas e leis quando aparecerem no texto)
2. Quem é afetado
3. A relevância para a população

Use linguagem acessível, sem juridiquês. Não invente nada além do que está no documento.
Responda em texto corrido, sem markdown, sem títulos e sem negrito.
Referência: Decreto ${decreto.numero || "s/n"}, de ${decreto.data_publicacao || "data não informada"}. Ementa oficial: ${decreto.ementa || "não informada"}.`;

    const promptTexto = `Você é um assistente que explica documentos legais para cidadãos comuns.

Decreto: ${decreto.numero}
Data: ${decreto.data_publicacao || "não informada"}
Ementa: ${decreto.ementa}

Gere um resumo em 2-3 frases simples explicando o que este decreto faz na prática, quem é afetado e a relevância para os cidadãos. Linguagem acessível, sem jargão. Máximo 150 palavras.`;

    // 1. Tenta o caminho rico (PDF). Se nao houver PDF acessivel, cai pro texto.
    const _g = await aiGuard(supabase, req, "summarize-decreto");
    if (!_g.allowed) return guardBlockedResponse(_g);

    let resumo = "";
    let erroQuota = 0;
    const documento = decreto.fonte_url ? await baixarPdfOficial(decreto.fonte_url) : null;

    if (documento) {
      const r = await resumirComPdf(documento, promptPdf);
      if ("resumo" in r) resumo = r.resumo;
      else if (r.erro === 429 || r.erro === 402) erroQuota = r.erro; // cota: nao adianta cair pro texto
    }

    // O PDF existe e não foi lido: o resumo vale só no dia e não vira o resumo do decreto.
    const semDocumento = temPdf && !resumo;
    if (!resumo && !erroQuota) {
      const r = await resumirComTexto(promptTexto);
      if ("resumo" in r) resumo = r.resumo;
      else erroQuota = r.erro;
    }

    if (!resumo) return respostaErro(erroQuota || 500, json);

    if (!semDocumento) await supabase.from("decretos").update({ resumo_ia: resumo }).eq("id", decreto_id);
    await supabase.from("resumos_ia_cache").upsert(
      { contexto: "decreto", chave: semDocumento ? chaveDoDia : cacheChave, ano: cacheAno, resumo },
      { onConflict: "contexto,chave,ano" }
    );

    return new Response(JSON.stringify({ success: true, resumo }), { headers: json });
  } catch (error) {
    console.error("summarize-decreto error:", error);
    return new Response(JSON.stringify({ error: "Erro inesperado ao gerar resumo. Tente novamente." }), {
      status: 500,
      headers: json,
    });
  }
});
