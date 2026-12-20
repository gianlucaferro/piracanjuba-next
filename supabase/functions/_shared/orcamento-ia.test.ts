/// <reference lib="deno.ns" />
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { fetchGemini, fetchOpenRouter, reservarGasto } from "./orcamento-ia.ts";

type Chamada = { url: string; body: Record<string, unknown>; headers: Headers };

function rede(responder: (url: string, body: Record<string, unknown>) => Response | Promise<Response>) {
  const chamadas: Chamada[] = [];
  const impl = (async (url: string | URL | Request, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    chamadas.push({ url: String(url), body, headers: new Headers(init?.headers) });
    return await responder(String(url), body);
  }) as typeof fetch;
  return { chamadas, impl };
}

async function comAmbiente<T>(extra: Record<string, string>, run: () => Promise<T>): Promise<T> {
  const original = Object.getOwnPropertyDescriptor(Deno, "env")!;
  const vars: Record<string, string> = { SUPABASE_URL: "https://banco.teste", SUPABASE_SERVICE_ROLE_KEY: "chave-interna", ...extra };
  Object.defineProperty(Deno, "env", { configurable: true, value: { get: (nome: string) => vars[nome] } });
  try {
    return await run();
  } finally {
    Object.defineProperty(Deno, "env", original);
  }
}
const ID = "7b0c1f3e-0000-4000-8000-000000000001";
const permitido = () => Response.json({ permitido: true, id: ID, dia: "2026-12-19", alertar: false });

Deno.test("reserva: pede ao banco com a chave interna, o escopo público e o valor estimado", () =>
  comAmbiente({}, async () => {
    const { chamadas, impl } = rede(permitido);
    const reserva = await reservarGasto({ provedor: "anthropic", fn: "summarize-generic", usd: 0.1, fetchImpl: impl });
    assertEquals(reserva !== null, true);
    assertEquals(chamadas[0].url, "https://banco.teste/rest/v1/rpc/ai_gasto_reservar");
    assertEquals(chamadas[0].body, { p_escopo: "anthropic:publico", p_funcao: "summarize-generic", p_usd: 0.1 });
    assertEquals(chamadas[0].headers.get("apikey"), "chave-interna");
  }));

Deno.test("reserva: rotina gasta de um teto separado do público", () =>
  comAmbiente({}, async () => {
    const { chamadas, impl } = rede(permitido);
    await reservarGasto({ provedor: "openrouter", fn: "sync", usd: 0.01, rotina: true, fetchImpl: impl });
    assertEquals(chamadas[0].body.p_escopo, "openrouter:rotina");
  }));

Deno.test("reserva: arredonda para cima na precisão do banco, sem somar por erro de ponto flutuante", () =>
  comAmbiente({}, async () => {
    const { chamadas, impl } = rede(permitido);
    for (const usd of [0.0040004, 0.0800016, 0.07, 0.1]) {
      const reserva = (await reservarGasto({ provedor: "anthropic", fn: "x", usd, fetchImpl: impl }))!;
      assertEquals(reserva.usd, chamadas.at(-1)!.body.p_usd);
    }
    assertEquals(chamadas.map((c) => c.body.p_usd), [0.004001, 0.080002, 0.07, 0.1]);
  }));

for (
  const [nome, responder] of [
    ["teto atingido", () => Response.json({ permitido: false, motivo: "dia", alertar: false })],
    ["função ausente no banco", () => Response.json({ message: "x" }, { status: 404 })],
    ["banco fora do ar", () => Promise.reject(new TypeError("rede"))],
    ["resposta estranha", () => Response.json(null)],
  ] as Array<[string, () => Response | Promise<Response>]>
) {
  Deno.test(`reserva negada: ${nome}`, () =>
    comAmbiente({}, async () => {
      assertEquals(await reservarGasto({ provedor: "anthropic", fn: "x", usd: 0.1, fetchImpl: rede(responder).impl }), null);
    }));
}

