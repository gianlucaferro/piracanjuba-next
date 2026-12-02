import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const ler = (caminho: string) => readFileSync(new URL(`../${caminho}`, import.meta.url), "utf8");
const extrator = "extract-lei-organica-pdf";

for (const nome of ["parse-lei-organica", extrator]) {
  const fonte = ler(`supabase/functions/${nome}/index.ts`);
  const handler = fonte.split("Deno.serve(")[1];

  test(`${nome} exige a chave de serviço antes de ler o corpo ou acessar serviços`, () => {
    assert.match(fonte, /import\s*\{\s*hasServiceRoleAuth\s*\}\s*from\s*["']\.\.\/_shared\/service-role-auth\.ts["']/);
    const primeiroAcesso = handler.search(/req\.json\s*\(|createClient\s*\(|fetch\s*\(|callGemini\s*\(|\.delete\s*\(/);
    assert.ok(primeiroAcesso >= 0);
    const inicio = handler.slice(0, primeiroAcesso);
    const autorizacao = /if\s*\(\s*!hasServiceRoleAuth\(\s*req\s*,\s*Deno\.env\.get\(\s*["']SUPABASE_SERVICE_ROLE_KEY["']\s*\)\s*\)\s*\)/;
    const recusa = inicio.split(autorizacao)[1];
    assert.ok(recusa, "A chave de serviço deve ser validada antes do primeiro acesso");
    assert.match(recusa, /^\s*\{\s*return new Response\([\s\S]*?status:\s*401\b/);
  });

  test(`${nome} exige confirmação explícita para apagar os artigos existentes`, () => {
    const primeiraExclusao = handler.search(/\.delete\s*\(/);
    assert.ok(primeiraExclusao >= 0);
    const antesDeApagar = handler.slice(0, primeiraExclusao);
    const semPermissao = nome === extrator
      ? /if\s*\(body\.substituir\s*!==\s*true\)/
      : /if\s*\(substituir\s*!==\s*true\)/;
    const aposGuarda = antesDeApagar.split(semPermissao)[1];
    assert.ok(aposGuarda, "A substituição exige o booleano true");
    const [antesDoConflito, aposConflito] = aposGuarda.split(/status:\s*409\b/);
    assert.ok(aposConflito, "A recusa deve retornar HTTP 409");
    assert.match(antesDoConflito, /\.select\(\s*["']id["']\s*\)\s*\.limit\(\s*1\s*\)/);
    assert.match(antesDoConflito, /if\s*\(\s*\w+\??\.length(?:\s*>\s*0)?\s*\)\s*\{\s*return new Response\(/);
    const permitido = nome === extrator
      ? /if\s*\(cleanFirst\s*&&\s*body\.substituir\s*===\s*true\)\s*\{/
      : /\}\s*else\s*\{/;
    const ramoExclusao = aposConflito.split(permitido)[1];
    assert.ok(ramoExclusao, "A exclusão total precisa estar no ramo confirmado");
    assert.doesNotMatch(ramoExclusao, /^\s*\}\s*$/m, "A exclusão total deve ocorrer dentro do ramo confirmado");
  });
}

test("os lotes seguintes do extrator só excluem pela lista de números dos artigos", () => {
  const fonte = ler(`supabase/functions/${extrator}/index.ts`);
  const ramo = /else\s+if\s*\(\s*!cleanFirst\s*\)\s*\{([\s\S]*?)\n\s*\}/.exec(fonte)?.[1];
  assert.ok(ramo, "Os lotes seguintes precisam de um ramo próprio");
  const exclusoes = ramo.split(/\.delete\(\s*\)/).slice(1);
  assert.ok(exclusoes.length > 0);
  for (const exclusao of exclusoes) {
    assert.match(exclusao, /^\s*\.in\(\s*["']artigo_numero["']\s*,/);
  }
});

test("a página da Prefeitura não chama as funções de importação da Lei Orgânica", () => {
  const pagina = ler("src/components/prefeitura/PrefeituraClient.tsx");
  assert.doesNotMatch(pagina, /["'`](?:parse-lei-organica|extract-lei-organica-pdf)["'`]/);
});
