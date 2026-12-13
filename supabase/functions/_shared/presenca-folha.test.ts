/// <reference lib="deno.ns" />
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { PDFDocument } from "npm:pdf-lib@1.17.1";
import type { claudeText } from "./claude.ts";
import { casarVereador, enquadrarFolha, lerPresenca, sessoesPendentes } from "./presenca-folha.ts";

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

// Cadastro como está no banco em 2026-12-13 (ids fictícios).
const cadastro = [
  "Adriana Dias", "Aparecida Cordeiro", "Douglas Miranda", "Edimar Lopes", "Fernando Silva", "Marco Antônio",
  "Reginaldo Silva", "Sirley de Fatima", "Welton da Silva", "Wennder Trindade", "Yuri Santiago",
].map((nome, i) => ({ id: `v${i + 1}`, nome }));

Deno.test("presença: nome lido casa com o cadastro sem depender de acento", () => {
  assertEquals(casarVereador("Marco Antonio Antunes da Cruz", cadastro), { id: "v6", nome: "Marco Antônio" });
  assertEquals(casarVereador("Vereador Marco Antonio Antunes da Cruz", cadastro), { id: "v6", nome: "Marco Antônio" });
  assertEquals(casarVereador("Sirley de Fátima Menezes Wehbe", cadastro), { id: "v8", nome: "Sirley de Fatima" });
});

Deno.test("presença: sobrenome comum sozinho não casa com outro vereador", () => {
  assertEquals(casarVereador("Reginaldo Moreira da Silva", cadastro).id, "v7");
  assertEquals(casarVereador("Douglas Miranda Silva", cadastro).id, "v3");
  assertEquals(casarVereador("Fernando Abraão Magalhães Silva", cadastro).id, "v5");
});

Deno.test("presença: nome que não é de vereador fica sem vínculo", () => {
  assertEquals(casarVereador("Eduardo (Presidente da Câmara)", cadastro), { id: null, nome: "Eduardo (Presidente da Câmara)" });
});

const listada = (titulo: string, data: string | null, documento_url: string | null = "https://x/lista.pdf") => ({
  titulo,
  data,
  documento_url,
});
const EXTRA_NOV = "LISTA PRESENÇA 1ª SESSÃO EXTRAORDINÁRIA, REFERENTE AO MÊS DE NOVEMBRO";

Deno.test("presença: sessão com o título de outro ano continua pendente", () => {
  const gravadas = [{ sessao_titulo: EXTRA_NOV, sessao_data: "2025-11-24" }];
  const pendentes = sessoesPendentes([listada(EXTRA_NOV, "2026-11-30"), listada(EXTRA_NOV, "2025-11-24")], gravadas);
  assertEquals(pendentes.map((s) => s.data), ["2026-11-30"]);
});

Deno.test("presença: sessão sem data ou sem PDF não entra na fila", () => {
  const pendentes = sessoesPendentes([listada(EXTRA_NOV, null), listada(EXTRA_NOV, "2026-11-30", null)], []);
  assertEquals(pendentes, []);
});

Deno.test("presença: linha gravada sem data não marca sessão como lida", () => {
  const pendentes = sessoesPendentes([listada(EXTRA_NOV, "2026-11-30")], [{ sessao_titulo: EXTRA_NOV, sessao_data: null }]);
  assertEquals(pendentes.length, 1);
});
