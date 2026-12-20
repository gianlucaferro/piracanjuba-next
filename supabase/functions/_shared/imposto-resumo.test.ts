/// <reference lib="deno.ns" />
import { assertEquals, assertNotEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { chaveImposto, lerPedidoImposto, totaisImposto } from "./imposto-resumo.ts";

const HOJE = new Date("2026-12-19T12:00:00Z");

Deno.test("imposto: aceita só cartão que existe na página e ano possível", () => {
  assertEquals(lerPedidoImposto({ categoria: "IPTU", anoAtual: 2025 }, HOJE), { categoria: "IPTU", ano: 2025 });
  assertEquals(lerPedidoImposto({ categoria: "Receita Total", anoAtual: 2026 }, HOJE), { categoria: "Receita Total", ano: 2026 });
  for (
    const corpo of [
      null, {}, { categoria: "IPTU" }, { categoria: "x".repeat(1_000_000), anoAtual: 2025 }, { categoria: "constructor", anoAtual: 2025 },
      { categoria: "IPTU", anoAtual: "2025" }, { categoria: "IPTU", anoAtual: 2025.5 }, { categoria: "IPTU", anoAtual: 1999 }, { categoria: "IPTU", anoAtual: 2027 },
    ]
  ) assertEquals(lerPedidoImposto(corpo, HOJE), null);
});

const linhas = [
  { tipo: "receita_propria", categoria: "IPTU", ano: 2025, valor: 100 },
  { tipo: "receita_propria", categoria: "IPTU", ano: 2025, valor: "50.5" },
  { tipo: "receita_propria", categoria: "ISSQN", ano: 2025, valor: 200 },
  { tipo: "repasse_federal", categoria: "FPM", ano: 2025, valor: 1000 },
  { tipo: "receita_propria", categoria: "IPTU", ano: 2024, valor: 80 },
  { tipo: "receita_propria", categoria: "IPTU", ano: 2025, valor: null },
];

Deno.test("imposto: soma do banco igual à dos cartões da página", () => {
  assertEquals(totaisImposto(linhas, { categoria: "IPTU", ano: 2025 }), { atual: 150.5, anterior: 80 });
  assertEquals(totaisImposto(linhas, { categoria: "ISSQN (ISS)", ano: 2025 }), { atual: 200, anterior: 0 });
  assertEquals(totaisImposto(linhas, { categoria: "Arrecadação Própria Total", ano: 2025 }), { atual: 350.5, anterior: 80 });
  assertEquals(totaisImposto(linhas, { categoria: "Receita Total", ano: 2025 }), { atual: 1350.5, anterior: 80 });
});

Deno.test("imposto: a chave do cache muda com o valor do ano ou do ano anterior", () => {
  const chave = chaveImposto("IPTU", { atual: 0.1 + 0.2, anterior: 80 });
  assertEquals(chave, chaveImposto("IPTU", { atual: 0.3, anterior: 80 }));
  assertNotEquals(chave, chaveImposto("IPTU", { atual: 0.31, anterior: 80 }));
  assertNotEquals(chave, chaveImposto("IPTU", { atual: 0.3, anterior: 81 }));
  assertNotEquals(chave, chaveImposto("ITBI", { atual: 0.3, anterior: 80 }));
});