Deno.test("acerto: aponta a reserva pelo id e registra o gasto real, uma vez só, e não derruba a resposta se falhar", () =>
  comAmbiente({}, async () => {
    const { chamadas, impl } = rede((url) => url.endsWith("reservar") ? permitido() : Promise.reject(new TypeError("rede")));
    const reserva = (await reservarGasto({ provedor: "anthropic", fn: "chatbot", usd: 0.1, fetchImpl: impl }))!;
    await reserva.acertar(0.004);
    await reserva.acertar(0.9);
    assertEquals(chamadas.length, 2);
    assertEquals(chamadas[1].url, "https://banco.teste/rest/v1/rpc/ai_gasto_acertar");
    assertEquals(chamadas[1].body, { p_id: ID, p_real: 0.004 });
  }));

Deno.test("acerto: recusa do banco vai para o log e a reserva continua valendo", () =>
  comAmbiente({}, async () => {
    const original = console.error;
    const erros: string[] = [];
    console.error = (...partes: unknown[]) => erros.push(partes.join(" "));
    try {
      const { impl } = rede((url) => url.endsWith("reservar") ? permitido() : new Response("", { status: 503 }));
      const reserva = (await reservarGasto({ provedor: "anthropic", fn: "chatbot", usd: 0.1, fetchImpl: impl }))!;
      await reserva.acertar(0.004);
    } finally {
      console.error = original;
    }
    assertEquals(erros, ["chatbot: gasto real de IA não foi registrado"]);
  }));

Deno.test("aviso: o banco pede uma vez e o operador recebe escopo e função, sem dado do pedido", () =>
  comAmbiente({ RESEND_API_KEY: "re", ADMIN_EMAIL: "dono@teste.br" }, async () => {
    const { chamadas, impl } = rede((url) =>
      url.includes("resend") ? Response.json({ id: "1" }) : Response.json({ permitido: false, motivo: "dia", limite: "dia", alertar: true, usd_dia: 2, teto_dia: 2 })
    );
    assertEquals(await reservarGasto({ provedor: "anthropic", fn: "chatbot", usd: 0.1, fetchImpl: impl }), null);
    assertEquals(chamadas.length, 2);
    assertEquals(chamadas[1].body.to, ["dono@teste.br"]);
    const texto = String(chamadas[1].body.text);
    assertEquals(["anthropic:publico", "chatbot", "US$ 2.00", "bloqueadas pelo teto do dia"].every((parte) => texto.includes(parte)), true);
  }));

Deno.test("aviso: no teto do mês, cita o mês e os valores dele, não os do dia", () =>
  comAmbiente({ RESEND_API_KEY: "re", ADMIN_EMAIL: "dono@teste.br" }, async () => {
    const saldo = { alertar: true, limite: "mes", usd_dia: 0, teto_dia: 2, usd_mes: 19.97, teto_mes: 20 };
    const textos: string[] = [];
    for (const estado of [{ permitido: false, motivo: "mes" }, { permitido: true, motivo: null }]) {
      const { chamadas, impl } = rede((url) => url.includes("resend") ? Response.json({ id: "1" }) : Response.json({ ...saldo, ...estado }));
      await reservarGasto({ provedor: "anthropic", fn: "chatbot", usd: 0.1, fetchImpl: impl });
      textos.push(String(chamadas[1].body.text));
    }
    for (const texto of textos) {
      assertEquals(texto.includes("US$ 19.97 de US$ 20.00 no mês"), true, texto);
      assertEquals(texto.includes("no dia"), false, texto);
    }
    assertEquals(textos.map((texto) => texto.includes("bloqueadas pelo teto do mês")), [true, false]);
  }));

