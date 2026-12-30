import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { webcrypto } from "node:crypto";
import vm from "node:vm";
import { test } from "node:test";
import { buildAgroContextRows } from "../supabase/functions/_shared/agro-context.ts";

const base = new URL("../supabase/functions/", import.meta.url);
async function sandbox({ slug, client = {}, fetcher, env = {}, extra = {} } = {}) {
  const calls = { client: 0, fetch: [], rpc: [], claude: 0 };
  const claudeInesperada = async () => { calls.claude++; throw new Error("Claude inesperada no teste"); };
  const context = vm.createContext({
    console: { log() {}, warn() {}, error() {} }, Request, Response, Headers, URL,
    TextEncoder, TextDecoder, Uint8Array, AbortSignal, ReadableStream, crypto: webcrypto,
    setTimeout: callback => { callback(); return 0; },
    corsHeaders: { "Access-Control-Allow-Origin": "*" },
    buildAgroContextRows,
    buildBenefitContextRows: () => [],
    CLAUDE_MODEL: "claude-sonnet-5-6", hasClaude: () => true, claudeText: claudeInesperada, claudeChatStream: claudeInesperada,
    Deno: {
      env: { get: key => ({ SUPABASE_URL: "https://fixture.invalid", SUPABASE_SERVICE_ROLE_KEY: "fixture-service", CRON_SECRET: "fixture-cron", GEMINI_API_KEY: "fixture-ai", ...env })[key] },
      serve: handler => { context.handler = handler; },
    },
    createClient: () => { calls.client++; return client; },
    fetch: async (url, options) => {
      calls.fetch.push({ url, options });
      if (!fetcher) throw new Error("Chamada externa inesperada no teste");
      return fetcher(url, options);
    },
    ...extra,
  });
  for (const name of ["_shared/service-role-auth.ts", "_shared/admin-session-auth.ts", "_shared/ratelimit.ts", "_shared/orcamento-ia.ts", ...(slug === "summarize-servidor" ? ["_shared/servidor-resumo.ts"] : []), ...(slug ? [slug + "/index.ts"] : [])]) {
    const text = await readFile(new URL(name, base), "utf8");
    const stripped = text.replace(/^import[\s\S]*?;\n/gm, "").replace(/^export /gm, "");
    vm.runInContext(stripTypeScriptTypes(stripped), context, { filename: name });
  }
  return { context, calls };
}
const request = (body, headers = {}) => new Request("https://fixture.invalid", {
  method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body),
});

for (const [label, result] of [
  ["erro", { data: { allowed: true }, error: { message: "falha" } }],
  ["nulo", { data: null, error: null }],
  ["vazio", { data: {}, error: null }],
  ["string", { data: { allowed: "true" }, error: null }],
  ["array", { data: [{ allowed: true }], error: null }],
  ["negação inválida", { data: { allowed: false }, error: null }],
]) {
  test("guard não libera geração com " + label, async () => {
    const { context } = await sandbox();
    const resultGuard = await context.aiGuard({ rpc: async () => result }, request({}), "fixture");
    assert.equal(resultGuard.allowed, false);
    const response = context.guardBlockedResponse(resultGuard);
    assert.equal(response.status, 503);
    assert.equal((await response.json()).error_code, "quota_unavailable");
  });
}
test("guard bloqueia exceção e preserva respostas de quota válida", async () => {
  const { context } = await sandbox();
  const denied = await context.aiGuard({ rpc: async () => { throw new Error("offline"); } }, request({}), "fixture");
  assert.equal(denied.allowed, false);
  for (const reason of ["rate", "budget"]) {
    const decision = await context.aiGuard({ rpc: async () => ({ data: { allowed: false, reason }, error: null }) }, request({}), "fixture");
    assert.equal(context.guardBlockedResponse(decision).status, 429);
  }
  const allowed = await context.aiGuard({ rpc: async () => ({ data: { allowed: true }, error: null }) }, request({}), "fixture");
  assert.equal(allowed.allowed, true);
});

