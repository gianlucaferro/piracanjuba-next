import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";
import vm from "node:vm";

// Roda os handlers reais com banco, IA e e-mail simulados.
const FUNCOES = new URL("../supabase/functions/", import.meta.url);
const AMBIENTE = { SUPABASE_URL: "https://fixture.invalid", SUPABASE_SERVICE_ROLE_KEY: "fixture-service", CRON_SECRET: "fixture-cron", GEMINI_API_KEY: "fixture-ai", RESEND_API_KEY: "fixture-resend" };
const ROTINA = { "x-cron-secret": "fixture-cron" };

/** Banco em memória com o pedaço do cliente do Supabase que estas funções usam. */
function banco(tabelas, { unico, erro } = {}) {
  const gravacoes = [];
  const consulta = (nome) => {
    const filtros = [];
    let acao = () => linhas();
    const linhas = () => (tabelas[nome] ??= []).filter((linha) => filtros.every((passa) => passa(linha)));
    const executar = async () => (erro?.(nome) ? { data: null, error: { message: "detalhe interno do banco" } } : { error: null, ...acao() });
    const uma = async () => {
      const { data, error } = await executar();
      return { data: (Array.isArray(data) ? data[0] : data) ?? null, error };
    };
    const filtro = (passa) => (...args) => (filtros.push((linha) => passa(linha, ...args)), api);
    const novo = (valores) => {
      const linha = { id: `${nome}-${(tabelas[nome] ??= []).length + 1}`, sent_at: new Date().toISOString(), ...valores };
      if (unico?.(nome, tabelas[nome], linha)) return { data: null, error: { code: "23505", message: "duplicada" } };
      tabelas[nome].push(linha);
      gravacoes.push({ nome, ...valores });
      return { data: linha, error: null };
    };
    const api = {
      select: () => api, order: () => api, limit: () => api,
      eq: filtro((linha, coluna, valor) => linha[coluna] === valor),
      is: filtro((linha, coluna, valor) => (linha[coluna] ?? null) === valor),
      neq: filtro((linha, coluna, valor) => linha[coluna] !== valor),
      in: filtro((linha, coluna, valores) => valores.includes(linha[coluna])),
      gte: filtro((linha, coluna, valor) => linha[coluna] === undefined || linha[coluna] >= valor),
      match: filtro((linha, campos) => Object.entries(campos).every(([coluna, valor]) => linha[coluna] === valor)),
      maybeSingle: uma, single: uma,
      insert: (valores) => (acao = () => novo(valores), api),
      upsert: (valores) => (acao = () => novo(valores), api),
      update: (valores) => (acao = () => {
        const alvo = linhas();
        alvo.forEach((linha) => Object.assign(linha, valores));
        gravacoes.push({ nome, ...valores });
        return { data: alvo };
      }, api),
      then: (ok, falha) => executar().then((r) => ("data" in r ? r : { ...r, data: null })).then(ok, falha),
    };
    acao = () => ({ data: linhas() });
    return api;
  };
  return { gravacoes, tabelas, from: consulta, rpc: async () => ({ data: { allowed: true }, error: null }) };
}

/** `chamadas` só tem o que sai para fora: a reserva e o acerto do gasto, no banco, ficam à parte. */
async function carregar(slug, { db = banco({}), rede, env = {}, modulos = [], extra = {}, permitido = true } = {}) {
  const chamadas = [];
  const reservas = [];
  const acertos = [];
  const contexto = vm.createContext({
    console: { log() {}, warn() {}, error() {} }, Request, Response, Headers, URL, File, FormData, Blob, btoa,
    TextEncoder, TextDecoder, Uint8Array, AbortSignal, crypto: webcrypto, corsHeaders: {},
    Deno: { env: { get: (chave) => ({ ...AMBIENTE, ...env })[chave] }, serve: (handler) => { contexto.handler = handler; } },
    serve: (handler) => { contexto.handler = handler; },
    createClient: () => db,
    fetch: async (url, opcoes) => {
      const corpo = opcoes?.body ? JSON.parse(opcoes.body) : null;
      if (String(url).endsWith("/rpc/ai_gasto_reservar")) return reservas.push(corpo), Response.json({ permitido, id: "r" });
      if (String(url).endsWith("/rpc/ai_gasto_acertar")) return acertos.push(corpo.p_real), Response.json(null);
      chamadas.push({ url: String(url), corpo, cabecalhos: opcoes?.headers });
      if (!rede) throw new Error("Rede não permitida neste teste");
      return rede(String(url), opcoes, chamadas.length);
    },
  });
  for (const arquivo of ["_shared/service-role-auth.ts", "_shared/admin-session-auth.ts", "_shared/ratelimit.ts", "_shared/orcamento-ia.ts", ...modulos, `${slug}/index.ts`]) {
    // Depois dos módulos comuns, para o simulado valer no lugar do real.
    if (arquivo === `${slug}/index.ts`) Object.assign(contexto, extra);
    const fonte = (await readFile(new URL(arquivo, FUNCOES), "utf8")).replace(/^import[\s\S]*?;\n/gm, "");
    // Cada arquivo no próprio escopo, como módulo: só o que ele exporta fica à vista dos outros.
    const exportados = [...fonte.matchAll(/^export (?:async )?(?:function|const|class) (\w+)/gm)].map(([, nome]) => nome);
    const codigo = stripTypeScriptTypes(fonte.replace(/^export /gm, ""));
    vm.runInContext(`(() => {${codigo}\nObject.assign(globalThis, { ${exportados} });\n})()`, contexto, { filename: arquivo });
  }
  return { handler: contexto.handler, chamadas, reservas, acertos, db };
}

const pedido = (corpo, headers = {}) =>
  new Request("https://fixture.invalid", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(corpo) });
const gemini = (content, finish_reason = "stop") => Response.json({ choices: [{ finish_reason, message: { content } }] });
const lida = async (resposta) => ({ status: resposta.status, ...(await resposta.json()) });