Deno.test("OpenRouter: com o teto atingido devolve 402 e não chama o provedor", () =>
  comAmbiente({ OPENROUTER_API_KEY: "or" }, async () => {
    const { chamadas, impl } = rede(() => Response.json({ permitido: false, motivo: "mes", alertar: false }));
    const resposta = await fetchOpenRouter("chatbot", { messages: [{ role: "user", content: "oi" }] }, { fetchImpl: impl });
    assertEquals(resposta.status, 402);
    assertEquals(chamadas.map((c) => c.url), ["https://banco.teste/rest/v1/rpc/ai_gasto_reservar"]);
  }));

Deno.test("OpenRouter: modelo, provedor e teto de saída são fixos, mesmo se quem chama mandar outros", () =>
  comAmbiente({ OPENROUTER_API_KEY: "or" }, async () => {
    const { chamadas, impl } = rede((url) => url.includes("openrouter") ? Response.json({ choices: [] }) : permitido());
    await fetchOpenRouter("x", { model: "caro/modelo", provider: { allow_fallbacks: true }, max_tokens: 999_999, messages: [] }, { fetchImpl: impl });
    const { body, headers, url } = chamadas[1];
    assertEquals(url, "https://openrouter.ai/api/v1/chat/completions");
    assertEquals([body.model, body.provider, body.max_tokens], ["google/gemini-2.5-flash-lite", { allow_fallbacks: false }, 8_000]);
    assertEquals(headers.get("authorization"), "Bearer or");
  }));

Deno.test("OpenRouter: pedido gigante é recusado antes de reservar", () =>
  comAmbiente({ OPENROUTER_API_KEY: "or" }, async () => {
    const { chamadas, impl } = rede(permitido);
    const resposta = await fetchOpenRouter("x", { messages: [{ role: "user", content: "a".repeat(200_001) }] }, { fetchImpl: impl });
    assertEquals(resposta.status, 413);
    assertEquals(chamadas.length, 0);
  }));

const pergunta = (texto: string) => ({ messages: [{ role: "user", content: texto }] });
const comPdf = (base64: string) => ({
  messages: [{ role: "user", content: [{ type: "file", file: { filename: "d.pdf", file_data: `data:application/pdf;base64,${base64}` } }] }],
});
/** Reserva enviada ao banco por um pedido ao OpenRouter. */
async function reservado(corpo: Record<string, unknown>, opcoes: { paginas?: number } = {}): Promise<number> {
  const { chamadas, impl } = rede((url) => url.includes("openrouter") ? Response.json({ choices: [] }) : permitido());
  await fetchOpenRouter("x", corpo, { ...opcoes, fetchImpl: impl });
  return Number(chamadas[0].body.p_usd);
}

Deno.test("OpenRouter: a reserva usa a saída pedida e os bytes do texto", () =>
  comAmbiente({ OPENROUTER_API_KEY: "or" }, async () => {
    const curta = await reservado({ ...pergunta("oi"), max_tokens: 700 });
    assertEquals(curta >= 700 * 0.4 / 1e6 && curta < 0.001, true, String(curta));
    assertEquals(await reservado(pergunta("oi")) - curta >= 7_000 * 0.4 / 1e6, true);
    // Cada "ã" tem 2 bytes e pode custar mais de um token.
    const acento = await reservado({ ...pergunta("ã".repeat(50_000)), max_tokens: 700 });
    assertEquals(acento - curta >= 99_000 * 0.1 / 1e6, true, String(acento));
  }));

Deno.test("OpenRouter: PDF conta por página; sem a contagem, o arquivo inteiro conta como texto", () =>
  comAmbiente({ OPENROUTER_API_KEY: "or" }, async () => {
    const pdf = { ...comPdf("Q".repeat(1_000_000)), max_tokens: 700 };
    const uma = await reservado(pdf, { paginas: 1 });
    const quarenta = await reservado(pdf, { paginas: 40 });
    assertEquals(uma < 0.001, true, String(uma));
    // O Gemini 2.5 cobra 258 tokens por página de PDF.
    assertEquals(quarenta - uma >= 39 * 258 * 0.1 / 1e6, true);
    assertEquals(await reservado(pdf) >= 1_000_000 * 0.1 / 1e6, true);
  }));

