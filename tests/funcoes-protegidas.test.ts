import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

// Toda função nova precisa dizer quem pode chamá-la. A chave anon é pública (vai no JavaScript do
// site), então `verify_jwt` não conta como proteção. Motivo: abuso de 2026-12-14 a 2026-12-16.

const RAIZ = new URL("../supabase/functions/", import.meta.url);
const ler = (nome: string) => readFileSync(new URL(`${nome}/index.ts`, RAIZ), "utf8");
const funcoes = readdirSync(RAIZ, { withFileTypes: true })
  .filter((item) => item.isDirectory() && item.name !== "_shared")
  .map((item) => item.name);

/** Abertas a visitantes de propósito: precisam de limite próprio e de corpo com teto. */
const PUBLICAS_COM_CUSTO = [
  "ai-search", "chatbot", "consulta-placa", "optimize-description", "transcribe-audio",
  "summarize-artigo", "summarize-atuacao", "summarize-camara-contrato", "summarize-contrato", "summarize-decreto",
  "summarize-generic", "summarize-imposto", "summarize-lei-municipal", "summarize-lei-organica", "summarize-licitacao",
  "summarize-obra", "summarize-portaria", "summarize-secretario", "summarize-servidor",
];
const PUBLICAS = [
  "admin-login", "auth-email-hook", "create-donation", "descadastro-email", "historia-fotos", "nepotismo-analise",
  "pedido-pagina-empresa", "sitemap-classificados", "unsubscribe-push",
  "notify-expiring-ads", // desativada: só responde que não faz nada
];

/** Coletas ainda sem autorização, que não usam serviço pago. Esta lista só pode diminuir. */
const PENDENTES = [
  "backfill-contrato-objeto", "backup-zap-pba", "enrich-camara-contratos", "enrich-contratos", "ingest-tse-receitas",
  "sync-agro", "sync-arrecadacao", "sync-arrecadacao-comparativo", "sync-atividades-legislativas", "sync-atuacao", "sync-camara-atos", "sync-camara-despesas",
  "sync-camara-siconfi", "sync-cde-subsidios", "sync-clima-historico", "sync-cnj-datajud", "sync-contas-publicas",
  "sync-contratos-aditivos", "sync-decretos", "sync-despesas", "sync-diarias", "sync-economia-mensal", "sync-educacao",
  "sync-emendas", "sync-executivo-secretarias", "sync-frota-veiculos", "sync-indicacoes-camara", "sync-indicadores-home", "sync-inep-escolas",
  "sync-inmet-clima", "sync-lei-organica", "sync-obras", "sync-pncp-licitacoes", "sync-portarias", "sync-prestacao-contas", "sync-projetos",
  "sync-remuneracao-vereadores", "sync-saude-estabelecimentos", "sync-saude-hiv", "sync-saude-sesgo", "sync-saude-srag",
  "sync-seguranca", "sync-tse-eleicoes", "sync-vereadores", "sync-votacoes", "watchdog-dados-anuais",
];

const AUTORIZACAO = new RegExp([
  "exigirRotina\\(", "checkCentiAuth\\(", "hasCronOrServiceRoleAuth\\(", "hasServiceRoleAuth\\(", "preparePushCallerRequest\\(", "createSyncHealthHandler\\(",
  "validateAdmin\\(", "hasAdminSessionAuth\\(", "createFarmaciaAdmin", "runNucleogov", "nucleogov-sync\\.ts", "CENTI_INGEST_SECRET", "CRON_SECRET",
  "send-push-policy\\.ts", "farmacia-admin\\.ts", "admin_sessions",
].join("|"));

test("função de rotina ou de painel confere quem chama", () => {
  const livres = new Set([...PUBLICAS, ...PUBLICAS_COM_CUSTO, ...PENDENTES]);
  const abertas = funcoes.filter((nome) => !livres.has(nome) && !AUTORIZACAO.test(ler(nome)));
  assert.deepEqual(abertas, [], "use exigirRotina de _shared/service-role-auth.ts na primeira linha");
});

test("a lista de pendentes só tem função que existe e ainda está aberta", () => {
  for (const nome of PENDENTES) assert.ok(funcoes.includes(nome) && !/exigirRotina\(/.test(ler(nome)), nome);
});

test("exigirRotina vem antes de ler o corpo, abrir o banco ou chamar a rede", () => {
  for (const nome of funcoes) {
    const codigo = ler(nome);
    const handler = codigo.slice(codigo.search(/(Deno\.)?serve\(async/));
    const trava = handler.indexOf("exigirRotina(");
    if (trava < 0) continue;
    const efeito = handler.search(/req\.(json|text|formData)\(|createClient\(|fetch\(|readAdminActionBody\(/);
    assert.ok(efeito < 0 || trava < efeito, nome);
  }
});

test("função pública com custo tem limite de uso e corpo com teto", () => {
  for (const nome of PUBLICAS_COM_CUSTO) {
    const codigo = ler(nome);
    assert.match(codigo, /aiGuard\(|createServidorResumo|servidor-resumo\.ts/, `${nome}: sem aiGuard`);
    assert.doesNotMatch(codigo, /await req\.(json|text|formData)\(/, `${nome}: lê o corpo sem teto`);
  }
});

test("função pública com custo confere o limite antes de baixar ou gerar qualquer coisa", () => {
  for (const nome of PUBLICAS_COM_CUSTO) {
    const codigo = ler(nome);
    const inicio = codigo.search(/(Deno\.)?serve\(/);
    const handler = codigo.slice(inicio);
    const limite = handler.indexOf("aiGuard(");
    if (limite < 0) continue;
    const gasto = handler.search(/\bfetch\(|scrapePageContent\(|baixarPdfOficial\(|claudeText\(|fetchOpenRouter\(|geminiTranscribeAudio\(|openrouterChat\(/);
    assert.ok(gasto < 0 || limite < gasto, nome);
  }
});

test("função pública com custo não devolve o erro interno a quem chamou", () => {
  for (const nome of [...PUBLICAS_COM_CUSTO, "create-donation"]) {
    assert.doesNotMatch(ler(nome), /error:\s*\(?(e|err|error)( as Error)?\)?\.message|error: message/, nome);
  }
});

test("chamada ao Gemini tem tamanho máximo de resposta", () => {
  for (const nome of PUBLICAS_COM_CUSTO) {
    const codigo = ler(nome);
    const chamadas = codigo.split("generativelanguage.googleapis.com").length - 1;
    const tetos = (codigo.match(/max_tokens|maxOutputTokens/g) ?? []).length;
    assert.ok(tetos >= chamadas, `${nome}: ${chamadas} chamada(s), ${tetos} teto(s)`);
  }
});

test("IA paga só sai pelos módulos que reservam o gasto antes", () => {
  for (const nome of funcoes) {
    assert.doesNotMatch(ler(nome), /openrouter\.ai\/api|api\.anthropic\.com|npm:@anthropic-ai/, nome);
  }
  const compartilhados = readdirSync(new URL("_shared/", RAIZ)).filter((nome) => nome.endsWith(".ts") && !nome.endsWith(".test.ts"));
  const diretos = compartilhados.filter((nome) =>
    /openrouter\.ai\/api|npm:@anthropic-ai/.test(readFileSync(new URL(`_shared/${nome}`, RAIZ), "utf8")));
  assert.deepEqual(diretos.sort(), ["claude.ts", "orcamento-ia.ts"]);
});

test("o otimizador de imagens não aceita qualquer site", () => {
  const config = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
  assert.doesNotMatch(config, /hostname:\s*["']\*/);
});