// summarize-imposto
const arrecadacao = (valor) => banco({ arrecadacao_municipal: [{ tipo: "receita_propria", categoria: "IPTU", ano: 2025, valor }] });
const IMPOSTO = { modulos: ["_shared/imposto-resumo.ts"] };

for (const [nome, primeira] of [["vazia", () => gemini("")], ["cortada", () => gemini("O IPTU é um imposto que", "length")]]) {
  test(`imposto: resposta ${nome} da IA é erro e não fica guardada`, async () => {
    const { handler, chamadas, db } = await carregar("summarize-imposto", {
      ...IMPOSTO, db: arrecadacao(100), rede: (_url, _opcoes, n) => (n === 1 ? primeira() : gemini("Resumo bom.")),
    });
    const falha = await lida(await handler(pedido({ categoria: "IPTU", anoAtual: 2025 })));
    assert.deepEqual([falha.status, falha.resumo, db.gravacoes.length], [502, undefined, 0]);
    const depois = await lida(await handler(pedido({ categoria: "IPTU", anoAtual: 2025 })));
    assert.deepEqual([depois.status, depois.resumo, chamadas.length], [200, "Resumo bom.", 2]);
  });
}

test("imposto: valor novo na arrecadação gera texto novo; valor igual sai do cache", async () => {
  const db = arrecadacao(100);
  const { handler, chamadas } = await carregar("summarize-imposto", { ...IMPOSTO, db, rede: (_url, _opcoes, n) => gemini(`Texto ${n}.`) });
  const pedir = async () => (await lida(await handler(pedido({ categoria: "IPTU", anoAtual: 2025 })))).resumo;
  assert.deepEqual([await pedir(), await pedir(), chamadas.length], ["Texto 1.", "Texto 1.", 1]);
  db.tabelas.arrecadacao_municipal[0].valor = 900_000;
  assert.deepEqual([await pedir(), await pedir(), chamadas.length], ["Texto 2.", "Texto 2.", 2]);
});

test("imposto: falha do banco não mostra o detalhe interno", async () => {
  const { handler, chamadas } = await carregar("summarize-imposto", { ...IMPOSTO, db: banco({}, { erro: (nome) => nome === "arrecadacao_municipal" }) });
  const resposta = await lida(await handler(pedido({ categoria: "IPTU", anoAtual: 2025 })));
  assert.deepEqual([resposta.status, resposta.error, chamadas.length], [500, "Não foi possível gerar o resumo no momento.", 0]);
});

// summarize-portaria e summarize-lei-municipal
for (const [slug, tabela, corpo, bom] of [
  ["summarize-portaria", "portarias", { portaria_id: "a" }, "Resumo bom."],
  ["summarize-lei-municipal", "leis_municipais", { lei_id: "a" }, "RESUMO: Resumo bom.\nCATEGORIA: Saúde"],
]) {
  for (const [nome, primeira] of [["vazia", () => gemini("")], ["cortada", () => gemini("RESUMO: Esta norma autoriza o", "length")]]) {
    test(`${slug}: resposta ${nome} da IA não vira o resumo do registro`, async () => {
      const db = banco({ [tabela]: [{ id: "a", numero: "1", ementa: "Ementa", data_publicacao: "2026-01-02", resumo_ia: null, categoria: null }] });
      const { handler, chamadas } = await carregar(slug, { db, rede: (_url, _opcoes, n) => (n === 1 ? primeira() : gemini(bom)) });
      const falha = await lida(await handler(pedido(corpo)));
      assert.deepEqual([falha.status, falha.resumo, db.gravacoes.length, db.tabelas[tabela][0].resumo_ia], [502, undefined, 0, null]);
      const depois = await lida(await handler(pedido(corpo)));
      assert.deepEqual([depois.status, depois.resumo, chamadas.length], [200, "Resumo bom.", 2]);
      assert.equal(db.tabelas[tabela][0].resumo_ia, "Resumo bom.");
    });
  }
}

test("lei: resposta só com a categoria não vira o resumo", async () => {
  const db = banco({ leis_municipais: [{ id: "a", numero: "1", ementa: "Ementa", data_publicacao: "2026-01-02", resumo_ia: null, categoria: null }] });
  const { handler } = await carregar("summarize-lei-municipal", { db, rede: () => gemini("RESUMO:\nCATEGORIA: Saúde") });
  assert.deepEqual([(await handler(pedido({ lei_id: "a" }))).status, db.gravacoes.length], [502, 0]);
});

for (const [slug, corpo] of [["summarize-lei-municipal", { lei_id: "a" }], ["batch-categorize-leis", {}]]) {
  const texto = "A lei cria uma nova categoria: professores substitutos.";
  for (const [forma, resposta, resumo] of [
    ["a palavra no meio do resumo", `RESUMO: ${texto}\nCATEGORIA: Educação`, texto],
    ["rótulos em negrito", `**RESUMO:** ${texto}\n\n**CATEGORIA:** Educação`, texto],
    ["texto na linha de baixo", `RESUMO:\n${texto}\nCATEGORIA:\nEducação`, texto],
    ["tudo na mesma linha", `RESUMO: ${texto} CATEGORIA: Educação`, `${texto} CATEGORIA: Educação`],
  ]) {
    test(`${slug}: separa resumo e categoria com ${forma}`, async () => {
      const db = banco({ leis_municipais: [{ id: "a", numero: "1", ementa: "Ementa", data_publicacao: "2026-01-02", resumo_ia: null, categoria: null }] });
      const { handler } = await carregar(slug, { db, rede: () => gemini(resposta) });
      assert.equal((await handler(pedido(corpo, ROTINA))).status, 200);
      const [lei] = db.tabelas.leis_municipais;
      assert.deepEqual([lei.resumo_ia, lei.categoria], [resumo, "Educação"]);
    });
  }
}

