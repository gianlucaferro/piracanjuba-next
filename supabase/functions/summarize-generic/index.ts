import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { AdminBodyTooLargeError, readAdminActionBody } from "../_shared/admin-session-auth.ts";
import { aiGuard, guardBlockedResponse } from "../_shared/ratelimit.ts";
import { CLAUDE_MODEL, claudeText } from "../_shared/claude.ts";
import { fetchGemini, fetchOpenRouter } from "../_shared/orcamento-ia.ts";
import { baixarPdfOficial, type PdfOficial } from "../_shared/pdf-oficial.ts";
import { type BancoLeitura, buscarRegistro, chaveCache, chaveSemDocumento, lerPedidoResumo } from "../_shared/resumo-registro.ts";
import { hasCronOrServiceRoleAuth } from "../_shared/service-role-auth.ts";

const FN = "summarize-generic";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Modelos com cota free separada por modelo: se um satura, cai no proximo. Todos leem PDF.
const MODELOS = ["gemini-2.5-flash", "gemini-2.5-flash-lite"];

const MAX_SAIDA = 800;

// OpenRouter (reserva da Claude), com modelo, provedor e teto de gasto travados no módulo comum.
// `paginas` só vem com o PDF no pedido.
async function chamarOpenRouter(content: unknown, rotina: boolean, paginas?: number): Promise<{ resumo: string } | { erro: number }> {
  try {
    const resp = await fetchOpenRouter(FN, {
      messages: [{ role: "user", content }],
      ...(paginas ? { plugins: [{ id: "file-parser", pdf: { engine: "native" } }] } : {}),
      max_tokens: MAX_SAIDA,
      temperature: 0.3,
    }, { rotina, timeoutMs: 45_000, paginas });
    if (resp.ok) {
      const escolha = (await resp.json())?.choices?.[0];
      const txt = escolha?.message?.content?.trim();
      // Só `stop` é resposta inteira: cortada no limite de saída, ela ficaria guardada pela metade.
      if (txt && escolha.finish_reason === "stop") return { resumo: txt };
      return { erro: 500 };
    }
    return { erro: resp.status };
  } catch (_e) {
    return { erro: 503 };
  }
}

async function resumirComPdf(
  documento: PdfOficial,
  prompt: string,
  rotina: boolean,
): Promise<{ resumo: string; modelo?: string } | { erro: number }> {
  const b64 = documento.base64;
  const claude = await claudeText({ fn: FN, prompt, pdfBase64: b64, paginas: documento.paginas, rotina });
  if (claude) return { resumo: claude, modelo: CLAUDE_MODEL };
  if (Deno.env.get("OPENROUTER_API_KEY")) {
    return chamarOpenRouter([
      { type: "text", text: prompt },
      { type: "file", file: { filename: "documento.pdf", file_data: "data:application/pdf;base64," + b64 } },
    ], rotina, documento.paginas);
  }
  let ultimo = 0;
  for (const model of MODELOS) {
    try {
      const resp = await fetchGemini(FN, model, {
        contents: [
          { parts: [{ inline_data: { mime_type: "application/pdf", data: b64 } }, { text: prompt }] },
        ],
        generationConfig: { temperature: 0.3, maxOutputTokens: MAX_SAIDA },
      }, { rotina, formato: "nativo", paginas: documento.paginas, timeoutMs: 45_000 });
      if (resp.ok) {
        const candidato = (await resp.json())?.candidates?.[0];
        const txt = (candidato?.content?.parts ?? [])
          .map((p: any) => p?.text ?? "")
          .join("")
          .trim();
        if (txt && candidato.finishReason === "STOP") return { resumo: txt };
      }
      ultimo = resp.status;
      if (resp.status === 402) break;
    } catch (_e) {
      ultimo = 503;
    }
  }
  return { erro: ultimo || 500 };
}