/** Acertos registrados depois de um pedido respondido com `resposta`. */
async function acertos(corpo: Record<string, unknown>, resposta: () => Response, usar: (r: Response) => Promise<unknown>) {
  const { chamadas, impl } = rede((url) => url.includes("openrouter") ? resposta() : permitido());
  const resultado = await usar(await fetchOpenRouter("x", corpo, { fetchImpl: impl }));
  return { resultado, reais: chamadas.filter((c) => c.url.endsWith("ai_gasto_acertar")).map((c) => c.body.p_real) };
}

Deno.test("OpenRouter: acerta pelo custo da resposta, que segue inteira para quem chamou", () =>
  comAmbiente({ OPENROUTER_API_KEY: "or" }, async () => {
    const corpo = { choices: [{ message: { content: "ok" } }], usage: { prompt_tokens: 1_000, completion_tokens: 100, cost: 0.00012 } };
    const { resultado, reais } = await acertos(pergunta("oi"), () => Response.json(corpo), (r) => r.json());
    assertEquals(resultado, corpo);
    assertEquals(reais, [0.00012]);
    const semCusto = { usage: { prompt_tokens: 1_000, completion_tokens: 100 } };
    assertEquals((await acertos(pergunta("oi"), () => Response.json(semCusto), (r) => r.json())).reais, [0.00014]);
  }));

Deno.test("OpenRouter: erro HTTP devolve a reserva; resposta sem uso informado a mantém", () =>
  comAmbiente({ OPENROUTER_API_KEY: "or" }, async () => {
    for (const corpo of [pergunta("oi"), { ...pergunta("oi"), stream: true }]) {
      const erro = await acertos(corpo, () => Response.json({ error: { message: "x" } }, { status: 503 }), (r) => r.text());
      assertEquals(erro, { resultado: '{"error":{"message":"x"}}', reais: [0] });
    }
    assertEquals((await acertos(pergunta("oi"), () => Response.json({ choices: [] }), (r) => r.json())).reais, []);
    assertEquals((await acertos(pergunta("oi"), () => new Response("não é json"), (r) => r.text())).reais, []);
  }));

// Como o OpenRouter envia: comentário de espera, pedaços, o uso no fim e [DONE].
const PEDACOS = [
  ": OPENROUTER PROCESSING\n\n",
  'data: {"choices":[{"delta":{"content":"Olá, \\"usage\\" "}}]}\n\n',
  'data: {"choices":[{"delta":{"content":""},"finish_reason":"stop"}],"usage":{"prompt_tokens":10,"completion_tokens":5,"cost":0.000003}}\n\n',
  "data: [DONE]\n\n",
];
/** Entrega os pedaços um a um, cortados em blocos de `tamanho` bytes. */
function fluxo(pedacos: string[], tamanho = Infinity) {
  const bytes = new TextEncoder().encode(pedacos.join(""));
  const blocos: Uint8Array[] = [];
  if (tamanho === Infinity) blocos.push(...pedacos.map((p) => new TextEncoder().encode(p)));
  else for (let i = 0; i < bytes.length; i += tamanho) blocos.push(bytes.slice(i, i + tamanho));
  return () =>
    new Response(new ReadableStream({
      pull(controle) {
        const bloco = blocos.shift();
        if (bloco) controle.enqueue(bloco);
        else controle.close();
      },
    }), { headers: { "content-type": "text/event-stream" } });
}
const emStream = { ...pergunta("oi"), stream: true };