for (const [nome, resposta] of [["cortada", gemini("RESUMO: Esta norma autoriza o", "length")], ["só com a categoria", gemini("RESUMO:\nCATEGORIA: Saúde")]]) {
  test(`leis em lote: resposta ${nome} deixa a lei pendente para a próxima execução`, async () => {
    const db = banco({ leis_municipais: [{ id: "a", numero: "1", ementa: "Ementa", data_publicacao: "2026-01-02", categoria: null }] });
    const { handler } = await carregar("batch-categorize-leis", { db, rede: () => resposta });
    const corpo = await lida(await handler(pedido({}, ROTINA)));
    assert.deepEqual([corpo.processed, corpo.errors, db.gravacoes.length], [0, 1, 0]);
  });
}

test("processo: resumo cortado não é gravado e o que existia continua", async () => {
  const db = banco({ processo_judicial: [{ id: "p", numero_processo: "1", visivel_publico: true, pessoa_publica_id: "x", polo: "réu", resumo_ia: "Resumo antigo." }], pessoa_publica: [{ id: "x", nome: "Fulana" }] });
  const { handler, chamadas } = await carregar("enrich-processo-ia", {
    db, env: { ESCAVADOR_TOKEN: "fixture", GEMINI_API_KEY: "fixture" }, modulos: ["_shared/centi-auth.ts", "_shared/escavador-processo.ts"], extra: { setTimeout: (seguir) => seguir() },
    rede: (url) => url.includes("escavador")
      ? Response.json({ items: [{ data: "2026-12-01", tipo: "ANDAMENTO", conteudo: "Conclusos para despacho." }] })
      : url.endsWith(":countTokens") ? Response.json({ totalTokens: 500 })
      : Response.json({ candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: "O processo trata de" }] } }] }),
  });
  assert.equal((await handler(pedido({ processo_id: "p" }, ROTINA))).status, 200);
  assert.ok(chamadas.some(({ url }) => url.endsWith(":generateContent")));
  assert.equal(db.tabelas.processo_judicial[0].resumo_ia, "Resumo antigo.");
});

for (const [slug, tabela, coluna, corpo, registro] of [
  ["summarize-atuacao", "atuacao_parlamentar", "resumo", { atuacao_id: "a" }, { fonte_url: "https://fixture.invalid/pagina" }],
  ["summarize-lei-organica", "lei_organica", "resumo_ia", { lei_id: "a" }, { documento_url: "https://fixture.invalid/pagina" }],
]) {
  test(`${slug}: resumo feito sem a página oficial aparece, mas não fica guardado como definitivo`, async () => {
    let noAr = false;
    const db = banco({ [tabela]: [{ id: "a", descricao: "Emenda", titulo: "Título", ...registro }] });
    const { handler } = await carregar(slug, {
      db,
      rede: (url) => {
        if (!url.includes("fixture.invalid/pagina")) return gemini("Resumo bom.");
        if (!noAr) throw new Error("prazo");
        return new Response(`<body>${"Texto da emenda. ".repeat(5)}</body>`, { headers: { "content-type": "text/html" } });
      },
    });
    assert.deepEqual([(await lida(await handler(pedido(corpo)))).resumo, db.gravacoes.length], ["Resumo bom.", 0]);
    noAr = true;
    assert.equal((await handler(pedido(corpo))).status, 200);
    assert.equal(db.tabelas[tabela][0][coluna], "Resumo bom.");
  });

  for (const [caso, pagina, tipo, gravacoes] of [
    ["página vazia não fica guardado", "<body><script>montar();</script></body>", "text/html; charset=utf-8", 0],
    ["página só com um aviso curto não fica guardado", "<body><h1>Acesso Negado</h1></body>", "text/html", 0],
    // A função não lê PDF, de qualquer tamanho: refazer a cada visita só gastaria.
    ["PDF fica guardado", "%PDF-1.7".padEnd(3 * 1024 * 1024, "0"), "application/pdf", 1],
  ]) {
    test(`${slug}: resumo de ${caso}`, async () => {
      const db = banco({ [tabela]: [{ id: "a", descricao: "Emenda", titulo: "Título", ...registro }] });
      const { handler, chamadas } = await carregar(slug, {
        db,
        rede: (url) => url.includes("fixture.invalid/pagina") ? new Response(pagina, { headers: { "content-type": tipo } }) : gemini("Resumo bom."),
      });
      assert.deepEqual([(await lida(await handler(pedido(corpo)))).resumo, db.gravacoes.length], ["Resumo bom.", gravacoes]);
      // Sem texto aproveitável, a IA recebe o que está no registro, e não o aviso da página.
      const enviado = JSON.stringify(chamadas.at(-1).corpo);
      assert.ok(enviado.includes("Emenda") && !enviado.includes("Acesso Negado"));
    });
  }
}

// summarize-generic
const ATO = "0b8f5f1e-6a0c-4d55-9c3e-2f6f3f1f0a11";
const PDF = { base64: "JVBERi0=", paginas: 7, bytes: new Uint8Array(8) };
const ato = (documento_url = "https://camarapiracanjuba.centi.com.br/a.pdf") =>
  banco({ camara_atos: [{ id: ATO, tipo: "Indicação", tipo_codigo: 24, numero: "5", ano: 2026, descricao: "Iluminação", documento_url, resumo_ia: null }] });

async function generico({ documento = PDF, claude = () => null, openrouter, env = { OPENROUTER_API_KEY: "fixture-or" }, rede, db = ato() } = {}) {
  const ia = { claude: [], openrouter: [] };
  const relogio = { agora: "2026-12-19T15:00:00Z" };
  const fonte = { documento };
  class Relogio extends Date {
    constructor(...args) { super(...(args.length ? args : [relogio.agora])); }
  }
  const carregado = await carregar("summarize-generic", {
    db, env, rede, modulos: ["_shared/resumo-registro.ts"],
    extra: {
      Date: Relogio, CLAUDE_MODEL: "claude-fixture", baixarPdfOficial: async () => fonte.documento,
      claudeText: async (opcoes) => (ia.claude.push(opcoes), claude(opcoes)),
      fetchOpenRouter: async (fn, corpo, opcoes) => (ia.openrouter.push({ fn, corpo, opcoes }), openrouter(corpo)),
    },
  });
  const pedir = async (headers) => lida(await carregado.handler(pedido({ origem: "ato_camara", id: ATO }, headers)));
  return { ...carregado, ia, relogio, fonte, pedir };
}

