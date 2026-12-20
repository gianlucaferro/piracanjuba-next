// summarize-contrato — resumo IA cidadão pra contratos da Prefeitura.
//
// Pipeline (com tolerância a falhas em cada etapa):
//  1. Lê cache em contrato_resumo_ia. Se hit (mesmo contexto), retorna direto.
//  2. Busca contrato no banco.
//  3. (best-effort) Fetch página detalhe Centi + PDF — com AbortController.
//  4. Busca aditivos vinculados.
//  5. Chama Gemini (modelo primário). Se 429/erro, fallback pra modelo lite.
//  6. Persiste resumo no cache pra próximos acessos.
//
// Erros tratados (só aparecem quando não há resumo guardado para devolver):
//   - 429 quota: retorna { error_code: "quota", message: ... }
//   - 402 créditos: { error_code: "credits", ... }
//   - timeout: { error_code: "timeout", ... }
//   - sem dados: { error_code: "no_data", ... }
// Cliente usa error_code pra mostrar mensagem certa.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { aiGuard, guardBlockedResponse } from "../_shared/ratelimit.ts";
import { CLAUDE_MODEL, claudeText, hasClaude } from "../_shared/claude.ts";
import { AdminBodyTooLargeError, readAdminActionBody } from "../_shared/admin-session-auth.ts";
import { fetchGemini, fetchOpenRouter, OPENROUTER_MODEL } from "../_shared/orcamento-ia.ts";
import { baixarPdfOficial, type PdfOficial, urlOficial } from "../_shared/pdf-oficial.ts";
import { chaveSemDocumento } from "../_shared/resumo-registro.ts";
import { avisoValorAtipico, faixaAtipica, medianaDe } from "../_shared/valor-atipico.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const UA = "piracanjuba.ai/1.0 (transparencia municipal)";
const PROMPT_VERSAO = 4; // v4: PDF multimodal via OpenRouter + resposta sem markdown/saudacao

// Modelos Gemini em ordem de preferência. Se primeiro falhar com 429/500, tenta próximo.
const GEMINI_MODELS_FALLBACK = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
] as const;

// Contrato digitalizado passa de 8 MB (ver _shared/pdf-oficial.ts).
const MAX_PDF = 15_000_000;

// Timeouts pra externals (em ms).
const TIMEOUT_CENTI_FETCH = 12000;
const TIMEOUT_GEMINI = 40000;

// ============== UTIL ==============