Deno.test("OpenRouter: o stream passa sem mudança e acerta pelo uso do fim, com qualquer corte de rede", () =>
  comAmbiente({ OPENROUTER_API_KEY: "or" }, async () => {
    for (const tamanho of [Infinity, 7, 1]) {
      const { resultado, reais } = await acertos(emStream, fluxo(PEDACOS, tamanho), (r) => r.text());
      assertEquals(resultado, PEDACOS.join(""));
      assertEquals(reais, [0.000003]);
    }
  }));

Deno.test("OpenRouter: cada pedaço do stream sai assim que chega", () =>
  comAmbiente({ OPENROUTER_API_KEY: "or" }, async () => {
    const { impl } = rede((url) =>
      url.includes("openrouter")
        ? new Response(new ReadableStream({ start: (controle) => controle.enqueue(new TextEncoder().encode(PEDACOS[1])) }))
        : permitido()
    );
    const resposta = await fetchOpenRouter("x", emStream, { fetchImpl: impl });
    const { value } = await resposta.body!.getReader().read();
    assertEquals(new TextDecoder().decode(value), PEDACOS[1]);
  }));

Deno.test("OpenRouter: leitor que desiste no meio ainda gera um acerto com o custo real", () =>
  comAmbiente({ OPENROUTER_API_KEY: "or" }, async () => {
    const { reais } = await acertos(emStream, fluxo(PEDACOS), async (r) => {
      const leitor = r.body!.getReader();
      await leitor.read();
      await leitor.cancel();
    });
    assertEquals(reais, [0.000003]);
  }));

Deno.test("OpenRouter: stream interrompido antes do uso mantém a reserva", () =>
  comAmbiente({ OPENROUTER_API_KEY: "or" }, async () => {
    assertEquals((await acertos(emStream, fluxo(PEDACOS.slice(0, 2)), (r) => r.text())).reais, []);
  }));

const GOOGLE = "https://generativelanguage.googleapis.com/v1beta";
const nativo = (...parts: unknown[]) => ({ contents: [{ role: "user", parts }], generationConfig: { temperature: 0, maxOutputTokens: 1_000 } });
const doGoogle = (url: string) => url.startsWith(GOOGLE);
type Opcoes = NonNullable<Parameters<typeof fetchGemini>[3]>;

/** Pedido ao Gemini com o banco liberando: devolve o resultado, as chamadas, a reserva e os acertos. */
async function gemini(
  corpo: Record<string, unknown>,
  { modelo = "gemini-2.5-flash", responder = () => Response.json({ choices: [] }), ...opcoes }: Opcoes & {
    modelo?: string;
    responder?: (url: string) => Response | Promise<Response>;
  } = {},
) {
  const { chamadas, impl } = rede((url) => doGoogle(url) ? responder(url) : permitido());
  const resposta = await fetchGemini("x", modelo, corpo, { ...opcoes, fetchImpl: impl });
  const resultado = await resposta.text();
  return {
    resultado,
    status: resposta.status,
    chamadas,
    doGoogle: chamadas.filter((c) => doGoogle(c.url)),
    reserva: chamadas.find((c) => c.url.endsWith("ai_gasto_reservar"))?.body as { p_escopo: string; p_usd: number } | undefined,
    reais: chamadas.filter((c) => c.url.endsWith("ai_gasto_acertar")).map((c) => c.body.p_real),
  };
}

Deno.test("Gemini: cada formato tem seu endereço, com a chave só no cabeçalho", () =>
  comAmbiente({ GEMINI_API_KEY: "g" }, async () => {
    const compativel = (await gemini({ ...pergunta("oi"), max_tokens: 300, temperature: 0.2 })).doGoogle;
    assertEquals(compativel.map((c) => [c.url, c.headers.get("authorization")]), [[`${GOOGLE}/openai/chat/completions`, "Bearer g"]]);
    assertEquals(compativel[0].body, { ...pergunta("oi"), model: "gemini-2.5-flash", max_tokens: 300, temperature: 0.2 });
    const generate = (await gemini(nativo({ text: "oi" }), { formato: "nativo", modelo: "gemini-2.5-flash-lite" })).doGoogle;
    assertEquals(generate.map((c) => [c.url, c.headers.get("x-goog-api-key")]), [[`${GOOGLE}/models/gemini-2.5-flash-lite:generateContent`, "g"]]);
    assertEquals(generate[0].body, nativo({ text: "oi" }));
  }));