test("generic: resposta cortada da reserva é falha e não fica guardada", async () => {
  const { pedir, db, ia } = await generico({ openrouter: () => gemini("A lei autoriza o município a contratar", "length") });
  const resposta = await pedir();
  assert.deepEqual([resposta.status, resposta.resumo, db.gravacoes.length], [502, undefined, 0]);
  assert.equal(ia.openrouter[0].opcoes.paginas, 7);
});

test("generic: resumo lido do documento vale para todos", async () => {
  const { pedir, ia, db } = await generico({ claude: () => "Lido do PDF." });
  assert.deepEqual([(await pedir()).resumo, (await pedir()).cached, ia.claude.length], ["Lido do PDF.", true, 1]);
  assert.ok(!db.gravacoes[0].chave.includes("sem-documento"));
});

test("generic: com o portal oficial fora do ar, o resumo vale só no dia", async () => {
  const { pedir, ia, relogio, fonte } = await generico({ documento: null, claude: ({ pdfBase64 }) => (pdfBase64 ? "Lido do PDF." : "Só dos metadados.") });
  assert.equal((await pedir()).resumo, "Só dos metadados.");
  const repetido = await pedir();
  assert.deepEqual([repetido.resumo, repetido.cached, ia.claude.length], ["Só dos metadados.", true, 1]);
  fonte.documento = PDF;
  relogio.agora = "2026-12-20T15:00:00Z";
  assert.deepEqual([(await pedir()).resumo, (await pedir()).resumo, ia.claude.length], ["Lido do PDF.", "Lido do PDF.", 2]);
});

test("generic: a rotina, que grava no registro, espera o documento voltar", async () => {
  const { pedir, ia, db } = await generico({ documento: null, claude: () => "Só dos metadados." });
  assert.equal((await pedir()).status, 200);
  const rotina = await pedir(ROTINA);
  assert.deepEqual([rotina.status, rotina.resumo, ia.claude.length, db.gravacoes.length], [503, undefined, 1, 1]);
});

test("generic: registro sem documento é guardado como definitivo, também na rotina", async () => {
  const { pedir, db } = await generico({ db: ato(null), claude: () => "Dos dados." });
  assert.deepEqual([(await pedir(ROTINA)).resumo, db.gravacoes.length], ["Dos dados.", 1]);
  assert.ok(!db.gravacoes[0].chave.includes("sem-documento"));
});

test("generic: sem a reserva, o Gemini direto tem teto de saída e não vale cortado", async () => {
  for (const documento_url of [undefined, null]) {
    const { pedir, chamadas, db } = await generico({
      env: {}, db: ato(documento_url),
      rede: (url) => (url.includes(":generateContent")
        ? Response.json({ candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: "Cortado no" }] } }] })
        : gemini("Cortado no", "length")),
    });
    assert.equal((await pedir()).status, 502);
    assert.equal(db.gravacoes.length, 0);
    for (const { corpo } of chamadas) assert.equal(corpo.max_tokens ?? corpo.generationConfig?.maxOutputTokens, 800);
  }
});

test("generic: aba antiga recebe o aviso de atualização e nunca chega à IA", async () => {
  const { handler, ia, db } = await generico();
  for (const tamanho of [10, 1_100, 60_000]) {
    const aviso = await lida(await handler(pedido({ tipo: "Decreto", conteudo: "x".repeat(tamanho), origem: "ato_camara", id: ATO })));
    assert.equal(aviso.status, 200);
    assert.match(aviso.error, /Recarregue a página/);
  }
  assert.equal((await handler(pedido({ tipo: "Decreto", conteudo: "x".repeat(70_000) }))).status, 413);
  assert.deepEqual([ia.claude.length, ia.openrouter.length, db.gravacoes.length], [0, 0, 0]);
});

// resumos públicos pelo Gemini
const LICITACAO = { licitacoes: [{ id: "a", numero: "1", objeto: "Merenda" }] };
test("licitação: gasta do teto do público e mantém as mensagens de cada falha", async () => {
  const pedir = async (opcoes) => {
    const carregado = await carregar("summarize-licitacao", { db: banco(structuredClone(LICITACAO)), ...opcoes });
    return { ...carregado, resposta: await lida(await carregado.handler(pedido({ licitacao_id: "a" }))) };
  };
  const bom = await pedir({ rede: () => gemini("Resumo bom.") });
  assert.deepEqual([bom.resposta.resumo, bom.reservas[0].p_escopo, bom.reservas[0].p_funcao], ["Resumo bom.", "gemini:publico", "summarize-licitacao"]);
  const semTeto = await pedir({ permitido: false });
  assert.deepEqual([semTeto.resposta.status, semTeto.resposta.error, semTeto.chamadas.length], [402, LIMITE, 0]);
  const cheio = await pedir({ rede: () => new Response("", { status: 429 }) });
  assert.deepEqual([cheio.resposta.status, cheio.resposta.error, cheio.acertos], [429, "Limite de requisições excedido. Tente novamente em instantes.", [0]]);
});

