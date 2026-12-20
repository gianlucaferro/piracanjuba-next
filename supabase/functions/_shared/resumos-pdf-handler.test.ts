/// <reference lib="deno.ns" />
// Funções que mandam PDF oficial à IA, com o handler de verdade e banco, portal e IA simulados.
// Cada arquivo de teste roda em um isolado próprio: as trocas globais abaixo não saem daqui.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { PDFDocument, PDFName } from "npm:pdf-lib@1.17.1";

type Handler = (req: Request) => Response | Promise<Response>;
// deno-lint-ignore no-explicit-any
type Pedido = { url: string; metodo: string; corpo: any };

let ambiente: Record<string, string> = {};
Object.defineProperty(Deno, "env", { configurable: true, value: { get: (nome: string) => ambiente[nome] } });

/** Dia do relógio das funções, para o resumo que só vale no dia. */
let hoje = "2026-12-19";
const DataReal = Date;
globalThis.Date = class extends DataReal {
  constructor(...valores: unknown[]) {
    super(...(valores.length ? valores : [`${hoje}T15:00:00Z`]) as [string]);
  }
  static override now() {
    return new DataReal(`${hoje}T15:00:00Z`).getTime();
  }
} as DateConstructor;

let pedidos: Pedido[] = [];
let responder: (pedido: Pedido) => Response | undefined = () => undefined;
globalThis.fetch = (async (entrada: string | URL | Request, init?: RequestInit) => {
  const texto = typeof init?.body === "string" ? init.body : "";
  const pedido = { url: String(entrada), metodo: init?.method ?? "GET", corpo: texto ? JSON.parse(texto) : null };
  pedidos.push(pedido);
  const resposta = responder(pedido);
  if (resposta) return await resposta;
  if (pedido.url.includes("/rpc/ai_guard")) return Response.json({ allowed: true });
  if (pedido.url.includes("/rpc/ai_gasto_")) return Response.json({ permitido: true, id: 1, dia: "2026-12-19", alertar: false });
  if (pedido.url.startsWith(`${BANCO}/rest/v1/`)) return pedido.metodo === "GET" ? Response.json([]) : new Response(null, { status: 201 });
  throw new Error(`Rede não permitida neste teste: ${pedido.url}`);
}) as typeof fetch;

async function carregar(importar: () => Promise<unknown>): Promise<Handler> {
  const original = Deno.serve;
  let handler: Handler | undefined;
  Object.defineProperty(Deno, "serve", { configurable: true, value: (valor: Handler) => { handler = valor; return {}; } });
  await importar();
  Object.defineProperty(Deno, "serve", { configurable: true, value: original });
  return handler!;
}
const contrato = await carregar(() => import("../summarize-contrato/index.ts"));
const decreto = await carregar(() => import("../summarize-decreto/index.ts"));
const camaraContrato = await carregar(() => import("../summarize-camara-contrato/index.ts"));
const generico = await carregar(() => import("../summarize-generic/index.ts"));
const backfill = await carregar(() => import("../backfill-atos-resumos/index.ts"));
const presencaSessoes = await carregar(() => import("../sync-presenca-sessoes/index.ts"));
const atasPdf = await carregar(() => import("../sync-camara-atas-pdf/index.ts"));

const BANCO = "https://banco.teste";
const ID = "11111111-2222-4333-8444-555555555555";
const PORTAL = "https://piracanjuba.centi.com.br";
const PDF_URL = `${PORTAL}/download/a/CONTRATO.PDF`;
const FRASE = "O objeto deste contrato e a reforma da escola municipal do bairro, com prazo de doze meses.";

/** Conteúdo sem compressão, como nos PDFs nativos que o extrator simples consegue ler. */
async function gerarPdf(paginas: number, conteudo: string | Uint8Array = `BT (${FRASE}) Tj ET`) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < paginas; i++) doc.addPage();
  doc.getPage(0).node.set(PDFName.of("Contents"), doc.context.register(doc.context.stream(conteudo)));
  return new Uint8Array(await doc.save({ useObjectStreams: false }));
}
const PDF = await gerarPdf(1);
const PDF_GRANDE = await gerarPdf(61);
/** Só imagem, sem texto, do tamanho do maior contrato digitalizado de 2026. */
const PDF_DIGITALIZADO = await gerarPdf(21, new Uint8Array(14_300_000));