function normalizarCredor(nome: string | null | undefined): string {
  if (!nome) return "";
  return nome
    .replace(/&amp;/gi, "&")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/\b(SOCIEDADE SIMPLES|SOCIEDADE ANONIMA|SOCIEDADE LIMITADA|EIRELI-EPP|EIRELI-ME|EIRELI EPP|EIRELI ME|LTDA-EPP|LTDA-ME|LTDA EPP|LTDA ME|EIRELI|LTDA|S\.A\.|S\/A|S\.A|EPP|ME|MEI)\b\.?/gi, "")
    .replace(/[^A-Z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractContratoOrigemIdFromContratoUrl(url: string | null | undefined): string | null {
  return url?.match(/\/contratos\/contrato\/(\d+)/i)?.[1] ?? null;
}

function extractContratoOrigemIdFromAditivoUrl(url: string | null | undefined): string | null {
  return url?.match(/\/contratos\/contratoaditivo\/(\d+)/i)?.[1] ?? null;
}

// Prefeitura e Camara sao portais com sequencias de id INDEPENDENTES: o id 4697
// existe nos dois. Sem comparar o host, o aditivo da Camara entrava no resumo do
// contrato homonimo da Prefeitura.
function portalHost(url: string | null | undefined): string {
  return url?.match(/^https?:\/\/([^/]+)/i)?.[1]?.toLowerCase() ?? "";
}

function filtrarAditivosDoContrato(aditivos: Array<Record<string, unknown>>, contrato: { empresa?: string | null; fonte_url?: string | null }) {
  const origemId = extractContratoOrigemIdFromContratoUrl(contrato.fonte_url);
  if (origemId) {
    // Vínculo autoritativo pelo id do portal, SEM fallback: quando não há aditivo
    // desse id, o contrato não tem aditivo. (Os fallbacks colavam aditivos de
    // contratos homônimos de outros anos no resumo IA.)
    const host = portalHost(contrato.fonte_url);
    return aditivos.filter((a) => {
      const aditivoOrigemId = (a.centi_id as string | undefined) || extractContratoOrigemIdFromAditivoUrl(a.fonte_url as string | undefined);
      if (aditivoOrigemId !== origemId) return false;
      return portalHost(a.fonte_url as string | undefined) === host;
    });
  }
  // Fallbacks heurísticos: apenas para contratos antigos sem id de portal na fonte.
  const fornecedorNorm = normalizarCredor(contrato.empresa);
  if (fornecedorNorm) {
    const byCredor = aditivos.filter((a) => normalizarCredor(a.credor as string) === fornecedorNorm);
    if (byCredor.length) return byCredor;
  }
  const grupos = new Set(aditivos.map((a) => `${a.contrato_numero}::${normalizarCredor(a.credor as string)}`));
  return grupos.size === 1 ? aditivos : [];
}

/** Hash determinístico simples — captura contexto pra detectar invalidação de cache. */
async function hashContexto(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** fetch com AbortController — não pendura a função se externo travar. */
async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const ctl = new AbortController();
  const tid = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctl.signal });
  } finally {
    clearTimeout(tid);
  }
}

// ============== FETCH PÁGINA + PDF (best-effort) ==============

/** `pdfUrls` null: a página não abriu, e não dá para saber se o contrato tem PDF. */
async function fetchContratoDetailPage(url: string): Promise<{ details: string; pdfUrls: string[] | null }> {
  try {
    const resp = await fetchWithTimeout(url, { headers: { "User-Agent": UA }, redirect: "follow" }, TIMEOUT_CENTI_FETCH);
    if (!resp.ok) return { details: "", pdfUrls: null };
    const html = await resp.text();

    const pairs: string[] = [];
    const pairRegex = /<span class="dialog-label">([^<]+)<\/span>\s*<span class="dialog-text">([^<]*)<\/span>/g;
    let m;
    while ((m = pairRegex.exec(html)) !== null) {
      const label = m[1].trim();
      const value = m[2].trim();
      if (value) pairs.push(`${label}: ${value}`);
    }
    if (!pairs.some((p) => p.startsWith("Objeto"))) {
      const objMatch =
        html.match(/Objeto\s*<\/(?:b|strong|td|th|label|span)>\s*<[^>]*>([^<]+)/i) ||
        html.match(/dialog-text">\s*([A-ZÁÀÂÃÉÈÊÍÏÓÔÕÖÚÇÑ][^<]{10,})/);
      if (objMatch?.[1]?.trim()) pairs.push(`Objeto: ${objMatch[1].trim()}`);
    }

    const pdfUrls: string[] = [];
    const linkRegex = /href="([^"]*\/download\/[^"]*\.PDF[^"]*)"/gi;
    while ((m = linkRegex.exec(html)) !== null) {
      let pdfUrl = m[1];
      if (!pdfUrl.startsWith("http")) pdfUrl = `https://piracanjuba.centi.com.br${pdfUrl}`;
      if (urlOficial(pdfUrl)) pdfUrls.push(pdfUrl);
    }
    return { details: pairs.join("\n"), pdfUrls };
  } catch (e) {
    console.warn("Centi fetch falhou:", (e as Error).message);
    return { details: "", pdfUrls: null };
  }
}

