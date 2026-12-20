import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";
import vm from "node:vm";
import nextConfig from "../next.config.ts";
import { normalizarAnuncio } from "../src/components/classificados/anuncio-publico.ts";
import { buscarAnuncioPorId, buscarAnuncios } from "../src/components/classificados/buscar-anuncios.ts";
import { jsonLdScript } from "../src/lib/seo.ts";
import { caminhoInterno, imagemDoPortal, linkSeguro } from "../src/lib/url-segura.ts";

const RAIZ = new URL("../", import.meta.url);
const ler = (caminho: string) => readFileSync(new URL(caminho, RAIZ), "utf8");

/** Roda a rota sem o Next: tira os imports e entrega as dependências pelo escopo. */
function carregarRota(caminho: string, dependencias: Record<string, unknown>) {
  const codigo = ler(caminho).replace(/^import[\s\S]*?;\n/gm, "").replace(/^export /gm, "");
  const escopo = vm.createContext({ URL, Request, Response, Date, process: { env: {} }, ...dependencias });
  vm.runInContext(stripTypeScriptTypes(codigo), escopo, { filename: caminho });
  return vm.runInContext("GET", escopo) as (request: Request) => Promise<Response>;
}

async function cabecalhosDe(caminho: string) {
  const regras = await nextConfig.headers!();
  return new Map(regras
    .filter((regra) => new RegExp(`^${regra.source}$`).test(caminho))
    .flatMap((regra) => regra.headers)
    .map(({ key, value }) => [key.toLowerCase(), value]));
}

test("toda rota sai com os cabeçalhos de segurança", async () => {
  for (const caminho of ["/", "/admin", "/compra-e-venda/abc", "/api/acompanhar", "/zap-pba"]) {
    const cabecalhos = await cabecalhosDe(caminho);
    assert.match(cabecalhos.get("strict-transport-security") ?? "", /^max-age=\d{8,}$/, caminho);
    assert.equal(cabecalhos.get("x-content-type-options"), "nosniff", caminho);
    assert.equal(cabecalhos.get("referrer-policy"), "strict-origin-when-cross-origin", caminho);
    const csp = cabecalhos.get("content-security-policy") ?? "";
    for (const regra of ["frame-ancestors 'self'", "base-uri 'self'", "object-src 'none'", "form-action 'self'"]) {
      assert.ok(csp.includes(regra), `${caminho}: ${regra}`);
    }
    // Origens de script, conexão e imagem ainda não foram testadas em Report-Only.
    assert.doesNotMatch(csp, /default-src|script-src|connect-src|img-src/);
  }
});

test("o navegador só libera o microfone, usado no anúncio por voz", async () => {
  const politica = (await cabecalhosDe("/compra-e-venda")).get("permissions-policy") ?? "";
  assert.match(politica, /microphone=\(self\)/);
  for (const recurso of ["camera", "geolocation", "payment", "usb"]) assert.ok(politica.includes(`${recurso}=()`), recurso);
});

test("a CSP aceita o formulário que abre o WhatsApp sem JavaScript", async () => {
  const csp = (await cabecalhosDe("/advagrario")).get("content-security-policy") ?? "";
  assert.match(csp, /form-action 'self' https:\/\/wa\.me https:\/\/api\.whatsapp\.com/);
});

test("o descadastro mantém os próprios cabeçalhos, mais fechados que os do site", async () => {
  // No Next, cabeçalho do next.config.ts vence o da rota: o token do link iria no Referer.
  const cabecalhos = await cabecalhosDe(`/descadastro/${"a".repeat(43)}`);
  assert.equal(cabecalhos.has("referrer-policy"), false);
  assert.equal(cabecalhos.has("content-security-policy"), false);
  assert.ok(cabecalhos.has("strict-transport-security"));
});

const EXTERNOS = [
  "//example.test", "/\\example.test", "\\\\example.test", "https://example.test/", "http:example.test",
  "javascript:alert(1)", "/\t/example.test", "/\n/example.test", "\u0000/inicio", "/a\u007fb", " /inicio", "inicio", "", null, undefined,
];

test("caminhoInterno só aceita caminho do próprio site", () => {
  for (const valor of EXTERNOS) assert.equal(caminhoInterno(valor), null, JSON.stringify(valor));
  for (const valor of ["/", "/compra-e-venda", "/compra-e-venda?aba=meus#topo", "/a/b-c_d"]) {
    assert.equal(caminhoInterno(valor), valor);
    assert.equal(new URL(valor, "https://piracanjuba.ai").origin, "https://piracanjuba.ai");
  }
});

