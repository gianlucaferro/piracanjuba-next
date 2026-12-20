import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";
import vm from "node:vm";

// Troca da carga de emendas com uma tabela em memória: o que importa é o que sobra gravado depois de cada falha.

const base = new URL("../supabase/functions/", import.meta.url);
const CKAN = "https://dadosabertos.go.gov.br/dataset/emendas-parlamentares";
const SISLOG = "https://sislog.go.gov.br/emendas";
const FALHA = { message: "tempo esgotado" };

const naFonte = (quantas, objeto) => Array.from({ length: quantas }, (_, i) => ({
  "Numero Emenda": String(i), "Exercicio (Ano)": "2023", "Autor (Deputado)": "FULANO DE TAL", Objeto: `${objeto} ${i}`, "Funcao (Nome)": "SAÚDE",
}));
/** Cada linha com o próprio milissegundo, como gravava a versão anterior da função. */
const gravadas = (quantas, objeto, quando, extra = {}) => Array.from({ length: quantas }, (_, i) => ({
  id: `${objeto}-${i}`, parlamentar_esfera: "estadual", objeto: `${objeto} ${i}`, fonte_url: CKAN,
  atualizado_em: new Date(Date.parse(quando) + i).toISOString(), ...extra,
}));

/**
 * Tabela em memória com os filtros que a função usa. `falha(op, vez)` devolve "antes" (nada foi gravado)
 * ou "depois" (gravou, mas a resposta se perdeu).
 */
function tabelaEmMemoria(linhas, falha) {
  const vezes = {};
  return () => {
    let op = "select";
    let dados;
    let opcoes = {};
    let ordem;
    let limite = Infinity;
    const filtros = [];
    const like = (coluna, padrao) => (linha) => linha[coluna].includes(padrao.replaceAll("%", ""));
    const executar = () => {
      vezes[op] = (vezes[op] ?? 0) + 1;
      const quando = falha(op, vezes[op]);
      if (quando === "antes") return { data: null, error: FALHA, count: null };
      const escolhidas = linhas.filter((linha) => filtros.every((filtro) => filtro(linha)));
      if (op === "delete") for (const linha of escolhidas) linhas.splice(linhas.indexOf(linha), 1);
      if (op === "insert" || op === "upsert") {
        for (const nova of structuredClone(dados)) {
          const igual = linhas.find(({ id }) => id === nova.id);
          assert.ok(!igual || op === "upsert", "id repetido");
          if (igual) Object.assign(igual, nova);
          else linhas.push({ id: crypto.randomUUID(), ...nova });
        }
      }
      if (quando === "depois") return { data: null, error: FALHA, count: null };
      if (op !== "select") return { data: null, error: null };
      if (ordem) escolhidas.sort((a, b) => ordem.sinal * (Date.parse(a[ordem.coluna]) - Date.parse(b[ordem.coluna])));
      return { data: opcoes.head ? null : structuredClone(escolhidas.slice(0, limite)), error: null, count: opcoes.count ? escolhidas.length : null };
    };
    const consulta = {
      select(_colunas, escolha = {}) { opcoes = escolha; return this; },
      eq(coluna, valor) { filtros.push((linha) => linha[coluna] === valor); return this; },
      like(coluna, padrao) { filtros.push(like(coluna, padrao)); return this; },
      or(texto) {
        const partes = texto.split(",").map((parte) => {
          const [, coluna, padrao] = /^(\w+)\.like\.(.+)$/.exec(parte);
          return like(coluna, padrao);
        });
        filtros.push((linha) => partes.some((parte) => parte(linha)));
        return this;
      },
      lt(coluna, valor) { filtros.push((linha) => Date.parse(linha[coluna]) < Date.parse(valor)); return this; },
      gte(coluna, valor) { filtros.push((linha) => Date.parse(linha[coluna]) >= Date.parse(valor)); return this; },
      order(coluna, { ascending = true } = {}) { ordem = { coluna, sinal: ascending ? 1 : -1 }; return this; },
      limit(quantas) { limite = quantas; return this; },
      then(resolve, reject) { return Promise.resolve().then(executar).then(resolve, reject); },
    };
    for (const tipo of ["insert", "upsert", "delete"]) consulta[tipo] = function (valores) { op = tipo; dados = valores; return this; };
    return consulta;
  };
}

