import assert from "node:assert/strict";
import test from "node:test";
import { artigoCorrespondeABusca, rotuloArtigoLeiOrganica } from "../supabase/functions/_shared/lei-organica.ts";

test("o selo distingue os artigos comuns, os com letra e os das Disposições Transitórias", () => {
  assert.equal(rotuloArtigoLeiOrganica(17), "17");
  assert.equal(rotuloArtigoLeiOrganica(1701), "17-A");
  assert.equal(rotuloArtigoLeiOrganica(1702), "17-B");
  assert.equal(rotuloArtigoLeiOrganica(20101), "201-A");
  assert.equal(rotuloArtigoLeiOrganica(20102), "201-B");
  assert.equal(rotuloArtigoLeiOrganica(21801), "218-A");
  assert.equal(rotuloArtigoLeiOrganica(9001), "1 (Disposições Transitórias)");
  assert.equal(rotuloArtigoLeiOrganica(9016), "16 (Disposições Transitórias)");
  assert.equal(rotuloArtigoLeiOrganica(null), "s/n");
});

test("a busca aceita as duas grafias do artigo com letra e os campos textuais", () => {
  const artigo = { artigo_numero: 1701, artigo_texto: "Reunião", titulo: "Organização", capitulo: "Poder", secao: null };
  for (const termo of ["art. 17-a", "artigo 17-A", "17-A", "reunião", "organização", "poder", ""]) {
    assert.ok(artigoCorrespondeABusca(artigo, termo), termo);
  }
  assert.equal(artigoCorrespondeABusca(artigo, "artigo 17-B"), false);
  assert.equal(artigoCorrespondeABusca(artigo, "art. 1701"), false);
});
