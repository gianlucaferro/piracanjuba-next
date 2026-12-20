import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";

// O helper invoke_edge_function só manda o segredo do cron às funções da lista dele. Função agendada que passa a
// exigir o segredo e fica fora da lista responde 401 e para de coletar em silêncio.

const MIGRATIONS = new URL("../supabase/migrations/", import.meta.url);
const FUNCOES = new URL("../supabase/functions/", import.meta.url);
const migrations = readdirSync(MIGRATIONS).filter((nome) => nome.endsWith(".sql")).sort()
  .map((nome) => readFileSync(new URL(nome, MIGRATIONS), "utf8"));

/** Já exigiam o segredo antes da lista. O cabeçalho da migration diz por quê; religar é decisão do operador. */
const FORA = [
  "sync-atos-camara", "sync-camara-atas-pdf", "sync-conab-precos", "sync-detran-go", "sync-diarias-camara", "sync-folha-camara",
  "sync-mpgo-atuacao", "sync-presenca-atas", "sync-processos-escavador", "sync-tjgo-processos",
];

/** Separa os comandos no ponto e vírgula que não está em comentário, texto ou bloco $$, já sem comentários. */
function comandos(sql: string): string[] {
  const partes: string[] = [];
  let inicio = 0;
  for (const { 0: achado, index } of sql.matchAll(/--[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^']|'')*'|(\$\w*\$)[\s\S]*?\1|;/g)) {
    if (achado !== ";") continue;
    partes.push(sql.slice(inicio, index));
    inicio = index + 1;
  }
  return [...partes, sql.slice(inicio)].map((parte) => parte.replace(/--[^\n]*/g, ""));
}

/** Cron que sobra por este helper depois de todas as migrations, e a função que ele chama. Na dúvida, o cron fica. */
function agendadas(): Map<string, string> {
  const crons = new Map<string, string>();
  for (const comando of migrations.flatMap(comandos)) {
    const trocaHelper = comando.includes("cron.alter_job(") && comando.includes("invoke_edge_function_secure(");
    if (trocaHelper || comando.includes("cron.unschedule(")) {
      for (const [, nome] of comando.matchAll(/'([^']+)'/g)) crons.delete(nome);
    }
    for (const agenda of comando.split(/cron\.schedule\(\s*/).slice(1)) {
      const nome = /^'([^']+)'/.exec(agenda)?.[1];
      const funcao = /\binvoke_edge_function\(\s*'{1,2}([a-z0-9-]+)'/.exec(agenda)?.[1];
      if (nome && funcao) crons.set(nome, funcao);
      else if (nome) crons.delete(nome);
    }
  }
  return crons;
}

const exigeSegredo = (funcao: string) => {
  const index = new URL(`${funcao}/index.ts`, FUNCOES);
  return existsSync(index) && /\b(?:exigirRotina|checkCentiAuth|hasCronOrServiceRoleAuth)\(|"CRON_SECRET"/.test(readFileSync(index, "utf8"));
};

const helper = migrations.findLast((sql) => /function public\.invoke_edge_function\(function_name text\)/i.test(sql)) ?? "";
const lista = [...(/any \(array\[([^\]]+)\]\)/.exec(helper)?.[1] ?? "").matchAll(/'([a-z0-9-]+)'/g)].map(([, nome]) => nome);
const precisam = [...new Set(agendadas().values())].filter(exigeSegredo);

test("a leitura das migrations acompanha cron criado, desligado e levado ao outro helper", () => {
  const crons = agendadas();
  assert.equal(crons.get("sync-agro-quarterly"), "sync-agro");
  assert.equal(crons.get("sync-tse-eleicoes-yearly"), "sync-tse-eleicoes");
  for (const nome of ["sync-decretos-weekly", "sync-contratos-aditivos-daily", "sync-mortalidade-quarterly", "sync-camara-servidores-bw"]) {
    assert.ok(!crons.has(nome), nome);
  }
});

test("toda função agendada que exige o segredo está na lista do helper", () => {
  assert.deepEqual(precisam.filter((nome) => !lista.includes(nome) && !FORA.includes(nome)).sort(), []);
});

test("exceção da lista continua valendo e está explicada no cabeçalho da migration", () => {
  const cabecalho = helper.slice(0, helper.search(/create or replace function/i));
  for (const nome of FORA) {
    assert.ok(precisam.includes(nome) && !lista.includes(nome), `${nome} não é mais exceção`);
    assert.ok(cabecalho.includes(nome), `${nome} sem explicação no cabeçalho`);
  }
});
