import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { aiGuard, guardBlockedResponse } from "../_shared/ratelimit.ts";
import { claudeText, hasClaude } from "../_shared/claude.ts";
import { readAdminActionBody } from "../_shared/admin-session-auth.ts";
import { fetchGemini, fetchOpenRouter } from "../_shared/orcamento-ia.ts";
import { baixarPdfOficial } from "../_shared/pdf-oficial.ts";
import { chaveSemDocumento } from "../_shared/resumo-registro.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/** Só o texto que terminou. Cortado ou vazio é falha: iria para o cache como resumo definitivo. */
function textoCompleto(d: { choices?: Array<{ finish_reason?: string; message?: { content?: string } }> }): string {
  const escolha = d?.choices?.[0];
  return escolha?.finish_reason === "stop" ? (escolha.message?.content ?? "").trim() : "";
}

// OpenRouter (reserva da Claude), com modelo, provedor e teto de gasto travados no módulo comum.
// `paginas` só quando o conteúdo leva o PDF.
async function chamarOpenRouter(content: unknown, paginas?: number): Promise<{ resumo: string } | { erro: number }> {
  try {
    const resp = await fetchOpenRouter("summarize-camara-contrato", {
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

// Fallback Gemini free (texto) quando nao ha OPENROUTER_API_KEY.
async function resumirGeminiTexto(prompt: string): Promise<{ resumo: string } | { erro: number }> {
  try {
    const resp = await fetchGemini("summarize-camara-contrato", "gemini-2.5-flash-lite", {
      messages: [
        { role: "system", content: "Você é um especialista em transparência pública municipal." },
        { role: "user", content: prompt },
      ],
      max_tokens: 700,
    }, { timeoutMs: 30_000 });
    if (resp.ok) {
      const txt = textoCompleto(await resp.json());
      if (txt) return { resumo: txt };
    }
    return { erro: resp.status };
  } catch (_e) {
    return { erro: 503 };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const json = { ...corsHeaders, "Content-Type": "application/json" };

  try {
    const { contrato_id } = await readAdminActionBody(req, 1_024);
    if (!contrato_id) {
      return new Response(JSON.stringify({ error: "contrato_id é obrigatório" }), { status: 400, headers: json });
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    const OPENROUTER_API_KEY = Deno.env.get("OPENROUTER_API_KEY");
    if (!GEMINI_API_KEY && !OPENROUTER_API_KEY && !hasClaude()) {
      return new Response(JSON.stringify({ error: "Nenhuma chave de IA configurada" }), { status: 500, headers: json });
    }

    const { data: contrato, error } = await supabase
      .from("camara_contratos")
      .select("*")
      .eq("id", contrato_id)
      .single();
    if (error || !contrato) {
      return new Response(JSON.stringify({ error: "Contrato não encontrado" }), { status: 404, headers: json });
    }

    const valor = contrato.valor
      ? Number(contrato.valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
      : "não informado";

    // Cache por conteudo. documento_url entra na chave: quando o sync captura o PDF, a
    // chave muda e o resumo se regenera lendo o teor real (antes era so metadados).
    const cacheChave = `${contrato_id}:${contrato.numero ?? ""}:${contrato.credor ?? ""}:${String(contrato.objeto ?? "").slice(0, 80)}:${contrato.valor ?? ""}:${contrato.status ?? ""}:${contrato.documento_url ?? "sem"}`;
    const cacheAno = contrato.vigencia_inicio
      ? Number(String(contrato.vigencia_inicio).slice(0, 4))
      : new Date().getFullYear();

    const chaveDoDia = chaveSemDocumento(cacheChave, new Date());
    for (const chave of contrato.documento_url ? [cacheChave, chaveDoDia] : [cacheChave]) {
      const { data: cached } = await supabase
        .from("resumos_ia_cache")
        .select("resumo")
        .eq("contexto", "camara_contrato")
        .eq("chave", chave)
        .eq("ano", cacheAno)
        .maybeSingle();

      if (cached?.resumo) {
        return new Response(JSON.stringify({ resumo: cached.resumo, cached: true }), { headers: json });
      }
    }

    const metadados = `Número: ${contrato.numero || "não informado"}
Credor/Empresa: ${contrato.credor || "não informado"}
Objeto: ${contrato.objeto || "não informado"}
Valor: ${valor}
Status: ${contrato.status || "não informado"}
Vigência: ${contrato.vigencia_inicio || "?"} a ${contrato.vigencia_fim || "?"}`;

    const promptPdf = `Você é um assistente de transparência pública municipal de Piracanjuba, GO.
Leia o contrato da Câmara Municipal em anexo (PDF, pode ser escaneado) e gere um resumo claro para o cidadão, explicando NA PRÁTICA:
1. A finalidade (o que foi contratado), citando nomes, valores, datas e condições do documento
2. A empresa contratada
3. Valor e período de vigência
4. Impacto/benefício para a população
Linguagem acessível, sem juridiquês, texto corrido sem markdown, no máximo 5 frases. Não invente.
Metadados do registro:
${metadados}`;

    const promptTexto = `Você é um assistente de transparência pública municipal de Piracanjuba, Goiás.
Analise o contrato da Câmara Municipal abaixo e gere um resumo claro para o cidadão, explicando a finalidade, a empresa contratada, o valor/vigência e o impacto para a população.

Dados do contrato:
${metadados}

Responda em português, objetivo, máximo 4 frases, sem markdown. Não invente dados.`;

    // 1) Caminho rico: le o PDF do contrato. 2) senao, metadados. Claude primeiro, OpenRouter de reserva.
    const _g = await aiGuard(supabase, req, "summarize-camara-contrato");
    if (!_g.allowed) return guardBlockedResponse(_g);

    let resumo = "";
    let erro = 0;
    const documento = (hasClaude() || OPENROUTER_API_KEY) && contrato.documento_url ? await baixarPdfOficial(contrato.documento_url) : null;

    if (documento) {
      resumo = (await claudeText({
        fn: "summarize-camara-contrato", prompt: promptPdf, pdfBase64: documento.base64, paginas: documento.paginas,
      })) ?? "";
    }

    if (!resumo && OPENROUTER_API_KEY && documento) {
      const r = await chamarOpenRouter([
        { type: "text", text: promptPdf },
        { type: "file", file: { filename: "contrato.pdf", file_data: "data:application/pdf;base64," + documento.base64 } },
      ], documento.paginas);
      if ("resumo" in r) resumo = r.resumo;
      else if (r.erro === 429 || r.erro === 402) erro = r.erro;
    }

    // O PDF existe e não foi lido: o resumo vale só no dia, e amanhã a leitura é tentada de novo.
    const semDocumento = Boolean(contrato.documento_url) && !resumo;
    if (!resumo && !erro) resumo = (await claudeText({ fn: "summarize-camara-contrato", prompt: promptTexto, timeoutMs: 20_000 })) ?? "";

    if (!resumo && !erro) {
      const r = OPENROUTER_API_KEY
        ? await chamarOpenRouter(promptTexto)
        : GEMINI_API_KEY
        ? await resumirGeminiTexto(promptTexto)
        : { erro: 503 };
      if ("resumo" in r) resumo = r.resumo;
      else erro = r.erro;
    }

    if (!resumo) {
      const status = erro === 402 || erro === 429 ? erro : 503;
      const msg = status === 402
        ? "O limite de resumos por IA foi atingido. Tente mais tarde ou consulte a fonte oficial."
        : status === 429
        ? "Limite de requisições excedido. Tente novamente em instantes."
        : "O serviço de IA está indisponível no momento. Tente novamente em instantes.";
      return new Response(JSON.stringify({ error: msg }), { status, headers: json });
    }

    await supabase.from("resumos_ia_cache").upsert(
      { contexto: "camara_contrato", chave: semDocumento ? chaveDoDia : cacheChave, ano: cacheAno, resumo },
      { onConflict: "contexto,chave,ano" }
    );

    return new Response(JSON.stringify({ resumo, cached: false }), { headers: json });
  } catch (e) {
    console.error("summarize-camara-contrato error:", e);
    return new Response(JSON.stringify({ error: "Erro inesperado ao gerar resumo. Tente novamente." }), {
      status: 500, headers: json,
    });
  }
});
