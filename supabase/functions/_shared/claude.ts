// Cliente da Claude (Anthropic), provedor principal da IA do portal desde 2026-12-12 por
// decisão do operador (Claude Sonnet 5.6 desde 2026-12-22, antes o 5.5). Qualquer falha devolve null, e quem chamou segue
// pela reserva que já existia (OpenRouter, depois Gemini). Apagar o segredo
// ANTHROPIC_API_KEY_VIAGGI devolve tudo à reserva, sem novo deploy.
import Anthropic from "npm:@anthropic-ai/sdk@1.17.0";
import { bytesUtf8, reservarGasto } from "./orcamento-ia.ts";

export const CLAUDE_MODEL = "claude-sonnet-5-6";
const KEY_NAME = "ANTHROPIC_API_KEY_VIAGGI";
// O raciocínio do modelo conta no teto de tokens: folga para ele não cortar a resposta.
const MAX_TOKENS = 8_000;
const STYLE = "Escreva em português do Brasil. Não use travessão (— ou –): use vírgula, dois-pontos ou parênteses.";

// Preço do Sonnet 5.6, igual ao do 5.5 (tabela da Anthropic, 2026-12-22): US$ 2 e US$ 10 por milhão de tokens.
const USD_ENTRADA = 2 / 1e6;
const USD_SAIDA = 10 / 1e6;
/** O que a API acrescenta ao pedido: marcas de cada mensagem e a instrução do formato JSON. */
const FOLGA_ENTRADA = 1_000;
/** A contagem da API é uma estimativa e pode diferir um pouco do cobrado. */
const MARGEM_CONTAGEM = 1.05;
/** Resposta interrompida: raciocínio e texto já gerados que ainda não tinham chegado. */
const FOLGA_SAIDA = 2_000;
/** Nenhum pedido legítimo chega perto: o maior é o contexto do chatbot, com cerca de 40 mil. */
const MAX_BYTES = 200_000;

/** Teto de tokens do texto do pedido inteiro (prompt, instruções, formato e rótulos), sem os PDFs. */
const bytesDoTexto = (corpo: unknown) =>
  bytesUtf8(JSON.stringify(corpo, (chave, valor) => (chave === "data" && typeof valor === "string" ? "" : valor)));

const gastoMaximo = (tokensEntrada: number) => tokensEntrada * USD_ENTRADA + MAX_TOKENS * USD_SAIDA;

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
  /** Páginas do PDF. Não entram na reserva: uma página cheia de texto passa de qualquer estimativa. */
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
  const { fn, prompt, pdfBase64, rotina, schema, effort = "low", exemplos = [], timeoutMs = 30_000, fetchImpl = fetch } = options;
  const corpo = {
    model: CLAUDE_MODEL,
    system: STYLE,
    messages: [{
      role: "user" as const,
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
  };
  let tokens = bytesDoTexto(corpo);
  if (tokens > MAX_BYTES) {
    logBackup(fn, "texto acima do limite");
    return null;
  }
  const { messages } = createClient(fetchImpl);
  // Um prazo só para a contagem e a resposta.
  const signal = AbortSignal.timeout(timeoutMs);
  if (pdfBase64 || exemplos.length) {
    try {
      // Contagem gratuita da própria API, com o mesmo pedido. Sem ela não há teto, e a reserva responde.
      tokens = Math.ceil((await messages.countTokens(corpo, { signal })).input_tokens * MARGEM_CONTAGEM);
    } catch (error) {
      logBackup(fn, `contagem de tokens: ${failureReason(error, signal)}`);
      return null;
    }
  }
  const reserva = await reservarGasto({ provedor: "anthropic", fn, usd: gastoMaximo(tokens + FOLGA_ENTRADA), rotina, fetchImpl });
  if (!reserva) return null;
  if (signal.aborted) {
    await reserva.acertar(0);
    logBackup(fn, "prazo");
    return null;
  }
  try {
    const message = await messages.create({ ...corpo, max_tokens: MAX_TOKENS }, { signal });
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
  const conversation = messages.filter((message) => message.role !== "system") as Array<{ role: "user" | "assistant"; content: string }>;
  // A API exige que a conversa comece pelo usuário.
  while (conversation[0]?.role === "assistant") conversation.shift();
  const corpo = {
    model: CLAUDE_MODEL,
    system: [...messages.filter((message) => message.role === "system").map((message) => message.content), STYLE].join("\n\n"),
    messages: conversation,
    output_config: { effort: "low" as const },
  };
  const tokens = bytesDoTexto(corpo);
  if (tokens > MAX_BYTES) {
    logBackup("chatbot", "texto acima do limite");
    return null;
  }
  const reserva = await reservarGasto({ provedor: "anthropic", fn: "chatbot", usd: gastoMaximo(tokens + FOLGA_ENTRADA), fetchImpl });
  if (!reserva) return null;
  const abort = new AbortController();
  let timer = setTimeout(() => abort.abort(), firstTextMs);
  const encoder = new TextEncoder();
  const chunk = (text: string) => encoder.encode(`data: ${JSON.stringify({ choices: [{ index: 0, delta: { content: text } }] })}\n\n`);

  try {
    const stream = await createClient(fetchImpl).messages.create({ ...corpo, max_tokens: MAX_TOKENS, stream: true }, { signal: abort.signal });

    const events = stream[Symbol.asyncIterator]();
    let stopReason: string | null = null;
    let entrada = 0;
    let saida = 0;
    let emitidos = 0;
    // A contagem da saída só vem no fim. Interrompida antes, a resposta custou a entrada informada no
    // início mais o que já foi emitido, com os bytes como teto de tokens, e nunca mais que a reserva.
    const acertar = () =>
      reserva.acertar(saida ? gastoReal(entrada, saida) : Math.min(reserva.usd, gastoReal(entrada, emitidos + FOLGA_SAIDA)));
    const nextText = async (): Promise<string | null> => {
      for (;;) {
        const { done, value } = await events.next();
        if (done) return null;
        if (value.type === "message_start") entrada = value.message.usage.input_tokens;
        if (value.type === "message_delta") {
          stopReason = value.delta.stop_reason;
          saida = value.usage.output_tokens;
        }
        if (value.type !== "content_block_delta") continue;
        // A assinatura traz o raciocínio inteiro cifrado: o tamanho dela mede o que ele custou.
        if (value.delta.type === "signature_delta") emitidos += value.delta.signature.length;
        if (value.delta.type === "text_delta" && value.delta.text) {
          emitidos += bytesUtf8(value.delta.text);
          return value.delta.text;
        }
      }
    };

    const first = await nextText();
    clearTimeout(timer);
    if (first === null) {
      // Sem palavra nem contagem, não se sabe quanto o modelo raciocinou: a reserva fica inteira.
      if (saida) await acertar();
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
          await acertar();
          controller.error(error);
        }
      },
      cancel() {
        clearTimeout(timer);
        abort.abort();
        return acertar();
      },
    });
  } catch (error) {
    clearTimeout(timer);
    if (error instanceof Anthropic.APIError && error.status) await reserva.acertar(0);
    logBackup("chatbot", failureReason(error, abort.signal));
    return null;
  }
}