const chat = (texto: string | null, finish_reason = "stop") =>
  Response.json({ choices: [{ finish_reason, message: { content: texto } }], usage: { prompt_tokens: 10, completion_tokens: 5, cost: 0.0001 } });

type Linha = Record<string, unknown>;
/** Tabelas de cache: o que a função grava volta na próxima leitura. */
let guardados: Linha[] = [];

/** Um registro no banco, o PDF no portal (null: fora do ar) e as respostas da IA, na ordem em que são pedidas. */
function cenario({ linhas = {}, pdf = PDF, ia = [], mediana = 1_000, total = 301, env = {}, cache = [] }: {
  linhas?: Record<string, Linha>;
  pdf?: Uint8Array<ArrayBuffer> | null;
  ia?: Response[];
  mediana?: number;
  total?: number;
  env?: Record<string, string>;
  cache?: Linha[];
}) {
  ambiente = { SUPABASE_URL: BANCO, SUPABASE_SERVICE_ROLE_KEY: "chave-interna", ...env };
  pedidos = [];
  guardados = cache;
  const respostas = [...ia];
  responder = ({ url, metodo, corpo }) => {
    if (/openrouter\.ai|googleapis\.com|api\.anthropic\.com/.test(url)) return respostas.shift();
    if (url.startsWith(`${PORTAL}/contratos/contrato/`)) return new Response(`<a href="/download/a/CONTRATO.PDF">PDF</a><a href="/download/b/ANEXO.PDF">PDF</a>`);
    if (url.startsWith(`${PORTAL}/download/`)) return pdf ? new Response(pdf) : new Response("fora", { status: 503 });
    if (!url.startsWith(BANCO)) return undefined;
    const tabela = new URL(url).pathname.split("/").pop()!;
    if (tabela.includes("resumo")) {
      // Contrato tem uma linha só; as outras funções, uma por chave.
      const chave = tabela === "contrato_resumo_ia" ? "contrato_id" : "chave";
      if (metodo !== "GET") guardados = [...guardados.filter((linha) => linha[chave] !== corpo[chave]), corpo];
      const filtros = [...new URL(url).searchParams].filter(([, valor]) => valor.startsWith("eq."));
      return metodo === "GET" ? Response.json(guardados.filter((linha) => filtros.every(([coluna, valor]) => `eq.${linha[coluna]}` === valor))) : undefined;
    }
    if (metodo !== "GET") return undefined;
    if (tabela === "contratos" && url.includes("valor=gt.0")) {
      return Response.json([{ valor: mediana }], { headers: { "content-range": `0-0/${total}` } });
    }
    return linhas[tabela] && Response.json(url.includes(`eq.${ID}`) ? linhas[tabela] : [linhas[tabela]]);
  };
}
const pedir = (handler: Handler, corpo: unknown, headers: Record<string, string> = {}) =>
  Promise.resolve(handler(new Request("https://funcao.teste", { method: "POST", headers, body: typeof corpo === "string" ? corpo : JSON.stringify(corpo) })));
const para = (trecho: string) => pedidos.filter((p) => p.url.includes(trecho));
const gravados = (tabela: string) => pedidos.filter((p) => p.metodo !== "GET" && p.url.includes(`/rest/v1/${tabela}`));

const CONTRATO = {
  contratos: { id: ID, numero: "12/2026", empresa: "Construtora", objeto: "Reforma", valor: 50_000, fonte_url: `${PORTAL}/contratos/contrato/1` },
};
const DECRETO = { decretos: { id: ID, numero: "10", data_publicacao: "2026-05-02", ementa: "Nomeia", fonte_url: PDF_URL } };
const DA_CAMARA = { camara_contratos: { id: ID, numero: "3/2026", credor: "Empresa", objeto: "Software", valor: 900, documento_url: PDF_URL } };
const LIMITE = "O limite de resumos por IA foi atingido. Tente mais tarde ou consulte a fonte oficial.";
/** Teto de gasto atingido, a partir daqui. */
function semSaldo() {
  const resto = responder;
  responder = (pedido) => pedido.url.includes("ai_gasto_reservar") ? Response.json({ permitido: false, alertar: false }) : resto(pedido);
}
const OPENROUTER = { OPENROUTER_API_KEY: "chave" };
const GEMINI = { GEMINI_API_KEY: "chave" };

const ATO = { camara_atos: { id: ID, tipo: "Indicação", tipo_codigo: 24, numero: "5", ano: 2026, descricao: "Iluminação", documento_url: PDF_URL } };

