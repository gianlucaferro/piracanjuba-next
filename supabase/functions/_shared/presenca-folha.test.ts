/// <reference lib="deno.ns" />
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { PDFDocument } from "npm:pdf-lib@1.17.1";
import type { claudeText } from "./claude.ts";
import { enquadrarFolha, lerPresenca } from "./presenca-folha.ts";

async function folha(largura: number, altura: number): Promise<string> {
  const pdf = await PDFDocument.create();
  pdf.addPage([largura, altura]);
  return await pdf.saveAsBase64();
}
async function pagina(base64: string) {
  const [primeira] = (await PDFDocument.load(base64)).getPages();
  const { x, y, width, height } = primeira.getCropBox();
  return { giro: primeira.getRotation().angle, recorte: [x, y, width, height].map(Math.round) };
}

Deno.test("presença: folha escaneada de lado é posta em pé e aproximada na tabela", async () => {
  assertEquals(await pagina(await enquadrarFolha(await folha(600, 800))), { giro: 90, recorte: [168, 0, 372, 800] });
});

Deno.test("presença: folha que já está em pé só é aproximada", async () => {
  assertEquals(await pagina(await enquadrarFolha(await folha(800, 600))), { giro: 0, recorte: [0, 60, 800, 372] });
});

const linhas = (quantidade: number, semAssinatura: number[] = []) =>
  JSON.stringify({
    linhas: Array.from({ length: quantidade }, (_, i) => ({ numero: i + 1, nome: `Pessoa ${i + 1}`, tracos: "", assinou: !semAssinatura.includes(i + 1) })),
  });
const responde = (texto: string | null) => (() => Promise.resolve(texto)) as typeof claudeText;

Deno.test("presença: separa quem assinou de quem não assinou", async () => {
  const lida = await lerPresenca(await folha(600, 800), responde(linhas(11, [3])));
  assertEquals(lida?.ausentes, ["Pessoa 3"]);
  assertEquals(lida?.presentes.length, 10);
});

Deno.test("presença: leitura incompleta ou falha não vira registro", async () => {
  assertEquals(await lerPresenca(await folha(600, 800), responde(linhas(4))), null);
  assertEquals(await lerPresenca(await folha(600, 800), responde(null)), null);
});

Deno.test("presença: PDF ilegível para a biblioteca segue como veio", async () => {
  let enviado: string | null | undefined;
  const ler = ((opcoes: { pdfBase64?: string | null }) => {
    enviado = opcoes.pdfBase64;
    return Promise.resolve(linhas(11));
  }) as typeof claudeText;
  await lerPresenca("JVBERi0xLjQK", ler);
  assertEquals(enviado, "JVBERi0xLjQK");
});
