import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";

const catalog = JSON.parse(readFileSync(new URL("../src/data/previas-zap.json", import.meta.url), "utf8"));
const publicRoot = new URL("../public/", import.meta.url);
const slugs = catalog.map((p) => p.slug);

test("cada prévia tem um endereço distinto, WhatsApp brasileiro e identidade própria", () => {
  assert.equal(new Set(slugs).size, slugs.length);
  const phones = new Set();
  for (const company of catalog) {
    assert.match(company.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(!["vitorinoperfumes", "apareca", "aparecaai"].includes(company.slug.replaceAll("-", "")));
    assert.ok(company.nome && company.categoria && company.atividade && company.resumo);
    // Sem telefone público, a ficha precisa de outro canal público (Grupo Agro França: Instagram).
    assert.ok(company.telefones.length > 0 || company.instagram || company.site, company.nome + " sem canal de contato");
    for (const number of company.telefones) {
      assert.match(number, /^55[1-9]\d(?:9\d{8}|[2-5]\d{7})$/, company.nome);
      assert.ok(!phones.has(number), company.nome + " repete uma linha comercial");
      phones.add(number);
    }
  }
});

test("mídia de cada prévia e cartão de WhatsApp estão publicados no próprio site", () => {
  const cards = readdirSync(new URL("marcas-zap/compartilhar/", publicRoot));
  assert.deepEqual(cards.sort(), slugs.map((slug) => slug + ".jpg").sort());
  for (const company of catalog) {
    for (const path of [company.logo, company.foto, "/marcas-zap/compartilhar/" + company.slug + ".jpg"].filter(Boolean)) {
      assert.match(path, /^\/marcas-zap\/[\w./-]+$/);
      assert.ok(existsSync(new URL("." + path, publicRoot)), path);
    }
    for (const url of [company.site, company.instagram, company.facebook, company.mapa].filter(Boolean)) {
      assert.ok(["https:", "http:"].includes(new URL(url).protocol), url);
    }
  }
});

// Quem pediu para sair não pode voltar num lote novo de fichas, nem com outro slug
// ou outro cadastro: o telefone também conta. Para readmitir uma empresa que pediu
// para voltar, retire a entrada dela da lista.
test("empresa que pediu a retirada não volta ao guia", () => {
  const retiradas = JSON.parse(readFileSync(new URL("../scripts/zap-pba/empresas-retiradas.json", import.meta.url), "utf8"));
  const vinculos = Object.entries(JSON.parse(readFileSync(new URL("../src/data/zap-pba-paginas.json", import.meta.url), "utf8")));
  const linha = (telefone) => telefone.replace(/\D/g, "").slice(-11);
  assert.ok(retiradas.length > 0);
  for (const { slug, cadastros, telefones, retiradaEm } of retiradas) {
    assert.match(retiradaEm, /^\d{4}-\d{2}-\d{2}$/);
    const linhas = new Set(telefones.map(linha));
    const ficha = catalog.find((item) => item.slug === slug || item.telefones.some((telefone) => linhas.has(linha(telefone))));
    assert.equal(ficha, undefined, slug + " voltou ao catálogo");
    const vinculo = vinculos.find(([id, pagina]) => cadastros.includes(id) || pagina === "/zap-pba/" + slug);
    assert.equal(vinculo, undefined, slug + " voltou aos vínculos do guia");
  }
});
