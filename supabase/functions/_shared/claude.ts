// Cliente da Claude (Anthropic), provedor principal da IA do portal desde 2026-12-12 por
// decisão do operador (Claude Sonnet 5.5). Qualquer falha devolve null, e quem chamou segue
// pela reserva que já existia (OpenRouter, depois Gemini). Apagar o segredo
// ANTHROPIC_API_KEY_VIAGGI devolve tudo à reserva, sem novo deploy.
import Anthropic from "npm:@anthropic-ai/sdk@1.17.0";
import { reservarGasto } from "./orcamento-ia.ts";

export const CLAUDE_MODEL = "claude-sonnet-5-5";
const KEY_NAME = "ANTHROPIC_API_KEY_VIAGGI";
// O raciocínio do modelo conta no teto de tokens: folga para ele não cortar a resposta.
const MAX_TOKENS = 8_000;
const STYLE = "Escreva em português do Brasil. Não use travessão (— ou –): use vírgula, dois-pontos ou parênteses.";

// Preço do Sonnet 5.5 conferido no Console em 2026-12-19: US$ 2 e US$ 10 por milhão de tokens.
const USD_ENTRADA = 2 / 1e6;
const USD_SAIDA = 10 / 1e6;
// Estimativas por cima, só para a reserva: o gasto real vem no `usage` da resposta.
const TOKENS_POR_PAGINA = 3_500;
const CHARS_POR_TOKEN = 2.5;
const BASE64_POR_PAGINA = 66_000; // ~50 mil bytes
/** Nenhum pedido legítimo chega perto: o maior é o contexto do chatbot, com cerca de 40 mil. */
const MAX_CHARS = 200_000;

const paginasDoBase64 = (base64: string) => Math.ceil(base64.length / BASE64_POR_PAGINA);

const estimativa = (chars: number, paginas: number) =>
  (chars / CHARS_POR_TOKEN + paginas * TOKENS_POR_PAGINA) * USD_ENTRADA + MAX_TOKENS * USD_SAIDA;

const gastoReal = (entrada: number, saida: number) => entrada * USD_ENTRADA + saida * USD_SAIDA;

export function hasClaude(): boolean {
  return !!Deno.env.get(KEY_NAME);
}

function createClient(fetchImpl: typeof fetch) {
  return new Anthropic({ apiKey: Deno.env.get(KEY_NAME), maxRetries: 0, fetch: fetchImpl });
}

/** Só o motivo vai ao log, nunca o conteúdo do pedido ou da resposta. */
function logBackup(fn: string, reason: string) {
  console.warn(`${fn}: Claude indisponível (${reason}), usando a reserva`);
}

function failureReason(error: unknown, signal: AbortSignal): string {
  if (signal.aborted) return "prazo";
  if (error instanceof Anthropic.APIError && error.status) return `HTTP ${error.status}`;
  return "rede";
}

interface ClaudeTextOptions {
  /** Nome da função, para o log. */
  fn: string;
  prompt: string;
  pdfBase64?: string | null;
  /** Páginas do PDF, quando já contadas. Sem isso, a reserva de gasto estima pelo tamanho. */
  paginas?: number;
  /** Coleta autenticada (cron): gasta do teto da rotina, não do público. */
  rotina?: boolean;
  /** JSON Schema da resposta. Todo objeto precisa de `required` e `additionalProperties: false`. */
  schema?: Record<string, unknown>;
  effort?: "low" | "medium";
  /** PDFs já conferidos, com a resposta certa, mostrados antes do pedido. */
  exemplos?: Array<{ pdfBase64: string; resposta: string }>;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

const pdf = (data: string) => ({
  type: "document" as const,
  source: { type: "base64" as const, media_type: "application/pdf" as const, data },
});

/** Texto da resposta (JSON quando há `schema`), ou null para seguir pela reserva. */
export async function claudeText(options: ClaudeTextOptions): Promise<string | null> {
  if (!hasClaude()) return null;
  const { fn, prompt, pdfBase64, paginas, rotina, schema, effort = "low", exemplos = [], timeoutMs = 30_000, fetchImpl = fetch } = options;
  const chars = prompt.length + exemplos.reduce((total, exemplo) => total + exemplo.resposta.length, 0);
  if (chars > MAX_CHARS) {
    logBackup(fn, "texto acima do limite");
    return null;
  }
  const totalPaginas = (pdfBase64 ? paginas ?? paginasDoBase64(pdfBase64) : 0) +
    exemplos.reduce((total, exemplo) => total + paginasDoBase64(exemplo.pdfBase64), 0);
  const reserva = await reservarGasto({ provedor: "anthropic", fn, usd: estimativa(chars, totalPaginas), rotina, fetchImpl });
  if (!reserva) return null;
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    const message = await createClient(fetchImpl).messages.create({
      model: CLAUDE_MODEL,
      max_tokens: MAX_TOKENS,
      system: STYLE,
      messages: [{
        role: "user",
        content: [
          ...exemplos.flatMap((exemplo, i) => [
            pdf(exemplo.pdfBase64),
            { type: "text" as const, text: `Exemplo ${i + 1}: documento já conferido a olho. Resposta certa:\n${exemplo.resposta}` },
          ]),
          ...(exemplos.length ? [{ type: "text" as const, text: "Agora o documento a ler:" }] : []),
          ...(pdfBase64 ? [pdf(pdfBase64)] : []),
          { type: "text" as const, text: prompt },
        ],
      }],
      output_config: { effort, ...(schema ? { format: { type: "json_schema" as const, schema } } : {}) },
    }, { signal });
    await reserva.acertar(gastoReal(message.usage.input_tokens, message.usage.output_tokens));
    const text = message.content.map((block) => (block.type === "text" ? block.text : "")).join("").trim();
    // Recusa e resposta cortada chegam com HTTP 200: só "end_turn" vale.
    if (message.stop_reason === "end_turn" && text) return text;
    logBackup(fn, message.stop_reason ?? "resposta vazia");
  } catch (error) {
    // Erro HTTP não é cobrado. Prazo e queda de rede podem ter sido: a reserva fica.
    if (error instanceof Anthropic.APIError && error.status) await reserva.acertar(0);
    logBackup(fn, failureReason(error, signal));
  }
  return null;
}

