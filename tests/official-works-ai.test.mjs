import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { stripTypeScriptTypes } from "node:module";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { test } from "node:test";
import { safeSourceUrl } from "../supabase/functions/_shared/chatbot-sources.ts";
import { readAdminActionBody, AdminBodyTooLargeError } from "../supabase/functions/_shared/admin-session-auth.ts";
import { buildAgroContextRows } from "../supabase/functions/_shared/agro-context.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const official = Array.from({ length: 20 }, (_, id) => ({
  nome: `Obra oficial ${id}`, origem_chave: `prefeitura:nucleogov:obra:1:${id}`,
  status: "Concluída", valor: 100, local: "Centro", empresa: "Empresa fixture",
  fonte_url: "https://acessoainformacao.piracanjuba.go.gov.br/cidadao/informacao/obras",
}));
const legacy = Array.from({ length: 48 }, (_, id) => ({
  nome: `Obra inferida LEGADA ${id}`, origem_chave: null, status: "Em andamento",
}));

// A tabela real tem linhas "historico%", que a consulta exclui antes de chegar aqui.
const agro = JSON.parse(await readFile(new URL("fixtures/agro-indicadores.json", import.meta.url), "utf8"))
  .filter(linha => !linha.categoria.startsWith("historico"));

function clientFor(works, unavailable = false) {
  const traces = [];
  return {
    traces,
    from(table) {
      const trace = { table, operations: [] };
      traces.push(trace);
      let rows = table === "obras" ? works : table === "agro_indicadores" ? agro : [];
      let countRequested = false, head = false, max = Infinity;
      const builder = {
        select(_columns, options = {}) { countRequested = options.count === "exact"; head = !!options.head; return this; },
        like(column, pattern) {
          trace.operations.push("like");
          assert.equal(column, "origem_chave");
          assert.equal(pattern, "prefeitura:nucleogov:obra:%");
          rows = rows.filter(row => typeof row[column] === "string" && row[column].startsWith(pattern.slice(0, -1)));
          return this;
        },
        order() { return this; },
        limit(value) { trace.operations.push("limit"); max = value; return this; },
        eq() { return this; }, not() { return this; }, in() { return this; },
        then(resolve, reject) {
          const result = table === "obras" && unavailable
            ? { data: null, count: null, error: { message: "coluna ainda indisponível" } }
            : { data: head ? null : rows.slice(0, max), count: countRequested ? rows.length : null, error: null };
          return Promise.resolve(result).then(resolve, reject);
        },
      };
      return builder;
    },
  };
}

async function load(slug, client) {
  const file = path.join(root, "supabase/functions", slug, "index.ts");
  let source = await readFile(file, "utf8");
  if (slug === "chatbot") source += "\nglobalThis.__domains = DOMAINS;";
  const compiled = stripTypeScriptTypes(source.replace(/^import[\s\S]*?;\n/gm, ""));
  const prompts = [];
  const sandbox = {
    exports: {}, console, Request, Response, URL, TextEncoder, AbortSignal,
    readAdminActionBody, AdminBodyTooLargeError,
    aiGuard: async () => ({ allowed: true }),
    Deno: { env: { get: () => "fixture-sem-segredo" }, serve: callback => { sandbox.handler = callback; } },
    createClient: () => client,
    buildAgroContextRows,
    buildBenefitContextRows: () => [],
    safeSourceUrl,
    exigirRotina: () => null,
    fetchGemini: async (_fn, _modelo, corpo) => {
      // Intercepta a etapa de envio: nenhum socket ou provedor de IA é chamado.
      prompts.push(corpo.messages[0].content);
      return new Response("simulado", { status: 200 });
    },
  };
  vm.runInNewContext(compiled, sandbox, { filename: file });
  return { domains: sandbox.__domains, handler: sandbox.handler, prompts };
}