const LIMITE = "O limite de resumos por IA foi atingido. Tente mais tarde ou consulte a fonte oficial.";
for (const [slug, tabela, campo, linha] of [
  ["summarize-artigo", "lei_organica_artigos", "artigo_id", { titulo: "I", artigo_numero: 1, artigo_texto: "Texto" }],
  ["summarize-atuacao", "atuacao_parlamentar", "atuacao_id", { tipo: "Moção", numero: "1", ano: 2026, data: "2026-01-02", descricao: "Descrição", autor_texto: "Fulana" }],
  ["summarize-lei-organica", "lei_organica", "lei_id", { titulo: "Lei Orgânica" }],
  ["summarize-licitacao", "licitacoes", "licitacao_id", { numero: "1", objeto: "Merenda" }],
  ["summarize-obra", "obras", "obra_id", { nome: "Praça" }],
  ["summarize-secretario", "secretarias", "secretaria_id", { nome: "Saúde" }],
  ["summarize-portaria", "portarias", "portaria_id", { numero: "1", ementa: "Ementa" }],
  ["summarize-lei-municipal", "leis_municipais", "lei_id", { numero: "1", ementa: "Ementa" }],
]) {
  test(`${slug}: resposta cortada não fica guardada, e teto atingido avisa do limite`, async () => {
    const pedir = async (opcoes) => {
      const db = banco({ [tabela]: [{ id: "a", ...linha }] });
      const { handler } = await carregar(slug, { db, ...opcoes });
      return { ...(await lida(await handler(pedido({ [campo]: "a" })))), gravacoes: db.gravacoes.length };
    };
    const cortada = await pedir({ rede: () => gemini("RESUMO: Texto pela met", "length") });
    assert.deepEqual([cortada.status, cortada.resumo, cortada.gravacoes], [502, undefined, 0]);
    const semTeto = await pedir({ permitido: false });
    assert.deepEqual([semTeto.status, semTeto.error, semTeto.gravacoes], [402, LIMITE, 0]);
  });
}

test("descrição de anúncio: teto atingido avisa do limite, sem convidar a tentar de novo", async () => {
  const { handler } = await carregar("optimize-description", { permitido: false });
  const resposta = await lida(await handler(pedido({ titulo: "Bicicleta", descricao: "Bicicleta aro 29 em bom estado", categoria: "outros" })));
  assert.deepEqual([resposta.status, resposta.error], [402, "O limite de textos por IA foi atingido. Escreva a descrição ou tente mais tarde."]);
});

// transcribe-audio
async function transcricao({ segundos = 60, contagem = () => Response.json({ totalTokens: segundos * 32 }), permitido, rede } = {}) {
  const carregado = await carregar("transcribe-audio", {
    permitido, modulos: ["_shared/ai.ts"],
    rede: (url) => (url.endsWith(":countTokens") ? contagem() : rede(url)),
    extra: { encodeBase64: (bytes) => Buffer.from(bytes).toString("base64") },
  });
  const enviar = async (bytes, type = "audio/webm") => {
    const corpo = new FormData();
    corpo.append("file", new File([new Uint8Array(bytes)], "audio.webm", { type }));
    return lida(await carregado.handler(new Request("https://fixture.invalid", { method: "POST", body: corpo })));
  };
  return { ...carregado, enviar };
}
const falado = (text, usageMetadata, finishReason = "STOP") => Response.json({ candidates: [{ finishReason, content: { parts: [{ text }] } }], usageMetadata });

test("transcrição: a reserva vem da contagem do Gemini, não do tamanho do arquivo, e o acerto do consumo real", async () => {
  // Quatro minutos a 128 kbit/s, como grava uma aba aberta antes do limite, e a 32 kbit/s.
  for (const bytes of [3_840_000, 960_000]) {
    const { enviar, reservas, acertos, chamadas } = await transcricao({
      segundos: 240, rede: () => falado("Vendo bicicleta.", { promptTokenCount: 7_700, candidatesTokenCount: 100, thoughtsTokenCount: 20, totalTokenCount: 7_820 }),
    });
    assert.equal((await enviar(bytes)).text, "Vendo bicicleta.");
    assert.deepEqual(chamadas.map(({ url }) => url.split(":").at(-1)), ["countTokens", "generateContent"]);
    assert.deepEqual(chamadas[0].corpo.contents, chamadas[1].corpo.contents);
    assert.equal(chamadas[1].corpo.generationConfig.maxOutputTokens, 2_000);
    const maximo = 7_680 * 0.3e-6 + 2_000 * 2.5e-6;
    assert.deepEqual([reservas[0].p_escopo, reservas[0].p_funcao], ["gemini:publico", "transcribe-audio"]);
    assert.ok(reservas[0].p_usd >= maximo && reservas[0].p_usd < maximo * 1.05, String(reservas[0].p_usd));
    assert.deepEqual(acertos, [0.00261]);
  }
});

test("transcrição: texto cortado não volta como se estivesse inteiro", async () => {
  const { enviar } = await transcricao({ rede: () => falado("Vendo bicicleta aro", undefined, "MAX_TOKENS") });
  const resposta = await enviar(1_000);
  assert.deepEqual([resposta.status, resposta.text], [413, undefined]);
});

test("transcrição: com o teto atingido, responde 402 e só a contagem gratuita saiu", async () => {
  const { enviar, chamadas } = await transcricao({ permitido: false });
  const resposta = await enviar(1_000);
  assert.deepEqual([resposta.status, resposta.error], [402, "O limite de transcrições por IA foi atingido. Digite o texto ou tente mais tarde."]);
  assert.equal(chamadas.length, 1);
});

test("transcrição: sem a contagem, não reserva nem transcreve", async () => {
  for (const [contagem, status, error] of [
    [() => new Response("", { status: 429 }), 429, "Muitas requisições. Tente novamente em alguns segundos."],
    [() => new Response("", { status: 500 }), 502, "Falha temporária no serviço de IA. Tente novamente."],
    [() => { throw new Error("queda"); }, 502, "Falha temporária no serviço de IA. Tente novamente."],
    [() => Response.json({}), 502, "Falha temporária no serviço de IA. Tente novamente."],
  ]) {
    const { enviar, reservas, chamadas } = await transcricao({ contagem });
    const resposta = await enviar(1_000);
    assert.deepEqual([resposta.status, resposta.error, reservas.length, chamadas.length], [status, error, 0, 1]);
  }
});