interface ClaudeChatOptions {
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  fetchImpl?: typeof fetch;
  /** Prazo até a primeira palavra; depois dela a resposta inteira tem `totalMs`. */
  firstTextMs?: number;
  totalMs?: number;
}

/**
 * Resposta do chat em SSE no formato que a página já lê (chunks `choices[0].delta.content` e
 * `[DONE]`). Só devolve o stream depois da primeira palavra: antes disso, qualquer falha ainda
 * pode ir para a reserva sem o leitor perceber.
 */
export async function claudeChatStream(options: ClaudeChatOptions): Promise<ReadableStream<Uint8Array> | null> {
  if (!hasClaude()) return null;
  const { messages, fetchImpl = fetch, firstTextMs = 20_000, totalMs = 60_000 } = options;
  const chars = messages.reduce((total, message) => total + message.content.length, 0);
  if (chars > MAX_CHARS) {
    logBackup("chatbot", "texto acima do limite");
    return null;
  }
  const reserva = await reservarGasto({ provedor: "anthropic", fn: "chatbot", usd: estimativa(chars, 0), fetchImpl });
  if (!reserva) return null;
  const abort = new AbortController();
  let timer = setTimeout(() => abort.abort(), firstTextMs);
  const encoder = new TextEncoder();
  const chunk = (text: string) => encoder.encode(`data: ${JSON.stringify({ choices: [{ index: 0, delta: { content: text } }] })}\n\n`);

  try {
    const conversation = messages.filter((message) => message.role !== "system") as Array<{ role: "user" | "assistant"; content: string }>;
    // A API exige que a conversa comece pelo usuário.
    while (conversation[0]?.role === "assistant") conversation.shift();
    const stream = await createClient(fetchImpl).messages.create({
      model: CLAUDE_MODEL,
      max_tokens: MAX_TOKENS,
      system: [...messages.filter((message) => message.role === "system").map((message) => message.content), STYLE].join("\n\n"),
      messages: conversation,
      output_config: { effort: "low" },
      stream: true,
    }, { signal: abort.signal });

    const events = stream[Symbol.asyncIterator]();
    let stopReason: string | null = null;
    let entrada = 0;
    let saida = 0;
    // Só acerta com a contagem final; stream interrompido fica com a reserva, que é maior.
    const acertar = () => (saida ? reserva.acertar(gastoReal(entrada, saida)) : Promise.resolve());
    const nextText = async (): Promise<string | null> => {
      for (;;) {
        const { done, value } = await events.next();
        if (done) return null;
        if (value.type === "message_start") entrada = value.message.usage.input_tokens;
        if (value.type === "message_delta") {
          stopReason = value.delta.stop_reason;
          saida = value.usage.output_tokens;
        }
        if (value.type === "content_block_delta" && value.delta.type === "text_delta" && value.delta.text) return value.delta.text;
      }
    };

    const first = await nextText();
    clearTimeout(timer);
    if (first === null) {
      await acertar();
      logBackup("chatbot", stopReason ?? "resposta vazia");
      return null;
    }
    timer = setTimeout(() => abort.abort(), totalMs);

    return new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(chunk(first));
      },
      async pull(controller) {
        try {
          const text = await nextText();
          if (text !== null) return controller.enqueue(chunk(text));
          clearTimeout(timer);
          await acertar();
          // Interrompida no meio (recusa ou conexão encerrada): a página precisa saber que falhou.
          if (stopReason !== "end_turn" && stopReason !== "max_tokens") {
            return controller.error(new Error("Resposta da IA interrompida"));
          }
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        } catch (error) {
          clearTimeout(timer);
          controller.error(error);
        }
      },
      cancel() {
        clearTimeout(timer);
        abort.abort();
      },
    });
  } catch (error) {
    clearTimeout(timer);
    if (error instanceof Anthropic.APIError && error.status) await reserva.acertar(0);
    logBackup("chatbot", failureReason(error, abort.signal));
    return null;
  }
}