Deno.test("Gemini: o modelo vem do argumento e a saída tem teto, maior só na rotina que pede", () =>
  comAmbiente({ GEMINI_API_KEY: "g" }, async () => {
    const saida = async (pedida: number | undefined, opcoes: Opcoes) => {
      const corpo = opcoes.formato === "nativo"
        ? { contents: [], generationConfig: { maxOutputTokens: pedida } }
        : { ...pergunta("oi"), model: "caro", max_tokens: pedida };
      const { body } = (await gemini(corpo, opcoes)).doGoogle[0];
      return opcoes.formato === "nativo" ? (body.generationConfig as Record<string, unknown>).maxOutputTokens : [body.model, body.max_tokens];
    };
    for (const pedida of [undefined, 0, -5, 999_999]) {
      assertEquals(await saida(pedida, {}), ["gemini-2.5-flash", 8_000]);
      assertEquals(await saida(pedida, { formato: "nativo" }), 8_000);
    }
    assertEquals(await saida(undefined, { rotina: true }), ["gemini-2.5-flash", 8_000]);
    assertEquals(await saida(100_000, { rotina: true }), ["gemini-2.5-flash", 65_536]);
  }));

Deno.test("Gemini: teto atingido devolve 402, texto demais 413 e modelo sem preço 400, sem chamar o Google", () =>
  comAmbiente({ GEMINI_API_KEY: "g" }, async () => {
    const { chamadas, impl } = rede(() => Response.json({ permitido: false, motivo: "dia", alertar: false }));
    assertEquals((await fetchGemini("x", "gemini-2.5-flash", pergunta("oi"), { fetchImpl: impl })).status, 402);
    assertEquals(chamadas.map((c) => c.url), ["https://banco.teste/rest/v1/rpc/ai_gasto_reservar"]);
    for (
      const [corpo, opcoes, status] of [
        [pergunta("a".repeat(200_001)), {}, 413],
        [nativo({ text: "a".repeat(200_001) }), { formato: "nativo" }, 413],
        [nativo({ text: "a".repeat(200_001) }), { formato: "nativo", paginas: 3 }, 413],
        [pergunta("oi"), { modelo: "gemini-2.0-flash" }, 400],
        [pergunta("oi"), { modelo: "toString" }, 400],
      ] as Array<[Record<string, unknown>, Parameters<typeof gemini>[1], number]>
    ) {
      const recusado = await gemini(corpo, opcoes);
      assertEquals([recusado.status, recusado.chamadas.length], [status, 0]);
    }
  }));

Deno.test("Gemini: sem a chave no ambiente, falha antes de reservar", () =>
  comAmbiente({}, async () => {
    const { chamadas, impl } = rede(permitido);
    const falha = await fetchGemini("x", "gemini-2.5-flash", pergunta("oi"), { fetchImpl: impl }).catch((erro: Error) => erro);
    assertEquals([(falha as Error).message, chamadas.length], ["GEMINI_API_KEY não configurada", 0]);
  }));

Deno.test("Gemini: público e rotina têm escopos separados, e o preço é o do modelo", () =>
  comAmbiente({ GEMINI_API_KEY: "g" }, async () => {
    assertEquals((await gemini(pergunta("oi"))).reserva?.p_escopo, "gemini:publico");
    assertEquals((await gemini(pergunta("oi"), { rotina: true })).reserva?.p_escopo, "gemini:rotina");
    for (const [modelo, entrada, saida] of [["gemini-2.5-flash", 0.3, 2.5], ["gemini-2.5-flash-lite", 0.1, 0.4], ["gemini-3-flash-preview", 0.5, 3]] as const) {
      const { reserva } = await gemini({ ...pergunta("a".repeat(100_000)), max_tokens: 1_000 }, { modelo });
      const minimo = (100_000 * entrada + 1_000 * saida) / 1e6;
      assertEquals(reserva!.p_usd >= minimo && reserva!.p_usd < minimo * 1.01, true, `${modelo}: ${reserva!.p_usd}`);
    }
  }));

