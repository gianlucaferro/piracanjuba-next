import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { encodeBase64 } from "https://deno.land/std@0.224.0/encoding/base64.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  corsHeaders,
  GeminiAuthError,
  geminiErrorToResponse,
  GeminiUpstreamError,
  jsonError,
  jsonOk,
} from "../_shared/ai.ts";
import { AdminBodyTooLargeError, readLimitedBody } from "../_shared/admin-session-auth.ts";
import { fetchGemini } from "../_shared/orcamento-ia.ts";
import { aiGuard, guardBlockedResponse } from "../_shared/ratelimit.ts";

// Os dois gravadores de Classificados enviam só WebM/Opus, a 32 kbit/s e até 4 minutos (0,96 MB). Aba
// aberta antes desse limite grava a 128 kbit/s: 4 MiB são pouco mais de 4 minutos.
const FORMATO = "audio/webm";
const MAX_CORPO = 4 * 1024 * 1024;
const MUITO_LONGO = "Áudio muito longo. Grave um trecho menor.";
const PROMPT = "Transcreva o áudio em português brasileiro de forma fiel. Responda apenas com a transcrição, sem comentários.";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Limite por IP antes de ler o corpo (função pública que chama IA de transcrição).
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const guard = await aiGuard(sb, req, "transcribe-audio");
    if (!guard.allowed) return guardBlockedResponse(guard);

    const corpo = await readLimitedBody(req, MAX_CORPO);
    const formData = await new Response(corpo, { headers: { "Content-Type": req.headers.get("content-type") ?? "" } }).formData();
    const audioFile = formData.get("file");

    if (!audioFile || !(audioFile instanceof File)) {
      return jsonError("Arquivo de áudio não encontrado.", 400);
    }

    if (audioFile.type.split(";")[0] !== FORMATO) {
      return jsonError("Envie um arquivo de áudio.", 415);
    }

    if (!Deno.env.get("GEMINI_API_KEY")) throw new GeminiAuthError();
    // O gasto vem da duração, que o tamanho não diz: fetchGemini conta o áudio antes de reservar.
    const resposta = await fetchGemini("transcribe-audio", "gemini-2.5-flash", {
      contents: [{ parts: [{ text: PROMPT }, { inline_data: { mime_type: FORMATO, data: encodeBase64(await audioFile.arrayBuffer()) } }] }],
      generationConfig: { maxOutputTokens: 2_000 },
    }, { formato: "nativo", timeoutMs: 45_000 });
    if (resposta.status === 402) {
      return jsonError("O limite de transcrições por IA foi atingido. Digite o texto ou tente mais tarde.", 402);
    }
    if (resposta.status === 413) return jsonError(MUITO_LONGO, 413);
    if (!resposta.ok) throw new GeminiUpstreamError(resposta.status, await resposta.text());

    const candidato = (await resposta.json()).candidates?.[0];
    if (candidato?.finishReason === "MAX_TOKENS") return jsonError(MUITO_LONGO, 413);
    const partes: Array<{ text?: string }> = candidato?.content?.parts ?? [];
    const text = partes.map((parte) => parte.text ?? "").join("").trim();
    if (!text) {
      return jsonOk({ error: "Não foi possível identificar a fala. Tente novamente." });
    }

    return jsonOk({ text });
  } catch (err) {
    if (err instanceof AdminBodyTooLargeError) return jsonError(MUITO_LONGO, 413);
    console.error("transcribe-audio error:", err);
    return geminiErrorToResponse(err);
  }
});
