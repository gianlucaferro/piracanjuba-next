/// <reference lib="deno.ns" />

import { anoDaFonte, exigirColunas, nomeDoParlamentar, recursoConferido, semRepeticao, valorDaFonte } from "./emendas.ts";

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
  for (const v of ["abc", "1.2.3,45", "12,34,56", "1.26.000", "9".repeat(400)]) assertPara(() => valorDaFonte(v));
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

Deno.test("pagamentos diferentes da mesma emenda contam todos, e cópia idêntica conta uma vez", () => {
  const a = { _id: 1, "Numero Emenda": "106", "Exercicio (Ano)": "2027", Processo: "1", "Beneficiario (Nome)": "A" };
  const b = { ...a, _id: 2, "Beneficiario (Nome)": "B" };
  const c = { ...a, _id: 3, Processo: "2" };
  assertEquals(semRepeticao([a, b, c, { ...a, _id: 9 }]).length, 3);
});

Deno.test("arquivo de ano conferido fica de fora, e coluna que sumiu para a carga", () => {
  assertEquals(["Emendas 2023", "Emendas 2019 a 2026"].map(recursoConferido), [true, true]);
  assertEquals(["Emendas 2027", "Emendas 2026 e 2027", "Emendas"].map(recursoConferido), [false, false, false]);
  const registro = { "Exercicio (Ano)": "2027", "Numero Emenda": "1", "Autor (Deputado)": "A", "Valor Empenho": "1", "OP (Saldo)": "1" };
  exigirColunas(registro);
  const { "OP (Saldo)": pago, ...semPago } = registro;
  assertPara(() => exigirColunas({ ...semPago, "OP Saldo": pago }));
});