function extractTextFromPdfBytes(bytes: Uint8Array): string | null {
  const rawText = new TextDecoder("latin1").decode(bytes);
  const chunks: string[] = [];
  const regex = /\(([^)]{2,})\)/g;
  let match;
  while ((match = regex.exec(rawText)) !== null) {
    const chunk = match[1]
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "")
      .replace(/\\\(/g, "(")
      .replace(/\\\)/g, ")")
      .replace(/\\\\/g, "\\")
      .trim();
    const readable = chunk.replace(/[^\x20-\x7E\xC0-\xFF]/g, "").length;
    if (readable > chunk.length * 0.5 && chunk.length > 1) chunks.push(chunk);
  }
  if (chunks.length === 0) return null;
  return chunks.join(" ").replace(/\s+/g, " ").trim().substring(0, 4000) || null;
}

// ============== GEMINI (com fallback de modelo) ==============

type GeminiResult =
  | { ok: true; resumo: string; modelo: string }
  | { ok: false; errorCode: "quota" | "credits" | "timeout" | "api_error"; modeloTentado: string };

/** Só o texto que terminou. Cortado ou vazio é falha: iria para o cache como resumo definitivo. */
function textoCompleto(data: { choices?: Array<{ finish_reason?: string; message?: { content?: string } }> }): string {
  const escolha = data?.choices?.[0];
  return escolha?.finish_reason === "stop" ? (escolha.message?.content ?? "").trim() : "";
}

/** Estouro do prazo de `fetchGemini` e de `fetchOpenRouter`. */
const passouDoPrazo = (erro: unknown) => (erro as Error).name === "TimeoutError";

async function chamarGemini(prompt: string, model: string): Promise<GeminiResult> {
  try {
    const resp = await fetchGemini("summarize-contrato", model, {
      max_tokens: 4_096,
      messages: [
        { role: "system", content: "Você é um especialista em transparência pública municipal." },
        { role: "user", content: prompt },
      ],
    }, { timeoutMs: TIMEOUT_GEMINI });

    if (resp.status === 429) return { ok: false, errorCode: "quota", modeloTentado: model };
    if (resp.status === 402) return { ok: false, errorCode: "credits", modeloTentado: model };
    if (!resp.ok) {
      const txt = await resp.text();
      console.error(`Gemini ${model} ${resp.status}:`, txt.slice(0, 300));
      return { ok: false, errorCode: "api_error", modeloTentado: model };
    }
    const resumo = textoCompleto(await resp.json());
    if (!resumo) return { ok: false, errorCode: "api_error", modeloTentado: model };
    return { ok: true, resumo, modelo: model };
  } catch (e) {
    if (passouDoPrazo(e)) return { ok: false, errorCode: "timeout", modeloTentado: model };
    console.error(`Gemini ${model} exception:`, (e as Error).message);
    return { ok: false, errorCode: "api_error", modeloTentado: model };
  }
}

/** Tenta cada modelo em ordem. Retorna o 1º sucesso, ou último erro. */
async function gerarComFallback(prompt: string): Promise<GeminiResult> {
  let ultimoErro: GeminiResult | null = null;
  for (const model of GEMINI_MODELS_FALLBACK) {
    const r = await chamarGemini(prompt, model);
    if (r.ok) return r;
    ultimoErro = r;
    // Só faz sentido tentar fallback se foi quota/api_error. Se foi credits, todos vão falhar.
    if (r.errorCode === "credits") break;
  }
  return ultimoErro!;
}

// ============== OPENROUTER (reserva da Claude: multimodal PDF, modelo barato travado) ==============

