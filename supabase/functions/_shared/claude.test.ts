/// <reference lib="deno.ns" />
import { assert, assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { CLAUDE_MODEL, claudeChatStream, claudeText } from "./claude.ts";

const KEY = "ANTHROPIC_API_KEY_VIAGGI";

type Call = { url: string; body: Record<string, unknown> };

type Responder = (signal?: AbortSignal) => Response | Promise<Response>;

/** `calls` são os pedidos à Claude; `contagens`, as contagens de tokens; `gasto`, os pedidos ao teto no banco. */
function fakeFetch(respond: Responder, permitido = true, contar: Responder = () => Response.json({ input_tokens: 1_000 })) {
  const calls: Call[] = [];
  const contagens: Call[] = [];
  const gasto: Call[] = [];
  const impl = (async (input: string | URL | Request, init?: RequestInit) => {
    const call = { url: String(input), body: JSON.parse(String(init?.body)) };
    if (call.url.includes("/rest/v1/rpc/")) {
      // O registro só conta depois de uma espera: quem não aguarda o acerto aparece no teste.
      await new Promise((resolve) => setTimeout(resolve, 1));
      gasto.push(call);
      return Response.json({ permitido, id: "reserva-1", dia: "2026-12-19", alertar: false });
    }
    if (call.url.endsWith("/count_tokens")) {
      contagens.push(call);
      return await contar(init?.signal ?? undefined);
    }
    calls.push(call);
    return await respond(init?.signal ?? undefined);
  }) as typeof fetch;
  return { calls, contagens, gasto, impl };
}

/** Nunca responde: só falha quando o prazo aborta o pedido. */
const semResposta: Responder = (signal) =>
  new Promise((_, reject) => signal?.addEventListener("abort", () => reject(new DOMException("abortado", "AbortError"))));
const bytes = (texto: unknown) => new TextEncoder().encode(String(texto)).length;

/** A CI roda sem permissão de ambiente: as variáveis são simuladas, nunca lidas de verdade. */
async function withEnv<T>(vars: Record<string, string>, run: () => Promise<T>): Promise<T> {
  const original = Object.getOwnPropertyDescriptor(Deno, "env")!;
  Object.defineProperty(Deno, "env", { configurable: true, value: { get: (name: string) => vars[name] } });
  try {
    return await run();
  } finally {
    Object.defineProperty(Deno, "env", original);
  }
}
const withKey = <T>(run: () => Promise<T>) => withEnv({ [KEY]: "sk-ant-teste" }, run);

const message = (text: string, stop_reason = "end_turn") =>
  Response.json({
    id: "msg_1", type: "message", role: "assistant", model: CLAUDE_MODEL, stop_reason,
    content: [{ type: "thinking", thinking: "", signature: "x" }, { type: "text", text }],
    usage: { input_tokens: 10, output_tokens: 5 },
  });

const sse = (...events: Array<Record<string, unknown>>) =>
  new Response(events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join(""), {
    headers: { "content-type": "text/event-stream" },
  });
const start = { type: "message_start", message: { id: "m", type: "message", role: "assistant", model: CLAUDE_MODEL, content: [], stop_reason: null, usage: { input_tokens: 1, output_tokens: 0 } } };
const word = (text: string) => ({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text } });
const stop = (stop_reason: string) => ({ type: "message_delta", delta: { stop_reason }, usage: { output_tokens: 2 } });

Deno.test("sem o segredo, nada é chamado e a reserva segue", () =>
  withEnv({}, async () => {
    const { calls, impl } = fakeFetch(() => message("x"));
    assertEquals(await claudeText({ fn: "teste", prompt: "oi", fetchImpl: impl }), null);
    assertEquals(await claudeChatStream({ messages: [{ role: "user", content: "oi" }], fetchImpl: impl }), null);
    assertEquals(calls.length, 0);
  }));

Deno.test("texto: manda o PDF e o formato, sem parâmetros que o modelo recusa", () =>
  withKey(async () => {
    const { calls, impl } = fakeFetch(() => message(" Resumo pronto. "));
    const schema = { type: "object", additionalProperties: false, required: [], properties: {} };
    assertEquals(await claudeText({ fn: "teste", prompt: "Resuma", pdfBase64: "JVBERg==", schema, fetchImpl: impl }), "Resumo pronto.");
    const { url, body } = calls[0];
    assertEquals(url, "https://api.anthropic.com/v1/messages");
    assertEquals(body.model, "claude-sonnet-5-5");
    assertEquals(body.output_config, { effort: "low", format: { type: "json_schema", schema } });
    const [{ content }] = body.messages as Array<{ content: Array<{ type: string }> }>;
    assertEquals(content.map((block) => block.type), ["document", "text"]);
    for (const key of ["temperature", "top_p", "thinking", "tool_choice"]) assert(!(key in body), key);
  }));