async function resumirComTexto(
  prompt: string,
  rotina: boolean,
): Promise<{ resumo: string; modelo?: string } | { erro: number }> {
  const claude = await claudeText({ fn: FN, prompt, timeoutMs: 20_000, rotina });
  if (claude) return { resumo: claude, modelo: CLAUDE_MODEL };
  if (Deno.env.get("OPENROUTER_API_KEY")) {
    return chamarOpenRouter(prompt, rotina);
  }
  let ultimo = 0;
  for (const model of MODELOS) {
    try {
      const resp = await fetchGemini(FN, model, {
        max_tokens: MAX_SAIDA,
        messages: [
          { role: "system", content: "Você é um especialista em transparência pública municipal." },
          { role: "user", content: prompt },
        ],
      }, { rotina, timeoutMs: 30_000 });
      if (resp.ok) {
        const escolha = (await resp.json())?.choices?.[0];
        const txt = escolha?.message?.content?.trim();
        if (txt && escolha.finish_reason === "stop") return { resumo: txt };
      }
      ultimo = resp.status;
      if (resp.status === 402) break;
    } catch (_e) {
      ultimo = 503;
    }
  }
  return { erro: ultimo || 500 };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const responder = (corpo: unknown, status = 200) =>
    new Response(JSON.stringify(corpo), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  if (req.method !== "POST") return responder({ error: "Método não permitido." }, 405);

  try {
    let corpo: Record<string, unknown>;
    try {
      // O pedido atual tem menos de 1 KB. A folga só serve para reconhecer, logo abaixo, a aba antiga,
      // que mandava o texto do registro: daqui só saem `origem` e `id`.
      corpo = await readAdminActionBody(req, 65_536);
    } catch (error) {
      const grande = error instanceof AdminBodyTooLargeError;
      return responder({ error: grande ? "Pedido muito grande." : "Pedido inválido." }, grande ? 413 : 400);
    }
    // Aba aberta antes da troca do formato: com 200, a tela antiga mostra o texto de `error`.
    if (typeof corpo.conteudo === "string") return responder({ error: "O site foi atualizado. Recarregue a página para ver o resumo." });
    const pedido = lerPedidoResumo(corpo);
    if (!pedido) return responder({ error: "Atualize a página e tente de novo." }, 400);

    if (!Deno.env.get("GEMINI_API_KEY")) return responder({ error: "Serviço de IA não configurado." }, 500);

    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey);
    const registro = await buscarRegistro(sb as unknown as BancoLeitura, pedido);
    if (!registro) return responder({ error: "Registro não encontrado." }, 404);
    if (registro.resumoPronto) return responder({ resumo: registro.resumoPronto, cached: true });

    const cache = { contexto: "registro", chave: await chaveCache(pedido, registro), ano: new Date().getFullYear() };
    const { data: cached } = await sb.from("resumos_ia_cache").select("resumo").match(cache).maybeSingle();
    if (cached?.resumo) return responder({ resumo: cached.resumo, cached: true });

    // A rotina autenticada (backfill-atos-resumos) tem teto de gasto próprio e não disputa o
    // limite por IP com os visitantes.
    const rotina = hasCronOrServiceRoleAuth(req, serviceKey, Deno.env.get("CRON_SECRET"));
    const cacheDoDia = { ...cache, chave: chaveSemDocumento(cache.chave, new Date()) };
    if (registro.documentoUrl && !rotina) {
      const { data: doDia } = await sb.from("resumos_ia_cache").select("resumo").match(cacheDoDia).maybeSingle();
      if (doDia?.resumo) return responder({ resumo: doDia.resumo, cached: true });
    }

    const { tipo, conteudo } = registro;
    const promptPdf = `Você é um assistente de transparência pública municipal de Piracanjuba, GO.
Leia o documento "${tipo}" da Câmara Municipal em anexo (PDF) e gere um resumo claro e acessível para o cidadão comum.
${
      registro.sessao
        ? `Destaque: data e tipo da sessão; principais assuntos/projetos discutidos ou votados; decisões e resultados de votações; destaques relevantes para a população. Máximo 6 frases.`
        : `Explique: do que se trata o documento NA PRÁTICA (cite nomes, cargos, valores, datas e leis quando aparecerem); quem é afetado; a relevância para a população. Máximo 5 frases.`
    }
Use linguagem acessível, sem juridiquês. Não invente nada além do que está no documento.
Responda em texto corrido, sem markdown, sem títulos e sem negrito.
Metadados do registro: ${conteudo}`;

    const promptTexto = `Você é um assistente de transparência pública municipal de Piracanjuba, GO.
Analise o seguinte registro do tipo "${tipo}" e gere um resumo claro e acessível para o cidadão comum, explicando do que se trata, o impacto ou relevância para a população, e informações importantes (valores, datas, pessoas).

Dados do registro:
${conteudo}

Responda em português, de forma objetiva, em no máximo 4 frases. Não invente dados que não estão nos dados fornecidos.`;

    if (!rotina) {
      const guard = await aiGuard(sb, req, FN);
      if (!guard.allowed) return guardBlockedResponse(guard);
    }

    // 1. Caminho rico (PDF). Se nao houver PDF acessivel, cai pro texto/metadados.
    let resumo = "";
    let modelo: string | undefined;
    let erroQuota = 0;
    const documento = registro.documentoUrl ? await baixarPdfOficial(registro.documentoUrl) : null;

    if (documento) {
      const r = await resumirComPdf(documento, promptPdf, rotina);
      if ("resumo" in r) ({ resumo, modelo } = r);
      else if (r.erro === 429 || r.erro === 402) erroQuota = r.erro;
    }

    // Sem o documento, o resumo sai só dos metadados e vale até a leitura voltar. A rotina grava o que
    // recebe no próprio registro, para sempre, então espera, menos quando ela mesma desiste de um ato
    // antigo que o portal não entrega. Falha da IA em documento que abre não conta como desistência.
    const semDocumento = Boolean(registro.documentoUrl) && !resumo;
    const desistiu = !documento && corpo.aceita_sem_documento === true;
    if (semDocumento && rotina && !desistiu && !erroQuota) return responder({ error: "Documento oficial indisponível agora." }, 503);

    if (!resumo && !erroQuota) {
      const r = await resumirComTexto(promptTexto, rotina);
      if ("resumo" in r) ({ resumo, modelo } = r);
      else erroQuota = r.erro;
    }

    if (!resumo) {
      if (erroQuota === 402) return responder({ error: "O limite de resumos por IA foi atingido. Tente mais tarde ou consulte a fonte oficial." }, 402);
      if (erroQuota === 429) return responder({ error: "Limite de requisições excedido. Tente novamente em instantes." }, 429);
      return responder({ error: "Não foi possível gerar o resumo no momento." }, 502);
    }

    await sb.from("resumos_ia_cache").upsert({ ...(semDocumento ? cacheDoDia : cache), resumo }, { onConflict: "contexto,chave,ano" });
    return responder({ resumo, modelo, cached: false });
  } catch (e) {
    console.error("summarize-generic error:", e);
    return responder({ error: "Não foi possível gerar o resumo no momento." }, 500);
  }
});
