import assert from "node:assert/strict";
import test, { mock } from "node:test";
import { extractHistoricoLeite, extractTrimestral } from "../src/lib/agro-series.ts";
import { efetivoBovino, producaoLeite } from "../src/lib/apis-externas/sidra.ts";

const linha = (categoria: string, chave: string, ano_referencia: number, valor: number, unidade = "Mil litros") => ({
  categoria, chave, ano_referencia, valor, unidade,
});

test("os trimestres saem em ordem no tempo, não pela ordem do rótulo", () => {
  const linhas = ["202602", "202401", "202501", "202404", "202402"].map(t =>
    linha("leite_trimestral_go", `leite_go_${t}`, Number(t.slice(0, 4)), Number(t)));
  assert.deepEqual(extractTrimestral(linhas, "leite_trimestral_go").map(d => d.trimestre),
    ["1ºT/2024", "2ºT/2024", "4ºT/2024", "1ºT/2025", "2ºT/2026"]);
});

test("o histórico do leite não mostra os anos estimados que ainda estiverem no banco", () => {
  assert.deepEqual(extractHistoricoLeite([
    linha("historico_leite", "leite_2016", 2016, 85500),
    linha("historico_leite", "leite_2015", 2015, 113233, "Mil litros (estimativa)"),
    linha("historico_leite", "leite_2017", 2017, 95000),
  ]), [{ ano: 2016, valor: 85500 }, { ano: 2017, valor: 95000 }]);
});

test("rebanho e leite da página de economia citam o ano do dado, não o código da cidade", async () => {
  const resposta = (v: string) => [{ V: "Valor", D1C: "Município (Código)", D3C: "Ano (Código)" }, { V: v, D1C: "5217104", D3C: "2025" }];
  const falso = mock.method(globalThis, "fetch", async (url: string | URL | Request) =>
    Response.json(resposta(String(url).includes("/t/74/") ? "82340" : "168000")));
  try {
    assert.deepEqual(await producaoLeite(), { ano: "2025", milLitros: 82340 });
    assert.deepEqual(await efetivoBovino(), { ano: "2025", cabecas: 168000 });
  } finally {
    falso.mock.restore();
  }
});
