/// <reference lib="deno.ns" />
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { baixarPdfOficial, contarPaginas, urlOficial } from "./pdf-oficial.ts";

const BOA = "https://camarapiracanjuba.centi.com.br/download/a$b/ATA.PDF";
const pdf = (tamanho = 500) => {
  const bytes = new Uint8Array(tamanho).fill(32);
  bytes.set(new TextEncoder().encode("%PDF-1.4 /Type /Page /Type/Page /Type /Pages"));
  return bytes;
};

Deno.test("url: aceita o portal da Câmara e decodifica entidades HTML do Centi", () => {
  assertEquals(urlOficial(BOA)?.href, BOA);
  assertEquals(urlOficial("https://camarapiracanjuba.centi.com.br/a/LICITA&#xC7;&#195;O.PDF")?.pathname, "/a/LICITA%C3%87%C3%83O.PDF");
});

for (
  const [nome, url] of [
    ["http", BOA.replace("https", "http")],
    ["outro site", "https://exemplo.com/a.pdf"],
    ["metadados da nuvem", "http://169.254.169.254/latest/meta-data"],
    ["sufixo enganoso", "https://camarapiracanjuba.centi.com.br.exemplo.com/a.pdf"],
    ["usuário na url", "https://camarapiracanjuba.centi.com.br@exemplo.com/a.pdf"],
    ["porta estranha", "https://camarapiracanjuba.centi.com.br:8443/a.pdf"],
    ["entidade que troca o site", "https://exemplo.com&#47;camarapiracanjuba.centi.com.br/a.pdf"],
    ["entidade inválida", "https://camarapiracanjuba.centi.com.br/&#x110000000;.pdf"],
    ["não é url", "javascript:alert(1)"],
    ["vazio", ""],
  ] as const
) Deno.test(`url recusada: ${nome}`, () => assertEquals(urlOficial(url), null));

Deno.test("download: url fora da lista nem sai para a rede", async () => {
  let chamadas = 0;
  const impl = (() => { chamadas++; return Promise.resolve(new Response(pdf())); }) as typeof fetch;
  assertEquals(await baixarPdfOficial("https://exemplo.com/a.pdf", { fetchImpl: impl }), null);
  assertEquals(chamadas, 0);
});

/** Responde 302 para cada destino da lista e, no fim, entrega o PDF. */
function redireciona(...destinos: string[]) {
  const visitadas: string[] = [];
  const impl = ((url: URL, init?: RequestInit) => {
    assertEquals(init?.redirect, "manual");
    visitadas.push(url.href);
    const location = destinos[visitadas.length - 1];
    return Promise.resolve(location ? new Response(null, { status: 302, headers: { location } }) : new Response(pdf()));
  }) as unknown as typeof fetch;
  return { visitadas, impl };
}

Deno.test("download: redirecionamento só é seguido dentro dos portais oficiais", async () => {
  const dentro = redireciona("/outro/ATA.PDF", "https://piracanjuba.go.gov.br/ata.pdf");
  assertEquals((await baixarPdfOficial(BOA, { fetchImpl: dentro.impl }))?.paginas, 2);
  assertEquals(dentro.visitadas[1], "https://camarapiracanjuba.centi.com.br/outro/ATA.PDF");
  const fora = redireciona("http://169.254.169.254/latest/meta-data");
  assertEquals(await baixarPdfOficial(BOA, { fetchImpl: fora.impl }), null);
  assertEquals(fora.visitadas.length, 1);
});

Deno.test("download: laço de redirecionamento para na quarta tentativa", async () => {
  const laco = redireciona(...Array(20).fill(BOA));
  assertEquals(await baixarPdfOficial(BOA, { fetchImpl: laco.impl }), null);
  assertEquals(laco.visitadas.length, 4);
});

Deno.test("download: para no teto de bytes mesmo sem content-length", async () => {
  let lidos = 0;
  const corpo = new ReadableStream<Uint8Array>({ pull(c) { lidos++; c.enqueue(lidos === 1 ? pdf(1000) : new Uint8Array(1000)); } });
  assertEquals(await baixarPdfOficial(BOA, { fetchImpl: (() => Promise.resolve(new Response(corpo))) as typeof fetch, maxBytes: 5_000 }), null);
  assertEquals(lidos < 12, true);
});

Deno.test("download: devolve o PDF em base64 com as páginas, e recusa o que não é PDF", async () => {
  const resposta = (b: Uint8Array<ArrayBuffer>) => (() => Promise.resolve(new Response(b))) as typeof fetch;
  const ok = (await baixarPdfOficial(BOA, { fetchImpl: resposta(pdf()) }))!;
  assertEquals(atob(ok.base64).slice(0, 5), "%PDF-");
  assertEquals(ok.paginas, 2);
  assertEquals(await baixarPdfOficial(BOA, { fetchImpl: resposta(new TextEncoder().encode("<html>".padEnd(300))) }), null);
});

Deno.test("download: PDF com páginas demais não vai para a IA", async () => {
  const muitas = new TextEncoder().encode("%PDF-1.4 " + "/Type /Page ".repeat(61));
  assertEquals(await baixarPdfOficial(BOA, { fetchImpl: (() => Promise.resolve(new Response(muitas))) as typeof fetch }), null);
});

Deno.test("páginas: sem contagem legível, estima pelo tamanho", () => {
  assertEquals(contarPaginas(pdf()), 2);
  assertEquals(contarPaginas(new Uint8Array(600_000)), 12);
});
