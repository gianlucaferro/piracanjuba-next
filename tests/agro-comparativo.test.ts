import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { extractComparativo, MUNICIPIOS_COMPARATIVO, VIZINHOS_DE_PIRACANJUBA } from "../src/lib/agro-comparativo.ts";
import * as municipio from "../supabase/functions/_shared/municipio.ts";

const linha = (categoria: string, chave: string, valor: number | null) => ({ categoria, chave, valor });

// Vacas ordenhadas em 2025 (IBGE, PPM, tabela 94), lidas na API do SIDRA em 2026-12-29.
const VACAS_2025 = [
  linha("comparativo_leite", "viz_leite_5217104", 32000), // Piracanjuba
  linha("comparativo_leite", "viz_leite_5203302", 22000), // Bela Vista de Goiás
  linha("comparativo_leite", "viz_leite_5204508", 9581), // Caldas Novas
  linha("comparativo_leite", "viz_leite_5206305", 2930), // Cristianópolis
  linha("comparativo_leite", "viz_leite_5209705", 8600), // Hidrolândia
  linha("comparativo_leite", "viz_leite_5212600", 4500), // Mairipotaba
  linha("comparativo_leite", "viz_leite_5213806", 24600), // Morrinhos
  linha("comparativo_leite", "viz_leite_5217708", 25700), // Pontalina
  linha("comparativo_leite", "viz_leite_5218391", 2800), // Professor Jamil
  linha("comparativo_leite", "viz_leite_5219209", 9350), // Santa Cruz de Goiás
];

test("cada código recebe o nome do próprio município, do maior para o menor", () => {
  assert.deepEqual(extractComparativo(VACAS_2025, "comparativo_leite"), [
    { nome: "Piracanjuba", valor: 32000 },
    { nome: "Pontalina", valor: 25700 },
    { nome: "Morrinhos", valor: 24600 },
    { nome: "Bela Vista de Goiás", valor: 22000 },
    { nome: "Caldas Novas", valor: 9581 },
    { nome: "Santa Cruz de Goiás", valor: 9350 },
    { nome: "Hidrolândia", valor: 8600 },
    { nome: "Mairipotaba", valor: 4500 },
    { nome: "Cristianópolis", valor: 2930 },
    { nome: "Professor Jamil", valor: 2800 },
  ]);
});

test("linha de município fora da lista não entra no gráfico", () => {
  const formosa = linha("comparativo_leite", "viz_leite_5208004", 5800);
  const nomes = extractComparativo([...VACAS_2025, formosa], "comparativo_leite").map(m => m.nome);
  assert.equal(nomes.length, 10);
  assert.ok(!nomes.includes("5208004"));
});

test("sem todos os municípios não há comparativo: a posição de Piracanjuba sairia errada", () => {
  const semSantaCruz = VACAS_2025.filter(v => !v.chave.endsWith("5219209"));
  assert.deepEqual(extractComparativo(semSantaCruz, "comparativo_leite"), []);
  assert.deepEqual(extractComparativo([...semSantaCruz, linha("comparativo_leite", "viz_leite_5219209", null)], "comparativo_leite"), []);
  assert.deepEqual(extractComparativo([...semSantaCruz, semSantaCruz[0]], "comparativo_leite"), []);
});

test("o rebanho bovino usa o prefixo viz_ e não se mistura com o leite", () => {
  const bovinos = VACAS_2025.map(v => linha("comparativo_bovino", v.chave.replace("viz_leite_", "viz_"), v.valor! * 5));
  const comparativo = extractComparativo([...VACAS_2025, ...bovinos], "comparativo_bovino");
  assert.equal(comparativo.length, 10);
  assert.deepEqual(comparativo[0], { nome: "Piracanjuba", valor: 160000 });
});

test("o comparativo é com as nove cidades que fazem divisa com Piracanjuba", () => {
  assert.deepEqual(VIZINHOS_DE_PIRACANJUBA, [
    "Bela Vista de Goiás", "Caldas Novas", "Cristianópolis", "Hidrolândia", "Mairipotaba",
    "Morrinhos", "Pontalina", "Professor Jamil", "Santa Cruz de Goiás",
  ]);
});

test("portal e coleta usam a mesma lista de municípios", () => {
  const daColeta = (municipio as Record<string, unknown>).MUNICIPIOS_COMPARATIVO_AGRO;
  assert.deepEqual(daColeta, MUNICIPIOS_COMPARATIVO);
  const sync = readFileSync(new URL("../supabase/functions/sync-agro/index.ts", import.meta.url), "utf8");
  assert.match(sync, /const vizinhosIds = Object\.keys\(MUNICIPIOS_COMPARATIVO_AGRO\)\.join\(","\);/);
  assert.match(sync, /const MUNICIPIO = PIRACANJUBA_IBGE;/);
  assert.doesNotMatch(sync, /\b52\d{5}\b/, "sync-agro não deve ter código IBGE literal");
});