/** Uma execução da rotina sobre `linhas`, que fica com o que a função deixou gravado. */
async function sincronizar(linhas, fonte, falha = () => null) {
  const emendas = tabelaEmMemoria(linhas, falha);
  const registro = [];
  const env = { SUPABASE_URL: "https://projeto.test", SUPABASE_SERVICE_ROLE_KEY: "chave-interna", CRON_SECRET: "segredo" };
  const context = vm.createContext({
    console: { log() {}, warn() {}, error() {} }, Request, Response, Date, crypto,
    Deno: { env: { get: (nome) => env[nome] }, serve: (handler) => { context.handler = handler; } },
    createClient: () => ({
      from: (tabela) => tabela === "emendas_parlamentares" ? emendas() : { insert: async (valores) => { registro.push(valores.status); return { error: null }; } },
    }),
    fetch: async (url) => Response.json(String(url).includes("package_show")
      ? { success: true, result: { resources: [{ id: "r1", datastore_active: true }] } }
      : { success: true, result: { records: fonte.slice(Number(new URL(url).searchParams.get("offset"))).slice(0, 100) } }),
  });
  for (const arquivo of ["_shared/service-role-auth.ts", "sync-emendas/index.ts"]) {
    const texto = await readFile(new URL(arquivo, base), "utf8");
    vm.runInContext(stripTypeScriptTypes(texto.replace(/^import[\s\S]*?;\n/gm, "").replace(/^export /gm, "")), context, { filename: arquivo });
  }
  const resposta = await context.handler(new Request("https://projeto.test/f", { method: "POST", headers: { "x-cron-secret": "segredo" } }));
  return { status: resposta.status, registro };
}

const doObjeto = (linhas, objeto) => linhas.filter((linha) => linha.objeto.includes(objeto)).length;
const sempreNo = (tipo) => (op) => op === tipo ? "antes" : null;

test("falha ao apagar não deixa as duas cargas na página, e a execução seguinte volta ao certo", async () => {
  const linhas = gravadas(10, "Antiga", "2026-10-01T05:00:00Z");
  const primeira = await sincronizar(linhas, naFonte(9, "Nova"), sempreNo("delete"));
  assert.deepEqual([primeira.status, primeira.registro], [500, ["error"]]);
  assert.ok(linhas.length <= 10, `${linhas.length} linhas gravadas`);
  assert.ok([0, 9].includes(doObjeto(linhas, "Nova")));

  const segunda = await sincronizar(linhas, naFonte(9, "Nova"));
  assert.deepEqual([segunda.status, segunda.registro], [200, ["completed"]]);
  assert.deepEqual([linhas.length, doObjeto(linhas, "Nova")], [9, 9]);
});

test("tabela que já tem duas cargas volta a ter uma", async () => {
  const linhas = [...gravadas(10, "Antiga", "2026-07-01T05:00:00Z"), ...gravadas(9, "Dobrada", "2026-10-01T05:00:00Z")];
  assert.equal((await sincronizar(linhas, naFonte(9, "Nova"))).status, 200);
  assert.deepEqual([linhas.length, doObjeto(linhas, "Nova")], [9, 9]);
});

test("sobras de uma troca incompleta não contam na comparação com a fonte", async () => {
  const linhas = gravadas(20, "Antiga", "2026-07-01T05:00:00Z");
  await sincronizar(linhas, naFonte(10, "Nova"), sempreNo("delete"));
  assert.equal((await sincronizar(linhas, naFonte(9, "Outra"))).status, 200);
  assert.deepEqual([linhas.length, doObjeto(linhas, "Outra")], [9, 9]);
});

