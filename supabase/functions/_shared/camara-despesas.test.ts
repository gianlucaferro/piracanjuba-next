/// <reference lib="deno.ns" />

import {
  type DespesaCamaraExistente,
  indexarDespesasCamara,
  parseDespesasCamaraHtml,
  planejarDespesasCamara,
  ultimoDiaDoMes,
} from "./camara-despesas.ts";

function assertEquals(actual: unknown, expected: unknown, label: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${label}: esperado ${JSON.stringify(expected)}, recebido ${JSON.stringify(actual)}`);
  }
}

const FONTE = "https://camarapiracanjuba.centi.com.br/despesas/orgao";

function existente(parcial: Partial<DespesaCamaraExistente> & { id: string }): DespesaCamaraExistente {
  return {
    descricao: null,
    credor: null,
    data_pagamento: null,
    valor: null,
    mes: null,
    ...parcial,
  };
}

Deno.test("último dia real do mês, inclusive nos meses curtos", () => {
  assertEquals(ultimoDiaDoMes(2026, 2), "2026-02-28", "fevereiro");
  assertEquals(ultimoDiaDoMes(2024, 2), "2024-02-29", "fevereiro bissexto");
  assertEquals(ultimoDiaDoMes(2026, 4), "2026-04-30", "abril");
  assertEquals(ultimoDiaDoMes(2026, 6), "2026-06-30", "junho");
  assertEquals(ultimoDiaDoMes(2026, 9), "2026-09-30", "setembro");
  assertEquals(ultimoDiaDoMes(2026, 11), "2026-11-30", "novembro");
  assertEquals(ultimoDiaDoMes(2026, 12), "2026-12-31", "dezembro");
});

Deno.test("lê a tabela de empenhos sem tbody e ignora o cabeçalho", () => {
  const html = `<table>
    <tr><th>Nr</th><th>Data</th><th>Credor</th><th>Valor</th></tr>
    <tr><td>68043</td><td>20/02/2026</td><td>FELIX HENRIQUE DE SOUZA E SILVA NOLASCO</td><td>4.233,14</td><td>0,00</td></tr>
    <tr><td>68044</td><td>21/02/2026</td><td>PAPELARIA &amp; CIA</td><td>1.000,50</td></tr>
    <tr><td colspan="4">Nenhum resultado encontrado</td></tr>
  </table>`;
  assertEquals(parseDespesasCamaraHtml(html), [
    { nr: "68043", data: "2026-02-20", credor: "FELIX HENRIQUE DE SOUZA E SILVA NOLASCO", valor: 4233.14 },
    { nr: "68044", data: "2026-02-21", credor: "PAPELARIA & CIA", valor: 1000.5 },
  ], "linhas");
});

Deno.test("empenho já gravado não é inserido de novo", () => {
  const existentes = indexarDespesasCamara([
    existente({ id: "a", descricao: "Empenho 68043", credor: "FELIX", data_pagamento: "2026-02-20", valor: "4233.14", mes: 2 }),
  ]);
  const plano = planejarDespesasCamara(
    [{ nr: "68043", data: "2026-02-20", credor: "FELIX", valor: 4233.14 }],
    existentes,
    2026,
    2,
    FONTE,
  );
  assertEquals(plano, { inserir: [], corrigir: [] }, "plano");
});

Deno.test("correção da Câmara no credor ou na data atualiza a mesma linha", () => {
  const existentes = indexarDespesasCamara([
    existente({ id: "a", descricao: "Empenho 68043", credor: "FELIX HENRIQUE DE SOUZA E SILVA", data_pagamento: "2026-02-20", valor: 4233.14, mes: 2 }),
    existente({ id: "b", descricao: "Empenho 68331", credor: "REPARAUTO", data_pagamento: "2026-06-26", valor: 297, mes: 6 }),
  ]);
  const fevereiro = planejarDespesasCamara(
    [{ nr: "68043", data: "2026-02-20", credor: "FELIX HENRIQUE DE SOUZA E SILVA NOLASCO", valor: 4233.14 }],
    existentes,
    2026,
    2,
    FONTE,
  );
  assertEquals(fevereiro, {
    inserir: [],
    corrigir: [{ id: "a", credor: "FELIX HENRIQUE DE SOUZA E SILVA NOLASCO", data_pagamento: "2026-02-20", valor: 4233.14, mes: 2 }],
  }, "credor corrigido");
  const junho = planejarDespesasCamara(
    [{ nr: "68331", data: "2026-06-19", credor: "REPARAUTO", valor: 297 }],
    existentes,
    2026,
    6,
    FONTE,
  );
  assertEquals(junho.corrigir, [{ id: "b", credor: "REPARAUTO", data_pagamento: "2026-06-19", valor: 297, mes: 6 }], "data corrigida");
});

Deno.test("empenho novo é inserido uma vez, mesmo repetido na leitura", () => {
  const d = { nr: "68500", data: "2026-11-03", credor: "FORNECEDOR", valor: 150 };
  const plano = planejarDespesasCamara([d, d], new Map(), 2026, 11, FONTE);
  assertEquals(plano.inserir, [{
    ano: 2026,
    mes: 11,
    credor: "FORNECEDOR",
    data_pagamento: "2026-11-03",
    valor: 150,
    descricao: "Empenho 68500",
    fonte_url: FONTE,
  }], "inserir");
  assertEquals(plano.corrigir, [], "corrigir");
});

Deno.test("sem número do empenho, a chave é credor, data e valor", () => {
  const existentes = indexarDespesasCamara([
    existente({ id: "a", credor: "SEM NUMERO", data_pagamento: "2026-03-10", valor: "80.00", mes: 3 }),
  ]);
  const plano = planejarDespesasCamara(
    [
      { nr: null, data: "2026-03-10", credor: "SEM NUMERO", valor: 80 },
      { nr: null, data: "2026-03-11", credor: "SEM NUMERO", valor: 80 },
    ],
    existentes,
    2026,
    3,
    FONTE,
  );
  assertEquals(plano.inserir.map((i) => i.data_pagamento), ["2026-03-11"], "só a data nova");
  assertEquals(plano.corrigir, [], "nada a corrigir");
});
