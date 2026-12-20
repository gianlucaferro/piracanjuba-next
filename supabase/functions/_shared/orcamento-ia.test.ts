/// <reference lib="deno.ns" />
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { fetchOpenRouter, reservarGasto } from "./orcamento-ia.ts";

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
const permitido = () => Response.json({ permitido: true, dia: "2026-12-19", alertar: false });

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

Deno.test("acerto: troca a reserva pelo gasto real, uma vez só, e não derruba a resposta se falhar", () =>
  comAmbiente({}, async () => {
    const { chamadas, impl } = rede((url) => url.endsWith("reservar") ? permitido() : Promise.reject(new TypeError("rede")));
    const reserva = (await reservarGasto({ provedor: "anthropic", fn: "chatbot", usd: 0.1, fetchImpl: impl }))!;
    await reserva.acertar(0.004);
    await reserva.acertar(0.9);
    assertEquals(chamadas.length, 2);
    assertEquals(chamadas[1].url, "https://banco.teste/rest/v1/rpc/ai_gasto_acertar");
    assertEquals(chamadas[1].body, { p_dia: "2026-12-19", p_escopo: "anthropic:publico", p_funcao: "chatbot", p_reservado: 0.1, p_real: 0.004 });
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
      url.includes("resend") ? Response.json({ id: "1" }) : Response.json({ permitido: false, motivo: "dia", alertar: true, usd_dia: 2, teto_dia: 2 })
    );
    assertEquals(await reservarGasto({ provedor: "anthropic", fn: "chatbot", usd: 0.1, fetchImpl: impl }), null);
    assertEquals(chamadas.length, 2);
    assertEquals(chamadas[1].body.to, ["dono@teste.br"]);
    const texto = String(chamadas[1].body.text);
    assertEquals(["anthropic:publico", "chatbot", "US$ 2.00"].every((parte) => texto.includes(parte)), true);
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