test("transcrição: recusa do provedor devolve a reserva; queda de rede não", async () => {
  const recusa = await transcricao({ rede: () => new Response("fora", { status: 503 }) });
  assert.equal((await recusa.enviar(1_000)).status, 502);
  assert.deepEqual(recusa.acertos, [0]);
  const queda = await transcricao({ rede: () => { throw new Error("prazo"); } });
  assert.equal((await queda.enviar(1_000)).status, 500);
  assert.deepEqual(queda.acertos, []);
  const semConsumo = await transcricao({ rede: () => falado("Oi.") });
  assert.equal((await semConsumo.enviar(1_000)).text, "Oi.");
  assert.deepEqual(semConsumo.acertos, []);
});

test("transcrição: só aceita o formato que o formulário grava, até 4 MiB, e recusa hora de áudio em arquivo pequeno", async () => {
  const { enviar, chamadas } = await transcricao();
  assert.equal((await enviar(1_000, "audio/amr")).status, 415);
  assert.equal((await enviar(4 * 1024 * 1024)).status, 413);
  assert.equal(chamadas.length, 0);
  const longo = await transcricao({ segundos: 3_600 });
  assert.deepEqual(await longo.enviar(500_000), { status: 413, error: "Áudio muito longo. Grave um trecho menor." });
  assert.equal(longo.reservas.length, 0);
  const { enviar: comCodec } = await transcricao({ rede: () => falado("Oi.") });
  assert.equal((await comCodec(1_000, "audio/webm;codecs=opus")).text, "Oi.");
});

// consulta-placa
test("placa: recusa do fornecedor devolve a reserva; consulta feita, prazo e queda de rede a mantêm", async () => {
  for (const [rede, status, acertos] of [
    ...[[401, 404], [402, 503], [429, 503], [500, 503], [503, 503]].map(([deles, nosso]) => [() => new Response("", { status: deles }), nosso, [0]]),
    [() => new Response("", { status: 406 }), 404, []],
    [() => new Response("", { status: 403 }), 503, []],
    [() => Response.json({}), 404, []],
    [() => { throw new Error("queda"); }, 503, []],
  ]) {
    const carregado = await carregar("consulta-placa", { rede, modulos: ["_shared/placa-veiculo.ts"], env: { PLACA_API_KEY: "fixture-placa" } });
    const resposta = await carregado.handler(pedido({ placa: "ABC1D23" }));
    assert.deepEqual([resposta.status, carregado.acertos, carregado.reservas.length], [status, acertos, 1]);
  }
  const semTeto = await carregar("consulta-placa", { permitido: false, modulos: ["_shared/placa-veiculo.ts"], env: { PLACA_API_KEY: "fixture-placa" } });
  assert.deepEqual([(await semTeto.handler(pedido({ placa: "ABC1D23" }))).status, semTeto.chamadas.length], [429, 0]);
});

test("placa: um visitante só faz 10 consultas por dia, e os outros seguem consultando", async () => {
  const opcoes = { rede: () => new Response("", { status: 406 }), modulos: ["_shared/placa-veiculo.ts"], env: { PLACA_API_KEY: "fixture-placa" } };
  const consultar = async (pedidos, ip = "203.0.113.7") => {
    const gasto = { select: () => gasto, eq: (coluna, valor) => ((filtros[coluna] = valor), gasto), maybeSingle: async () => ({ data: { pedidos }, error: null }) };
    const filtros = {};
    const carregado = await carregar("consulta-placa", { ...opcoes, db: { ...banco({}), from: () => gasto } });
    const resposta = await lida(await carregado.handler(pedido({ placa: "ABC1D23" }, { "x-forwarded-for": ip })));
    return { status: resposta.status, filtros, reservas: carregado.reservas, saidas: carregado.chamadas.length };
  };
  const decima = await consultar(9);
  assert.deepEqual([decima.status, decima.saidas], [404, 1]);
  // O mesmo rótulo conta e limita; dele não se tira o endereço do visitante.
  assert.equal(decima.filtros.funcao, decima.reservas[0].p_funcao);
  assert.match(decima.filtros.funcao, /^consulta-placa:[0-9a-f]{12}$/);
  assert.equal(decima.filtros.escopo, "placas:publico");
  assert.match(decima.filtros.dia, /^\d{4}-\d{2}-\d{2}$/);
  const seguinte = await consultar(10);
  assert.deepEqual([seguinte.status, seguinte.saidas, seguinte.reservas.length], [429, 0, 0]);
  assert.notEqual((await consultar(0, "203.0.113.8")).filtros.funcao, decima.filtros.funcao);
});

// send-weekly-digest
/** Mesma regra do índice email_digest_log_um_por_semana. */
const unicoPorSemana = (nome, linhas, nova) => nome === "email_digest_log" && nova.status !== "error" &&
  linhas.some((linha) => linha.status !== "error" && linha.subscription_id === nova.subscription_id && linha.period_start === nova.period_start);
const inscritos = () => banco({
  projetos: [{ numero: "1", tipo: "PL", ementa: "Ementa", autor_texto: "Fulana", data: "2026-12-15" }],
  subscriptions: [{ id: "s1", email: "um@exemplo.test", is_paused: false }, { id: "s2", email: "dois@exemplo.test", is_paused: false }],
}, { unico: unicoPorSemana });

test("resumo semanal: duas execuções ao mesmo tempo mandam um e-mail por inscrito", async () => {
  const db = inscritos();
  const { handler, chamadas } = await carregar("send-weekly-digest", { db, rede: () => Response.json({ id: "e" }) });
  const respostas = await Promise.all([1, 2].map(async () => lida(await handler(pedido({}, ROTINA)))));
  assert.deepEqual(chamadas.map(({ corpo }) => corpo.to[0]).sort(), ["dois@exemplo.test", "um@exemplo.test"]);
  assert.deepEqual([respostas[0].sent + respostas[1].sent, respostas[0].errors + respostas[1].errors], [2, 0]);
  assert.deepEqual(db.tabelas.email_digest_log.map((linha) => linha.status), ["sent", "sent"]);
  assert.equal((await lida(await handler(pedido({}, ROTINA)))).sent, 0);
  assert.equal(chamadas.length, 2);
});