for (const slug of ["backfill-servidor-resumos", "analyze-contrato-risco"]) {
  test(slug + " recusa visitante e chave anon antes de banco ou IA", async () => {
    const { context, calls } = await sandbox({ slug });
    for (const headers of [{}, { Authorization: "Bearer fixture-anon", apikey: "fixture-anon" }]) {
      const response = await context.handler(request({ dry_run: true }, headers));
      assert.equal(response.status, 401);
    }
    assert.equal(calls.client, 0);
    assert.equal(calls.fetch.length, 0);
  });
  test(slug + " permite diagnóstico interno sem executar negócio", async () => {
    const { context, calls } = await sandbox({ slug });
    for (const headers of [{ "x-cron-secret": "fixture-cron" }, { Authorization: "Bearer fixture-service" }]) {
      const response = await context.handler(request({ dry_run: true }, headers));
      assert.equal(response.status, 200);
      assert.equal((await response.json()).dry_run, true);
    }
    assert.equal(calls.client, 0);
    assert.equal(calls.fetch.length, 0);
  });
  test(slug + " rejeita corpo excessivo e JSON malformado autorizado", async () => {
    const { context, calls } = await sandbox({ slug });
    assert.equal((await context.handler(request({ pad: "x".repeat(8200) }, { "x-cron-secret": "fixture-cron" }))).status, 413);
    assert.equal((await context.handler(new Request("https://fixture.invalid", { method: "POST", headers: { "x-cron-secret": "fixture-cron" }, body: "{" }))).status, 400);
    assert.equal(calls.fetch.length, 0);
  });
}

const ROTINA = { "x-cron-secret": "fixture-cron" };
/** Consulta ao banco que aceita qualquer filtro e volta vazia. */
const semDados = new Proxy(() => semDados, { get: (_alvo, campo) => (campo === "then" ? ok => Promise.resolve({ data: null, count: null, error: null }).then(ok) : semDados) });

test("ai-search, sem tela no site, recusa visitante e chave anon antes de banco ou IA", async () => {
  const { context, calls } = await sandbox({ slug: "ai-search" });
  for (const headers of [{}, { Authorization: "Bearer fixture-anon", apikey: "fixture-anon" }]) {
    assert.equal((await context.handler(request({ question: "Como estão as obras?" }, headers))).status, 401);
  }
  assert.deepEqual([calls.client, calls.fetch.length], [0, 0]);
});

test("ai-search gasta do teto da rotina e repassa o stream; com o teto atingido, responde 402 sem chamar a IA", async () => {
  const client = { rpc: async () => ({ data: { allowed: true }, error: null }), from: () => semDados };
  for (const permitido of [true, false]) {
    const { context, calls } = await sandbox({ slug: "ai-search", client, fetcher: async url => (
      url.includes("/rpc/") ? Response.json({ permitido, id: "r" }) : new Response("data: [DONE]\n\n", { headers: { "content-type": "text/event-stream" } })
    ) });
    const response = await context.handler(request({ question: "Como estão as obras?" }, ROTINA));
    assert.deepEqual([response.status, await response.text()], permitido ? [200, "data: [DONE]\n\n"] : [402, '{"error":"Créditos insuficientes para IA."}']);
    assert.equal(JSON.parse(calls.fetch[0].options.body).p_escopo, "gemini:rotina");
    assert.equal(calls.fetch.length, permitido ? 2 : 1);
  }
});

test("ai-search bloqueia quota antes das leituras de contexto e do fornecedor", async () => {
  let reads = 0;
  const { context, calls } = await sandbox({ slug: "ai-search", client: {
    rpc: async () => ({ data: null, error: { message: "offline" } }),
    from: () => { reads++; throw new Error("Contexto não deveria ser lido"); },
  } });
  const response = await context.handler(request({ question: "Como estão as obras?" }, ROTINA));
  assert.equal(response.status, 503);
  assert.equal(reads, 0);
  assert.equal(calls.fetch.length, 0);
});

