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