Deno.test("texto: exemplos conferidos vão antes do documento a ler", () =>
  withKey(async () => {
    const { calls, impl } = fakeFetch(() => message("{}"));
    const exemplos = [{ pdfBase64: "QQ==", resposta: "{\"a\":1}" }, { pdfBase64: "Qg==", resposta: "{\"b\":2}" }];
    await claudeText({ fn: "teste", prompt: "Leia", pdfBase64: "Qw==", exemplos, fetchImpl: impl });
    const [{ content }] = calls[0].body.messages as Array<{ content: Array<{ type: string; text?: string; source?: { data: string } }> }>;
    assertEquals(content.map((block) => block.source?.data ?? block.type), ["QQ==", "text", "Qg==", "text", "text", "Qw==", "text"]);
    assert(content[1].text?.includes("{\"a\":1}"));
    assertEquals(content.at(-1)?.text, "Leia");
  }));

for (
  const [name, respond] of [
    ["crédito esgotado", () => Response.json({ type: "error", error: { type: "invalid_request_error", message: "x" } }, { status: 400 })],
    ["sobrecarga", () => Response.json({ type: "error", error: { type: "overloaded_error", message: "x" } }, { status: 529 })],
    ["recusa", () => message("parcial", "refusal")],
    ["resposta cortada", () => message("parcial", "max_tokens")],
    ["resposta vazia", () => message("")],
    ["queda de rede", () => Promise.reject(new TypeError("rede"))],
  ] as Array<[string, () => Response | Promise<Response>]>
) {
  Deno.test(`texto: ${name} devolve null, com uma só tentativa`, () =>
    withKey(async () => {
      const { calls, impl } = fakeFetch(respond);
      assertEquals(await claudeText({ fn: "teste", prompt: "oi", fetchImpl: impl }), null);
      assertEquals(calls.length, 1);
    }));
}

Deno.test("gasto: sem reserva no teto, a Claude não é chamada", () =>
  withKey(async () => {
    const { calls, gasto, impl } = fakeFetch(() => message("x"), false);
    assertEquals(await claudeText({ fn: "teste", prompt: "oi", fetchImpl: impl }), null);
    assertEquals(await claudeChatStream({ messages: question, fetchImpl: impl }), null);
    assertEquals([calls.length, gasto.length], [0, 2]);
  }));

Deno.test("gasto: texto acima do limite não reserva nem chama", () =>
  withKey(async () => {
    const { calls, gasto, impl } = fakeFetch(() => message("x"));
    const grande = "a".repeat(200_001);
    assertEquals(await claudeText({ fn: "teste", prompt: grande, fetchImpl: impl }), null);
    assertEquals(await claudeChatStream({ messages: [{ role: "system", content: grande }, { role: "user", content: "oi" }], fetchImpl: impl }), null);
    assertEquals([calls.length, gasto.length], [0, 0]);
  }));

Deno.test("gasto: a reserva cobre a resposta inteira e o acerto usa os tokens reais", () =>
  withKey(async () => {
    const { gasto, impl } = fakeFetch(() => message("ok"));
    await claudeText({ fn: "resumo", prompt: "oi", fetchImpl: impl });
    const [reserva, acerto] = gasto.map((call) => call.body);
    assertEquals([reserva.p_escopo, reserva.p_funcao], ["anthropic:publico", "resumo"]);
    assert(Number(reserva.p_usd) >= 8_000 * 10 / 1e6);
    assertEquals(acerto.p_id, "reserva-1");
    assertEquals(Number(acerto.p_real).toFixed(8), (10 * 2 / 1e6 + 5 * 10 / 1e6).toFixed(8));
  }));

Deno.test("gasto: a reserva conta em bytes tudo o que vai ao modelo, inclusive formato e instruções", () =>
  withKey(async () => {
    const { calls, contagens, gasto, impl } = fakeFetch(() => message("ok"));
    const schema = { type: "object", additionalProperties: false, required: [], properties: {}, description: "ç".repeat(20_000) };
    await claudeText({ fn: "t", prompt: "ã".repeat(50_000), schema, fetchImpl: impl });
    const { system, messages } = calls[0].body as { system: string; messages: Array<{ content: Array<{ text: string }> }> };
    const enviados = bytes(system) + bytes(messages[0].content[0].text) + bytes(JSON.stringify(schema));
    assert(enviados > 140_000);
    assert(Number(gasto[0].body.p_usd) > enviados * 2 / 1e6 + 8_000 * 10 / 1e6);
    assertEquals(contagens.length, 0);
  }));

