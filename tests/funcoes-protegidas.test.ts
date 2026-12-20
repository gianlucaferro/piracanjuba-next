import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";
import vm from "node:vm";

// Toda função nova precisa dizer quem pode chamá-la. A chave anon é pública (vai no JavaScript do
// site), então `verify_jwt` não conta como proteção. Motivo: abuso de 2026-12-14 a 2026-12-16.

const RAIZ = new URL("../supabase/functions/", import.meta.url);

/** Caminho do arquivo, a partir de supabase/functions, e o código dele sem comentários. */
type Fontes = Record<string, string>;

/**
 * Tira os comentários: trava citada em comentário não protege nada. Anda caractere a caractere
 * porque `//` também aparece em endereço, dentro de texto, e em expressão regular.
 */
function semComentarios(fonte: string): string {
  let saida = "";
  let i = 0;
  const texto = (aspas: string) => {
    while (i < fonte.length && fonte[i] !== aspas) {
      if (fonte[i] === "\\") saida += fonte[i++];
      else if (aspas === "`" && fonte.startsWith("${", i)) {
        saida += "${";
        i += 2;
        codigo(true);
      }
      saida += fonte[i++] ?? "";
    }
    saida += fonte[i++] ?? "";
  };
  const codigo = (dentroDeTexto: boolean) => {
    let chaves = 0;
    while (i < fonte.length) {
      if (fonte[i] === "}" && dentroDeTexto && chaves === 0) return;
      if (fonte[i] === "{") chaves++;
      if (fonte[i] === "}") chaves--;
      const comentario = fonte.startsWith("//", i) ? "\n" : fonte.startsWith("/*", i) ? "*/" : null;
      if (comentario) {
        const fim = fonte.indexOf(comentario, i + 2);
        i = fim < 0 ? fonte.length : comentario === "\n" ? fim : fim + 2;
        continue;
      }
      if (fonte[i] === "/" && /(^|[(,=:[!&|?{};>]|return)$/.test(saida.trimEnd())) {
        const regular = /^\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\//.exec(fonte.slice(i, i + 2_000))?.[0] ?? "/";
        saida += regular;
        i += regular.length;
        continue;
      }
      const letra = fonte[i++];
      saida += letra;
      if (`"'\``.includes(letra)) texto(letra);
    }
  };
  codigo(false);
  return saida;
}

const FONTES: Fontes = Object.fromEntries(
  readdirSync(RAIZ, { recursive: true, encoding: "utf8" })
    .filter((nome) => nome.endsWith(".ts") && !nome.endsWith(".test.ts"))
    .map((nome) => [nome, semComentarios(readFileSync(new URL(nome, RAIZ), "utf8"))]),
);
const nomes = (fontes: Fontes) => [...new Set(Object.keys(fontes).map((nome) => nome.split("/")[0]))].filter((nome) => nome !== "_shared");
/** Todos os arquivos da função, com o index.ts por último: um arquivo auxiliar também pode gastar. */
const ler = (nome: string, fontes = FONTES) =>
  Object.keys(fontes).filter((arquivo) => arquivo.startsWith(`${nome}/`))
    .sort((a, b) => Number(a.endsWith("/index.ts")) - Number(b.endsWith("/index.ts")))
    .map((arquivo) => fontes[arquivo]).join("\n");
const funcoes = nomes(FONTES);

/** Abertas a visitantes de propósito: precisam de limite próprio e de corpo com teto. */
const PUBLICAS_COM_CUSTO = [
  "chatbot", "consulta-placa", "optimize-description", "transcribe-audio",
  "summarize-artigo", "summarize-atuacao", "summarize-camara-contrato", "summarize-contrato", "summarize-decreto",
  "summarize-generic", "summarize-imposto", "summarize-lei-municipal", "summarize-lei-organica", "summarize-licitacao",
  "summarize-obra", "summarize-portaria", "summarize-secretario", "summarize-servidor",
];
const PUBLICAS = [
  "admin-login", "auth-email-hook", "create-donation", "descadastro-email", "historia-fotos", "nepotismo-analise",
  "pedido-pagina-empresa", "sitemap-classificados", "unsubscribe-push",
];

/**
 * Quem pode falar com cada serviço pago. Arquivo fora da lista reprova: antes de entrar aqui, ele
 * precisa ter reserva de gasto ou exigir rotina ou painel.
 */
const SERVICOS_PAGOS: Record<string, string[]> = {
  "@anthropic-ai/": ["_shared/claude.ts"],
  "api.anthropic.com": [],
  "api.openai.com": [],
  "generativelanguage.googleapis.com": ["_shared/orcamento-ia.ts"],
  "openrouter.ai/api": ["_shared/orcamento-ia.ts"],
  "wdapi2.com.br": ["consulta-placa/index.ts"],
  "api.firecrawl.dev": ["_shared/firecrawl.ts"],
  "api.apify.com": ["sync-tcm-go-piracanjuba/index.ts"],
  "api.cpfhub.io": ["admin-cpf-consulta/index.ts"],
  "api.escavador.com": ["enrich-processo-ia/index.ts", "sync-processos-escavador/index.ts"],
  "bigdatacorp.com.br": ["sync-processos-publicos/index.ts"],
  "api.resend.com": ["_shared/orcamento-ia.ts", "auth-email-hook/index.ts", "pedido-pagina-empresa/index.ts", "send-weekly-digest/index.ts"],
};

/** Saídas pagas abertas a visitantes: cada uma precisa da própria reserva, conferida logo antes. */
const SAIDAS_RESERVADAS: Record<string, RegExp> = {
  "_shared/claude.ts": /messages\.(?:create|stream)\(/g,
  // Toda chamada do módulo conta, menos as que não custam: o banco, o aviso por e-mail e a contagem de tokens.
  "_shared/orcamento-ia.ts": /\b(?:fetch|fetchImpl)\((?!`\$\{Deno\.env\.get\("SUPABASE_URL"\)\}|"https:\/\/api\.resend\.com\/|`\$\{GEMINI_URL\}\/models\/\$\{modelo\}:countTokens`)/g,
  "consulta-placa/index.ts": /\bfetch\(/g,
};
/** Só vale se a recusa sai da função antes da chamada paga. */
const RESERVA = /const (\w+) = await reservarGasto\([\s\S]*?if \(!\1\)\s*\{?\s*(?:return|throw)\b|if \(!await reservarGasto\([^;]*?\)\)\s*\{?\s*(?:return|throw)\b/;

/** Gasto que só rotina ou painel podem fazer, e o que o visitante só faz com limite de uso. */
const GASTO_DE_ROTINA = /\/firecrawl\.ts"|\brotina: true\b/;
const GASTO = /\/firecrawl\.ts"|\b(?:claudeText|claudeChatStream|fetchOpenRouter|openrouterChat|fetchGemini)\(/;

/** Formas aceitas de conferir quem chama. Só citar a trava ou ler o segredo do ambiente não vale. */
const TRAVA_ROTINA = /const (\w+) = exigirRotina\([^;]*\);\s*if \(\1\) return \1;/g;
const TRAVAS = [
  TRAVA_ROTINA,
  /const (\w+) = await preparePushCallerRequest\([^;]*\);\s*if \("response" in \1\) return \1\.response;/,
  /!\(?(?:await )?(?:checkCentiAuth|hasCronOrServiceRoleAuth|hasServiceRoleAuth|hasAdminSessionAuth|validateAdmin)\(/,
  /const (\w+) = hasCronOrServiceRoleAuth\([^;]*\);[\s\S]*!\1\b/,
  /=== (?:CRON_SECRET|CENTI_INGEST_SECRET)\b/,
  /if \(!secret \|\| req\.headers\.get\("x-ingest-secret"\) !== secret\) \{\s*return /,
  /serve\(create(?:SyncHealth|SendPush|FarmaciaAdmin|AdminSyncStatus|NucleoGovSync)Handler\(/,
  /from\("admin_sessions"\)/,
];

/** O limite por visitante só vale se a recusa voltar como resposta. */
const LIMITE = /const (\w+) = await aiGuard\([^;]*\);\s*if \(!\1\.allowed\) return /;

/** Texto entre aspas ou crases. Interpolação com crase aninhada não é suportada. */
const TEXTO = /(["'])(?:\\.|(?!\1)[^\\\n])*\1|`(?:\\[\s\S]|[^\\`])*`/y;

/** Trecho que abre em `inicio` e vai até o par que fecha. */
function trecho(codigo: string, inicio: number): string {
  const abre = codigo[inicio];
  const fecha = abre === "{" ? "}" : ")";
  let nivel = 0;
  for (let i = inicio; i < codigo.length; i++) {
    // Chave ou parêntese dentro de texto não abre nem fecha bloco.
    TEXTO.lastIndex = i;
    if (TEXTO.test(codigo)) i = TEXTO.lastIndex - 1;
    if (codigo[i] === abre) nivel++;
    if (codigo[i] === fecha && --nivel === 0) return codigo.slice(inicio, i + 1);
  }
  return codigo.slice(inicio);
}

/** O erro capturado chega à resposta, direto, por variável ou por função. Ir para o log pode. */
function devolveErro(codigo: string): boolean {
  for (const captura of codigo.matchAll(/catch\s*\((\w+)[^){]*\)\s*\{|\.catch\((?:async )?\(?(\w+)[^=]*=>/g)) {
    const erro = captura[1] ?? captura[2];
    let bloco = trecho(codigo, captura[1] ? captura.index + captura[0].length - 1 : codigo.indexOf("(", captura.index));
    for (let log: RegExpExecArray | null; (log = /console\.\w+\(/.exec(bloco));) bloco = bloco.replace(log[0].slice(0, -1) + trecho(bloco, log.index + log[0].length - 1), "");
    const vazam = [`\\b${erro}\\b[^;,\\n]*\\.(?:message|stack)\\b`, `String\\(${erro}\\)`, `\\$\\{${erro}\\}`];
    for (const [, nome] of bloco.matchAll(new RegExp(`(?:const|let) (\\w+) = [^;]*(?:${vazam.join("|")})`, "g"))) vazam.push(`\\b${nome}\\b`);
    if (new RegExp(`(?:\\breturn\\b|=>|\\.push\\()[^;]*(?:${vazam.join("|")})`).test(bloco)) return true;
  }
  return false;
}

/** Tudo que está errado no conjunto de arquivos. Os casos falsos, abaixo, provam que cada regra reprova. */
function problemas(fontes: Fontes): string[] {
  const achados: string[] = [];
  const visitantes = new Set([...PUBLICAS, ...PUBLICAS_COM_CUSTO]);
  for (const [arquivo, codigo] of Object.entries(fontes)) {
    for (const [servico, liberados] of Object.entries(SERVICOS_PAGOS)) {
      if (codigo.includes(servico) && !liberados.includes(arquivo)) achados.push(`${arquivo}: fala com ${servico} fora da lista`);
    }
    if (arquivo in SAIDAS_RESERVADAS) {
      let anterior = 0;
      const saidas = [...codigo.matchAll(SAIDAS_RESERVADAS[arquivo])];
      if (!saidas.length) achados.push(`${arquivo}: saída paga não reconhecida`);
      for (const { index } of saidas) {
        if (!RESERVA.test(codigo.slice(anterior, index))) achados.push(`${arquivo}: saída paga sem reserva antes`);
        anterior = index;
      }
    }
  }
  for (const nome of nomes(fontes)) {
    const codigo = ler(nome, fontes);
    const index = fontes[`${nome}/index.ts`] ?? "";
    if (!visitantes.has(nome) && !TRAVAS.some((trava) => index.search(trava) >= 0)) achados.push(`${nome}: não confere quem chama`);
    if (PUBLICAS.includes(nome) && GASTO.test(codigo)) achados.push(`${nome}: aberta e usa serviço pago`);
    if (visitantes.has(nome) && GASTO_DE_ROTINA.test(codigo)) achados.push(`${nome}: visitante usa serviço ou teto só de rotina`);
    if (visitantes.has(nome) && devolveErro(codigo)) achados.push(`${nome}: devolve o erro interno a quem chamou`);

    if (index.includes("aiGuard(") && !LIMITE.test(index)) achados.push(`${nome}: resultado de aiGuard não é usado`);
    const travas = index.match(/\bexigirRotina\(/g)?.length ?? 0;
    if (!travas) continue;
    if (travas !== index.match(TRAVA_ROTINA)?.length) achados.push(`${nome}: resultado de exigirRotina não é usado`);
    const inicio = index.search(/\bserve\(/);
    const handler = index.slice(inicio);
    const efeito = handler.search(/req\.(json|text|formData)\(|createClient\(|fetch\(|readAdminActionBody\(|readLimitedBody\(/);
    const trava = handler.indexOf("exigirRotina(");
    if (inicio < 0 || trava < 0) achados.push(`${nome}: exigirRotina fora do handler`);
    else if (efeito >= 0 && efeito < trava) achados.push(`${nome}: exigirRotina vem depois de ler, abrir o banco ou chamar a rede`);
  }
  return achados;
}

/** Ainda devolvem o erro interno. Esta lista só pode diminuir: ao corrigir, tire o nome daqui. */
const ERRO_INTERNO_ABERTO = ["chatbot"];

test("toda função confere quem chama, reserva o gasto e não vaza erro interno", () => {
  assert.deepEqual(problemas(FONTES), ERRO_INTERNO_ABERTO.map((nome) => `${nome}: devolve o erro interno a quem chamou`));
});

test("as listas só citam arquivo que existe e que ainda usa o serviço", () => {
  for (const [servico, arquivos] of Object.entries(SERVICOS_PAGOS)) {
    for (const arquivo of arquivos) assert.ok(FONTES[arquivo]?.includes(servico), `${arquivo} não usa mais ${servico}`);
  }
  for (const arquivo of Object.keys(SAIDAS_RESERVADAS)) assert.ok(arquivo in FONTES, arquivo);
});

test("o verificador aceita o erro que só vai para o log ou decide o caminho", () => {
  const codigo = `try { x(); } catch (e) { const msg = (e as Error).message; if (msg.includes("abort")) return json({ error: "Demorou demais." }); console.error(msg); return json({ error: "Falhou." }); }`;
  assert.deepEqual(problemas({ "chatbot/index.ts": codigo }), []);
});

const ROTINA_CERTA = `Deno.serve(async (req) => {
  const negado = exigirRotina(req, corsHeaders);
  if (negado) return negado;
  await fetch("https://camarapiracanjuba.centi.com.br");
});`;
const PLACA_CERTA = `serve(async (req) => {
  if (!await reservarGasto({ provedor: "placas" })) return limite();
  try { await fetch("https://wdapi2.com.br/consulta"); } catch (e) { console.warn("falhou:", (e as Error).message); }
});`;

test("o verificador aprova o código certo", () => {
  assert.deepEqual(problemas({ "nova/index.ts": ROTINA_CERTA, "consulta-placa/index.ts": PLACA_CERTA }), []);
});

for (const [caso, fontes, esperado] of [
  ["consulta de placa sem reserva", { "consulta-placa/index.ts": PLACA_CERTA.replace("!await reservarGasto(", "!podeConsultar(") }, "consulta-placa/index.ts: saída paga sem reserva antes"],
  ["reserva feita e ignorada", { "consulta-placa/index.ts": PLACA_CERTA.replace(/if \(!(await reservarGasto\([^)]*\))\) return limite\(\);/, "const reserva = $1;") }, "consulta-placa/index.ts: saída paga sem reserva antes"],
  ["reserva negada que só vai para o log", { "consulta-placa/index.ts": PLACA_CERTA.replace("return limite();", `console.warn("sem saldo");`) }, "consulta-placa/index.ts: saída paga sem reserva antes"],
  ["segunda chamada paga com uma reserva só", { "consulta-placa/index.ts": PLACA_CERTA.replace("try {", "await fetch(outra); try {") }, "consulta-placa/index.ts: saída paga sem reserva antes"],
  ["IA paga em arquivo auxiliar", { "nova/index.ts": ROTINA_CERTA, "nova/ia.ts": `fetch("https://api.anthropic.com/v1/messages")` }, "nova/ia.ts: fala com api.anthropic.com fora da lista"],
  ["IA paga em módulo comum", { "_shared/outra.ts": "const URL_IA = `https://openrouter.ai/api/v1`;" }, "_shared/outra.ts: fala com openrouter.ai/api fora da lista"],
  ["Gemini chamado direto por uma função", { "summarize-obra/index.ts": "await fetch(`https://generativelanguage.googleapis.com/v1beta/models/x:generateContent`)" }, "summarize-obra/index.ts: fala com generativelanguage.googleapis.com fora da lista"],
  ["módulo de gasto que chama sem reservar", { "_shared/orcamento-ia.ts": FONTES["_shared/orcamento-ia.ts"].replace("await reservarGasto(pedido)", "await liberar(pedido)") }, "_shared/orcamento-ia.ts: saída paga sem reserva antes"],
  ["módulo de gasto com uma segunda saída", { "_shared/orcamento-ia.ts": `${FONTES["_shared/orcamento-ia.ts"]}\nawait fetchImpl(\`\${GEMINI_URL}/models/x:generateContent\`);` }, "_shared/orcamento-ia.ts: saída paga sem reserva antes"],
  ["coleta aberta que passa a usar o Gemini", { "sync-agro/index.ts": `serve(async () => fetchGemini("sync-agro", MODELO, corpo));` }, "sync-agro: não confere quem chama"],
  ["segredo só no comentário", { "nova/index.ts": `import { firecrawlSearch } from "../_shared/firecrawl.ts";\n// confere x-cron-secret === CRON_SECRET\nserve(async (req) => firecrawlSearch("x"));` }, "nova: não confere quem chama"],
  ["segredo lido e não comparado", { "nova/index.ts": `serve(async (req) => chamar(Deno.env.get("CRON_SECRET")));` }, "nova: não confere quem chama"],
  ["trava trocada por comentário", { "nova/index.ts": ROTINA_CERTA.replace(/const negado[\s\S]*return negado;/, "/* const negado = exigirRotina(req, corsHeaders); if (negado) return negado; */") }, "nova: não confere quem chama"],
  ["trava chamada e ignorada", { "nova/index.ts": ROTINA_CERTA.replace("if (negado) return negado;", "") }, "nova: resultado de exigirRotina não é usado"],
  ["trava depois da rede", { "nova/index.ts": ROTINA_CERTA.replace("{\n", `{\n  const corpo = await req.json();\n`) }, "nova: exigirRotina vem depois de ler, abrir o banco ou chamar a rede"],
  ["coleta aberta que passa a usar IA", { "sync-agro/index.ts": `serve(async () => claudeText({ prompt }));` }, "sync-agro: não confere quem chama"],
  ["visitante com leitura paga de página", { "chatbot/index.ts": `import { firecrawlScrape } from "../_shared/firecrawl.ts";` }, "chatbot: visitante usa serviço ou teto só de rotina"],
  ["visitante gastando do teto da rotina", { "chatbot/index.ts": `await fetchGemini("chatbot", MODELO, corpo, { rotina: true });` }, "chatbot: visitante usa serviço ou teto só de rotina"],
  ["limite de visitante ignorado", { "chatbot/index.ts": `const guard = await aiGuard(sb, req, "chatbot"); await claudeText({ prompt });` }, "chatbot: resultado de aiGuard não é usado"],
  ["erro na resposta", { "chatbot/index.ts": `try { x(); } catch (e) { return json({ error: (e as Error).message }, 500); }` }, "chatbot: devolve o erro interno a quem chamou"],
  ["erro depois de um texto com chave", { "chatbot/index.ts": `try { x(); } catch (e) { console.error("}"); return json({ error: e.message }); }` }, "chatbot: devolve o erro interno a quem chamou"],
  ["erro depois de um log com apóstrofo entre crases", { "chatbot/index.ts": "try { x(); } catch (e) { console.error(`Conta d'água`); return json({ error: 'Falha: ' + e.message }); }" }, "chatbot: devolve o erro interno a quem chamou"],
  ["erro por variável", { "chatbot/index.ts": `try { x(); } catch (erro) { const msg = erro instanceof Error ? erro.message : "?"; return json({ error: msg }); }` }, "chatbot: devolve o erro interno a quem chamou"],
  ["erro por função, depois do log", { "chatbot/index.ts": "try { x(); } catch (err) { console.error(err.message); return jsonError(`Falha: ${err}`); }" }, "chatbot: devolve o erro interno a quem chamou"],
  ["erro em promessa", { "chatbot/index.ts": `await x().catch((e) => json({ error: e.message }));` }, "chatbot: devolve o erro interno a quem chamou"],
] as Array<[string, Fontes, string]>) {
  test(`o verificador reprova: ${caso}`, () => {
    const limpas = Object.fromEntries(Object.entries(fontes).map(([arquivo, codigo]) => [arquivo, semComentarios(codigo)]));
    assert.ok(problemas(limpas).includes(esperado), JSON.stringify(problemas(limpas)));
  });
}

test("tirar comentários preserva endereço, texto e expressão regular", () => {
  const fonte = 'const a = "https://x.test"; // fora\nconst b = `${c ? `//${d}` : "/*"}`; /* fora */ const e = f.replace(/["\'/]\\/\\//g, ""); const g = 4 / 2 / 1;';
  assert.equal(semComentarios(fonte), fonte.replace("// fora", "").replace("/* fora */", ""));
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
    const gasto = handler.search(/\bfetch\(|scrapePageContent\(|baixarPdfOficial\(|claudeText\(|fetchOpenRouter\(|fetchGemini\(|openrouterChat\(/);
    assert.ok(gasto < 0 || limite < gasto, nome);
  }
});

test("chamada ao Gemini tem tamanho máximo de resposta", () => {
  for (const nome of PUBLICAS_COM_CUSTO) {
    const codigo = ler(nome);
    const chamadas = codigo.split("fetchGemini(").length - 1;
    const tetos = (codigo.match(/max_tokens|maxOutputTokens/g) ?? []).length;
    assert.ok(tetos >= chamadas, `${nome}: ${chamadas} chamada(s), ${tetos} teto(s)`);
  }
});

test("o otimizador de imagens não aceita qualquer site", () => {
  const config = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
  assert.doesNotMatch(config, /hostname:\s*["']\*/);
});

// ---------- Comportamento das rotinas, com banco e rede falsos ----------

type Passo = { tabela: string; op: string; dados: unknown; filtros: string[] };
type Resposta = { data?: unknown; error?: { message: string } | null; count?: number };
type Pedido = { url: string; corpo: string };

/** Guarda, na ordem, o que a função pediu ao banco e responde o que o teste mandar. */
function bancoFalso(responder: (passo: Passo) => Resposta) {
  const passos: Passo[] = [];
  const from = (tabela: string) => {
    const passo: Passo = { tabela, op: "select", dados: undefined, filtros: [] };
    const consulta: object = new Proxy({}, {
      get(_alvo, metodo: string) {
        if (metodo === "then") {
          return (ok: (valor: Resposta) => unknown, falha: (erro: unknown) => unknown) => {
            passos.push(passo);
            return Promise.resolve({ data: null, error: null, ...responder(passo) }).then(ok, falha);
          };
        }
        return (...args: unknown[]) => {
          if (["insert", "update", "upsert", "delete"].includes(metodo)) {
            passo.op = metodo;
            passo.dados = args[0];
          } else if (metodo !== "select") passo.filtros.push([metodo, ...args].join(" "));
          return consulta;
        };
      },
    });
    return consulta;
  };
  const rpc = async (tabela: string, dados: unknown) => {
    const passo: Passo = { tabela, op: "rpc", dados, filtros: [] };
    passos.push(passo);
    return { data: null, error: null, ...responder(passo) };
  };
  return { passos, from, rpc };
}

const CRON = { "x-cron-secret": "fixture-cron" };

async function chamar(nome: string, { corpo, url = "https://fixture.invalid/", cabecalhos = CRON, banco = () => ({}), rede = () => new Response("", { status: 500 }) }: {
  corpo?: unknown; url?: string; cabecalhos?: Record<string, string>; banco?: (passo: Passo) => Resposta; rede?: (pedido: Pedido) => Response;
} = {}) {
  const db = bancoFalso(banco);
  const pedidos: Pedido[] = [];
  let atender: ((req: Request) => Promise<Response>) | undefined;
  const registrar = (handler: typeof atender) => { atender = handler; };
  const ambiente: Record<string, string> = {
    SUPABASE_URL: "https://fixture.invalid", SUPABASE_SERVICE_ROLE_KEY: "fixture-service", CRON_SECRET: "fixture-cron",
  };
  const contexto = vm.createContext({
    console: { log() {}, warn() {}, error() {} }, Request, Response, Headers, URL, URLSearchParams, AbortSignal, TextDecoder, crypto, Uint8Array,
    setTimeout: (retorno: () => void) => { retorno(); return 0; },
    createClient: () => db, serve: registrar,
    Deno: { env: { get: (chave: string) => ambiente[chave] }, serve: registrar },
    fetch: async (url: unknown, opcoes?: { body?: unknown }) => {
      const pedido = { url: String(url), corpo: String(opcoes?.body ?? "") };
      pedidos.push(pedido);
      return rede(pedido);
    },
  });
  const compartilhados = [...ler(nome).matchAll(/from "\.\.\/(_shared\/[\w-]+\.ts)"/g)].map((achado) => achado[1]);
  for (const arquivo of [...compartilhados, `${nome}/index.ts`]) {
    const fonte = stripTypeScriptTypes(readFileSync(new URL(arquivo, RAIZ), "utf8").replace(/^import[\s\S]*?;\n/gm, ""));
    // Cada módulo no próprio escopo, como no Deno: dois arquivos podem ter constantes de mesmo nome.
    const exportados = [...fonte.matchAll(/^export (?:async )?(?:function|const|class) (\w+)/gm)].map((achado) => achado[1]);
    vm.runInContext(`(() => {${fonte.replace(/^export /gm, "")}\nObject.assign(globalThis, { ${exportados} }); })();`, contexto, { filename: arquivo });
  }
  assert.ok(atender, `${nome}: sem handler`);
  const resposta = await atender(new Request(url, {
    method: "POST", headers: cabecalhos, body: corpo === undefined ? undefined : JSON.stringify(corpo),
  }));
  return { status: resposta.status, json: await resposta.json() as Record<string, unknown>, passos: db.passos, pedidos };
}

const rotinas = () => funcoes.filter((nome) => /exigirRotina\(/.test(ler(nome)));

test("rotina recusa quem só tem a chave pública, sem tocar no banco nem na rede", async () => {
  for (const nome of rotinas()) {
    const { status, passos, pedidos } = await chamar(nome, { cabecalhos: { authorization: "Bearer chave-anon", apikey: "chave-anon" } });
    assert.equal(status, 401, nome);
    assert.deepEqual([passos.length, pedidos.length], [0, 0], nome);
  }
});

test("rotina na lista do segredo do cron existe e exige o segredo", () => {
  const sql = readFileSync(new URL("../supabase/migrations/20261219230300_cron_segredo_coletas.sql", import.meta.url), "utf8");
  const lista = [...(sql.match(/any \(array\[([^\]]+)\]\)/)?.[1] ?? "").matchAll(/'([a-z0-9-]+)'/g)].map((achado) => achado[1]);
  assert.ok(lista.length > 30);
  assert.deepEqual(lista.filter((nome) => !rotinas().includes(nome)), []);
});

test("página do site não dispara coleta", () => {
  const SRC = new URL("../src/", import.meta.url);
  const paginas = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter((nome) => /\.tsx?$/.test(nome));
  const disparam = paginas.filter((nome) =>
    rotinas().concat("sync-leis-municipais").some((rotina) => readFileSync(new URL(nome, SRC), "utf8").includes(`invoke("${rotina}"`)));
  assert.deepEqual(disparam, []);
});

const PAGINA_SEM_OBJETO = '<span class="dialog-label">Objeto</span> <span class="dialog-text"></span>';

test("parâmetro fora da faixa é recusado antes de gravar ou consultar o portal", async () => {
  const proximoAno = new Date().getFullYear() + 1;
  const casos: [string, unknown][] = [
    ["sync-contratos-aditivos", { ano: "2026&ano=2023" }], ["sync-contratos-aditivos", { ano: 2012 }], ["sync-contratos-aditivos", { ano: proximoAno }],
    ["sync-contratos-aditivos", { orgao: "22&ano=2023" }], ["sync-contratos-aditivos", { orgao: 999 }],
    ["sync-camara-atos", { tipos: [300] }], ["sync-camara-atos", { tipos: ["24"] }], ["sync-camara-atos", { tipos: 24 }], ["sync-camara-atos", { tipos: [] }],
    ["sync-camara-despesas", { years: [2026.5] }], ["sync-camara-despesas", { years: [1999] }], ["sync-camara-despesas", { ano: proximoAno }],
    ["sync-camara-despesas", { years: Array.from({ length: 16 }, (_, i) => 2013 + i) }],
  ];
  for (const [nome, corpo] of casos) {
    const { status, passos, pedidos } = await chamar(nome, { corpo });
    assert.equal(status, 400, `${nome} ${JSON.stringify(corpo)}`);
    assert.deepEqual([passos.length, pedidos.length], [0, 0], nome);
  }
});

test("ano, órgão e tipo repetidos são consultados uma vez só", async () => {
  const vazio = () => new Response("<html></html>");
  const atos = await chamar("sync-camara-atos", { corpo: { tipos: [24, 24, 7] }, rede: vazio });
  assert.deepEqual(atos.pedidos.map(({ url }) => url.split("/").pop()), ["24", "7"]);
  const despesas = await chamar("sync-camara-despesas", { corpo: { years: [2024, 2024] }, rede: vazio, banco: () => ({ data: [] }) });
  assert.equal(despesas.pedidos.length, 12);
  const aditivos = await chamar("sync-contratos-aditivos", { corpo: { ano: 2024, orgao: 22 }, rede: vazio });
  assert.deepEqual(aditivos.pedidos.map(({ url }) => new URL(url).search), ["?ano=2024&idorgao=22&pagina=1&itensporpagina=50"]);
  const padrao = await chamar("sync-contratos-aditivos", { corpo: { ano: 2024 }, rede: vazio });
  assert.equal(padrao.pedidos.length, 15);
});

const jsonDe = (dados: unknown, status = 200) => new Response(JSON.stringify(dados), { status });
const emenda = (n: number) => ({ "Numero Emenda": String(n), "Exercicio (Ano)": "2023", "Autor (Deputado)": "FULANO", Objeto: "Reforma", "Funcao (Nome)": "SAÚDE", "Valor Empenho": "1.500,50" });
const redeEmendas = (pagina: () => Response) => ({ url }: Pedido) =>
  url.includes("package_show") ? jsonDe({ success: true, result: { resources: [{ id: "r1", datastore_active: true }] } }) : pagina();
const gravacoes = (passos: Passo[], tabela: string) => passos.filter((passo) => passo.tabela === tabela && passo.op !== "select");
/** Tudo o que sync-emendas pediu ao banco, menos o registro: [operação, alvo]. */
const pedidosDeEmendas = (passos: Passo[]) => passos.filter(({ tabela }) => tabela !== "sync_log").map(({ op, tabela }) => `${op} ${tabela}`);
const statusNoLog = (passos: Passo[]) => gravacoes(passos, "sync_log").map(({ dados }) => (dados as { status: string }).status);

test("sync-emendas não chega ao banco quando a fonte falha", async () => {
  for (const [caso, pagina] of [["erro HTTP", () => jsonDe({}, 503)], ["success false", () => jsonDe({ success: false })]] as const) {
    const { status, passos } = await chamar("sync-emendas", { rede: redeEmendas(pagina) });
    assert.equal(status, 500, caso);
    assert.deepEqual([pedidosDeEmendas(passos), statusNoLog(passos)], [[], ["error"]], caso);
  }
});

// A troca em si, com a recusa da fonte incompleta e as coletas sobrepostas, é provada no PostgreSQL por
// tests/tentativas-painel-postgres.sh.
test("sync-emendas entrega a carga inteira ao banco num pedido só, e não mexe na tabela por conta própria", async () => {
  const paginas = Array.from({ length: 120 }, (_, i) => emenda(i));
  const rede = (pedido: Pedido) => redeEmendas(() => jsonDe({ success: true, result: { records: paginas.slice(Number(new URL(pedido.url).searchParams.get("offset"))).slice(0, 100) } }))(pedido);
  const { status, json, passos } = await chamar("sync-emendas", { rede, banco: ({ op }) => ({ data: op === "rpc" ? 120 : null }) });
  assert.deepEqual([status, json.inserted, statusNoLog(passos)], [200, 120, ["completed"]]);
  assert.deepEqual(pedidosDeEmendas(passos), ["rpc trocar_emendas_estaduais"]);
  const { p_emendas } = passos[0].dados as { p_emendas: unknown[] };
  assert.equal(p_emendas.length, 120);
  assert.deepEqual({ ...p_emendas[0] as object }, { parlamentar_nome: "Fulano", ano: 2023, valor_empenhado: 1500.5, valor_pago: 0, objeto: "SAÚDE - Reforma" });
});

test("sync-emendas responde erro com o motivo quando o banco recusa a carga", async () => {
  const motivo = "A fonte trouxe 0 emendas e há 10 gravadas: nada foi trocado";
  const rede = redeEmendas(() => jsonDe({ success: true, result: { records: [] } }));
  const { status, json, passos } = await chamar("sync-emendas", { rede, banco: ({ op }) => (op === "rpc" ? { error: { message: motivo } } : {}) });
  assert.deepEqual([status, json.error, statusNoLog(passos)], [500, motivo, ["error"]]);
  assert.deepEqual(pedidosDeEmendas(passos), ["rpc trocar_emendas_estaduais"]);
});

const internacao = (mes: string) => ({ data_notificacao: `2024${mes}10`, classificao_final: "COVID", evolucao_final: "CURA" });

test("sync-saude-srag só troca os indicadores com a resposta inteira da fonte", async () => {
  const banco = ({ tabela, op }: Passo) => ({ data: tabela === "sync_log" ? { id: "log" } : op === "select" ? Array.from({ length: 20 }, (_, i) => ({ id: `a${i}`, indicador: "x", ano: 2023, mes: i })) : null });
  for (const [caso, resultado] of [
    ["vazia", { total: 0, records: [] }],
    ["cortada", { total: 50, records: [internacao("01")] }],
    ["bem menor", { total: 1, records: [internacao("01")] }],
  ] as const) {
    const { status, passos } = await chamar("sync-saude-srag", { banco, rede: () => jsonDe({ success: true, result: resultado }) });
    assert.equal(status, 500, caso);
    assert.deepEqual(gravacoes(passos, "saude_indicadores"), [], caso);
    assert.equal((gravacoes(passos, "sync_log").at(-1)?.dados as { status: string }).status, "error", caso);
  }
});

test("sync-saude-srag aproveita a linha existente e só depois apaga a que saiu da fonte", async () => {
  const antigas = [
    { id: "jan", indicador: "internacoes_covid_mes", ano: 2024, mes: 1 },
    { id: "anual", indicador: "internacoes_covid_anual", ano: 2024, mes: null },
    { id: "sumiu", indicador: "internacoes_covid_mes", ano: 2019, mes: 5 },
  ];
  const banco = ({ tabela, op }: Passo) => ({ data: tabela === "sync_log" ? { id: "log" } : op === "select" ? antigas : null });
  const rede = () => jsonDe({ success: true, result: { total: 2, records: [internacao("01"), internacao("02")] } });
  const { status, passos } = await chamar("sync-saude-srag", { banco, rede });
  assert.equal(status, 200);
  const [gravar, apagar, ...resto] = gravacoes(passos, "saude_indicadores");
  assert.deepEqual([gravar.op, apagar.op, resto.length], ["upsert", "delete", 0]);
  const linhas = gravar.dados as { id: string; indicador: string; mes?: number }[];
  assert.equal(linhas.length, 9);
  assert.equal(linhas.find((l) => l.indicador === "internacoes_covid_mes" && l.mes === 1)?.id, "jan");
  assert.equal(linhas.find((l) => l.indicador === "internacoes_covid_anual")?.id, "anual");
  assert.equal(new Set(linhas.map((l) => l.id)).size, 9);
  assert.deepEqual(apagar.filtros, ["in id sumiu"]);
});

test("sync-despesas usa o último dia real do mês e não grava sem saber o que já existe", async () => {
  const url = "https://fixture.invalid/?ano=2026&mes=2";
  const rede = () => new Response("<tbody><tr><td>1</td><td>10/02/2026</td><td>Fornecedor</td><td>1.000,00</td></tr></tbody>");
  const existente = { favorecido: "Fornecedor", data: "2026-02-10", valor: 1000 };
  const certo = await chamar("sync-despesas", { url, rede, banco: () => ({ data: [existente], count: 1 }) });
  const leitura = certo.passos.find(({ tabela, op }) => tabela === "despesas" && op === "select");
  assert.ok(leitura?.filtros.includes("lte data 2026-02-28"));
  assert.deepEqual(gravacoes(certo.passos, "despesas"), []);
  for (const resposta of [{ error: { message: "data inválida" } }, { data: [existente], count: 1001 }]) {
    const { passos } = await chamar("sync-despesas", { url, rede, banco: ({ tabela }) => tabela === "despesas" ? resposta : {} });
    assert.deepEqual(gravacoes(passos, "despesas"), []);
  }
});

test("backup-zap-pba guarda a cópia mesmo com outra recente", async () => {
  const { status, passos } = await chamar("backup-zap-pba", { banco: () => ({ data: [{ id: 1 }] }) });
  assert.deepEqual([status, gravacoes(passos, "zap_backups").map(({ op }) => op).join()], [200, "insert,delete"]);
});

test("falha passageira do portal não tira o contrato da fila", async () => {
  const banco = ({ op }: Passo) => ({ data: op === "select" ? [{ id: "c1", numero: "1", objeto: null, fonte_url: "https://portal.invalid/contratos/contrato/1" }] : null });
  const bloqueio = () => new Response("<h1>Acesso Negado</h1>");
  for (const nome of ["backfill-contrato-objeto", "enrich-contratos"]) {
    for (const rede of [bloqueio, () => new Response("", { status: 503 }), () => new Response("", { status: 403 }), () => { throw new Error("tempo esgotado"); }]) {
      const { passos } = await chamar(nome, { banco, rede });
      assert.deepEqual(gravacoes(passos, "contratos"), [], nome);
    }
    const semObjeto = await chamar(nome, { banco, rede: () => new Response(PAGINA_SEM_OBJETO) });
    assert.equal(gravacoes(semObjeto.passos, "contratos").length, 1, nome);
  }
  const inexistente = await chamar("backfill-contrato-objeto", { banco, rede: () => new Response("", { status: 404 }) });
  assert.equal(gravacoes(inexistente.passos, "contratos").length, 1);
});

test("sync-infraestrutura-mensal só renova a data dos indicadores e registra a execução", async () => {
  const banco = (existentes: unknown) => ({ tabela, op }: Passo) => ({ data: tabela === "sync_log" ? { id: "log" } : op === "select" ? existentes : null });
  const certo = await chamar("sync-infraestrutura-mensal", { banco: banco([{ id: 1 }, { id: 2 }]) });
  assert.equal(certo.status, 200);
  const [renovar] = gravacoes(certo.passos, "infraestrutura_indicadores");
  assert.deepEqual([renovar.op, Object.keys(renovar.dados as object), renovar.filtros], ["update", ["updated_at"], ["gte id 00000000-0000-0000-0000-000000000000"]]);
  const [inicio, fim] = gravacoes(certo.passos, "sync_log").map(({ dados }) => dados as { tipo?: string; status: string; detalhes: Record<string, unknown>; finished_at?: string });
  assert.deepEqual([inicio.tipo, inicio.status, inicio.detalhes.fonte], ["infraestrutura_mensal", "running", "snapshots-manuais"]);
  assert.deepEqual([fim.status, fim.detalhes.registros_existentes, fim.detalhes.acao], ["success", 2, "timestamp_refresh"]);
  assert.ok(fim.finished_at && fim.detalhes.mensagem);
  const vazio = await chamar("sync-infraestrutura-mensal", { banco: banco([]) });
  assert.deepEqual(gravacoes(vazio.passos, "infraestrutura_indicadores"), []);
});
