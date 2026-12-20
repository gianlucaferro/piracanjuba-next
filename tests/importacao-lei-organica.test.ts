import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";
import vm from "node:vm";

const ler = (caminho: string) => readFileSync(new URL(`../${caminho}`, import.meta.url), "utf8");
const extrator = "extract-lei-organica-pdf";

for (const nome of ["parse-lei-organica", extrator]) {
  const fonte = ler(`supabase/functions/${nome}/index.ts`);
  const handler = fonte.split("Deno.serve(")[1];

  test(`${nome} exige a chave de serviço antes de ler o corpo ou acessar serviços`, () => {
    assert.match(fonte, /import\s*\{\s*hasServiceRoleAuth\s*\}\s*from\s*["']\.\.\/_shared\/service-role-auth\.ts["']/);
    const primeiroAcesso = handler.search(/req\.json\s*\(|createClient\s*\(|fetch\s*\(|callGemini\s*\(|\.(?:from|rpc)\s*\(/);
    assert.ok(primeiroAcesso >= 0);
    const inicio = handler.slice(0, primeiroAcesso);
    const autorizacao = /if\s*\(\s*!hasServiceRoleAuth\(\s*req\s*,\s*Deno\.env\.get\(\s*["']SUPABASE_SERVICE_ROLE_KEY["']\s*\)\s*\)\s*\)/;
    const recusa = inicio.split(autorizacao)[1];
    assert.ok(recusa, "A chave de serviço deve ser validada antes do primeiro acesso");
    assert.match(recusa, /^\s*\{\s*return new Response\([\s\S]*?status:\s*401\b/);
  });
}

/** Roda um lote do extrator com PDF, Gemini e banco falsos; `gravados` é o que o banco responde à gravação. */
async function extrair(corpo: object, { existentes = 0, gravados = 2 } = {}) {
  const cargas: Record<string, unknown>[] = [];
  let pedidosPagos = 0;
  let atender: ((req: Request) => Promise<Response>) | undefined;
  const artigos = [31, 17001, 31].map((artigo_numero) => ({ titulo: "TÍTULO II", artigo_numero, artigo_texto: `Art. ${artigo_numero}` }));
  const consulta = { select: () => consulta, limit: () => consulta, throwOnError: async () => ({ data: Array(existentes).fill({ id: "a" }) }) };
  const fonte = ler(`supabase/functions/${extrator}/index.ts`).replace(/^import[\s\S]*?;\n/gm, "").replace(/await import\([^)]*\)/, "{ encode: () => '' }");
  vm.runInNewContext(stripTypeScriptTypes(fonte), {
    console: { log() {}, warn() {}, error() {} }, Response, Uint8Array,
    Deno: { env: { get: () => "fixture" }, serve: (handler: typeof atender) => { atender = handler; } },
    hasServiceRoleAuth: () => true, contarPaginas: async () => 1, fetch: async () => new Response("%PDF"),
    fetchGemini: async () => { pedidosPagos++; return Response.json({ choices: [{ message: { content: JSON.stringify(artigos) } }] }); },
    createClient: () => ({
      from: () => consulta,
      rpc: async (_nome: string, dados: object) => { cargas.push(JSON.parse(JSON.stringify(dados))); return { data: gravados, error: null }; },
    }),
  });
  assert.ok(atender);
  const resposta = await atender(new Request("https://fixture.invalid/", { method: "POST", body: JSON.stringify(corpo) }));
  return { status: resposta.status, cargas, pedidosPagos };
}

test("o extrator exige substituir: true com a tabela preenchida, antes de pagar pela leitura", async () => {
  for (const substituir of [undefined, false, "true", 1]) {
    for (const clean_first of [true, false]) {
      assert.deepEqual(await extrair({ batch: "2", clean_first, substituir }, { existentes: 1 }), { status: 409, cargas: [], pedidosPagos: 0 });
    }
  }
});

test("o extrator troca só os números do lote, ou a tabela toda com clean_first, num pedido só", async () => {
  for (const [corpo, modo] of [
    [{ batch: "2", substituir: true }, { p_escopo: { artigo_numero: [31, 17001] } }],
    [{ batch: "2", substituir: true, clean_first: true }, { p_escopo: {} }],
    // Tabela vazia: os seis lotes podem correr juntos, e cada um grava os artigos que faltam.
    [{ batch: "2" }, { p_chave: ["artigo_numero"] }],
    [{ batch: "2", clean_first: true }, { p_chave: ["artigo_numero"] }],
  ]) {
    const { status, cargas: [{ p_tabela, p_linhas, ...pedido }, ...resto] } = await extrair(corpo);
    assert.deepEqual([status, p_tabela, (p_linhas as unknown[]).length, pedido, resto], [200, "lei_organica_artigos", 2, modo, []]);
  }
  assert.equal((await extrair({ batch: "2" }, { gravados: 0 })).status, 500, "outra importação já gravou estes artigos");
});

test("a página da Prefeitura não chama as funções de importação da Lei Orgânica", () => {
  const pagina = ler("src/components/prefeitura/PrefeituraClient.tsx");
  assert.doesNotMatch(pagina, /["'`](?:parse-lei-organica|extract-lei-organica-pdf)["'`]/);
});