test("ai-search valida pergunta e corpo antes da quota", async () => {
  let reservations = 0;
  const { context } = await sandbox({ slug: "ai-search", client: { rpc: async () => { reservations++; throw new Error("Não deveria reservar"); } } });
  assert.equal((await context.handler(request({ question: "" }, ROTINA))).status, 400);
  assert.equal((await context.handler(request({ question: "a".repeat(4001) }, ROTINA))).status, 400);
  assert.equal((await context.handler(request({ question: "ok", pad: "a".repeat(16384) }, ROTINA))).status, 413);
  assert.equal(reservations, 0);
});

test("backfill privado encerra sem gerar cache ou consumir quota", async () => {
  let queries = 0;
  const { context, calls } = await sandbox({ slug: "backfill-servidor-resumos", client: {
    rpc: async () => { queries++; throw new Error("Backfill deterministico nao deve consultar banco"); },
  } });
  const response = await context.handler(request({ batch_size: 10 }, { "x-cron-secret": "fixture-cron" }));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.skipped, true);
  assert.equal(result.reason, "resumos_deterministicos");
  assert.equal(result.success, true);
  assert.equal(result.gerados, 0);
  assert.equal(calls.fetch.length, 0);
  assert.equal(calls.client, 0);
  assert.equal(queries, 0);
});

function summaryClient(readError) {
  const reads = [];
  return {
    reads,
    rpc: async () => { throw new Error("Resumo deterministico nao deve consumir quota"); },
    from(table) {
      reads.push(table);
      if (!["servidores", "remuneracao_servidores"].includes(table)) throw new Error("Cache antigo nao deve ser consultado");
      const data = table === "servidores" ? { id: serverId, nome: "Fixture", cargo: "Professor", orgao_tipo: "prefeitura", fonte_url: null }
        : [{ id: "rem-1", servidor_id: serverId, competencia: "2026-10", tipo_folha: "MENSAL", bruto: 100, liquido: 90, fonte_url: null }];
      return { select() { return this; }, eq() { return this; }, order() { return this; }, range() { return this; },
        maybeSingle: async () => ({ data, error: readError ?? null }),
        then(resolve, reject) { return Promise.resolve({ data, count: data.length, error: readError ?? null }).then(resolve, reject); } };
    },
  };
}
const serverId = "123e4567-e89b-12d3-a456-426614174000";
test("resumo individual continua publico sem consultar cache, quota ou provedor", async () => {
  const client = summaryClient();
  const { context, calls } = await sandbox({ slug: "summarize-servidor", client });
  const response = await context.handler(request({ servidor_id: serverId }));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).cached, false);
  assert.equal(calls.fetch.length, 0);
  assert.deepEqual(client.reads, ["servidores", "remuneracao_servidores"]);
});
test("resumo individual informa falha de leitura sem gerar texto financeiro", async () => {
  const { context, calls } = await sandbox({ slug: "summarize-servidor", client: summaryClient({ message: "offline" }) });
  const response = await context.handler(request({ servidor_id: serverId }));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).resumo, undefined);
  assert.equal(calls.fetch.length, 0);
});
test("visitante não altera provider ou modelo de resumo", async () => {
  const { context, calls } = await sandbox({ slug: "summarize-servidor" });
  for (const override of [{ provider: "gemini" }, { model: "modelo-caro" }]) {
    assert.equal((await context.handler(request({ servidor_id: serverId, ...override }))).status, 403);
  }
  assert.equal(calls.client, 0);
});

