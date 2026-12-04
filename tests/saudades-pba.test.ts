import assert from "node:assert/strict";
import { test } from "node:test";
import { NOTAS_DE_FALECIMENTO } from "../src/data/saudadesPba.ts";

test("cada publicação tem uma âncora única e datas válidas, em ordem de consulta", () => {
  const ids = new Set<string>();
  let anterior = "9999-12-31";
  for (const nota of NOTAS_DE_FALECIMENTO) {
    assert.match(nota.publicacao, /^[\w-]+$/);
    assert(!ids.has(nota.publicacao), `Publicação repetida: ${nota.publicacao}`);
    ids.add(nota.publicacao);
    for (const data of [nota.publicadoEm, nota.falecimento]) {
      if (data === null) continue;
      assert.match(data, /^\d{4}-\d{2}-\d{2}$/);
      assert.equal(new Date(`${data}T12:00:00Z`).toISOString().slice(0, 10), data);
    }
    if (nota.falecimento) assert(nota.falecimento <= nota.publicadoEm, nota.nome);
    const data = nota.falecimento ?? nota.publicadoEm;
    assert(data <= anterior, `Nota fora de ordem: ${nota.nome}`);
    anterior = data;
  }
});

test("notas de outra fonte apontam para a publicação original, sem foto incorporada", () => {
  for (const nota of NOTAS_DE_FALECIMENTO) {
    if (!nota.fonte) continue;
    const url = new URL(nota.fonte.url);
    assert.equal(url.protocol, "https:", nota.nome);
    assert.equal(nota.incorporavel, false, nota.nome);
    assert(nota.fonte.nome.trim(), `Fonte sem nome: ${nota.nome}`);
    if (url.hostname === "www.facebook.com") assert.equal(nota.publicacao, `fb-${url.pathname.slice(1)}`, nota.nome);
  }
});

test("cada pessoa aparece uma só vez no arquivo", () => {
  const vistos = new Map<string, string>();
  for (const nota of NOTAS_DE_FALECIMENTO) {
    const chave = nota.nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    assert(!vistos.has(chave), `${nota.nome} aparece em ${vistos.get(chave)} e em ${nota.publicacao}`);
    vistos.set(chave, nota.publicacao);
  }
});
