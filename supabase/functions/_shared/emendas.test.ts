/// <reference lib="deno.ns" />

import { anosParaSubstituir, nomeDoParlamentar, semRepeticao, valorDaFonte } from "./emendas.ts";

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

Deno.test("valor vazio ou inválido vale zero", () => {
  for (const v of [null, undefined, "", " -   ", "abc"]) assertEquals(valorDaFonte(v), 0);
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

Deno.test("só troca o ano que a fonte traz por inteiro", () => {
  const atuais = [
    { ano: 2023, valor_pago: 200000 },
    { ano: 2023, valor_pago: 100000 },
    { ano: 2024, valor_pago: 100000 },
    { ano: 2025, valor_pago: 50000 },
  ];
  const novos = [
    { ano: 2023, valor_pago: 300000 }, // menos linhas do que o banco
    { ano: 2024, valor_pago: 100000 }, // igual ao banco
    { ano: 2025, valor_pago: 0 }, // a fonte ainda não mostra o pagamento
    { ano: 2026, valor_pago: 10000 }, // ano novo
  ];
  assertEquals(anosParaSubstituir(atuais, novos), { trocar: [2024, 2026], manter: [2023, 2025] });
});