test("análise administrativa não gasta a quota de visitantes nem para com ela esgotada", async () => {
  const consultadas = [];
  const client = {
    rpc: async (nome) => { consultadas.push(nome); return { data: { allowed: false, reason: "budget" }, error: null }; },
    from(table) {
      const data = table === "contratos" ? [{ id: "fixture", numero: "1", vigencia_inicio: "2025-01-01", empresa: "Fixture", valor: 10 }] : [];
      return { select() { return this; }, order() { return this; }, range() { return this; }, eq() { return this; },
        upsert: async () => ({ error: null }),
        then(resolve, reject) { return Promise.resolve({ data, error: null }).then(resolve, reject); } };
    },
  };
  const { context } = await sandbox({
    slug: "analyze-contrato-risco", client,
    extra: { claudeText: async () => JSON.stringify({ risco_alto: false, score: 10, fatores: [] }) },
  });
  const response = await context.handler(request({ desde: "2025-01-01", batch_size: 12 }, { "x-cron-secret": "fixture-cron" }));
  const { success, analyzed } = await response.json();
  assert.deepEqual([response.status, success, analyzed, consultadas], [200, true, 1, []]);
});

const dentroDoTeto = { permitido: true, dia: "2026-12-19" };
for (const [nome, claude, saldo, modelo, rotas] of [
  ["Claude respondeu", JSON.stringify({ risco_alto: true, score: 95, fatores: ["Aditivos acima de 100%"] }), dentroDoTeto, "claude-sonnet-5-6", []],
  ["Claude falhou e a reserva respondeu", null, dentroDoTeto, "google/gemini-2.5-flash-lite", ["ai_gasto_reservar", "completions"]],
  ["com o teto atingido, a reserva não é chamada", null, { permitido: false }, null, ["ai_gasto_reservar"]],
]) {
  test("análise administrativa: " + nome, async () => {
    const gravados = [];
    const client = {
      rpc: async () => ({ data: { allowed: true }, error: null }),
      from(table) {
        const data = table === "contratos" ? [{ id: "fixture", numero: "1", vigencia_inicio: "2025-01-01", empresa: "Fixture", valor: 10 }] : [];
        return { select() { return this; }, order() { return this; }, range() { return this; }, eq() { return this; },
          upsert: async (linha) => { gravados.push(linha); return { error: null }; },
          then(resolve, reject) { return Promise.resolve({ data, error: null }).then(resolve, reject); } };
      },
    };
    const reserva = { risco_alto: true, score: 95, fatores: ["Aditivos acima de 100%"] };
    const { context, calls } = await sandbox({
      slug: "analyze-contrato-risco", client,
      env: { OPENROUTER_API_KEY: "fixture-or" },
      fetcher: (url) => Response.json(String(url).endsWith("/rpc/ai_gasto_reservar") ? saldo
        : { choices: [{ message: { tool_calls: [{ function: { arguments: JSON.stringify(reserva) } }] } }] }),
      extra: { claudeText: async () => claude },
    });
    const response = await context.handler(request({ desde: "2025-01-01" }, { "x-cron-secret": "fixture-cron" }));
    assert.deepEqual(calls.fetch.map((chamada) => String(chamada.url).split("/").pop()), rotas);
    if (!modelo) {
      const { success, stopped_reason, analyzed } = await response.json();
      assert.deepEqual([response.status, success, stopped_reason, analyzed, gravados.length], [429, false, "budget", 0, 0]);
      return;
    }
    assert.equal(response.status, 200);
    assert.equal((await response.json()).flagged, 1);
    assert.equal(gravados.length, 1);
    assert.equal(gravados[0].modelo_versao, modelo);
    assert.equal(gravados[0].risco_alto, true);
  });
}

test("chatbot com quota indisponível não grava pergunta nem monta contexto", async () => {
  const reads = [];
  const client = {
    rpc: async () => ({ data: null, error: { message: "offline" } }),
    from(table) {
      reads.push(table);
      return { select() { return this; }, eq() { return this; }, gte: async () => ({ count: 0, error: null }),
        insert() { throw new Error("Não deve gravar quando não reservou quota"); } };
    },
  };
  const { context, calls } = await sandbox({ slug: "chatbot", client });
  const response = await context.handler(request({ question: "Quais obras foram concluídas?" }));
  assert.equal(response.status, 503);
  assert.deepEqual(reads, ["chatbot_consultas"]);
  assert.equal(calls.fetch.length + calls.claude, 0);
});
