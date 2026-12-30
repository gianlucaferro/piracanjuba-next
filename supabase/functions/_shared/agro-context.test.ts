/// <reference lib="deno.ns" />

import { type AgroContextRow, buildAgroContextRows } from "./agro-context.ts";

function assertEquals(actual: unknown, expected: unknown, label = "valor") {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${label}: esperado ${e}, recebido ${a}`);
}

const linha = (categoria: string, chave: string, valor_texto: string, ano_referencia: number): AgroContextRow => ({
  categoria,
  chave,
  valor_texto,
  ano_referencia,
});

// Ordem em que o banco devolve hoje: Goiás e comparativo antes de Piracanjuba, 2024 junto de 2025.
const LINHAS = [
  linha("abate_trimestral_go", "abate_bov_202601", "953 mil cabeças", 2026),
  linha("abate_trimestral_go", "abate_bov_202602", "1.077 mil cabeças", 2026),
  linha("comparativo_bovino", "viz_5213806", "Morrinhos: 263 mil", 2025),
  linha("lavoura", "soja", "283,5 mil ton", 2024),
  linha("lavoura", "soja", "381,8 mil ton", 2025),
  linha("pecuaria", "bovino", "168 mil", 2025),
  linha("pecuaria", "bovino", "167 mil", 2024),
  linha("producao_animal", "vacas_ordenhadas", "32 mil", 2025),
];

Deno.test("Piracanjuba vem primeiro e só com o ano mais novo de cada indicador", () => {
  assertEquals(buildAgroContextRows(LINHAS, 50), [
    "- [pecuaria] bovino: 168 mil (2025)",
    "- [producao_animal] vacas_ordenhadas: 32 mil (2025)",
    "- [lavoura] soja: 381,8 mil ton (2025)",
    "- [comparativo_bovino] viz_5213806: Morrinhos: 263 mil (2025)",
    "- [abate_trimestral_go] abate_bov_202602: 1.077 mil cabeças (2026)",
    "- [abate_trimestral_go] abate_bov_202601: 953 mil cabeças (2026)",
  ]);
});

Deno.test("o limite corta primeiro o que não é de Piracanjuba", () => {
  assertEquals(buildAgroContextRows(LINHAS, 3).map((l) => l.split("]")[0]), [
    "- [pecuaria",
    "- [producao_animal",
    "- [lavoura",
  ]);
});

Deno.test("comparativo com município fora da lista não chega à IA; categoria nova vai para o fim", () => {
  const formosa = linha("comparativo_bovino", "viz_5208004", "Goiatuba: 265 mil", 2025);
  const itaucu = linha("comparativo_leite", "viz_leite_5211404", "Joviânia: 4 mil vacas", 2025);
  const nova = linha("piscicultura", "tilapia", "10 ton", 2025);
  const linhas = buildAgroContextRows([nova, formosa, itaucu, ...LINHAS], 50);
  assertEquals(linhas.some((l) => l.includes("Goiatuba")), false, "linha de Formosa");
  assertEquals(linhas.some((l) => l.includes("Joviânia")), false, "linha de Itauçu");
  assertEquals(linhas.at(-1), "- [piscicultura] tilapia: 10 ton (2025)");
});
