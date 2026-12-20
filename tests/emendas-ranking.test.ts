import assert from "node:assert/strict";
import test from "node:test";
import { ehAutoriaColetiva, rankingDeParlamentares } from "../src/lib/emendas.ts";

const emenda = (nome: string, empenhado: number, pago: number, esfera = "estadual") => ({
  parlamentar_nome: nome,
  parlamentar_esfera: esfera,
  valor_empenhado: empenhado,
  valor_pago: pago,
});

test("o ranking ordena pelo valor pago, e promessa sem pagamento não sobe ninguém", () => {
  const ranking = rankingDeParlamentares([
    emenda("Adriano do Baldy", 976392, 0, "federal"),
    emenda("Adriano do Baldy", 268449, 268449, "federal"),
    emenda("Amauri Ribeiro", 1260000, 1260000),
    emenda("Flávia Morais", 500000, 500000, "federal"),
  ]);
  assert.deepEqual(ranking.map((r) => r.nome), ["Amauri Ribeiro", "Flávia Morais", "Adriano do Baldy"]);
  assert.equal(ranking[2].pago, 268449);
  assert.equal(ranking[2].empenhado, 1244841);
  assert.equal(ranking[2].qtd, 2);
});

test("bancada, comissão, relator e repasse do governo ficam fora do ranking", () => {
  const ranking = rankingDeParlamentares([
    emenda("Bancada de Goiás", 480000, 480000, "federal"),
    emenda("Relator-Geral do Orçamento", 1313647, 1313647, "federal"),
    emenda("Comissão de Educação, Cultura e Esporte", 605971.37, 0, "federal"),
    emenda("Governo Federal / MDS", 12728909, 12728909, "federal"),
    emenda("Bia de Lima", 50000, 50000),
  ]);
  assert.deepEqual(ranking.map((r) => r.nome), ["Bia de Lima"]);
});

test("nome de deputado não é confundido com autoria coletiva", () => {
  assert.equal(ehAutoriaColetiva("Professor Alcides"), false);
  assert.equal(ehAutoriaColetiva("Bancada de Goiás"), true);
  assert.equal(ehAutoriaColetiva(null), false);
});
