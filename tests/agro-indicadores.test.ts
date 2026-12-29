import assert from "node:assert/strict";
import test from "node:test";
import { indicadoresMaisRecentes } from "../src/lib/agro-indicadores.ts";

const linha = (categoria: string, chave: string, ano_referencia: number, valor: number) => ({
  categoria,
  chave,
  ano_referencia,
  valor,
});

const bovino2024 = linha("pecuaria", "bovino", 2024, 167000);
const bovino2025 = linha("pecuaria", "bovino", 2025, 168000);
const soja2024 = linha("lavoura", "soja", 2024, 283500);
const soja2025 = linha("lavoura", "soja", 2025, 381800);

const anoPorChave = (linhas: ReturnType<typeof linha>[]) =>
  Object.fromEntries(indicadoresMaisRecentes(linhas).map((l) => [`${l.categoria}:${l.chave}`, l.ano_referencia]));

test("vale o ano mais novo quando o banco devolve do mais novo para o mais antigo", () => {
  assert.deepEqual(anoPorChave([bovino2025, soja2025, bovino2024, soja2024]), {
    "pecuaria:bovino": 2025,
    "lavoura:soja": 2025,
  });
});

test("vale o ano mais novo quando o banco devolve do mais antigo para o mais novo", () => {
  assert.deepEqual(anoPorChave([bovino2024, soja2024, bovino2025, soja2025]), {
    "pecuaria:bovino": 2025,
    "lavoura:soja": 2025,
  });
});

test("cada município do comparativo aparece uma vez só, com o valor do ano mais novo", () => {
  const linhas = [
    linha("comparativo_bovino", "viz_5217104", 2024, 167000),
    linha("comparativo_bovino", "viz_5213707", 2025, 236585),
    linha("comparativo_bovino", "viz_5217104", 2025, 168000),
    linha("comparativo_bovino", "viz_5213707", 2024, 232460),
  ];
  assert.deepEqual(
    indicadoresMaisRecentes(linhas).map((l) => [l.chave, l.valor]),
    [["viz_5217104", 168000], ["viz_5213707", 236585]],
  );
});

test("a série histórica, que tem uma chave por ano, continua completa", () => {
  const serie = [2023, 2024, 2025].map((ano) => linha("historico_bovino", `bovino_${ano}`, ano, ano * 10));
  assert.deepEqual(indicadoresMaisRecentes(serie), serie);
});

test("a mesma chave em categorias diferentes não se mistura", () => {
  const linhas = [linha("pecuaria", "leite", 2025, 1), linha("producao_animal", "leite", 2024, 2)];
  assert.deepEqual(indicadoresMaisRecentes(linhas), linhas);
});
