import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { extractComparativo, MUNICIPIOS_COMPARATIVO } from "../src/lib/agro-comparativo.ts";
import * as municipio from "../supabase/functions/_shared/municipio.ts";

const linha = (categoria: string, chave: string, valor: number | null) => ({ categoria, chave, valor });

// Vacas ordenhadas em 2025 (IBGE, PPM, tabela 94), lidas na API do SIDRA em 2026-12-29.
const VACAS_2025 = [
  linha("comparativo_leite", "viz_leite_5217104", 32000),
  linha("comparativo_leite", "viz_leite_5209101", 8700),
  linha("comparativo_leite", "viz_leite_5212105", 3500),
  linha("comparativo_leite", "viz_leite_5203500", 1578),
  linha("comparativo_leite", "viz_leite_5213806", 24600),
  linha("comparativo_leite", "viz_leite_5206503", 6000),
  linha("comparativo_leite", "viz_leite_5215306", 40000),
];

test("cada código recebe o nome do próprio município, do maior para o menor", () => {
  assert.deepEqual(extractComparativo(VACAS_2025, "comparativo_leite"), [
    { nome: "Orizona", valor: 40000 },
    { nome: "Piracanjuba", valor: 32000 },
    { nome: "Morrinhos", valor: 24600 },
    { nome: "Goiatuba", valor: 8700 },
    { nome: "Cromínia", valor: 6000 },
    { nome: "Joviânia", valor: 3500 },
    { nome: "Bom Jesus de Goiás", valor: 1578 },
  ]);
});

test("linha de município fora da lista não entra no gráfico", () => {
  const formosa = linha("comparativo_leite", "viz_leite_5208004", 5800);
  const nomes = extractComparativo([...VACAS_2025, formosa], "comparativo_leite").map(m => m.nome);
  assert.equal(nomes.length, 7);
  assert.ok(!nomes.includes("5208004"));
});

test("sem todos os municípios não há comparativo: a posição de Piracanjuba sairia errada", () => {
  const semOrizona = VACAS_2025.slice(0, -1);
  assert.deepEqual(extractComparativo(semOrizona, "comparativo_leite"), []);
  assert.deepEqual(extractComparativo([...semOrizona, linha("comparativo_leite", "viz_leite_5215306", null)], "comparativo_leite"), []);
  assert.deepEqual(extractComparativo([...semOrizona, semOrizona[0]], "comparativo_leite"), []);
});

test("o rebanho bovino usa o prefixo viz_ e não se mistura com o leite", () => {
  const bovinos = VACAS_2025.map(v => linha("comparativo_bovino", v.chave.replace("viz_leite_", "viz_"), v.valor! * 5));
  const comparativo = extractComparativo([...VACAS_2025, ...bovinos], "comparativo_bovino");
  assert.equal(comparativo.length, 7);
  assert.deepEqual(comparativo[0], { nome: "Orizona", valor: 200000 });
});

test("portal e coleta usam a mesma lista de municípios", () => {
  const daColeta = (municipio as Record<string, unknown>).MUNICIPIOS_COMPARATIVO_AGRO;
  assert.deepEqual(daColeta, MUNICIPIOS_COMPARATIVO);
  const sync = readFileSync(new URL("../supabase/functions/sync-agro/index.ts", import.meta.url), "utf8");
  assert.match(sync, /const vizinhosIds = Object\.keys\(MUNICIPIOS_COMPARATIVO_AGRO\)\.join\(","\);/);
  assert.match(sync, /const MUNICIPIO = PIRACANJUBA_IBGE;/);
  assert.doesNotMatch(sync, /\b52\d{5}\b/, "sync-agro não deve ter código IBGE literal");
});