/** `paginas` só quando o conteúdo leva o PDF. */
async function chamarOpenRouter(content: unknown, paginas?: number): Promise<GeminiResult> {
  try {
    const resp = await fetchOpenRouter("summarize-contrato", {
      messages: [{ role: "user", content }],
      ...(paginas ? { plugins: [{ id: "file-parser", pdf: { engine: "native" } }] } : {}),
    }, { timeoutMs: TIMEOUT_GEMINI, paginas });
    if (resp.status === 429) return { ok: false, errorCode: "quota", modeloTentado: OPENROUTER_MODEL };
    if (resp.status === 402) return { ok: false, errorCode: "credits", modeloTentado: OPENROUTER_MODEL };
    if (!resp.ok) {
      console.error(`OpenRouter ${resp.status}:`, (await resp.text()).slice(0, 300));
      return { ok: false, errorCode: "api_error", modeloTentado: OPENROUTER_MODEL };
    }
    const resumo = textoCompleto(await resp.json());
    if (!resumo) return { ok: false, errorCode: "api_error", modeloTentado: OPENROUTER_MODEL };
    return { ok: true, resumo, modelo: OPENROUTER_MODEL };
  } catch (e) {
    return { ok: false, errorCode: passouDoPrazo(e) ? "timeout" : "api_error", modeloTentado: OPENROUTER_MODEL };
  }
}