test("resumo semanal: a chave do envio se repete na mesma semana, para o Resend não mandar de novo se a resposta se perder", async () => {
  const { handler, chamadas } = await carregar("send-weekly-digest", { db: inscritos(), rede: (_url, _opcoes, n) => { if (n <= 2) throw new Error("queda"); return Response.json({ id: "e" }); } });
  for (let i = 0; i < 2; i++) await handler(pedido({}, ROTINA));
  const chaves = chamadas.map(({ cabecalhos }) => cabecalhos["Idempotency-Key"]);
  assert.match(chaves[0], /^resumo-semanal\/s[12]\/\d{4}-\d{2}-\d{2}/);
  assert.deepEqual([chaves[0], chaves[1], new Set(chaves).size], [chaves[2], chaves[3], 2]);
});

test("limite por visitante: o endereço vem da rede, não do cabeçalho que o visitante escreve, e o IPv6 conta pela casa", async () => {
  const contexto = vm.createContext({ Deno: { env: { get() {} } }, TextEncoder, Uint8Array, crypto: webcrypto, corsHeaders: {} });
  const fonte = (await readFile(new URL("_shared/ratelimit.ts", FUNCOES), "utf8")).replace(/^import[\s\S]*?;\n/gm, "").replace(/^export /gm, "");
  vm.runInContext(stripTypeScriptTypes(fonte), contexto);
  const origem = (cabecalhos) => contexto.clientIpHash(new Request("https://fixture.invalid", { headers: cabecalhos }));
  const base = await origem({ "cf-connecting-ip": "203.0.113.7" });
  assert.equal(await origem({ "cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.9" }), base);
  assert.equal(await origem({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }), base);
  assert.equal(await origem({ "cf-connecting-ip": "::ffff:203.0.113.7" }), base);
  assert.equal(await origem({ "cf-connecting-ip": "203.0.113.7:443" }), base);
  assert.equal(await origem({ "cf-connecting-ip": "", "x-forwarded-for": "203.0.113.7" }), base);
  assert.notEqual(await origem({ "cf-connecting-ip": "203.0.113.8" }), base);
  assert.notEqual(await origem({ "cf-connecting-ip": "::ffff:cb00:7107" }), await origem({ "cf-connecting-ip": "::ffff:cb00:7108" }));
  const casa = await origem({ "cf-connecting-ip": "2001:db8:1:2::1" });
  assert.equal(await origem({ "cf-connecting-ip": "2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd" }), casa);
  assert.notEqual(await origem({ "cf-connecting-ip": "2001:db8:1:3::1" }), casa);
});

test("resumo semanal: falha de envio libera o inscrito para a próxima execução", async () => {
  const db = inscritos();
  const { handler, chamadas } = await carregar("send-weekly-digest", {
    db, rede: (_url, _opcoes, n) => { if (n === 1) return Response.json({ message: "fora" }, { status: 500 }); if (n === 2) throw new Error("queda"); return Response.json({ id: "e" }); },
  });
  const primeira = await lida(await handler(pedido({}, ROTINA)));
  assert.deepEqual([primeira.sent, primeira.errors], [0, 2]);
  assert.deepEqual(db.tabelas.email_digest_log.map((linha) => linha.status), ["error", "error"]);
  const segunda = await lida(await handler(pedido({}, ROTINA)));
  assert.deepEqual([segunda.sent, segunda.errors, chamadas.length], [2, 0, 4]);
});

test("resumo semanal: sem conseguir reservar, não envia", async () => {
  const db = inscritos();
  const from = db.from;
  db.from = (nome) => (nome === "email_digest_log" ? { ...from(nome), insert: () => ({ select: () => ({ single: async () => ({ data: null, error: { code: "57014", message: "prazo" } }) }) }) } : from(nome));
  const { handler, chamadas } = await carregar("send-weekly-digest", { db });
  const resposta = await lida(await handler(pedido({}, ROTINA)));
  assert.deepEqual([resposta.sent, resposta.errors, chamadas.length], [0, 2, 0]);
});

test("resumo semanal: erro interno volta com texto fixo", async () => {
  const { handler } = await carregar("send-weekly-digest", { db: banco({ projetos: [{ numero: "1" }] }, { erro: (nome) => nome === "subscriptions" }) });
  const resposta = await lida(await handler(pedido({}, ROTINA)));
  assert.deepEqual([resposta.status, resposta.error], [500, "Erro interno"]);
});

test("inscrição: recusa do banco nunca aparece como inscrição feita", async () => {
  const formulario = await readFile(new URL("../src/app/sobre/SubscriptionForm.tsx", import.meta.url), "utf8");
  assert.match(formulario, /\.insert\([^;]*;\s*if \(error\) throw error;\s*setSubscribed\(true\);/);
});

test("inscrição: o público só grava as colunas que o formulário envia", async () => {
  const formulario = await readFile(new URL("../src/app/sobre/SubscriptionForm.tsx", import.meta.url), "utf8");
  const migration = await readFile(new URL("../supabase/migrations/20261219230110_inscricao_so_email.sql", import.meta.url), "utf8");
  const enviadas = [...formulario.matchAll(/\.insert\(\{([^}]*)\}\)/g)].flatMap(([, campos]) => campos.split(",").map((campo) => campo.split(":")[0].trim()));
  const liberadas = migration.match(/grant insert \(([^)]*)\) on public\.subscriptions to anon, authenticated;/)?.[1].split(",").map((coluna) => coluna.trim());
  assert.deepEqual(liberadas, enviadas);
  assert.ok(migration.indexOf("revoke insert on public.subscriptions") < migration.indexOf("grant insert ("));
});

