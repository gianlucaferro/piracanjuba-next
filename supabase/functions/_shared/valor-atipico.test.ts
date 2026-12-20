/// <reference lib="deno.ns" />
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { avisoValorAtipico, faixaAtipica, medianaDe } from "./valor-atipico.ts";

Deno.test("valor atípico: só avisa a partir de dez vezes a mediana", () => {
  assertEquals(avisoValorAtipico(159_999, 16_000, 6_622), "");
  const aviso = avisoValorAtipico(160_000, 16_000, 6_622).replace(/\s/g, " ");
  assert(aviso.includes("R$ 16.000,00") && aviso.includes("10,0 vezes") && aviso.includes("6.622 contratos"), aviso);
});

Deno.test("faixa do atípico: só muda quando a conta muda de tamanho, e acompanha o aviso", () => {
  for (const [vezes, faixa] of [[9.99, false], [10, 10], [19.9, 10], [20, 20], [49.9, 20], [50, 50], [99, 50], [100, 100], [5_000, 1_000]] as const) {
    assertEquals(faixaAtipica(vezes * 1_000, 1_000), faixa, String(vezes));
    assertEquals(avisoValorAtipico(vezes * 1_000, 1_000, 301) !== "", faixa !== false, String(vezes));
  }
  assertEquals([faixaAtipica(null, 100), faixaAtipica(1_000, null), faixaAtipica(1_000, 0)], [false, false, false]);
});

const faixaDe = (valores: number[]) => (de: number, ate: number) =>
  Promise.resolve({ data: valores.slice(de, ate + 1).map((valor) => ({ valor })), error: null });

Deno.test("mediana: meio de lista ímpar e média dos dois do meio em lista par", async () => {
  assertEquals(await medianaDe(3, faixaDe([10, 20, 300])), 20);
  assertEquals(await medianaDe(4, faixaDe([10_000, 20_000, 40_000, 300_000])), 30_000);
  assertEquals(await medianaDe(1, faixaDe([7])), 7);
});

Deno.test("mediana: sem contagem, com erro ou resposta incompleta não há comparação", async () => {
  assertEquals(await medianaDe(null, faixaDe([1])), null);
  assertEquals(await medianaDe(0, faixaDe([])), null);
  assertEquals(await medianaDe(4, () => Promise.resolve({ data: null, error: { message: "x" } })), null);
  assertEquals(await medianaDe(4, faixaDe([1, 2])), null);
});

Deno.test("valor atípico: sem valor ou sem mediana não inventa comparação", () => {
  for (const [valor, mediana] of [[null, 100], ["abc", 100], [1_000, 0], [1_000, null], [1_000, NaN]] as const) {
    assertEquals(avisoValorAtipico(valor, mediana, 10), "");
  }
});
