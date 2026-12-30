import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { fileURLToPath } from "node:url";
import { before, test } from "node:test";
import vm from "node:vm";
import { MUNICIPIOS_COMPARATIVO_AGRO, PIRACANJUBA_IBGE } from "../supabase/functions/_shared/municipio.ts";

const caminho = nome => fileURLToPath(new URL(`../${nome}`, import.meta.url));
// Respostas da API do SIDRA (tabelas 74, 94, 1086 e 5457) lidas em 2026-12-29, só com os campos usados.
const SIDRA = JSON.parse(readFileSync(caminho("tests/fixtures/sidra-agro.json"), "utf8"));

/** Imita o SIDRA: responde só o que a URL pede, com a linha de cabeçalho na frente. */
function sidra(url) {
  const partes = decodeURIComponent(new URL(url).pathname).split("/").slice(2);
  const pedido = Object.fromEntries(Array.from({ length: partes.length / 2 }, (_, i) => [partes[2 * i], partes[2 * i + 1]]));
  const lista = nome => pedido[nome]?.split(",");
  const classe = Object.keys(pedido).find(nome => /^c\d/.test(nome));
  const linhas = (SIDRA[pedido.t] ?? []).filter(l =>
    (lista("n6") ?? lista("n3")).includes(l.D1C) && lista("v").includes(l.D2C) &&
    // Sem classificação no pedido, a tabela 74 devolve só o total (0).
    (classe ? lista(classe).includes(l.D4C) : pedido.t !== "74" || l.D4C === "0"));
  const periodos = [...new Set(linhas.map(l => l.D3C))].sort().slice(-Number(pedido.p.replace("last ", "")));
  return [{ V: "Valor" }, ...linhas.filter(l => periodos.includes(l.D3C))];
}

let gravadas;
before(async () => {
  gravadas = [];
  const fonte = readFileSync(caminho("supabase/functions/sync-agro/index.ts"), "utf8");
  const caixa = {
    console: { log() {}, error() {} }, Response, URL,
    exigirRotina: () => null, MUNICIPIOS_COMPARATIVO_AGRO, PIRACANJUBA_IBGE,
    fetch: async url => ({ json: async () => sidra(url) }),
    createClient: () => ({ from: () => ({ upsert: async linha => { gravadas.push(linha); return { error: null }; } }) }),
    Deno: { env: { get: () => "fixture-sem-segredo" }, serve: tratador => { caixa.tratador = tratador; } },
  };
  vm.runInNewContext(stripTypeScriptTypes(fonte.replace(/^import[\s\S]*?;\n/gm, "")), caixa);
  const resposta = await caixa.tratador(new Request("http://x/", { method: "POST" }));
  assert.equal((await resposta.json()).success, true);
});

const achar = (categoria, chave) => {
  const l = gravadas.find(g => g.categoria === categoria && g.chave === chave);
  return l && [l.valor, l.valor_texto, l.unidade, l.ano_referencia];
};

test("leite, ovos e mel vêm da tabela oficial do IBGE, com a unidade certa", () => {
  assert.deepEqual(achar("producao_animal", "leite"), [82340, "82,3 mi litros", "Mil litros", 2025]);
  assert.deepEqual(achar("producao_animal", "leite_valor"), [208320, "R$ 208 mi", "Mil Reais", 2025]);
  assert.deepEqual(achar("producao_animal", "ovos"), [212, "212 mil dz", "Mil dúzias", 2025]);
  assert.deepEqual(achar("producao_animal", "ovos_valor"), [1799, "R$ 2 mi", "Mil Reais", 2025]);
  assert.deepEqual(achar("producao_animal", "mel"), [3500, "3,5 ton", "Quilogramas", 2025]);
  assert.deepEqual(achar("producao_animal", "mel_valor"), [98, "R$ 98 mil", "Mil Reais", 2025]);
});

test("os totais em reais são os do IBGE: produção animal, que já traz o leite, e todas as lavouras", () => {
  assert.deepEqual(achar("pecuaria", "valor_producao_animal"), [210301, "R$ 210 mi", "Mil Reais", 2025]);
  assert.deepEqual(achar("lavoura", "total_valor"), [924968, "R$ 925 mi", "Mil Reais", 2025]);
  assert.deepEqual(achar("lavoura", "total_area"), [117177, "117.177 ha", "Hectares", 2025]);
  assert.equal(achar("lavoura", "total"), undefined);
});

test("a coleta não grava mais estimativa de leite", () => {
  assert.deepEqual(gravadas.filter(g => /estimativa/.test(g.unidade) || g.chave === "leite_estimado").map(g => g.chave), []);
  assert.deepEqual(achar("producao_animal", "vacas_ordenhadas"), [32000, "32 mil", "Cabeças", 2025]);
});

test("o histórico do leite é o oficial e cobre desde 2015, para não sobrar ano estimado", () => {
  const serie = gravadas.filter(g => g.categoria === "historico_leite").map(g => [g.ano_referencia, g.valor]);
  assert.deepEqual(serie.sort((a, b) => a[0] - b[0]), [
    [2015, 105805], [2016, 85500], [2017, 95000], [2018, 94878], [2019, 94975], [2020, 95100],
    [2021, 95800], [2022, 84101], [2023, 83500], [2024, 81578], [2025, 82340],
  ]);
});

test("leite trimestral de Goiás está em milhões de litros", () => {
  assert.deepEqual(achar("leite_trimestral_go", "leite_go_202601"), [547359, "547,4 mi litros", "Mil litros", 2026]);
});

test("o comparativo leva o número exato: arredondado, Hidrolândia e Santa Cruz empatariam em 9 mil vacas", () => {
  assert.equal(achar("comparativo_leite", "viz_leite_5209705")[1], "Hidrolândia: 8.600 vacas");
  assert.equal(achar("comparativo_leite", "viz_leite_5219209")[1], "Santa Cruz de Goiás: 9.350 vacas");
  assert.equal(achar("comparativo_bovino", "viz_5219209")[1], "Santa Cruz de Goiás: 73.000 cabeças");
});