test("pergunta sobre vacas ou bovinos aciona os dados do agro no chatbot", async () => {
  const { domains } = await load("chatbot", clientFor([]));
  const dominio = domains.find(domain => domain.source.url === "https://piracanjuba.ai/agro");
  for (const pergunta of ["quantas vacas ordenhadas ha em piracanjuba?", "quantos bovinos ha em piracanjuba?", "qual a producao de ovos?", "qual a producao de mel?", "quanto mel piracanjuba produziu?", "quantas duzias de ovos foram produzidas?"]) {
    assert.ok(dominio.keys.some(chave => pergunta.includes(chave)), pergunta);
  }
  for (const outra of ["vacancia de cargos na prefeitura", "novos vereadores", "projeto de melhoria de ruas"]) {
    assert.ok(!dominio.keys.some(chave => outra.includes(chave)), outra);
  }
  // Nenhum indicador cortado pelo limite: Piracanjuba, as nove cidades da divisa e os trimestres de Goiás.
  const contexto = await dominio.run(clientFor([]));
  assert.equal(contexto.match(/\[comparativo_/g).length, 20);
  assert.equal(contexto.match(/\[(abate|leite)_trimestral_go\]/g)?.length, 24);
  assert.match(contexto, /\[producao_animal\] leite: 82,3 mi litros \(2025\)/);
});

test("chatbot conta e lista apenas obras oficiais, distinguindo total e amostra", async () => {
  const client = clientFor([...legacy, ...official]);
  const loaded = await load("chatbot", client);
  const sources = [];
  const collectSource = source => sources.push(source);
  const totals = await loaded.domains.find(domain => domain.keys.includes("quantas")).run(client, collectSource);
  const works = await loaded.domains.find(domain => domain.keys.includes("obra")).run(client, collectSource);
  assert.match(totals, /Obras no cadastro oficial municipal importado: 20/);
  assert.match(works, /20 registros; amostra de 15/);
  assert.match(works, /situação declarada: Concluída/);
  assert.match(works, /Fonte: https:\/\/acessoainformacao/);
  assert.doesNotMatch(works, /LEGADA/);
  const catalogSource = sources.find(source => source.url === "https://piracanjuba.ai/prefeitura/obras");
  assert.ok(catalogSource);
  assert.match(catalogSource.coverage, /Amostra de 15 entre 20 obras/);
  assert.equal(catalogSource.period, null);
  assert.ok(sources.some(source => source.url === official[0].fonte_url));
  assert.ok(sources.every(source => !source.title.includes("LEGADA")));
  assert.equal(loaded.prompts.length, 0);
  for (const trace of client.traces.filter(trace => trace.table === "obras")) {
    assert.equal(trace.operations[0], "like");
  }
});

for (const unavailable of [false, true]) {
  test(`chatbot falha fechado com cadastro ${unavailable ? "indisponível" : "em coleta"}`, async () => {
    const client = clientFor(legacy, unavailable);
    const loaded = await load("chatbot", client);
    const sources = [];
    const collectSource = source => sources.push(source);
    const totals = await loaded.domains.find(domain => domain.keys.includes("quantas")).run(client, collectSource);
    const works = await loaded.domains.find(domain => domain.keys.includes("obra")).run(client, collectSource);
    assert.doesNotMatch(totals, /Obras.*: (0|48)/);
    assert.match(works, unavailable ? /indisponível/ : /em coleta/);
    assert.doesNotMatch(works, /LEGADA/);
    assert.deepEqual(sources, []);
    assert.equal(loaded.prompts.length, 0);
  });
}

test("ai-search recebe somente obras oficiais e total exato no contexto", async () => {
  const client = clientFor([...legacy, ...official]);
  const loaded = await load("ai-search", client);
  const response = await loaded.handler(new Request("https://example.test", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: "Quantas obras há?" }),
  }));
  assert.equal(response.status, 200);
  assert.equal(loaded.prompts.length, 1);
  const prompt = loaded.prompts[0];
  assert.match(prompt, /20 registros; amostra de 10/);
  assert.match(prompt, /situação declarada: Concluída/);
  assert.doesNotMatch(prompt, /LEGADA/);
  assert.equal(prompt.match(/\[(abate|leite)_trimestral_go\]/g)?.length, 24);
  assert.deepEqual(client.traces.find(trace => trace.table === "obras").operations, ["like", "limit"]);
});

for (const unavailable of [false, true]) {
  test(`ai-search falha fechado com cadastro ${unavailable ? "indisponível" : "em coleta"}`, async () => {
    const client = clientFor(legacy, unavailable);
    const loaded = await load("ai-search", client);
    await loaded.handler(new Request("https://example.test", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: "Como estão as obras?" }),
    }));
    const prompt = loaded.prompts[0];
    assert.match(prompt, unavailable ? /cadastro oficial indisponível/ : /obras em coleta/);
    assert.doesNotMatch(prompt, /LEGADA|48 registros|0 registros/);
  });
}
