/// <reference lib="deno.ns" />

import { anoDaFonte, nomeDoParlamentar, semRepeticao, valorDaFonte } from "./emendas.ts";

function assertEquals(actual: unknown, expected: unknown) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`esperado ${JSON.stringify(expected)}, recebido ${JSON.stringify(actual)}`);
  }
}

Deno.test("valor com ponto decimal não vira dez vezes maior", () => {
  assertEquals(valorDaFonte("390000.0"), 390000);
  assertEquals(valorDaFonte("52490.24"), 52490.24);
  assertEquals(valorDaFonte(1260000), 1260000);
});

Deno.test("valor no formato brasileiro", () => {
  assertEquals(valorDaFonte("390.000,00"), 390000);
  assertEquals(valorDaFonte("R$ 1.234.567,89"), 1234567.89);
  assertEquals(valorDaFonte("343333,34"), 343333.34);
  assertEquals(valorDaFonte("1.260.000"), 1260000);
  assertEquals(valorDaFonte("390.000"), 390000);
});

function assertPara(fn: () => unknown) {
  let parou = false;
  try {
    fn();
  } catch {
    parou = true;
  }
  assertEquals(parou, true);
}

Deno.test("valor vazio vale zero, e texto que não é número para a carga", () => {
  for (const v of [null, undefined, "", " -   "]) assertEquals(valorDaFonte(v), 0);
  for (const v of ["abc", "1.2.3,45", "12,34,56", "1.26.000"]) assertPara(() => valorDaFonte(v));
});

Deno.test("ano ilegível para a carga em vez de virar o ano atual", () => {
  assertEquals(anoDaFonte("2027"), 2027);
  for (const v of ["?", "", null, "27", "2027.0"]) assertPara(() => anoDaFonte(v));
});

Deno.test("nome civil e nome parlamentar viram o mesmo deputado", () => {
  assertEquals(nomeDoParlamentar("ANDERSON TEODORO DA CUNHA"), "Anderson Teodoro");
  assertEquals(nomeDoParlamentar("Anderson Teodoro"), "Anderson Teodoro");
  assertEquals(nomeDoParlamentar("MARIA EUZEBIA DE LIMA"), "Bia de Lima");
  assertEquals(nomeDoParlamentar("ANDRE LUIZ GOMES GONTIJO"), "André do Premium");
  assertEquals(nomeDoParlamentar("AMAURI RIBEIRO"), "Amauri Ribeiro");
  assertEquals(nomeDoParlamentar("JOSÉ DA SILVA E SOUZA"), "José da Silva e Souza");
});

Deno.test("dois processos da mesma emenda contam os dois, e cópia idêntica conta uma vez", () => {
  const base = { "Numero Emenda": "815", "Exercicio (Ano)": "2023" };
  const a = { _id: 1, ...base, Processo: "202300006006380" };
  const b = { _id: 2, ...base, Processo: "202300006046523" };
  assertEquals(semRepeticao([a, b, { ...a, _id: 9 }]).length, 2);
  // Sem número de processo na fonte, vale a regra antiga: a última versão da emenda no ano.
  assertEquals(semRepeticao([{ _id: 1, ...base }, { _id: 2, ...base }]).length, 1);
});