type Funcao = { nome: string; handler: Handler; corpo: Linha; linhas: Record<string, Linha>; cache: string; semPdf: Record<string, Linha> };
const RESUMOS: Funcao[] = [
  {
    nome: "contrato", handler: contrato, corpo: { contrato_id: ID }, linhas: CONTRATO, cache: "contrato_resumo_ia",
    semPdf: { contratos: { ...CONTRATO.contratos, fonte_url: null } },
  },
  {
    nome: "decreto", handler: decreto, corpo: { decreto_id: ID }, linhas: DECRETO, cache: "resumos_ia_cache",
    // Sem link de PDF, a coleta grava o endereço da lista de atos.
    semPdf: { decretos: { ...DECRETO.decretos, fonte_url: `${PORTAL}/transparencia/atosadministrativos?id=4` } },
  },
  {
    nome: "contrato da Câmara", handler: camaraContrato, corpo: { contrato_id: ID }, linhas: DA_CAMARA, cache: "resumos_ia_cache",
    semPdf: { camara_contratos: { ...DA_CAMARA.camara_contratos, documento_url: null } },
  },
];

for (const { nome, handler, corpo, linhas, cache } of RESUMOS) {
  Deno.test(`${nome}: o resumo completo, feito com o PDF, é gravado`, async () => {
    cenario({ linhas, ia: [chat("Resumo completo.")], env: OPENROUTER });
    assertEquals((await (await pedir(handler, corpo)).json()).resumo, "Resumo completo.");
    assertEquals(para("openrouter.ai")[0].corpo.messages[0].content[1].type, "file");
    assertEquals(gravados(cache).length, 1);
  });

  for (const [motivo, resposta] of [["cortada", () => chat("Resumo pela met", "length")], ["vazia", () => chat("  ")]] as const) {
    for (const [provedor, env] of [["OpenRouter", OPENROUTER], ["Gemini", GEMINI]] as const) {
      Deno.test(`${nome}: resposta ${motivo} do ${provedor} não é gravada nem mostrada`, async () => {
        const gemini = () => motivo === "cortada"
          ? Response.json({ candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: "Resumo pela met" }] } }], choices: [{ finish_reason: "length", message: { content: "Resumo pela met" } }] })
          : Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: " " }] } }], choices: [{ finish_reason: "stop", message: { content: " " } }] });
        cenario({ linhas, ia: Array.from({ length: 8 }, provedor === "Gemini" ? gemini : resposta), env });
        const saida = await pedir(handler, corpo);
        assertEquals(saida.ok, false);
        assertEquals((await saida.json()).resumo, undefined);
        assertEquals(gravados(cache).length + gravados("decretos").length, 0);
      });
    }
  }

  Deno.test(`${nome}: PDF recusado não é baixado de novo nem chega à IA`, async () => {
    cenario({ linhas, pdf: PDF_GRANDE, ia: [chat("Resumo dos dados.")], env: OPENROUTER });
    assertEquals((await (await pedir(handler, corpo)).json()).resumo, "Resumo dos dados.");
    assertEquals(para("/download/").map((p) => p.url), [PDF_URL]);
    assertEquals(JSON.stringify(para("openrouter.ai")[0].corpo).includes("file_data"), false);
    assertEquals(JSON.stringify(para("openrouter.ai")[0].corpo).includes("ANEXADO"), false);
  });

  Deno.test(`${nome}: a reserva de gasto acompanha as páginas do PDF`, async () => {
    const reservado = async (pdf: Uint8Array<ArrayBuffer>) => {
      cenario({ linhas, pdf, ia: [chat("Resumo.")], env: OPENROUTER });
      await pedir(handler, corpo);
      return para("ai_gasto_reservar")[0].corpo.p_usd as number;
    };
    const [uma, cinquenta] = [await reservado(PDF), await reservado(await gerarPdf(50))];
    // Mínimo do Gemini por página: 258 tokens a US$ 0,10 por milhão.
    assertEquals(cinquenta - uma >= 49 * 258 * 0.1 / 1e6, true, `${uma} e ${cinquenta}`);
  });
}

