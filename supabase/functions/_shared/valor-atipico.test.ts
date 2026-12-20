/// <reference lib="deno.ns" />
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { avisoValorAtipico } from "./valor-atipico.ts";

Deno.test("valor atípico: só avisa a partir de dez vezes a mediana", () => {
  assertEquals(avisoValorAtipico(159_999, 16_000, 6_622), "");
  const aviso = avisoValorAtipico(160_000, 16_000, 6_622).replace(/\s/g, " ");
  assert(aviso.includes("R$ 16.000,00") && aviso.includes("10,0 vezes") && aviso.includes("6.622 contratos"), aviso);
});

Deno.test("valor atípico: sem valor ou sem mediana não inventa comparação", () => {
  for (const [valor, mediana] of [[null, 100], ["abc", 100], [1_000, 0], [1_000, null], [1_000, NaN]] as const) {
    assertEquals(avisoValorAtipico(valor, mediana, 10), "");
  }
});
