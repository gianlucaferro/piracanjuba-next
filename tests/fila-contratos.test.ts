import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";
import vm from "node:vm";

const RAIZ = new URL("../supabase/functions/", import.meta.url);
const TOTAL = 200;

type Contrato = { id: string; numero: string; objeto: string | null; objeto_sync_em: string | null; fonte_url: string };

/** Só o que as duas rotinas usam do cliente do Supabase, sobre uma tabela em memória. */
function bancoEmMemoria(tabela: Contrato[]) {
  return {
    from: () => {
      let linhas = tabela;
      let inicio = 0;
      let fim = Infinity;
      let mudanca: Partial<Contrato> | null = null;
      const consulta = {
        select: () => consulta,
        not: () => consulta,
        like: () => consulta,
        order: () => consulta,
        update: (dados: Partial<Contrato>) => { mudanca = dados; return consulta; },
        is: (coluna: keyof Contrato) => { linhas = linhas.filter((c) => c[coluna] === null); return consulta; },
        eq: (coluna: keyof Contrato, valor: string) => { linhas = linhas.filter((c) => c[coluna] === valor); return consulta; },
        limit: (n: number) => { fim = n - 1; return consulta; },
        range: (de: number, ate: number) => { inicio = de; fim = ate; return consulta; },
        then: (ok: (valor: unknown) => unknown) => {
          if (mudanca) for (const c of linhas) Object.assign(c, mudanca);
          return Promise.resolve({ data: linhas.slice(inicio, fim + 1), count: linhas.length, error: null }).then(ok);
        },
      };
      return consulta;
    },
  };
}

/** Sorteio repetível, para o teste não depender da sorte. */
function sorteio(semente: number) {
  let estado = semente;
  return () => (estado = (estado * 16807) % 2147483647) / 2147483647;
}

for (const nome of ["enrich-contratos", "backfill-contrato-objeto"]) {
  test(`${nome}: página fora do padrão não prende a fila nem conta como tratada`, async () => {
    const tabela = Array.from({ length: TOTAL }, (_, i): Contrato => ({
      id: `c${i}`, numero: String(i), objeto: null, objeto_sync_em: null, fonte_url: `https://portal.invalid/contratos/contrato/${i}`,
    }));
    // Mais que um lote inteiro, no começo da fila.
    const foraDoPadrao = new Set(tabela.slice(0, 70).map((c) => c.fonte_url));
    const registrar = (handler: typeof atender) => { atender = handler; };
    let atender: ((req: Request) => Promise<Response>) | undefined;
    const contexto = vm.createContext({
      console: { log() {}, warn() {}, error() {} }, Request, Response, Headers, crypto, TextEncoder,
      Math: Object.assign(Object.create(Math), { random: sorteio(7) }),
      setTimeout: (retorno: () => void) => { retorno(); return 0; },
      createClient: () => bancoEmMemoria(tabela),
      Deno: { env: { get: (chave: string) => (chave === "CRON_SECRET" ? "fixture-cron" : "fixture") }, serve: registrar },
      fetch: async (url: string) => new Response(foraDoPadrao.has(url)
        ? "<h1>Portal em manutenção</h1>"
        : '<span class="dialog-label">Objeto</span> <span class="dialog-text">Compra de material escolar</span>'),
    });
    for (const arquivo of ["_shared/service-role-auth.ts", `${nome}/index.ts`]) {
      const fonte = readFileSync(new URL(arquivo, RAIZ), "utf8").replace(/^import[\s\S]*?;\n/gm, "").replace(/^export /gm, "");
      vm.runInContext(stripTypeScriptTypes(fonte), contexto, { filename: arquivo });
    }
    for (let execucao = 0; execucao < 200; execucao++) {
      const resposta = await atender!(new Request("https://fixture.invalid/", { method: "POST", headers: { "x-cron-secret": "fixture-cron" } }));
      assert.equal(resposta.status, 200);
    }
    for (const contrato of tabela) {
      const tratado = contrato.objeto !== null || contrato.objeto_sync_em !== null;
      assert.equal(tratado, !foraDoPadrao.has(contrato.fonte_url), contrato.id);
    }
  });
}