for (const { nome, handler, corpo, linhas, semPdf } of RESUMOS) {
  Deno.test(`${nome}: sem conseguir ler o PDF, o resumo vale só no dia e não vai para o registro`, async () => {
    const pedirEm = async (dia: string, pdf: typeof PDF | null) => {
      hoje = dia;
      cenario({ linhas, pdf, ia: [chat(pdf ? "Lido do PDF." : "Só dos dados.")], env: OPENROUTER, cache: guardados });
      const { resumo, cached = false } = await (await pedir(handler, corpo)).json();
      return [resumo, cached, para("openrouter.ai").length, gravados("decretos").length];
    };
    const decretos = nome === "decreto" ? 1 : 0;
    guardados = [];
    assertEquals(await pedirEm("2026-12-19", null), ["Só dos dados.", false, 1, 0]);
    assertEquals(await pedirEm("2026-12-19", PDF), ["Só dos dados.", true, 0, 0]);
    assertEquals(await pedirEm("2026-12-20", PDF), ["Lido do PDF.", false, 1, decretos]);
    assertEquals(await pedirEm("2026-12-21", null), ["Lido do PDF.", true, 0, 0]);
    hoje = "2026-12-19";
  });

  Deno.test(`${nome}: registro sem PDF tem resumo definitivo`, async () => {
    cenario({ linhas: semPdf, ia: [chat("Dos dados.")], env: OPENROUTER });
    assertEquals((await (await pedir(handler, corpo)).json()).resumo, "Dos dados.");
    hoje = "2026-12-25";
    cenario({ linhas: semPdf, env: OPENROUTER, cache: guardados });
    assertEquals((await (await pedir(handler, corpo)).json()).cached, true);
    hoje = "2026-12-19";
  });
}

const FUNCOES: Array<Omit<Funcao, "cache">> = [...RESUMOS, { nome: "registro", handler: generico, corpo: { origem: "ato_camara", id: ID }, linhas: ATO, semPdf: { camara_atos: { ...ATO.camara_atos, documento_url: null } } }];
for (const { nome, handler, corpo, linhas, semPdf } of FUNCOES) {
  Deno.test(`${nome}: o Gemini direto também passa pelo teto de gasto`, async () => {
    for (const registro of [linhas, semPdf]) {
      const ia = () => [Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: "Resumo." }] } }], choices: [{ finish_reason: "stop", message: { content: "Resumo." } }] })];
      cenario({ linhas: registro, ia: ia(), env: GEMINI });
      assertEquals((await (await pedir(handler, corpo)).json()).resumo, "Resumo.");
      const rede = pedidos.map((p) => p.url);
      assertEquals(para("ai_gasto_reservar").map((p) => p.corpo.p_escopo), ["gemini:publico"]);
      assertEquals(rede.findIndex((url) => url.includes("ai_gasto_reservar")) < rede.findIndex((url) => url.includes("googleapis.com")), true);

      cenario({ linhas: registro, ia: ia(), env: GEMINI });
      semSaldo();
      const recusa = await pedir(handler, corpo);
      assertEquals([recusa.status, (await recusa.json()).error, para("googleapis.com").length], [402, LIMITE, 0]);
    }
  });
}

Deno.test("erro inesperado responde texto fixo, sem a mensagem interna", async () => {
  for (const { handler } of RESUMOS.slice(1)) {
    cenario({});
    const saida = await pedir(handler, '{"decreto_id": detalhe interno');
    assertEquals([saida.status, await saida.json()], [500, { error: "Erro inesperado ao gerar resumo. Tente novamente." }]);
  }
});

Deno.test("contrato: o Gemini, que só lê texto, recebe o texto do PDF já baixado", async () => {
  for (const env of [GEMINI, { ...GEMINI, ANTHROPIC_API_KEY_VIAGGI: "chave" }]) {
    const claudeFora = "ANTHROPIC_API_KEY_VIAGGI" in env ? [new Response("{}", { status: 500 })] : [];
    cenario({ linhas: CONTRATO, ia: [...claudeFora, chat("Resumo.")], env });
    assertEquals((await pedir(contrato, { contrato_id: ID })).status, 200);
    assertEquals(para("/download/").map((p) => p.url), [PDF_URL]);
    const prompt = para("googleapis.com")[0].corpo.messages[1].content as string;
    assertEquals([prompt.includes(FRASE), prompt.includes("ANEXADO")], [true, false]);
  }
});

