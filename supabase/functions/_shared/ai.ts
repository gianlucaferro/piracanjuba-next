// Peças comuns das funções de IA: cabeçalhos, erros e o chat pelo OpenRouter. As chamadas pagas saem
// só de claude.ts e de orcamento-ia.ts, que reserva o gasto antes.

import { fetchOpenRouter } from "./orcamento-ia.ts";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

export type ChatRole = "system" | "user" | "assistant";
export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export class GeminiAuthError extends Error {
  constructor() {
    super("GEMINI_API_KEY não configurada");
    this.name = "GeminiAuthError";
  }
}

export class GeminiUpstreamError extends Error {
  status: number;
  bodyText: string;
  constructor(status: number, bodyText: string) {
    super(`Gemini upstream ${status}: ${bodyText.slice(0, 500)}`);
    this.name = "GeminiUpstreamError";
    this.status = status;
    this.bodyText = bodyText;
  }
}

// --- OpenRouter (reserva da Claude, que é o provedor principal desde 2026-12-12: claude.ts) ---
// O chatbot foi migrado do Gemini direto porque a key do Gemini é free-tier e satura (429).
// TRAVA DE CUSTO DA RESERVA: modelo único mais barato + provider.allow_fallbacks:false, para NUNCA
// escalar para um modelo/provider mais caro. Não aceita modelo por parâmetro de propósito.
export function hasOpenRouter(): boolean {
  return !!Deno.env.get("OPENROUTER_API_KEY");
}

interface OpenRouterOptions {
  /** Nome da função, para o teto e o registro de gasto. */
  fn: string;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
}

export async function openrouterChat({ fn, messages, temperature, maxTokens, stream }: OpenRouterOptions): Promise<Response> {
  if (!hasOpenRouter()) throw new GeminiAuthError();
  return await fetchOpenRouter(fn, {
    messages,
    ...(temperature !== undefined ? { temperature } : {}),
    ...(maxTokens !== undefined ? { max_tokens: maxTokens } : {}),
    ...(stream ? { stream: true } : {}),
  });
}

/**
 * Helper para resposta de erro padronizada nas Edge Functions.
 */
export function jsonError(message: string, status = 500): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function jsonOk(payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/**
 * Mapeia erros comuns do Gemini para HTTP do client (rate limit / créditos).
 */
export function geminiErrorToResponse(err: unknown): Response {
  if (err instanceof GeminiAuthError) {
    return jsonError("Serviço de IA não configurado.", 500);
  }
  if (err instanceof GeminiUpstreamError) {
    if (err.status === 429) return jsonError("Muitas requisições. Tente novamente em alguns segundos.", 429);
    if (err.status === 402 || err.status === 403) return jsonError("Limite de uso da IA excedido.", 402);
    if (err.status >= 500) return jsonError("Falha temporária no serviço de IA. Tente novamente.", 502);
    return jsonError(`Erro na IA (${err.status}).`, 502);
  }
  return jsonError("Erro interno na chamada de IA.", 500);
}
