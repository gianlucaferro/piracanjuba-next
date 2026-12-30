import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

// Piracanjuba-GO é 5217104 na API de localidades do IBGE; 5217203 é Piranhas-GO.
// Até 2026-12-02 quatro syncs usavam 5217203 e gravavam dados de Piranhas no portal
// (R$ 3,8 milhões orçados para a Câmara em 2026, quando a LOA de Piracanjuba dá R$ 7,7 milhões).
const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const CODIGO_PIRANHAS = "5217203";
const PASTAS = ["src", "supabase/functions", "supabase/migrations", "scripts"];
const EXTENSOES = /\.(ts|tsx|js|mjs|cjs|sql|json)$/;
const IGNORAR_PASTAS = new Set(["node_modules", ".next", "outputs", "artifacts"]);
// O aviso no próprio arquivo da constante cita o código errado de propósito.
const PERMITIDOS = new Set(["supabase/functions/_shared/municipio.ts"]);

const SYNCS_CORRIGIDOS = [
  "supabase/functions/sync-camara-siconfi/index.ts",
  "supabase/functions/sync-prestacao-contas/index.ts",
  "supabase/functions/sync-pncp-licitacoes/index.ts",
  "supabase/functions/sync-inep-escolas/index.ts",
];

function listarArquivos(pasta: string): string[] {
  const saida: string[] = [];
  for (const nome of readdirSync(pasta)) {
    if (IGNORAR_PASTAS.has(nome)) continue;
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) saida.push(...listarArquivos(caminho));
    else if (EXTENSOES.test(nome)) saida.push(caminho);
  }
  return saida;
}

const ler = (caminhoRelativo: string) => readFileSync(join(RAIZ, caminhoRelativo), "utf8");

test("a constante compartilhada guarda o código IBGE de Piracanjuba", () => {
  assert.match(ler("supabase/functions/_shared/municipio.ts"), /export const PIRACANJUBA_IBGE = "5217104";/);
});

test("o código de Piranhas-GO não aparece no código do portal", () => {
  const achados: string[] = [];
  for (const pasta of PASTAS) {
    for (const arquivo of listarArquivos(join(RAIZ, pasta))) {
      const rel = relative(RAIZ, arquivo).split("\\").join("/");
      if (PERMITIDOS.has(rel)) continue;
      if (readFileSync(arquivo, "utf8").includes(CODIGO_PIRANHAS)) achados.push(rel);
    }
  }
  assert.deepEqual(achados, [], `5217203 é Piranhas-GO; use PIRACANJUBA_IBGE de _shared/municipio.ts`);
});

test("os syncs de SICONFI, PNCP e INEP usam a constante, sem código IBGE literal", () => {
  for (const arquivo of SYNCS_CORRIGIDOS) {
    const fonte = ler(arquivo);
    assert.match(
      fonte,
      /import \{ PIRACANJUBA_IBGE \} from "\.\.\/_shared\/municipio\.ts";/,
      `${arquivo} deve importar PIRACANJUBA_IBGE`,
    );
    assert.doesNotMatch(fonte, /["'`]52\d{5}["'`]/, `${arquivo} não deve ter código IBGE literal de Goiás`);
  }
});

// Até 2026-12-29 o comparativo do /agro ligava seis nomes a códigos de outras cidades: o código de
// "Goiatuba" era o de Formosa. A lista vem da API de localidades do IBGE (estados/52/municipios).
const MUNICIPIOS_GO: Record<string, string> = JSON.parse(ler("tests/fixtures/municipios-go-ibge.json"));

function paresCodigoNome(fonte: string): [string, string][] {
  const pares: [string, string][] = [];
  for (const [, codigo, nome] of fonte.matchAll(/(?<!\d)["']?(52\d{5})["']?\s*:\s*["']([^"']+)["']/g)) pares.push([codigo, nome]);
  for (const [objeto] of fonte.matchAll(/\{[^{}]*\}/g)) {
    const codigo = objeto.match(/\b(?:ibge|codigoIbge):\s*["']?(52\d{5})/)?.[1];
    const nome = objeto.match(/\bnome:\s*["']([^"']+)["']/)?.[1];
    if (codigo && nome) pares.push([codigo, nome]);
  }
  return pares;
}

test("todo código IBGE de Goiás ao lado de um nome é daquele município", () => {
  const trocados: string[] = [];
  const conferidos = new Set<string>();
  for (const pasta of ["src", "supabase/functions"]) {
    for (const arquivo of listarArquivos(join(RAIZ, pasta))) {
      const rel = relative(RAIZ, arquivo).split("\\").join("/");
      for (const [codigo, nome] of paresCodigoNome(readFileSync(arquivo, "utf8"))) {
        conferidos.add(rel);
        if (MUNICIPIOS_GO[codigo] !== nome) trocados.push(`${rel}: ${codigo} é ${MUNICIPIOS_GO[codigo]}, não ${nome}`);
      }
    }
  }
  assert.deepEqual(trocados, []);
  // Se um destes sumir, o formato da lista mudou e a varredura deixou de enxergá-la.
  for (const esperado of [
    "src/app/comparador/page.tsx",
    "src/data/llms.ts",
    "src/lib/agro-comparativo.ts",
    "src/lib/data/economia.ts",
    "supabase/functions/_shared/municipio.ts",
    "supabase/functions/sync-arrecadacao-comparativo/index.ts",
  ]) {
    assert.ok(conferidos.has(esperado), `a varredura não achou códigos em ${esperado}`);
  }
});

// Decisão do operador em 2026-12-02: as séries do SICONFI começam em 2022, porque as
// declarações de 2021 de Piracanjuba estão incompletas, e o RGF da Câmara passa pela
// conferência da RCL com a da Prefeitura (regras em _shared/siconfi-serie.ts).
test("os syncs do SICONFI começam em ANO_INICIAL_SICONFI e conferem a RCL da Câmara", () => {
  for (const arquivo of SYNCS_CORRIGIDOS.slice(0, 2)) {
    const fonte = ler(arquivo);
    assert.match(fonte, /from "\.\.\/_shared\/siconfi-serie\.ts";/, `${arquivo} deve importar as regras da série`);
    assert.match(fonte, /for \(let ano = ANO_INICIAL_SICONFI; ano <= currentYear; ano\+\+\)/, `${arquivo} deve começar em ANO_INICIAL_SICONFI`);
    assert.doesNotMatch(fonte, /let ano = 20\d\d/, `${arquivo} não deve fixar o ano inicial`);
  }
  assert.match(ler("supabase/functions/sync-prestacao-contas/index.ts"), /rgfCamaraCoerente\(/);
  assert.match(ler("supabase/functions/_shared/siconfi-serie.ts"), /export const ANO_INICIAL_SICONFI = 2022;/);
});