Deno.test("contrato: PDF digitalizado de 14 MB vai inteiro para a IA", async () => {
  cenario({ linhas: CONTRATO, pdf: PDF_DIGITALIZADO, ia: [chat("Resumo.")], env: OPENROUTER });
  assertEquals((await pedir(contrato, { contrato_id: ID })).status, 200);
  assertEquals(para("openrouter.ai")[0].corpo.messages[0].content[1].type, "file");
});

Deno.test("contrato: página do portal fora do ar, ou só o Gemini, que não lê o PDF, não dá resumo definitivo", async () => {
  const pedirEm = async (dia: string, env: Record<string, string>, portal = true) => {
    hoje = dia;
    cenario({ linhas: CONTRATO, ia: [chat("Resumo.")], env, cache: guardados });
    const resto = responder;
    responder = (pedido) => !portal && pedido.url.includes("/contratos/contrato/") ? new Response("fora", { status: 503 }) : resto(pedido);
    return (await (await pedir(contrato, { contrato_id: ID })).json()).cached;
  };
  for (const [env, portal] of [[OPENROUTER, false], [GEMINI, true]] as const) {
    guardados = [];
    assertEquals([await pedirEm("2026-12-19", env, portal), await pedirEm("2026-12-19", env, portal)], [false, true]);
    assertEquals(await pedirEm("2026-12-20", env, portal), false);
    assertEquals([await pedirEm("2026-12-21", OPENROUTER), await pedirEm("2026-12-22", OPENROUTER)], [false, true]);
  }
  hoje = "2026-12-19";
});

Deno.test("contrato: entrar contrato novo não troca o resumo do atípico; mudar de faixa troca", async () => {
  const gerar = async (mediana: number, total: number) => {
    cenario({ linhas: CONTRATO, ia: [chat("Novo.")], mediana, total, env: OPENROUTER, cache: guardados });
    return (await (await pedir(contrato, { contrato_id: ID })).json()).cached;
  };
  guardados = [];
  assertEquals(await gerar(1_000, 301), false);
  assertEquals(await gerar(1_000, 303), true);
  // Ainda entre 50 e 100 vezes a mediana.
  assertEquals(await gerar(900, 305), true);
  // Agora vale 25 vezes, e não 50.
  assertEquals(await gerar(2_000, 305), false);
  // Deixou de ser atípico.
  assertEquals(await gerar(40_000, 305), false);
});