Deno.test("gasto: com PDF, reserva pela contagem de tokens da própria API, feita com o mesmo pedido", () =>
  withKey(async () => {
    // Página com muito texto: 90 mil tokens num PDF de uma página só.
    const { calls, contagens, gasto, impl } = fakeFetch(() => message("ok"), true, () => Response.json({ input_tokens: 90_000 }));
    await claudeText({ fn: "t", prompt: "oi", pdfBase64: "QQ==", paginas: 1, fetchImpl: impl });
    await claudeText({ fn: "t", prompt: "oi", exemplos: [{ pdfBase64: "QQ==", resposta: "{}" }], fetchImpl: impl });
    assertEquals(contagens.length, 2);
    const { max_tokens, ...pedido } = calls[0].body;
    assertEquals(max_tokens, 8_000);
    assertEquals(contagens[0].body, pedido);
    for (const reserva of gasto.filter((call) => call.url.endsWith("reservar"))) {
      assert(Number(reserva.body.p_usd) > 90_000 * 2 / 1e6 + 8_000 * 10 / 1e6);
    }
  }));

for (
  const [name, contar] of [
    ["recusada", () => Response.json({ type: "error", error: { type: "rate_limit_error", message: "x" } }, { status: 429 })],
    ["sem rede", () => Promise.reject(new TypeError("rede"))],
    ["fora do prazo", semResposta],
  ] as Array<[string, Responder]>
) {
  Deno.test(`gasto: contagem ${name} não reserva nem chama a Claude`, () =>
    withKey(async () => {
      const { calls, gasto, impl } = fakeFetch(() => message("ok"), true, contar);
      assertEquals(await claudeText({ fn: "t", prompt: "oi", pdfBase64: "QQ==", timeoutMs: 20, fetchImpl: impl }), null);
      assertEquals([calls.length, gasto.length], [0, 0]);
    }));
}

Deno.test("gasto: o prazo vale para a contagem e a resposta somadas", () =>
  withKey(async () => {
    const demora = (ms: number, resposta: () => Response): Responder => () => new Promise((resolve) => setTimeout(() => resolve(resposta()), ms));
    const contar = demora(600, () => Response.json({ input_tokens: 10 }));
    const { calls, impl } = fakeFetch(semResposta, true, contar);
    const inicio = performance.now();
    assertEquals(await claudeText({ fn: "t", prompt: "oi", pdfBase64: "QQ==", timeoutMs: 700, fetchImpl: impl }), null);
    assertEquals(calls.length, 1);
    assert(performance.now() - inicio < 1_200);
    // Prazo já vencido ao fim da contagem: nada foi pedido à Claude, e a reserva volta inteira.
    const vencido = fakeFetch(() => message("ok"), true, demora(30, () => Response.json({ input_tokens: 10 })));
    assertEquals(await claudeText({ fn: "t", prompt: "oi", pdfBase64: "QQ==", timeoutMs: 10, fetchImpl: vencido.impl }), null);
    assertEquals(vencido.calls.length, 0);
    assertEquals(vencido.gasto.slice(1).map((call) => call.body.p_real), [0]);
  }));

Deno.test("gasto: rotina usa o próprio teto", () =>
  withKey(async () => {
    const { gasto, impl } = fakeFetch(() => message("ok"));
    await claudeText({ fn: "sync", prompt: "oi", rotina: true, fetchImpl: impl });
    assertEquals(gasto[0].body.p_escopo, "anthropic:rotina");
  }));

Deno.test("gasto: erro HTTP devolve a reserva; prazo estourado mantém, porque pode ter sido cobrado", () =>
  withKey(async () => {
    const erro = fakeFetch(() => Response.json({ type: "error", error: { type: "overloaded_error", message: "x" } }, { status: 529 }));
    await claudeText({ fn: "t", prompt: "oi", fetchImpl: erro.impl });
    assertEquals(erro.gasto[1].body.p_real, 0);
    const prazo = fakeFetch(semResposta);
    await claudeText({ fn: "t", prompt: "oi", timeoutMs: 20, fetchImpl: prazo.impl });
    assertEquals(prazo.gasto.length, 1);
  }));

const question = [
  { role: "system" as const, content: "Regras" },
  { role: "assistant" as const, content: "resposta antiga" },
  { role: "user" as const, content: "pergunta" },
];

Deno.test("chat: traduz o stream para o formato que a página lê", () =>
  withKey(async () => {
    const { calls, impl } = fakeFetch(() => sse(start, word("Olá"), word(", mundo"), stop("end_turn"), { type: "message_stop" }));
    const stream = await claudeChatStream({ messages: question, fetchImpl: impl });
    const text = await new Response(stream).text();
    const data = text.trim().split("\n\n").map((line) => line.replace("data: ", ""));
    assertEquals(data.pop(), "[DONE]");
    assertEquals(data.map((line) => JSON.parse(line).choices[0].delta.content), ["Olá", ", mundo"]);
    assert(String(calls[0].body.system).startsWith("Regras"));
    assertEquals(calls[0].body.messages, [{ role: "user", content: "pergunta" }]);
  }));