Deno.test("Gemini: PDF conta por página nos dois formatos; sem a contagem, o arquivo conta como texto", () =>
  comAmbiente({ GEMINI_API_KEY: "g" }, async () => {
    const data = "Q".repeat(1_000_000);
    const pedidos: Array<[Record<string, unknown>, Opcoes]> = [
      [nativo({ inline_data: { mime_type: "application/pdf", data } }), { formato: "nativo" }],
      [nativo({ inlineData: { mimeType: "application/pdf", data } }), { formato: "nativo" }],
      [{ ...pergunta(""), messages: [{ role: "user", content: [{ type: "image_url", image_url: { url: `data:application/pdf;base64,${data}` } }] }], max_tokens: 1_000 }, {}],
      [{ ...comPdf(data), max_tokens: 1_000 }, {}],
    ];
    for (const [corpo, opcoes] of pedidos) {
      const uma = (await gemini(corpo, { ...opcoes, paginas: 1 })).reserva!.p_usd;
      const quarenta = (await gemini(corpo, { ...opcoes, paginas: 40 })).reserva!.p_usd;
      assertEquals(uma < 0.004, true, String(uma));
      // O Gemini 3 cobra cerca de 560 tokens por página de PDF.
      assertEquals(quarenta - uma >= 39 * 560 * 0.3 / 1e6, true);
      const inteiro = await gemini(corpo, opcoes);
      assertEquals(inteiro.reserva!.p_usd >= 1_000_000 * 0.3 / 1e6, true);
      assertEquals(inteiro.doGoogle[0].body.contents ?? inteiro.doGoogle[0].body.messages, corpo.contents ?? corpo.messages);
    }
  }));

Deno.test("Gemini: acerta pelo uso real, com o raciocínio cobrado como saída, e a resposta segue inteira", () =>
  comAmbiente({ GEMINI_API_KEY: "g" }, async () => {
    // 1.000 de entrada, 100 de texto e 400 de raciocínio: o formato da OpenAI só mostra o raciocínio no total.
    const compativel = { choices: [{ message: { content: "ok" } }], usage: { prompt_tokens: 1_000, completion_tokens: 100, total_tokens: 1_500 } };
    const generate = { candidates: [], usageMetadata: { promptTokenCount: 1_000, candidatesTokenCount: 100, thoughtsTokenCount: 400, totalTokenCount: 1_500 } };
    for (const [corpo, dados, opcoes] of [[pergunta("oi"), compativel, {}], [nativo({ text: "oi" }), generate, { formato: "nativo" }]] as const) {
      const { resultado, reais } = await gemini(corpo, { ...opcoes, responder: () => Response.json(dados) });
      assertEquals(JSON.parse(resultado), dados);
      assertEquals(reais, [0.00155]);
    }
  }));

Deno.test("Gemini: erro HTTP devolve a reserva; sem uso informado, prazo ou queda de rede, ela fica", () =>
  comAmbiente({ GEMINI_API_KEY: "g" }, async () => {
    for (const corpo of [pergunta("oi"), { ...pergunta("oi"), stream: true }]) {
      const erro = await gemini(corpo, { responder: () => Response.json({ error: "x" }, { status: 429 }) });
      assertEquals([erro.status, erro.resultado, erro.reais], [429, '{"error":"x"}', [0]]);
    }
    assertEquals((await gemini(pergunta("oi"))).reais, []);
    const { chamadas, impl } = rede((url) => doGoogle(url) ? Promise.reject(new TypeError("rede")) : permitido());
    const queda = await fetchGemini("x", "gemini-2.5-flash", pergunta("oi"), { fetchImpl: impl }).catch((erro) => erro);
    assertEquals([queda instanceof TypeError, chamadas.length], [true, 2]);
  }));

