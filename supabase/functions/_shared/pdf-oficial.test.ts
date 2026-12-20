/// <reference lib="deno.ns" />
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { PDFDocument, PDFName } from "npm:pdf-lib@1.17.1";
import { baixarPdfOficial, contarPaginas, urlOficial } from "./pdf-oficial.ts";

const BOA = "https://camarapiracanjuba.centi.com.br/download/a$b/ATA.PDF";
/** PDF de verdade. Comprimido, guarda as páginas em object streams, como o Word e o iText fazem. */
async function gerarPdf(paginas: number, { comprimido = true, mexer = (_: PDFDocument) => {} } = {}) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < paginas; i++) doc.addPage([100, 100]);
  mexer(doc);
  return new Uint8Array(await doc.save({ useObjectStreams: comprimido, addDefaultPage: false }));
}
const PDF = await gerarPdf(2);
const entrega = (bytes: Uint8Array<ArrayBuffer>) => (() => Promise.resolve(new Response(bytes))) as typeof fetch;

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
  const impl = (() => { chamadas++; return Promise.resolve(new Response(PDF)); }) as typeof fetch;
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
    return Promise.resolve(location ? new Response(null, { status: 302, headers: { location } }) : new Response(PDF));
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
  const corpo = new ReadableStream<Uint8Array>({ pull(c) { lidos++; c.enqueue(lidos === 1 ? PDF.slice(0, 1000) : new Uint8Array(1000)); } });
  assertEquals(await baixarPdfOficial(BOA, { fetchImpl: (() => Promise.resolve(new Response(corpo))) as typeof fetch, maxBytes: 5_000 }), null);
  assertEquals(lidos < 12, true);
});

Deno.test("download: devolve o PDF em base64, os bytes e as páginas, e recusa o que não é PDF", async () => {
  const ok = (await baixarPdfOficial(BOA, { fetchImpl: entrega(PDF) }))!;
  assertEquals(atob(ok.base64).slice(0, 5), "%PDF-");
  assertEquals(ok.bytes, PDF);
  assertEquals(ok.paginas, 2);
  assertEquals(await baixarPdfOficial(BOA, { fetchImpl: entrega(new TextEncoder().encode("<html>".padEnd(300))) }), null);
});

Deno.test("download: PDF com páginas demais não vai para a IA, mesmo com a estrutura comprimida", async () => {
  for (const comprimido of [false, true]) {
    assertEquals((await baixarPdfOficial(BOA, { fetchImpl: entrega(await gerarPdf(60, { comprimido })) }))?.paginas, 60);
    assertEquals(await baixarPdfOficial(BOA, { fetchImpl: entrega(await gerarPdf(61, { comprimido })) }), null);
  }
});

Deno.test("download: quem chama recebe o motivo da recusa", async () => {
  const motivo = async (fetchImpl: typeof fetch, url = BOA, extra = {}) => {
    const motivos: string[] = [];
    assertEquals(await baixarPdfOficial(url, { fetchImpl, aoRecusar: (m) => motivos.push(m), ...extra }), null);
    return motivos;
  };
  assertEquals(await motivo((() => Promise.resolve(new Response("x", { status: 404 }))) as typeof fetch), ["PDF HTTP 404"]);
  assertEquals(await motivo(entrega(PDF), "https://exemplo.com/a.pdf"), ["endereço fora dos portais oficiais"]);
  assertEquals(await motivo(redireciona("https://exemplo.com/a.pdf").impl), ["endereço fora dos portais oficiais"]);
  assertEquals(await motivo(redireciona(...Array(20).fill(BOA)).impl), ["redirecionamentos demais"]);
  assertEquals(await motivo(entrega(new TextEncoder().encode("<html>".padEnd(300)))), ["documento não é PDF"]);
  assertEquals(await motivo(entrega(PDF), BOA, { maxBytes: 200 }), ["PDF maior que o limite"]);
  assertEquals(await motivo(entrega(await gerarPdf(61))), ["PDF com 61 páginas, acima do limite"]);
  assertEquals(await motivo(entrega(PDF.slice(0, 300))), ["PDF ilegível, cifrado ou sem página"]);
  assertEquals(await motivo((() => Promise.reject(new TypeError("conexão caiu"))) as typeof fetch), ["conexão caiu"]);
});

Deno.test("páginas: conta pela árvore do PDF, não pelo que aparece no arquivo cru", async () => {
  const comprimido = await gerarPdf(133);
  assertEquals(new TextDecoder("latin1").decode(comprimido).includes("/Page"), false);
  assertEquals(await contarPaginas(comprimido), 133);
  assertEquals(await contarPaginas(await gerarPdf(133, { comprimido: false })), 133);
});

Deno.test("páginas: atualização no fim do arquivo não esconde as páginas comprimidas", async () => {
  // Assinatura ou carimbo regrava uma página solta depois do original.
  let numero = 0;
  const original = await gerarPdf(80, { mexer: (doc) => { numero = doc.getPage(0).ref.objectNumber; } });
  const remendo = new TextEncoder().encode(`\n${numero} 0 obj\n<</Type /Page /MediaBox [0 0 100 100]>>\nendobj\nstartxref\n0\n%%EOF`);
  assertEquals(await contarPaginas(new Uint8Array([...original, ...remendo])), 80);
});

Deno.test("páginas: vale o total declarado quando a biblioteca não reconhece uma página", async () => {
  const bytes = await gerarPdf(5, { mexer: (doc) => { doc.getPage(0).node.delete(PDFName.of("Type")); } });
  assertEquals(await contarPaginas(bytes), 5);
});

Deno.test("páginas: PDF que não abre, cifrado ou sem página não tem contagem", async () => {
  assertEquals(await contarPaginas(new TextEncoder().encode("%PDF-1.4 /Type /Page ".repeat(20))), null);
  assertEquals(await contarPaginas(new Uint8Array(600_000)), null);
  assertEquals(await contarPaginas(await gerarPdf(0)), null);
  const cifrado = await gerarPdf(3, {
    mexer: ({ context }) => { context.trailerInfo.Encrypt = context.register(context.obj({ Filter: "Standard", V: 2, R: 3 })); },
  });
  assertEquals(await contarPaginas(cifrado), null);
});

// 9 páginas, das quais o arquivo cru só mostra 2. Precisa de --allow-read=public.
const DOSSIE = new URL("../../../public/dossie-imprensa.pdf", import.meta.url);
Deno.test({
  name: "páginas: documento real do portal com estrutura comprimida",
  ignore: (await Deno.permissions.query({ name: "read", path: DOSSIE })).state !== "granted",
  fn: async () => assertEquals(await contarPaginas(await Deno.readFile(DOSSIE)), 9),
});