// ============== HANDLER ==============

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Só o id do contrato vem do cliente. Texto e "gerar de novo" saíram em 2026-12-19: eram um
    // caminho aberto para gastar IA e para gravar texto de terceiro no resumo público.
    let corpo: Record<string, unknown>;
    try {
      corpo = await readAdminActionBody(req, 2_048);
    } catch (error) {
      return new Response(JSON.stringify({ error: "Pedido inválido." }), {
        status: error instanceof AdminBodyTooLargeError ? 413 : 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const contrato_id = typeof corpo.contrato_id === "string" ? corpo.contrato_id : "";
    if (!/^[0-9a-f-]{36}$/.test(contrato_id) || contrato_id.length !== 36) {
      return new Response(JSON.stringify({ error: "contrato_id é obrigatório" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { data: contrato, error } = await supabase
      .from("contratos")
      .select("*")
      .eq("id", contrato_id)
      .single();
    if (error || !contrato) {
      return new Response(JSON.stringify({ error: "Contrato não encontrado" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const comValor = () => supabase.from("contratos").select("valor", { count: "exact" }).gt("valor", 0);
    const { count: totalContratos } = await comValor().limit(1);
    const mediana = await medianaDe(totalContratos, (de, ate) => comValor().order("valor").order("id").range(de, ate));
    const valorAtipico = avisoValorAtipico(contrato.valor, mediana, totalContratos ?? 0);

    // ===== 1) CHECK CACHE =====
    // Hash captura tudo que afeta o resumo. Se nada mudou, retorna cache.
    const ctxHash = await hashContexto(JSON.stringify({
      valor: contrato.valor,
      objeto: contrato.objeto,
      numero: contrato.numero,
      vigencia: [contrato.vigencia_inicio, contrato.vigencia_fim],
      empresa: contrato.empresa,
      status: contrato.status,
      // Só a faixa da razão, sem a mediana nem o total: senão, cada contrato novo na coleta descartaria o
      // resumo de todos os atípicos. `false` mantém os resumos de quem não é atípico.
      is_outlier: faixaAtipica(contrato.valor, mediana),
      v: PROMPT_VERSAO,
    }));
    const hashSemPdf = await hashContexto(chaveSemDocumento(ctxHash, new Date()));

    const { data: cached } = await supabase
      .from("contrato_resumo_ia")
      .select("resumo, modelo, gerado_em, contexto_hash")
      .eq("contrato_id", contrato_id)
      .maybeSingle();
    const responderGuardado = () =>
      new Response(
        JSON.stringify({
          resumo: cached!.resumo,
          cached: true,
          modelo: cached!.modelo,
          gerado_em: cached!.gerado_em,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    if (cached && [ctxHash, hashSemPdf].includes(cached.contexto_hash)) return responderGuardado();

    // Sem conseguir gerar, o último resumo vale mais que um erro, mesmo de um contexto anterior. Só os
    // desta versão: até ela, a comparação de valor vinha do navegador e o texto podia ser de terceiro.
    const temGuardado = cached && cached.gerado_em >= "2026-12-21";

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    const OPENROUTER_API_KEY = Deno.env.get("OPENROUTER_API_KEY");
    if (!GEMINI_API_KEY && !OPENROUTER_API_KEY && !hasClaude()) {
      return new Response(
        JSON.stringify({ error: "Nenhuma chave de IA configurada", error_code: "config" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // ===== GUARD: limite por IP e por dia, antes de baixar qualquer coisa do portal =====
    const _guard = await aiGuard(supabase, req, "summarize-contrato");
    if (!_guard.allowed) return temGuardado ? responderGuardado() : guardBlockedResponse(_guard);

    // ===== 2) BEST-EFFORT FETCH CONTEXTO EXTERNO =====
    let portalDetails = "";
    let pdf: PdfOficial | null = null;
    let temPdf = false;
    if (contrato.fonte_url && String(contrato.fonte_url).includes("centi.com.br/contratos/contrato/")) {
      const pagina = await fetchContratoDetailPage(contrato.fonte_url);
      portalDetails = pagina.details;
      temPdf = pagina.pdfUrls?.length !== 0;
      // Recusado (fora do portal, grande ou ilegível), o resumo sai só dos dados do registro.
      if (pagina.pdfUrls?.[0]) pdf = await baixarPdfOficial(pagina.pdfUrls[0], { maxBytes: MAX_PDF });
    }

    // ===== 3) ADITIVOS =====
    let aditivosSection = "";
    if (contrato.numero) {
      const { data: rawAditivos } = await supabase
        .from("contratos_aditivos")
        .select("*")
        .eq("contrato_numero", contrato.numero)
        .order("termo", { ascending: true });
      const aditivos = filtrarAditivosDoContrato(rawAditivos || [], contrato);
      if (aditivos.length > 0) {
        const totalAditivos = aditivos.reduce((s: number, a: Record<string, unknown>) => s + (Number(a.valor) || 0), 0);
        const lista = aditivos
          .map((a: Record<string, unknown>) => {
            const vl = a.valor
              ? Number(a.valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
              : "sem valor informado";
            return `  - Termo ${a.termo}: ${a.tipo ?? "Aditivo"} (${a.tipo_aditivo ?? "não especificado"}) — ${vl} — ${a.data_termo ?? "?"}`;
          })
          .join("\n");
        const totalAditivosStr = totalAditivos.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
        const valorOriginal = Number(contrato.valor) || 0;
        const valorTotalStr = (valorOriginal + totalAditivos).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
        aditivosSection = `\n\n📋 TERMOS ADITIVOS (${aditivos.length} aditivo(s)):
${lista}
Valor total dos aditivos: ${totalAditivosStr}
Valor total do contrato com aditivos: ${valorTotalStr}
Inclua no resumo uma seção "📋 Aditivos" com o total e o valor consolidado.`;
      }
    }

    // ===== 4) PROMPT =====
    const valor = contrato.valor
      ? Number(contrato.valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
      : "não informado";

    let extra = "";
    if (portalDetails) extra += `\n\nInformações do portal de transparência:\n${portalDetails}`;
    const avisoAnexo = `\n\nO PDF oficial assinado do contrato está ANEXADO a esta mensagem. Leia-o e baseie o resumo no teor real do documento (objeto detalhado, condições, prazos).`;
    if (pdf) extra += avisoAnexo;

    let outlierSection = "";
    if (valorAtipico) {
      outlierSection = `\n\n⚠️ VALOR ATÍPICO: ${valorAtipico}
Inclua seção "📊 Análise de valor" objetiva, sem acusação, considerando complexidade/duração/escopo como possíveis justificativas legítimas.`;
    }

    const hasExtras = valorAtipico || aditivosSection;
    const prompt = `Você é assistente de transparência pública municipal de Piracanjuba, Goiás.
Resuma o contrato pra um cidadão comum, explicando:
1. Finalidade (PRIORIZE o PDF e detalhes do portal quando disponíveis)
2. Empresa contratada
3. Valor e vigência
4. Impacto/benefício pra população

Dados:
- Número: ${contrato.numero || "—"}
- Empresa: ${contrato.empresa || "—"}
- Objeto: ${contrato.objeto || "—"}
- Valor: ${valor}
- Status: ${contrato.status || "—"}
- Vigência: ${contrato.vigencia_inicio || "?"} a ${contrato.vigencia_fim || "?"}${extra}${aditivosSection}${outlierSection}

Português objetivo, direto ao cidadão, SEM saudação/despedida e SEM markdown (nada de ** ou #). ${hasExtras ? "Use até 10 frases pra incluir as seções." : "Use no máximo 4 frases."} Não invente.`;

    // ===== 5) GERAR =====
    // Claude primeiro; se falhar, OpenRouter (modelo travado). Com PDF -> multimodal, le o teor
    // real do contrato (ate escaneado). Sem o OpenRouter -> Gemini free (extrator de texto).
    let r: GeminiResult;
    let leuPdf = !!pdf;
    const claude = await claudeText({ fn: "summarize-contrato", prompt, pdfBase64: pdf?.base64, paginas: pdf?.paginas });
    if (claude) {
      r = { ok: true, resumo: claude, modelo: CLAUDE_MODEL };
    } else if (OPENROUTER_API_KEY && pdf) {
      r = await chamarOpenRouter([
        { type: "text", text: prompt },
        { type: "file", file: { filename: "contrato.pdf", file_data: "data:application/pdf;base64," + pdf.base64 } },
      ], pdf.paginas);
    } else if (OPENROUTER_API_KEY) {
      r = await chamarOpenRouter(prompt);
    } else if (GEMINI_API_KEY) {
      // O Gemini recebe só texto: no lugar do aviso de anexo entra o que der para extrair do PDF.
      const texto = pdf && extractTextFromPdfBytes(pdf.bytes);
      const trecho = texto && texto.length > 50 ? `\n\nTexto extraído do PDF oficial:\n"""${texto}"""` : "";
      // Não conta como leitura: nos 101 PDFs reais conferidos em 2026-12-19, comprimidos, o extrator só
      // achou dados da assinatura digital.
      leuPdf = false;
      r = await gerarComFallback(prompt.replace(avisoAnexo, () => trecho));
    } else {
      r = { ok: false, errorCode: "api_error", modeloTentado: CLAUDE_MODEL };
    }
    if (!r.ok) {
      if (temGuardado) return responderGuardado();
      const msgs: Record<string, string> = {
        quota: "Limite gratuito de IA atingido neste momento. Tente novamente em alguns minutos.",
        credits: "O limite de resumos por IA foi atingido. Tente mais tarde ou consulte a fonte oficial.",
        timeout: "A geração demorou demais. Tente novamente em alguns segundos.",
        api_error: "O serviço de IA está indisponível no momento. Tente novamente em instantes.",
      };
      return new Response(
        JSON.stringify({
          error: msgs[r.errorCode],
          error_code: r.errorCode,
          modelo_tentado: r.modeloTentado,
        }),
        {
          status: r.errorCode === "quota" ? 429 : r.errorCode === "credits" ? 402 : 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // ===== 6) PERSISTIR CACHE =====
    await supabase.from("contrato_resumo_ia").upsert(
      {
        contrato_id,
        resumo: r.resumo,
        modelo: r.modelo,
        // Sem ler o PDF que o contrato tem, vale só no dia: amanhã a leitura é tentada de novo.
        contexto_hash: temPdf && !leuPdf ? hashSemPdf : ctxHash,
        prompt_versao: PROMPT_VERSAO,
        gerado_em: new Date().toISOString(),
      },
      { onConflict: "contrato_id" },
    );

    return new Response(
      JSON.stringify({ resumo: r.resumo, cached: false, modelo: r.modelo }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("summarize-contrato error:", e);
    return new Response(
      JSON.stringify({
        error: "Erro inesperado ao gerar resumo. Tente novamente.",
        error_code: "internal",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
