/// <reference lib="deno.ns" />
import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { AdminBodyTooLargeError, readLimitedBody } from "./admin-session-auth.ts";

const pedido = (body: BodyInit, headers: Record<string, string> = {}) =>
  new Request("https://x", { method: "POST", body, headers, duplex: "half" } as RequestInit);

Deno.test("corpo: devolve os bytes até o teto", async () => {
  assertEquals(new TextDecoder().decode(await readLimitedBody(pedido("abc"), 3)), "abc");
});

Deno.test("corpo: recusa pelo tamanho declarado sem ler nada", async () => {
  let lidos = 0;
  const corpo = new ReadableStream<Uint8Array>({ pull(c) { lidos++; c.enqueue(new Uint8Array(10)); } }, { highWaterMark: 0 });
  await assertRejects(() => readLimitedBody(pedido(corpo, { "content-length": "3000084" }), 1_024), AdminBodyTooLargeError);
  assertEquals(lidos, 0);
});

Deno.test("corpo: sem tamanho declarado, para de ler no teto", async () => {
  let lidos = 0;
  const corpo = new ReadableStream<Uint8Array>({ pull(c) { lidos++; c.enqueue(new Uint8Array(1_000)); } }, { highWaterMark: 0 });
  await assertRejects(() => readLimitedBody(pedido(corpo), 2_500), AdminBodyTooLargeError);
  assertEquals(lidos, 3);
});
