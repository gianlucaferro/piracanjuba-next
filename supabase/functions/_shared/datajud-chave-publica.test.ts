/// <reference lib="deno.ns" />
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

const PAGINA = "https://datajud-wiki.cnj.jus.br/api-publica/acesso/";
const VIGENTE = "N".repeat(58) + "==";
const ANTIGA = "a".repeat(60);
const pagina = (chave: string) =>
  `<p>utilize o formato &quot;Authorization: APIKey <!-- -->[Chave Pública]<!-- -->&quot;</p><li>Authorization: APIKey <strong> ${chave} </strong></li>`;

/** Troca a rede durante `acao`. `leituras` conta as aberturas da página oficial. */
async function comRede<T>(responder: (url: string, init?: RequestInit) => Response, acao: (rede: { leituras: number }) => Promise<T>): Promise<T> {
  const original = globalThis.fetch;
  const rede = { leituras: 0 };
  globalThis.fetch = (entrada, init) => {
    const url = entrada instanceof Request ? entrada.url : String(entrada);
    if (url === PAGINA) rede.leituras++;
    return Promise.resolve().then(() => responder(url, init));
  };
  try {
    return await acao(rede);
  } finally {
    globalThis.fetch = original;
  }
}

Deno.test("sync-cnj-datajud: recusada a chave do secret, lê a vigente na página do CNJ e completa a coleta", async () => {
  const originais = { serve: Deno.serve, env: Deno.env.get };
  const trocar = (alvo: object, nome: string, value: unknown) => Object.defineProperty(alvo, nome, { configurable: true, value });
  const env: Record<string, string> = { SUPABASE_URL: "https://banco.test", SUPABASE_SERVICE_ROLE_KEY: "interna", DATAJUD_TOKEN: `ApiKey ${ANTIGA}` };
  const chaves: (string | null)[] = [];
  let handler: ((req: Request) => Promise<Response>) | undefined;
  try {
    trocar(Deno, "serve", (h: typeof handler) => { handler = h; return {}; });
    trocar(Deno.env, "get", (nome: string) => env[nome]);
    await comRede((url, init) => {
      if (url === PAGINA) return new Response(pagina(VIGENTE));
      if (url.startsWith("https://banco.test/")) return Response.json({ id: "log" });
      const chave = new Headers(init?.headers).get("authorization");
      chaves.push(chave);
      return chave === `ApiKey ${VIGENTE}`
        ? Response.json({ hits: { hits: [{ _source: { numeroProcesso: "50000000020268090123" } }] } })
        : new Response("{}", { status: 401 });
    }, async (rede) => {
      await import("../sync-cnj-datajud/index.ts");
      const resposta = await handler!(new Request("https://funcao.test/?dry_run=1", { method: "POST", headers: { authorization: "Bearer interna" } }));
      assertEquals((await resposta.json()).upserted, 3);
      // Uma recusa só: da segunda parte em diante a coleta já usa a chave nova, sem reler a página.
      assertEquals(chaves, [ANTIGA, VIGENTE, VIGENTE, VIGENTE].map((c) => `ApiKey ${c}`));
      assertEquals(rede.leituras, 1);
    });
  } finally {
    trocar(Deno, "serve", originais.serve);
    trocar(Deno.env, "get", originais.env);
  }
});

type Modulo = Promise<typeof import("./datajud-chave-publica.ts")>;
/** O CNJ simulado só aceita `aceita`. O sufixo nos imports abaixo dá uma cópia sem chave na memória. */
async function tentar(modulo: Modulo, configurada: string | undefined, aceita: string, oficial: () => Response) {
  const { comChavePublica } = await modulo;
  const usadas: string[] = [];
  return comRede(oficial, async (rede) => {
    const r = await comChavePublica(configurada, (chave) => {
      usadas.push(chave);
      return Promise.resolve(new Response(null, { status: chave === aceita ? 200 : aceita === "fora do ar" ? 503 : 401 }));
    });
    return { status: r.status, usadas, leituras: rede.leituras };
  });
}

Deno.test("datajud: chave configurada que ainda vale não abre a página", async () => {
  const r = await tentar(import("./datajud-chave-publica.ts?copia=1"), ANTIGA, ANTIGA, () => new Response(pagina(VIGENTE)));
  assertEquals(r, { status: 200, usadas: [ANTIGA], leituras: 0 });
});

Deno.test("datajud: sem secret, usa direto a chave da página", async () => {
  const r = await tentar(import("./datajud-chave-publica.ts?copia=2"), undefined, VIGENTE, () => new Response(pagina(VIGENTE)));
  assertEquals(r, { status: 200, usadas: [VIGENTE], leituras: 1 });
});

Deno.test("datajud: outra falha do CNJ não conta como troca de chave", async () => {
  const r = await tentar(import("./datajud-chave-publica.ts?copia=3"), ANTIGA, "fora do ar", () => new Response(pagina(VIGENTE)));
  assertEquals(r, { status: 503, usadas: [ANTIGA], leituras: 0 });
});

Deno.test("datajud: página sem chave, fora do ar ou com a mesma chave devolve a recusa do CNJ", async () => {
  const paginas = [
    () => new Response("<p>Authorization: APIKey [Chave Pública]</p>"),
    () => new Response("fora do ar", { status: 503 }),
    () => new Response(pagina(ANTIGA)),
    () => { throw new Error("rede"); },
  ];
  for (const oficial of paginas) {
    const r = await tentar(import("./datajud-chave-publica.ts?copia=4"), ANTIGA, VIGENTE, oficial);
    assertEquals(r, { status: 401, usadas: [ANTIGA], leituras: 1 });
  }
});