Deno.test("chat: acerta o gasto com os tokens do fim do stream", () =>
  withKey(async () => {
    const { gasto, impl } = fakeFetch(() => sse(start, word("Olá"), stop("end_turn"), { type: "message_stop" }));
    await new Response(await claudeChatStream({ messages: question, fetchImpl: impl })).text();
    assertEquals(gasto.length, 2);
    assertEquals(gasto[0].body.p_funcao, "chatbot");
    assertEquals(Number(gasto[1].body.p_real).toFixed(8), (1 * 2 / 1e6 + 2 * 10 / 1e6).toFixed(8));
  }));

/** Envia os eventos e deixa a conexão aberta, ou a derruba com `queda`. */
const aberto = (queda: boolean, ...events: Array<Record<string, unknown>>): Responder => async (signal) => {
  const inicio = await sse(...events).arrayBuffer();
  return new Response(
    new ReadableStream({
      start(controle) {
        controle.enqueue(new Uint8Array(inicio));
        signal?.addEventListener("abort", () => controle.error(new DOMException("abortado", "AbortError")));
      },
      pull(controle) {
        if (queda) controle.error(new TypeError("rede"));
      },
    }, { highWaterMark: 1 }),
    { headers: { "content-type": "text/event-stream" } },
  );
};
const longa = { ...start, message: { ...start.message, usage: { input_tokens: 20_000, output_tokens: 1 } } };
const raciocinio = { type: "content_block_delta", index: 0, delta: { type: "signature_delta", signature: "x".repeat(900) } };
/** Reserva e acerto de um chat, e o mínimo que o leitor já custou: entrada real e tudo o que foi emitido. */
function conferirParcial(gasto: Call[], texto: string) {
  assertEquals(gasto.length, 2);
  const [reservado, real] = [Number(gasto[0].body.p_usd), Number(gasto[1].body.p_real)];
  assert(real >= 20_000 * 2 / 1e6 + (bytes(texto) + 900) * 10 / 1e6, String(real));
  assert(real < reservado, `${real} de ${reservado}`);
}
const perguntaLonga = [{ role: "user" as const, content: "a".repeat(40_000) }];

Deno.test("chat: cancelado no meio, acerta a entrada real mais o que já foi emitido, antes de terminar o cancelamento", () =>
  withKey(async () => {
    const { gasto, impl } = fakeFetch(aberto(false, longa, raciocinio, word("Olá")));
    const leitor = (await claudeChatStream({ messages: perguntaLonga, fetchImpl: impl }))!.getReader();
    await leitor.read();
    await leitor.cancel();
    conferirParcial(gasto, "Olá");
  }));

for (const [name, queda, totalMs] of [["queda de rede", true, 60_000], ["prazo total", false, 20]] as Array<[string, boolean, number]>) {
  Deno.test(`chat: ${name} no meio avisa a página e acerta o que já foi emitido`, () =>
    withKey(async () => {
      const { gasto, impl } = fakeFetch(aberto(queda, longa, raciocinio, word("Olá")));
      const stream = await claudeChatStream({ messages: perguntaLonga, fetchImpl: impl, totalMs });
      await assertRejects(() => new Response(stream).text());
      conferirParcial(gasto, "Olá");
    }));
}

Deno.test("chat: a estimativa de um cancelamento nunca passa da reserva", () =>
  withKey(async () => {
    const { gasto, impl } = fakeFetch(aberto(false, longa, word("a".repeat(50_000))));
    const stream = await claudeChatStream({ messages: perguntaLonga, fetchImpl: impl });
    await stream!.cancel();
    assertEquals(gasto[1].body.p_real, gasto[0].body.p_usd);
  }));

Deno.test("chat: recusa antes da primeira palavra devolve null para a reserva responder", () =>
  withKey(async () => {
    const { impl } = fakeFetch(() => sse(start, stop("refusal"), { type: "message_stop" }));
    assertEquals(await claudeChatStream({ messages: question, fetchImpl: impl }), null);
  }));

Deno.test("chat: interrompido no meio avisa a página com erro", () =>
  withKey(async () => {
    const { impl } = fakeFetch(() => sse(start, word("Olá"), stop("refusal"), { type: "message_stop" }));
    const stream = await claudeChatStream({ messages: question, fetchImpl: impl });
    await assertRejects(() => new Response(stream).text());
  }));

Deno.test("chat: primeira palavra fora do prazo devolve null", () =>
  withKey(async () => {
    // Sem palavra nenhuma, não se sabe quanto o modelo raciocinou: a reserva fica inteira.
    for (const responder of [semResposta, aberto(false, longa)]) {
      const { gasto, impl } = fakeFetch(responder);
      assertEquals(await claudeChatStream({ messages: question, fetchImpl: impl, firstTextMs: 20 }), null);
      assertEquals(gasto.length, 1);
    }
  }));