/** Chave que a função gravava antes de a comparação de valor ser feita no servidor. */
async function chaveDoContrato(is_outlier: boolean) {
  const { valor, objeto, numero, empresa } = CONTRATO.contratos;
  const base = JSON.stringify({ valor, objeto, numero, vigencia: [null, null], empresa, is_outlier, v: 4 });
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(base)));
  return Array.from(hash.slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.test("contrato: quando a geração falha, volta o último resumo guardado", async () => {
  const fora = (status: number) => () => [new Response("fora", { status })];
  const falhas: Array<[string, () => Response[], () => void]> = [
    ["teto de gasto", () => [], semSaldo],
    ["limite do provedor", fora(429), () => {}],
    ["provedor fora do ar", fora(500), () => {}],
    ["limite por visitante", () => [], () => {
      const resto = responder;
      responder = (pedido) => pedido.url.includes("/rpc/ai_guard") ? Response.json({ allowed: false, reason: "rate", scope: "minuto" }) : resto(pedido);
    }],
  ];
  const antigo = { contrato_id: ID, resumo: "Guardado.", modelo: "m", gerado_em: "2026-12-22T00:00:00Z", contexto_hash: "outro-contexto" };
  for (const [motivo, ia, falhar] of falhas) {
    const tentar = async (cache: Linha[]) => {
      cenario({ linhas: CONTRATO, ia: ia(), env: OPENROUTER, cache });
      falhar();
      const saida = await pedir(contrato, { contrato_id: ID });
      return [saida.status === 200, (await saida.json()).resumo, gravados("contrato_resumo_ia").length];
    };
    assertEquals(await tentar([antigo]), [true, "Guardado.", 0], motivo);
    assertEquals(await tentar([]), [false, undefined, 0], motivo);
    // Feito com a comparação que vinha do navegador: pode ter texto de terceiro.
    assertEquals(await tentar([{ ...antigo, gerado_em: "2026-12-14T12:00:00Z" }]), [false, undefined, 0], motivo);
  }
});

Deno.test("contrato: o resumo já guardado dos contratos comuns continua valendo", async () => {
  cenario({ linhas: CONTRATO, mediana: 40_000, cache: [{ contrato_id: ID, resumo: "Guardado.", contexto_hash: await chaveDoContrato(false) }] });
  assertEquals((await (await pedir(contrato, { contrato_id: ID })).json()).resumo, "Guardado.");
});

Deno.test("contrato da Câmara: o pedido ao Gemini tem tamanho máximo de resposta", async () => {
  cenario({ linhas: DA_CAMARA, ia: [chat("Resumo.")], env: GEMINI });
  assertEquals((await pedir(camaraContrato, { contrato_id: ID })).status, 200);
  assertEquals(para("googleapis.com")[0].corpo.max_tokens > 0, true);
});

const ROTINA = { authorization: "Bearer chave-interna" };
const CAMARA = "https://camarapiracanjuba.centi.com.br";
const desvio = () => new Response(null, { status: 302, headers: { location: "https://exemplo.com/a.pdf" } });

Deno.test("presença: folha que sai do portal oficial fica pendente, com o motivo", async () => {
  cenario({ linhas: { vereadores: { id: "v1", nome: "Adriana Dias" } }, env: { ANTHROPIC_API_KEY_VIAGGI: "chave" } });
  const resto = responder;
  responder = (pedido) => {
    if (pedido.url.endsWith("/atosadministrativos/10")) {
      return new Response(`<tbody><tr><td>LISTA PRESENÇA 1ª SESSÃO ORDINÁRIA</td><td></td><td>02/12/2026</td><td><a href="${CAMARA}/download/a/LISTA.PDF">PDF</a></td></tr></tbody>`);
    }
    if (pedido.url.endsWith("/atosadministrativos/11")) return new Response("");
    return pedido.url.startsWith(`${CAMARA}/download/`) ? desvio() : resto(pedido);
  };
  const { errors, sessoes_processadas } = await (await pedir(presencaSessoes, {}, ROTINA)).json();
  assertEquals(sessoes_processadas, 0);
  assertEquals(errors, ["PDF nao baixou (endereço fora dos portais oficiais): LISTA PRESENÇA 1ª SESSÃO ORDINÁRIA"]);
  assertEquals([para("exemplo.com").length, para("api.anthropic.com").length], [0, 0]);
});

Deno.test("atas: só vai para a leitura paga o PDF do portal oficial e dentro do limite", async () => {
  cenario({ env: { FIRECRAWL_API_KEY: "chave" } });
  const resto = responder;
  responder = (pedido) => {
    if (pedido.metodo === "GET" && pedido.url.includes("/presenca_sessoes")) {
      return Response.json(["https://piracanjuba.go.leg.br/ANTIGA.PDF", `${CAMARA}/download/a/GRANDE.PDF`, `${CAMARA}/download/a/ATA.PDF`]
        .map((fonte_url) => ({ sessao_data: "2026-12-02", fonte_url })));
    }
    if (pedido.url.includes("firecrawl.dev")) return Response.json({ success: true, data: { markdown: "texto da ata ".repeat(20) } });
    if (pedido.url.startsWith(`${CAMARA}/download/`)) return new Response(pedido.url.includes("GRANDE") ? PDF_GRANDE : PDF);
    return resto(pedido);
  };
  const saida = await (await pedir(atasPdf, {}, ROTINA)).json();
  assertEquals(para("firecrawl.dev").map((p) => p.corpo.url), [`${CAMARA}/download/a/ATA.PDF`]);
  assertEquals([saida.candidatos, saida.upserted, saida.credits_used], [2, 1, 1]);
  assertEquals(para("go.leg.br").length, 0);
});

type Ato = Linha & { id: string; data_publicacao: string | null; resumo_ia: string | null };
const ato = (i: number, data_publicacao: string | null, arquivo: string): Ato =>
  ({ id: `11111111-2222-4333-8444-${String(i).padStart(12, "0")}`, data_publicacao, documento_url: `${CAMARA}/download/${i}/${arquivo}.PDF`, resumo_ia: null, tipo: "Indicação", descricao: "Iluminação da praça" });

/** backfill-atos-resumos chamando o summarize-generic de verdade. FORA não abre no portal; ILEGIVEL abre, e a IA falha nele. */
function cenarioAtos(atos: Ato[]) {
  cenario({ env: { ...OPENROUTER, ...GEMINI } });
  responder = ({ url, metodo, corpo }) => {
    if (url.endsWith("/functions/v1/summarize-generic")) {
      return generico(new Request(url, { method: "POST", headers: ROTINA, body: JSON.stringify(corpo) })) as Response;
    }
    if (url.includes("googleapis.com")) return new Response("", { status: 500 });
    if (url.includes("openrouter.ai")) {
      const anexo = JSON.stringify(corpo).includes("file_data");
      return corpo.messages[0].content[1]?.file?.file_data.length > 4_000 ? new Response("", { status: 500 }) : chat(anexo ? "Lido do PDF." : "Só dos dados.");
    }
    if (url.includes("/download/")) return url.includes("FORA") ? new Response("", { status: 404 }) : new Response(url.includes("ILEGIVEL") ? PDF_ILEGIVEL : PDF);
    if (!url.includes("/rest/v1/camara_atos")) return undefined;
    const busca = new URL(url).searchParams;
    const id = busca.get("id")?.slice(3);
    if (metodo === "PATCH") {
      Object.assign(atos.find((a) => a.id === id)!, corpo);
      return new Response(null, { status: 204 });
    }
    if (id) return Response.json(atos.filter((a) => a.id === id));
    const fila = atos.filter((a) => a.resumo_ia === null);
    if (metodo === "HEAD") return new Response(null, { headers: { "content-range": `*/${fila.length}` } });
    // Como no Postgres: sem order, na ordem em que entraram.
    if (busca.get("order") === "data_publicacao.desc.nullslast") fila.sort((a, b) => (b.data_publicacao ?? "").localeCompare(a.data_publicacao ?? ""));
    return Response.json(fila.slice(0, Number(busca.get("limit"))));
  };
}
/** Abre, mas a IA simulada recusa: é reconhecido pelo tamanho. */
const PDF_ILEGIVEL = await gerarPdf(1, new Uint8Array(5_000));
const rodar = async () => (await pedir(backfill, {}, ROTINA)).json();

Deno.test("atos: os mais novos passam na frente dos que o portal não entrega mais", async () => {
  const atos = [...Array.from({ length: 45 }, (_, i) => ato(i, "2026-10-01", "FORA")), ...[45, 46, 47].map((i) => ato(i, "2026-12-18", "ATA"))];
  cenarioAtos(atos);
  const primeira = await rodar();
  assertEquals([primeira.success, primeira.gerados, primeira.restantes], [true, 40, 8]);
  assertEquals(atos.slice(45).map((a) => a.resumo_ia), Array(3).fill("Lido do PDF."));
  assertEquals((await rodar()).restantes, 0);
});

Deno.test("atos: PDF que não abre dá resumo dos dados só depois de sete dias", async () => {
  const atos = [ato(1, "2026-12-12", "FORA"), ato(2, "2026-12-11", "FORA"), ato(3, null, "FORA")];
  cenarioAtos(atos);
  assertEquals((await rodar()).gerados, 2);
  assertEquals(atos.map((a) => a.resumo_ia), [null, "Só dos dados.", "Só dos dados."]);
});

Deno.test("atos: falha da IA em PDF que abre não vira resumo dos dados", async () => {
  const atos = [ato(1, "2026-10-01", "ILEGIVEL")];
  cenarioAtos(atos);
  const saida = await rodar();
  assertEquals([saida.success, saida.erros, atos[0].resumo_ia], [false, 1, null]);
});

Deno.test("atos: a rotina só diz que deu certo quando algum resumo foi gerado ou não havia nada a fazer", async () => {
  cenarioAtos([ato(1, "2026-12-18", "FORA"), ato(2, "2026-12-18", "ATA")]);
  assertEquals((await rodar()).success, true);
  cenarioAtos([ato(1, "2026-12-18", "FORA")]);
  assertEquals((await rodar()).success, false);
  cenarioAtos([ato(1, "2026-12-18", "ATA")]);
  semSaldo();
  const semCota = await rodar();
  assertEquals([semCota.success, semCota.quotaParou], [false, true]);
  cenarioAtos([ato(1, "2026-12-18", "ATA")]);
  const resto = responder;
  responder = (pedido) => pedido.metodo === "PATCH" ? Response.json({ message: "sem gravar" }, { status: 500 }) : resto(pedido);
  const semGravar = await rodar();
  assertEquals([semGravar.success, semGravar.gerados, semGravar.erros], [false, 0, 1]);
  cenarioAtos([]);
  assertEquals((await rodar()).success, true);
});
