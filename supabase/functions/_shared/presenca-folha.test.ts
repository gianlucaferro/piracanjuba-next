/// <reference lib="deno.ns" />
import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { PDFDocument } from "npm:pdf-lib@1.17.1";
import type { claudeText } from "./claude.ts";
import {
  carregarExemplos,
  casarVereador,
  conferirFolha,
  enquadrarFolha,
  lerPresenca,
  presencaPorVereador,
  sessoesPendentes,
} from "./presenca-folha.ts";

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
    titulo_na_folha: "4ª Sessão do Período Ordinário do mês de Agosto/2026",
    data_na_folha: "2026-08-24",
    linhas: Array.from({ length: quantidade }, (_, i) => ({ numero: i + 1, nome: `Pessoa ${i + 1}`, tracos: "", assinou: !semAssinatura.includes(i + 1) })),
  });
const responde = (texto: string | null) => (() => Promise.resolve(texto)) as typeof claudeText;
const semExemplos = () => Promise.resolve([]);
const lerCom = (ler: typeof claudeText) => ({ ler, exemplos: semExemplos });

Deno.test("presença: separa quem assinou de quem não assinou", async () => {
  const lida = await lerPresenca(await folha(600, 800), lerCom(responde(linhas(11, [3]))));
  assertEquals(lida?.ausentes, ["Pessoa 3"]);
  assertEquals(lida?.presentes.length, 10);
  assertEquals(lida?.data, "2026-08-24");
});

Deno.test("presença: leitura incompleta ou falha não vira registro", async () => {
  assertEquals(await lerPresenca(await folha(600, 800), lerCom(responde(linhas(4)))), null);
  assertEquals(await lerPresenca(await folha(600, 800), lerCom(responde(null))), null);
});

