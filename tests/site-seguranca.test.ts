import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import test from "node:test";
import vm from "node:vm";
import nextConfig from "../next.config.ts";
import { caminhoInterno } from "../src/lib/url-segura.ts";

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
  "javascript:alert(1)", "/\t/example.test", "/\n/example.test", "\u0000/inicio", "/a\u007fb", " /inicio", "inicio", "", null,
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
  const falha = "https://piracanjuba.ai/login?error=auth_failed";
  assert.equal(await destino({ code: "vencido", next: "/admin" }), falha);
  assert.equal(await destino({ next: "/admin" }), falha);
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

test("JSON-LD de /prefeitura não deixa texto do banco fechar a tag script", () => {
  const seo = ler("src/lib/seo.ts");
  const inicio = seo.indexOf("export function jsonLdScript(");
  const funcao = seo.slice(inicio, seo.indexOf("\n}\n", inicio) + 2).replace("export ", "");
  const dado = { name: "</script><script>alert(1)</script>" };
  const { __html } = vm.runInNewContext(`(${stripTypeScriptTypes(funcao)})`)(dado) as { __html: string };
  assert.equal(__html.includes("<"), false);
  assert.deepEqual(JSON.parse(__html), dado);

  const pagina = ler("src/app/prefeitura/page.tsx");
  assert.doesNotMatch(pagina, /__html:/);
  assert.equal(pagina.match(/dangerouslySetInnerHTML=\{jsonLdScript\(/g)?.length, 2);
});
