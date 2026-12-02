/// <reference lib="deno.ns" />

import { PIRACANJUBA_IBGE } from "./municipio.ts";
import { PIRACANJUBA_IBGE as PIRACANJUBA_IBGE_BENEFICIOS } from "./portal-transparencia-beneficios.ts";

function assertEquals(actual: unknown, expected: unknown, label = "valor") {
  if (actual !== expected) {
    throw new Error(`${label}: esperado ${JSON.stringify(expected)}, recebido ${JSON.stringify(actual)}`);
  }
}

Deno.test("código IBGE de Piracanjuba-GO é 5217104 (o de Piranhas-GO gravava dados errados)", () => {
  assertEquals(PIRACANJUBA_IBGE, "5217104", "PIRACANJUBA_IBGE");
});

Deno.test("benefícios sociais usam a mesma constante do município", () => {
  assertEquals(PIRACANJUBA_IBGE_BENEFICIOS, PIRACANJUBA_IBGE, "PIRACANJUBA_IBGE de benefícios");
});
