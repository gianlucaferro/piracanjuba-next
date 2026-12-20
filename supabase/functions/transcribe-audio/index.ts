import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  corsHeaders,
  geminiTranscribeAudio,
  geminiErrorToResponse,
  jsonError,
  jsonOk,
  MODELS,
} from "../_shared/ai.ts";
import { AdminBodyTooLargeError, readLimitedBody } from "../_shared/admin-session-auth.ts";
import { aiGuard, guardBlockedResponse } from "../_shared/ratelimit.ts";

// A gravação do formulário é uma fala curta: um minuto fica perto de 1 MB.
const MAX_CORPO = 4 * 1024 * 1024;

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

    const mimeType = audioFile.type || "audio/webm";
    if (!mimeType.startsWith("audio/")) {
      return jsonError("Envie um arquivo de áudio.", 415);
    }
    const buffer = new Uint8Array(await audioFile.arrayBuffer());

    const text = await geminiTranscribeAudio({
      audio: buffer,
      mimeType,
      model: MODELS.flash,
    });

    if (!text) {
      return jsonOk({ error: "Não foi possível identificar a fala. Tente novamente." });
    }

    return jsonOk({ text });
  } catch (err) {
    if (err instanceof AdminBodyTooLargeError) return jsonError("Áudio muito longo. Grave um trecho menor.", 413);
    console.error("transcribe-audio error:", err);
    return geminiErrorToResponse(err);
  }
});