Deno.test("presença: PDF ilegível para a biblioteca segue como veio", async () => {
  let enviado: string | null | undefined;
  const ler = ((opcoes: { pdfBase64?: string | null }) => {
    enviado = opcoes.pdfBase64;
    return Promise.resolve(linhas(11));
  }) as typeof claudeText;
  await lerPresenca("JVBERi0xLjQK", lerCom(ler));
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

const ORD_SET = "LISTA PRESENÇA 3ª SESSÃO ORDINÁRIA, REFERENTE AO MÊS DE SETEMBRO";

Deno.test("presença: folha da própria sessão confere", () => {
  const lida = { titulo: "3ª Sessão do Período Ordinário do mês de Setembro /2026", data: "2026-09-22" };
  assertEquals(conferirFolha(lida, ORD_SET, "2026-09-22"), {});
});

Deno.test("presença: folha de outra sessão não é gravada", () => {
  // Caso real: o PDF da 2ª ordinária de 2026-06-08 era a folha da 2ª extraordinária de 2026-06-10.
  const extra = { titulo: "2ª Sessão do Período Extraordinário do mês de Junho/2026", data: "2026-06-10" };
  const ord = "LISTA PRESENÇA 2ª SESSÃO ORDINÁRIA, REFERENTE AO MÊS DE JUNHO";
  assertEquals(typeof conferirFolha(extra, ord, "2026-06-08").erro, "string");
  const outroNumero = { titulo: "4ª Sessão do Período Ordinário do mês de Setembro/2026", data: "2026-09-22" };
  assertEquals(typeof conferirFolha(outroNumero, ORD_SET, "2026-09-22").erro, "string");
  const outroMes = { titulo: "3ª Sessão do Período Ordinário do mês de Outubro/2026", data: "2026-09-22" };
  assertEquals(typeof conferirFolha(outroMes, ORD_SET, "2026-09-22").erro, "string");
});

Deno.test("presença: data da folha poucos dias diferente da do portal grava com aviso", () => {
  // Caso real: a 3ª ordinária de setembro de 2026 tem 21/09 na folha e 22/09 no portal.
  const lida = { titulo: "3ª Sessão do Período Ordinário do mês de Setembro/2026", data: "2026-09-21" };
  const conferencia = conferirFolha(lida, ORD_SET, "2026-09-22");
  assertEquals(conferencia.erro, undefined);
  assertEquals(typeof conferencia.aviso, "string");
});

Deno.test("presença: data distante, incompleta, inexistente ou ilegível não é gravada", () => {
  const titulo = "3ª Sessão do Período Ordinário do mês de Setembro/2026";
  for (const data of ["2025-09-22", "", "2026-09", "2026-09-31", "21/09/2026"]) {
    assertEquals(typeof conferirFolha({ titulo, data }, ORD_SET, "2026-09-22").erro, "string", data);
  }
});

Deno.test("presença: título sem tipo ou sem mês não é gravado", () => {
  const semTipo = { titulo: "3ª Sessão do mês de Setembro/2026", data: "2026-09-22" };
  assertEquals(typeof conferirFolha(semTipo, ORD_SET, "2026-09-22").erro, "string");
  const semMes = { titulo: "3ª Sessão do Período Ordinário", data: "2026-09-22" };
  assertEquals(typeof conferirFolha(semMes, ORD_SET, "2026-09-22").erro, "string");
  const folha = { titulo: "3ª Sessão do Período Ordinário do mês de Setembro/2026", data: "2026-09-22" };
  assertEquals(typeof conferirFolha(folha, "LISTA PRESENÇA 3ª SESSÃO ORDINÁRIA", "2026-09-22").erro, "string");
});

const lidaCom = (ausentes: string[], extras: string[] = []) => {
  const completos = [
    "Fernando Abraão Magalhães Silva", "Douglas Miranda Silva", "Reginaldo Moreira da Silva",
    "Aparecida Divani Rocha Cordeiro", "Adriana Dias Pinheiro", "Edimar Lopes Machado",
    "Marco Antonio Antunes da Cruz", "Sirley de Fatima Menezes Wehbe", "Welton Eterno da Silva",
    "Wennder Trindade e Silva", "Yuri Santiago Alves",
  ];
  return { presentes: [...completos.filter((n) => !ausentes.includes(n)), ...extras], ausentes };
};

Deno.test("presença: os 11 vereadores do cadastro viram uma linha cada", () => {
  const resultado = presencaPorVereador(lidaCom(["Edimar Lopes Machado"]), cadastro);
  if ("erro" in resultado) throw new Error(resultado.erro);
  assertEquals(resultado.linhas.length, 11);
  assertEquals(resultado.linhas.filter((l) => !l.presente).map((l) => l.nome), ["Edimar Lopes"]);
});

Deno.test("presença: nome fora do cadastro, vereador repetido ou faltando não vira registro", () => {
  assertEquals("erro" in presencaPorVereador(lidaCom([], ["Eduardo (Presidente da Câmara)"]), cadastro), true);
  assertEquals("erro" in presencaPorVereador(lidaCom([], ["Yuri Santiago Alves"]), cadastro), true);
  const semYuri = lidaCom([]);
  semYuri.presentes = semYuri.presentes.filter((n) => n !== "Yuri Santiago Alves");
  assertEquals("erro" in presencaPorVereador(semYuri, cadastro), true);
});

Deno.test("presença: as folhas de exemplo vão junto da folha a ler", async () => {
  let recebidos: unknown;
  const ler = ((opcoes: { exemplos?: unknown }) => {
    recebidos = opcoes.exemplos;
    return Promise.resolve(linhas(11));
  }) as typeof claudeText;
  const exemplo = [{ pdfBase64: "QQ==", resposta: "{}" }];
  await lerPresenca(await folha(600, 800), { ler, exemplos: () => Promise.resolve(exemplo) });
  assertEquals(recebidos, exemplo);
});

Deno.test("presença: folha de exemplo trocada ou fora do ar não deixa ler", async () => {
  const pdfQualquer = new Uint8Array(await (await PDFDocument.create()).save());
  const trocada = (() => Promise.resolve(new Response(pdfQualquer))) as typeof fetch;
  await assertRejects(() => carregarExemplos(trocada), Error, "mudou");
  const foraDoAr = (() => Promise.resolve(new Response("erro", { status: 503 }))) as typeof fetch;
  await assertRejects(() => carregarExemplos(foraDoAr), Error, "503");
  let chamado = false;
  const ler = (() => {
    chamado = true;
    return Promise.resolve(linhas(11));
  }) as typeof claudeText;
  await assertRejects(() => lerPresenca("JVBERi0xLjQK", { ler, exemplos: () => carregarExemplos(foraDoAr) }));
  assertEquals(chamado, false);
});
