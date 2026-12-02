/// <reference lib="deno.ns" />

import { ANO_INICIAL_SICONFI, rgfCamaraCoerente } from "./siconfi-serie.ts";

function assertEquals(actual: unknown, expected: unknown, label = "valor") {
  if (actual !== expected) {
    throw new Error(`${label}: esperado ${JSON.stringify(expected)}, recebido ${JSON.stringify(actual)}`);
  }
}

// Valores declarados por Piracanjuba no RGF Anexo 01 (SICONFI, consultado em 2026-12-02).
const PREFEITURA_2023 = { rcl: 114_773_810.76, periodo: "Q3" };
const CAMARA_2023 = { rcl: 23_588_755.32, periodo: "Q3" };
const PREFEITURA_2025 = { rcl: 150_131_285.23, periodo: "Q3" };
const CAMARA_2025 = { rcl: 147_896_421.65, periodo: "Q3" };

Deno.test("séries do SICONFI começam em 2022", () => {
  assertEquals(ANO_INICIAL_SICONFI, 2022, "ANO_INICIAL_SICONFI");
});

Deno.test("RGF da Câmara com RCL muito abaixo da Prefeitura é descartado (2023)", () => {
  assertEquals(rgfCamaraCoerente(CAMARA_2023, PREFEITURA_2023), false, "2023");
});

Deno.test("RGF da Câmara com RCL próxima da Prefeitura é mantido (2025, 1,5% de diferença)", () => {
  assertEquals(rgfCamaraCoerente(CAMARA_2025, PREFEITURA_2025), true, "2025");
});

Deno.test("sem RGF da Prefeitura no mesmo período, o da Câmara é mantido", () => {
  assertEquals(rgfCamaraCoerente(CAMARA_2023, undefined), true, "sem referência");
  assertEquals(rgfCamaraCoerente(CAMARA_2023, { ...PREFEITURA_2023, periodo: "Q2" }), true, "período diferente");
});

Deno.test("RCL da Câmara zerada ou ausente é descartada quando há referência", () => {
  assertEquals(rgfCamaraCoerente({ rcl: 0, periodo: "Q3" }, PREFEITURA_2023), false, "zero");
  assertEquals(rgfCamaraCoerente({ rcl: Number.NaN, periodo: "Q3" }, PREFEITURA_2023), false, "NaN");
});

Deno.test("limite de 10% é inclusivo", () => {
  assertEquals(rgfCamaraCoerente({ rcl: 90, periodo: "Q3" }, { rcl: 100, periodo: "Q3" }), true, "10% abaixo");
  assertEquals(rgfCamaraCoerente({ rcl: 89.9, periodo: "Q3" }, { rcl: 100, periodo: "Q3" }), false, "10,1% abaixo");
});