Deno.test("Gemini: em stream pede o uso, repassa os pedaços e acerta no fim", () =>
  comAmbiente({ GEMINI_API_KEY: "g" }, async () => {
    const pedacos = [
      'data: {"choices":[{"delta":{"content":"Olá"}}]}\n\n',
      'data: {"choices":[],"usage":{"prompt_tokens":1000,"completion_tokens":100,"total_tokens":1500}}\n\n',
      "data: [DONE]\n\n",
    ];
    const { resultado, reais, doGoogle } = await gemini(emStream, { responder: fluxo(pedacos) });
    assertEquals([resultado, reais], [pedacos.join(""), [0.00155]]);
    assertEquals(doGoogle[0].body.stream_options, { include_usage: true });
  }));

const audio = nativo({ inline_data: { mime_type: "audio/webm", data: "Q".repeat(1_000_000) } }, { text: "Transcreva." });
const transcrever = (contagem: () => Response | Promise<Response>) =>
  gemini(audio, { formato: "nativo", responder: (url) => url.endsWith(":countTokens") ? contagem() : Response.json({ candidates: [] }) });

Deno.test("Gemini: áudio é contado de graça pelo Google antes de reservar, sem depender do tamanho do arquivo", () =>
  comAmbiente({ GEMINI_API_KEY: "g" }, async () => {
    const { chamadas, doGoogle, reserva } = await transcrever(() => Response.json({ totalTokens: 10_000 }));
    assertEquals(chamadas.map((c) => c.url.split("/").at(-1)), ["gemini-2.5-flash:countTokens", "ai_gasto_reservar", "gemini-2.5-flash:generateContent"]);
    assertEquals(doGoogle[0].body, { contents: audio.contents });
    assertEquals(doGoogle[0].headers.get("x-goog-api-key"), "g");
    const minimo = (10_000 * 0.3 + 1_000 * 2.5) / 1e6;
    assertEquals(reserva!.p_usd >= minimo && reserva!.p_usd < minimo * 1.1, true, String(reserva!.p_usd));
  }));

Deno.test("Gemini: sem a contagem do áudio, ou com áudio longo demais, nada é reservado nem gerado", () =>
  comAmbiente({ GEMINI_API_KEY: "g" }, async () => {
    for (
      const [contagem, status] of [
        [() => Response.json({ error: "x" }, { status: 429 }), 429],
        [() => Response.json({}), 503],
        [() => new Response("não é json"), 503],
        [() => Promise.reject(new TypeError("rede")), 503],
        [() => Response.json({ totalTokens: 60_000 }), 413],
      ] as Array<[() => Response | Promise<Response>, number]>
    ) {
      const { status: recebido, chamadas } = await transcrever(contagem);
      assertEquals([recebido, chamadas.length], [status, 1]);
    }
  }));

Deno.test("Gemini: áudio no modelo lite paga o preço de áudio, na reserva e no acerto", () =>
  comAmbiente({ GEMINI_API_KEY: "g" }, async () => {
    const { reserva, reais } = await gemini(audio, {
      formato: "nativo",
      modelo: "gemini-2.5-flash-lite",
      responder: (url) => Response.json(url.endsWith(":countTokens") ? { totalTokens: 10_000 } : { usageMetadata: { promptTokenCount: 10_000, totalTokenCount: 10_100 } }),
    });
    assertEquals(reserva!.p_usd >= (10_000 * 0.3 + 1_000 * 0.4) / 1e6, true, String(reserva!.p_usd));
    assertEquals(reais, [0.00304]);
  }));