test("fonte vazia ou com menos da metade da última carga não troca nada", async () => {
  for (const quantas of [0, 4]) {
    const linhas = [...gravadas(10, "Sobra", "2026-07-01T05:00:00Z"), ...gravadas(10, "Atual", "2026-10-01T05:00:00Z")];
    const antes = structuredClone(linhas);
    const { status, registro } = await sincronizar(linhas, naFonte(quantas, "Nova"));
    assert.deepEqual([status, registro], [500, ["error"]]);
    assert.deepEqual(linhas, antes);
  }
});

test("linha avulsa mais nova que a carga não abre a trava contra a fonte incompleta", async () => {
  const comAvulsa = () => [...gravadas(40, "Atual", "2026-10-01T05:00:00Z"), ...gravadas(1, "Avulsa", "2026-11-05T14:00:00Z")];
  for (const quantas of [1, 19]) {
    const linhas = comAvulsa();
    const antes = structuredClone(linhas);
    const { status, registro } = await sincronizar(linhas, naFonte(quantas, "Nova"));
    assert.deepEqual([status, registro], [500, ["error"]], `${quantas} na fonte`);
    assert.deepEqual(linhas, antes);
  }
  const linhas = comAvulsa();
  assert.equal((await sincronizar(linhas, naFonte(39, "Nova"))).status, 200);
  assert.deepEqual([linhas.length, doObjeto(linhas, "Nova")], [39, 39]);
});

test("gravação que falha mantém a carga antiga inteira", async () => {
  const linhas = gravadas(10, "Antiga", "2026-10-01T05:00:00Z");
  const antes = structuredClone(linhas);
  assert.equal((await sincronizar(linhas, naFonte(9, "Nova"), (op) => /insert|upsert/.test(op) ? "antes" : null)).status, 500);
  assert.deepEqual(linhas, antes);
});

test("resposta perdida no meio da troca não esvazia nem dobra a tabela", async () => {
  for (const tipo of ["grava", "apaga"]) {
    const linhas = gravadas(10, "Antiga", "2026-10-01T05:00:00Z");
    await sincronizar(linhas, naFonte(9, "Nova"), (op) => op !== "select" && (op === "delete") === (tipo === "apaga") ? "depois" : null);
    assert.ok(linhas.length >= 9 && linhas.length <= 10, `${tipo}: ${linhas.length} linhas`);
    assert.equal((await sincronizar(linhas, naFonte(9, "Nova"))).status, 200);
    assert.deepEqual([linhas.length, doObjeto(linhas, "Nova")], [9, 9], tipo);
  }
});

test("falha passageira ao apagar se resolve na mesma execução", async () => {
  const linhas = gravadas(10, "Antiga", "2026-10-01T05:00:00Z");
  const { status } = await sincronizar(linhas, naFonte(9, "Nova"), (op, vez) => op === "delete" && vez === 1 ? "antes" : null);
  assert.equal(status, 200);
  assert.deepEqual([linhas.length, doObjeto(linhas, "Nova")], [9, 9]);
});

test("a troca cobre as duas fontes, aceita carga maior e não mexe no resto da tabela", async () => {
  const linhas = [
    ...gravadas(3, "Federal", "2026-10-01T05:00:00Z", { parlamentar_esfera: "federal" }),
    ...gravadas(2, "Manual", "2026-10-01T05:00:00Z", { fonte_url: "https://piracanjuba.go.gov.br/emendas" }),
    ...gravadas(4, "Sislog", "2026-10-01T05:00:00Z", { fonte_url: SISLOG }),
    ...gravadas(120, "Antiga", "2026-10-01T05:00:00Z"),
  ];
  assert.equal((await sincronizar(linhas, naFonte(150, "Nova"))).status, 200);
  assert.deepEqual(["Federal", "Manual", "Sislog", "Antiga", "Nova"].map((objeto) => doObjeto(linhas, objeto)), [3, 2, 0, 0, 150]);
  assert.equal(new Set(linhas.map(({ id }) => id)).size, 155);
});

test("primeira carga entra com a tabela vazia", async () => {
  const linhas = [];
  assert.equal((await sincronizar(linhas, naFonte(5, "Nova"))).status, 200);
  assert.equal(linhas.length, 5);
});