test("o retorno do login só volta para página do próprio site", async () => {
  const GET = carregarRota("src/app/auth/callback/route.ts", {
    caminhoInterno,
    NextResponse: { redirect: (url: URL) => new Response(null, { status: 307, headers: { Location: url.href } }) },
    createAuthSupabaseClient: async () => ({
      auth: { exchangeCodeForSession: async (code: string) => ({ error: code === "valido" ? null : new Error("recusado") }) },
    }),
  });
  const destino = async (parametros: Record<string, string>) => (await GET(
    new Request(`https://piracanjuba.ai/auth/callback?${new URLSearchParams(parametros)}`),
  )).headers.get("location");

  assert.equal(await destino({ code: "valido", next: "/compra-e-venda" }), "https://piracanjuba.ai/compra-e-venda");
  assert.equal(await destino({ code: "valido" }), "https://piracanjuba.ai/");
  for (const next of EXTERNOS) {
    if (next) assert.equal(await destino({ code: "valido", next }), "https://piracanjuba.ai/", JSON.stringify(next));
  }
  const falha = "https://piracanjuba.ai/compra-e-venda?error=auth_failed";
  assert.equal(await destino({ code: "vencido", next: "/admin" }), falha);
  assert.equal(await destino({ next: "/admin" }), falha);
});

test("login que falha avisa na própria tela e some do endereço", () => {
  const codigo = ler("src/components/classificados/ClassificadosClient.tsx");
  assert.match(codigo, /\[loginFalhou\] = useState\(\(\) => new URLSearchParams\(window\.location\.search\)\.get\("error"\) === "auth_failed"\)/);
  assert.match(codigo, /if \(loginFalhou\) window\.history\.replaceState\(null, "", window\.location\.pathname\);/);
  // Na tela, e não em toast, que some em segundos.
  assert.match(codigo, /role=\{loginFalhou \? "alert" : undefined\}/);
  assert.match(codigo, /loginFalhou \? "Não foi possível entrar\. Tente de novo\." :/);
});

test("preço do anúncio: o gravado volta como estava, e o colado ou digitado tecla a tecla não muda de valor", () => {
  const codigo = ler("src/components/classificados/ClassificadosClient.tsx");
  const trecho = codigo.slice(codigo.indexOf("function formatPrecoInput("), codigo.indexOf("// ===== RECUSAS DO BANCO"));
  const campos = [...codigo.matchAll(/setPreco\((\w+\(e[\w.]*\))\)/g)].map(([, chamada]) => chamada);
  assert.equal(campos.length, 2);
  const escopo = vm.createContext({});
  vm.runInContext(stripTypeScriptTypes(trecho), escopo);
  const noEscopo = (expressao: string) => vm.runInContext(expressao, escopo) as unknown;

  for (const preco of [0, 10.5, 1500, 999_999_999_999, 1_000_000_000_000, 2_500_000_000_000, 1_000_000_000_000.5]) {
    assert.equal(noEscopo(`parsePrecoInput(formatStoredPrecoForInput(${preco}))`), preco);
  }
  assert.equal(noEscopo("parsePrecoInput(formatStoredPrecoForInput(null))"), null);
  for (const chamada of campos) {
    const mudar = (value: string, inputType: string, data: string | null) =>
      noEscopo(`((e) => ${chamada})(${JSON.stringify({ target: { value }, nativeEvent: { inputType, data } })})`) as string;
    const colar = (texto: string) => mudar(texto, "insertFromPaste", texto);
    // "<" apaga o último caractere.
    const digitar = (teclas: string) => [...teclas].reduce((campo, tecla) =>
      tecla === "<" ? mudar(campo.slice(0, -1), "deleteContentBackward", null) : mudar(campo + tecla, "insertText", tecla), "");
    for (const [colado, mostrado, valor] of [
      ["00000000000150,50", "150,50", 150.5], ["0000000000000", "0", 0], ["R$ 1.500", "1.500", 1500],
      [",50", "0,50", 0.5], ["9999999999999", "9.999.999.999.999", 9_999_999_999_999], ["", "", null],
      ["150.50", "150,50", 150.5], ["1,500.00", "1.500,00", 1500],
    ] as const) {
      const texto = colar(colado);
      assert.equal(texto, mostrado);
      assert.equal(noEscopo(`parsePrecoInput(${JSON.stringify(texto)})`), valor);
    }
    for (const [teclas, mostrado, valor] of [
      ["150,50", "150,50", 150.5], ["1500", "1.500", 1500], ["1.500,00", "1.500,00", 1500], ["0,50", "0,50", 0.5], [",5", "0,5", 0.5],
      ["150,505", "150,50", 150.5], ["150,5<7", "150,7", 150.7], ["150,<0", "1.500", 1500], ["15000<", "1.500", 1500],
      ["15000<<<00", "1.500", 1500], ["9999999999999", "9.999.999.999.999", 9_999_999_999_999], ["5<", "", null],
    ] as const) {
      const texto = digitar(teclas);
      assert.equal(texto, mostrado, `teclas ${teclas}`);
      assert.equal(noEscopo(`parsePrecoInput(${JSON.stringify(texto)})`), valor);
    }
    // Número que não cabe em double continua acima do limite, em vez de virar "sem preço".
    assert.equal(noEscopo(`parsePrecoInput(${JSON.stringify(colar("9".repeat(400)))})`), Infinity);
  }
});