test("arrecadação: trocar o ano zera os cartões, e cartão sem valor não expande", async () => {
  const tela = await readFile(new URL("../src/app/arrecadacao/ArrecadacaoClient.tsx", import.meta.url), "utf8");
  assert.match(tela, /<CardsResumo key=\{anoAtivo\} /);
  assert.match(tela, /const isExpanded = temValor && expandedCard === c\.label;/);
});

test("classificados: a gravação para sozinha em 4 minutos, e parar antes desarma o limite", async () => {
  const tela = await readFile(new URL("../src/components/classificados/ClassificadosClient.tsx", import.meta.url), "utf8");
  const trecho = tela.slice(tela.indexOf("// ===== GRAVAÇÃO DE VOZ"), tela.indexOf("// ===== CONSTANTS"));
  const avisos = [];
  const relogio = { prazo: null, fim: null };
  const contexto = vm.createContext({
    Response, toast: { info: (texto) => avisos.push(texto) },
    setTimeout: (fim, prazo) => (Object.assign(relogio, { fim, prazo }), 7), clearTimeout: (id) => { if (id === 7) relogio.fim = null; },
  });
  vm.runInContext(stripTypeScriptTypes(trecho), contexto);
  const gravador = () => Object.assign(new EventTarget(), {
    state: "inactive", start() { this.state = "recording"; }, stop() { this.state = "inactive"; this.dispatchEvent(new Event("stop")); },
  });
  const esquecido = gravador();
  contexto.iniciarGravacao(esquecido);
  assert.deepEqual([esquecido.state, relogio.prazo, avisos.length], ["recording", 240_000, 0]);
  relogio.fim();
  assert.equal(esquecido.state, "inactive");
  assert.match(avisos[0], /4 minutos/);
  const curto = gravador();
  contexto.iniciarGravacao(curto);
  curto.stop();
  assert.deepEqual([relogio.fim, avisos.length], [null, 1]);

  // Fechar o formulário com o microfone ligado: para tudo, e o áudio não é enviado.
  let enviado = false, solto = false;
  const cancelado = Object.assign(gravador(), { onstop: () => { enviado = true; }, stream: { getTracks: () => [{ stop: () => { solto = true; } }] } });
  cancelado.addEventListener("stop", () => cancelado.onstop?.());
  contexto.iniciarGravacao(cancelado);
  contexto.descartarGravacao(cancelado);
  assert.deepEqual([cancelado.state, enviado, solto, relogio.fim], ["inactive", false, true, null]);
  contexto.descartarGravacao(null);
  contexto.descartarGravacao(curto);

  // O cliente do Supabase guarda a resposta da função em `context`; a mensagem dele é em inglês.
  const recusa = Object.assign(new Error("Edge Function returned a non-2xx status code"), { context: Response.json({ error: "Áudio muito longo." }, { status: 413 }) });
  assert.equal(await contexto.erroDaFuncao(recusa, "Padrão."), "Áudio muito longo.");
  for (const erro of [new Error("Failed to fetch"), null, { context: new TypeError("rede") }, { context: new Response("<html>") }, { context: Response.json({ error: { code: 1 } }) }, { context: Response.json(null) }]) {
    assert.equal(await contexto.erroDaFuncao(erro, "Padrão."), "Padrão.");
  }
  // Os dois gravadores usam a taxa, o limite e a leitura do erro.
  assert.equal(tela.match(/new MediaRecorder\(stream, GRAVACAO\)/g)?.length, tela.match(/new MediaRecorder\(/g).length);
  assert.equal(tela.match(/\biniciarGravacao\(\w+\);/g)?.length, 2);
  assert.equal(tela.match(/toast\.error\(await erroDaFuncao\(/g)?.length, 2);
  assert.match(trecho, /audioBitsPerSecond: 32_000/);
});

test("classificados: permissão do microfone que chega com a tela fechada não grava", async () => {
  const tela = await readFile(new URL("../src/components/classificados/ClassificadosClient.tsx", import.meta.url), "utf8");
  const trecho = tela.slice(tela.indexOf("// ===== GRAVAÇÃO DE VOZ"), tela.indexOf("// ===== CONSTANTS"));
  let permitir;
  const contexto = vm.createContext({ navigator: { mediaDevices: { getUserMedia: () => new Promise((ok) => { permitir = ok; }) } } });
  vm.runInContext(stripTypeScriptTypes(trecho), contexto);
  const microfone = () => {
    const trilha = { ligada: true, stop() { this.ligada = false; } };
    return { trilha, getTracks: () => [trilha] };
  };
  const aberto = { current: false }, gravador = { current: null };

  // O modo estrito do React monta, desmonta e monta de novo: a tela continua aberta e grava.
  contexto.acompanharGravador(aberto, gravador)();
  const fechar = contexto.acompanharGravador(aberto, gravador);
  const naTela = contexto.abrirMicrofone(aberto);
  const usado = microfone();
  permitir(usado);
  assert.equal(await naTela, usado);
  assert.equal(usado.trilha.ligada, true);

  let parado = false;
  gravador.current = { state: "recording", stop: () => { parado = true; }, stream: usado };
  const depoisDeFechar = contexto.abrirMicrofone(aberto);
  fechar();
  assert.deepEqual([parado, usado.trilha.ligada], [true, false]);
  const solto = microfone();
  permitir(solto);
  assert.equal(await depoisDeFechar, null);
  assert.equal(solto.trilha.ligada, false);

  // Os dois gravadores passam por aqui e desistem sem o microfone.
  assert.equal(tela.match(/getUserMedia\(/g).length, 1);
  assert.equal(tela.match(/useEffect\(\(\) => acompanharGravador\(\w+, \w+\), \[\]\);/g)?.length, 2);
  assert.equal(tela.match(/const stream = await abrirMicrofone\(\w+\);\s*if \(!stream\) return;/g)?.length, 2);
});