test("formulário público e painel recusam preço a partir do mesmo valor que o banco", () => {
  const banco = ler("supabase/migrations/20261219230500_fecha_gravacao_publica.sql").match(/new\.preco < (1e\d+)\b/)?.[1];
  assert.ok(banco);
  for (const arquivo of ["classificados/ClassificadosClient.tsx", "admin/ClassificadosAdmin.tsx"]) {
    assert.equal(ler(`src/components/${arquivo}`).match(/^const PRECO_LIMITE = (\S+);$/m)?.[1], banco, arquivo);
  }
});

test("link de anúncio aceita só http, https e caminho interno", () => {
  for (const valor of ["javascript:alert(1)", "java\tscript:alert(1)", "data:text/html,x", "//example.test", "www.example.test", "", null]) {
    assert.equal(linkSeguro(valor), null, JSON.stringify(valor));
  }
  assert.equal(linkSeguro("/anuncie"), "/anuncie");
  assert.equal(linkSeguro(" https://example.test/loja?a=1 "), "https://example.test/loja?a=1");
  assert.equal(linkSeguro("http://example.test/"), "http://example.test/");
});

test("imagem de anúncio vem só do Storage do projeto ou do próprio site", () => {
  const storage = "https://projeto.example.test";
  const imagem = (valor: string | null) => imagemDoPortal(valor, storage);
  for (const aceita of [
    `${storage}/storage/v1/object/public/anuncios/banner.webp`, "/empresas/banner.webp",
    "https://piracanjuba.ai/empresas/banner.webp", "https://www.piracanjuba.ai/empresas/banner.webp",
  ]) assert.equal(imagem(aceita), aceita);
  for (const recusada of [
    "https://outro.example.test/storage/v1/object/public/anuncios/banner.webp",
    `${storage}.outro.test/storage/v1/object/public/anuncios/banner.webp`,
    "https://projeto.example.test@outro.test/storage/v1/object/public/anuncios/banner.webp",
    `${storage}/storage/v1/object/public/../../../functions/v1/x`,
    "https://piracanjuba.ai.outro.test/banner.webp", "http://piracanjuba.ai/banner.webp",
    "//outro.test/banner.webp", "data:image/png;base64,AAAA", "", null,
  ]) assert.equal(imagem(recusada), null, JSON.stringify(recusada));
  assert.equal(imagemDoPortal(`${storage}/storage/v1/object/public/anuncios/banner.webp`, ""), null);
});

test("o banner só usa link e imagem já conferidos", () => {
  const codigo = ler("src/components/AnuncioBanner.tsx");
  assert.match(codigo, /linkSeguro\(anuncio\.link_destino\)/);
  assert.match(codigo, /imagemDoPortal\(anuncio\.imagem_url\)/);
  assert.equal(codigo.match(/anuncio\.(link_destino|imagem_url)/g)?.length, 2, "uso direto do campo do banco");
});

test("anúncio do Compra e Venda sai sempre com lista de fotos, só com imagem do portal", async (t) => {
  const anterior = process.env.NEXT_PUBLIC_SUPABASE_URL;
  t.after(() => { process.env.NEXT_PUBLIC_SUPABASE_URL = anterior ?? ""; });
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://projeto.example.test";
  const foto = "https://projeto.example.test/storage/v1/object/public/classificados/a.webp";
  const id = "00000000-0000-4000-8000-000000000001";
  const linha = (fotos: unknown, foto_perfil: string | null = null) => ({ id, status: "ativo", expira_em: null, titulo: "Sofá", fotos: fotos as string[] | null, foto_perfil });

  for (const [fotos, esperado] of [
    [null, []], [[], []], [[null], []], [[foto], [foto]],
    [["https://outro.test/a.webp", foto, "javascript:alert(1)", null], [foto]],
  ]) assert.deepEqual(normalizarAnuncio(linha(fotos)).fotos, esperado, JSON.stringify(fotos));
  assert.equal(normalizarAnuncio(linha([], foto)).foto_perfil, foto);
  assert.equal(normalizarAnuncio(linha([], "https://outro.test/eu.webp")).foto_perfil, null);
  assert.equal(normalizarAnuncio(linha([])).titulo, "Sofá");

  // Lista e detalhe do servidor, e a lista que o navegador busca de novo.
  const resposta = { data: [linha(null, "https://outro.test/eu.webp")], error: null };
  const consulta: Record<string, unknown> = { range: async () => resposta, maybeSingle: async () => ({ ...resposta, data: resposta.data[0] }) };
  for (const metodo of ["select", "in", "eq", "order"]) consulta[metodo] = () => consulta;
  const banco = { from: () => consulta } as never;
  for (const anuncio of [(await buscarAnuncios<ReturnType<typeof linha>>(banco))[0], await buscarAnuncioPorId<ReturnType<typeof linha>>(banco, id)]) {
    assert.deepEqual([anuncio?.fotos, anuncio?.foto_perfil], [[], null]);
  }
});

test("toda tela que lê classificados direto do banco normaliza o anúncio", () => {
  for (const [arquivo, leituras] of [
    ["classificados/AnuncioDetalheClient.tsx", 2], // o anúncio da página e "Veja também"
    ["classificados/ClassificadosClient.tsx", 1], // "Meus anúncios"; a lista vem de buscarAnuncios
    ["admin/ClassificadosAdmin.tsx", 1],
  ] as const) {
    const codigo = ler(`src/components/${arquivo}`).replace(/^import[\s\S]*?;\n/gm, "");
    assert.equal(codigo.match(/normalizarAnuncio\b/g)?.length, leituras, arquivo);
  }
});

test("/api/acompanhar recusa query antes de consultar o banco", async () => {
  let consultas = 0;
  const consulta: Record<string, unknown> = {};
  for (const metodo of ["select", "order"]) consulta[metodo] = () => consulta;
  consulta.limit = async () => ({ data: [], error: null });
  const GET = carregarRota("src/app/api/acompanhar/route.ts", {
    PLANTAO_FARMACIAS: [], BUS_DESTINATIONS: [], getUpcomingBusDepartures: () => [],
    brazilDate: () => "2026-12-19", weekForDate: () => null,
    createPublicSupabaseClient: () => ({ from: () => { consultas++; return consulta; } }),
  });

  for (const query of ["?x=1", "?x=2", "?_=1&busca=a"]) {
    const recusada = await GET(new Request(`https://piracanjuba.ai/api/acompanhar${query}`));
    assert.equal(recusada.status, 400);
    assert.equal(recusada.headers.get("cache-control"), "no-store");
  }
  assert.equal(consultas, 0);

  const aceita = await GET(new Request("https://piracanjuba.ai/api/acompanhar"));
  assert.equal(aceita.status, 200);
  assert.match(aceita.headers.get("cache-control") ?? "", /s-maxage=300/);
  assert.equal(consultas, 2);
});

test("JSON-LD passa por um único serializador, que não deixa texto fechar a tag script", () => {
  const dado = { name: "</script><script>alert(1)</script>" };
  const { __html } = jsonLdScript(dado);
  assert.equal(__html.includes("<"), false);
  assert.deepEqual(JSON.parse(__html), dado);
  const copias = readdirSync(new URL("src/", RAIZ), { recursive: true, encoding: "utf8" })
    .filter((nome) => /\.tsx?$/.test(nome) && ler(`src/${nome}`).includes("function serializarJsonLd"));
  assert.deepEqual(copias, ["lib/seo.ts"]);
});

test("JSON-LD de /prefeitura não deixa texto do banco fechar a tag script", () => {
  const codigo = ler("src/app/prefeitura/page.tsx");
  assert.doesNotMatch(codigo, /__html: JSON\.stringify/);
  assert.equal(codigo.match(/__html: serializarJsonLd\(/g)?.length, 2);
});

test("anúncio com id fora do formato não cria entrada de cache", () => {
  const codigo = ler("src/app/compra-e-venda/[id]/page.tsx");
  const trava = codigo.indexOf("if (!UUID.test(id)) return null;");
  assert.ok(trava > 0 && trava < codigo.indexOf("await fetchAnuncioPublicoPorId(id)"));
});

test("os workflows instalam pelo lockfile e não ganham permissão de escrita", () => {
  for (const nome of readdirSync(new URL(".github/workflows/", RAIZ))) {
    const codigo = ler(`.github/workflows/${nome}`);
    assert.doesNotMatch(codigo, /npm (install|i)\b/, nome);
    assert.match(codigo, /^permissions:/m, nome);
    assert.doesNotMatch(codigo, /write-all|:\s*write\b|pull_request_target/, nome);
  }
});
