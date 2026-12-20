import assert from "node:assert/strict";
import { createHash, webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import vm from "node:vm";
import { test } from "node:test";
import { getFunctionErrorMessage } from "../src/components/admin/request-error.ts";

const base = new URL("../supabase/functions/", import.meta.url);
const TOKEN = "ab".repeat(32);
const sha256 = (texto) => createHash("sha256").update(texto).digest("hex");
const EMAIL = "dono@exemplo.test";
const SENHA = "senha-de-teste-correta";
const VAGA = { data: { permitido: true, id: "vaga-1" }, error: null };
const copia = (valor) => JSON.parse(JSON.stringify(valor));

/** Roda a função com banco, Storage e rede falsos, e guarda tudo o que ela fez e escreveu no log. */
async function painel(slug, { reserva = VAGA, encerrar = { data: null, error: null }, resultado = () => undefined, upload = { error: null }, fetcher } = {}) {
  const feito = { rpc: [], ops: [], storage: [], fetch: [], log: [] };
  const escrever = (...partes) => feito.log.push(partes.map((parte) => (parte instanceof Error ? parte.stack : String(parte))).join(" "));
  const client = {
    async rpc(fn, args) {
      feito.rpc.push(copia([fn, args]));
      if (fn !== "painel_tentativa_reservar") return encerrar;
      if (reserva instanceof Error) throw reserva;
      return reserva;
    },
    from(tabela) {
      const op = { tabela, tipo: "select", filtros: {} };
      const consulta = {
        eq(coluna, valor) { op.filtros[coluna] = valor; return this; },
        then(resolve, reject) {
          feito.ops.push(op);
          const sessao = tabela === "admin_sessions" && op.tipo === "select"
            ? { data: op.filtros.token_hash === sha256(TOKEN) ? { expires_at: "2999-01-01T00:00:00Z" } : null, error: null }
            : { data: [], error: null };
          return Promise.resolve(resultado(op) ?? sessao).then(resolve, reject);
        },
      };
      for (const nome of ["select", "order", "limit", "single", "maybeSingle", "gte"]) consulta[nome] = function () { return this; };
      for (const tipo of ["insert", "update", "upsert", "delete"]) {
        consulta[tipo] = function (valores) { op.tipo = tipo; op.valores = valores && copia(valores); return this; };
      }
      return consulta;
    },
    storage: {
      from: (bucket) => ({
        async upload(path, bytes, opcoes) { feito.storage.push(["upload", bucket, path, copia(opcoes)]); return upload; },
        async createSignedUploadUrl(path) { feito.storage.push(["assinar", bucket, path]); return { data: { path, token: "token-de-envio", signedUrl: "https://x" }, error: null }; },
        getPublicUrl: (path) => ({ data: { publicUrl: `https://projeto.test/storage/v1/object/public/${bucket}/${path}` } }),
      }),
    },
  };
  const env = {
    SUPABASE_URL: "https://projeto.test", SUPABASE_SERVICE_ROLE_KEY: "chave-interna", ADMIN_EMAIL: EMAIL, ADMIN_PASSWORD: SENHA,
    NEPOTISMO_SENHA: SENHA, CPFHUB_API_KEY: "chave-cpf",
  };
  const context = vm.createContext({
    console: { log: escrever, warn: escrever, error: escrever },
    Request, Response, Headers, URL, TextEncoder, TextDecoder, Uint8Array, AbortSignal, atob, crypto: webcrypto,
    Deno: { env: { get: (nome) => env[nome] }, serve: (handler) => { context.handler = handler; } },
    createClient: () => client,
    fetch: async (url) => { feito.fetch.push(String(url)); return fetcher(url); },
  });
  for (const arquivo of ["_shared/admin-session-auth.ts", "_shared/ratelimit.ts", "_shared/admin-tentativas.ts", `${slug}/index.ts`]) {
    const texto = await readFile(new URL(arquivo, base), "utf8");
    const codigo = texto.replace(/^import[\s\S]*?;\n/gm, "").replace(/^export /gm, "");
    vm.runInContext(stripTypeScriptTypes(codigo), context, { filename: arquivo });
  }
  return {
    feito,
    escritas: () => feito.ops.filter((op) => op.tipo !== "select"),
    async chamar(body, headers = {}) {
      const resposta = await context.handler(new Request("https://projeto.test/f", {
        method: "POST", headers: { "x-forwarded-for": "203.0.113.7", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body),
      }));
      return { status: resposta.status, corpo: await resposta.json() };
    },
  };
}

/** O que o banco responde enquanto a migration do limite não foi aplicada. */
const SEM_MIGRATION = { data: null, error: { code: "PGRST202", message: "Could not find the function public.painel_tentativa_reservar in the schema cache" } };

const RECUSAS = [
  ["limite por origem", { data: { permitido: false, motivo: "origem" }, error: null }, 429],
  ["limite total", { data: { permitido: false, motivo: "total" }, error: null }, 429],
  ["migration ainda não aplicada", SEM_MIGRATION, 503],
  ["erro do banco", { data: { permitido: true, id: "vaga-1" }, error: { message: "fora do ar" } }, 503],
  ["resposta vazia", { data: null, error: null }, 503],
  ["resposta sem vaga", { data: { permitido: true }, error: null }, 503],
  ["resposta de outro tipo", { data: { permitido: "true", id: "vaga-1" }, error: null }, 503],
  ["escopo desconhecido", { data: { permitido: false, motivo: "invalido" }, error: null }, 503],
  ["exceção", new Error("sem rede"), 503],
];
/** A pessoa lê o que fazer, e o erro do banco fica só no servidor. */
const recusaClara = (corpo) => {
  assert.match(corpo.error, /[Tt]ente (de novo|novamente)/);
  assert.doesNotMatch(JSON.stringify(corpo), /painel_tentativa|schema|fora do ar|sem rede/);
};

// --- admin-login ---

test("senha errada ocupa a vaga, não abre sessão e não vai para o log", async () => {
  for (const [email, password] of [[EMAIL, "chute-errado"], ["outra@exemplo.test", SENHA]]) {
    const { feito, chamar, escritas } = await painel("admin-login");
    const { status, corpo } = await chamar({ email, password });
    assert.equal(status, 401);
    assert.equal(corpo.token, undefined);
    assert.equal(feito.rpc.length, 1);
    const [fn, args] = feito.rpc[0];
    assert.equal(fn, "painel_tentativa_reservar");
    assert.equal(args.p_escopo, "admin-login");
    assert.match(args.p_origem, /^[0-9a-f]{32}$/);
    assert.deepEqual(escritas(), []);
    assert.ok(feito.log.length > 0);
    for (const segredo of [email, password, EMAIL, SENHA, "203.0.113.7"]) assert.ok(!feito.log.join("\n").includes(segredo));
  }
});

test("senha certa devolve a vaga, registra a origem e abre a sessão", async () => {
  const { feito, chamar, escritas } = await painel("admin-login");
  const { status, corpo } = await chamar({ email: EMAIL, password: SENHA });
  assert.equal(status, 200);
  assert.match(corpo.token, /^[0-9a-f]{64}$/);
  assert.deepEqual(feito.rpc.slice(1), [["painel_tentativa_acertou", { p_id: "vaga-1" }]]);
  assert.equal(escritas().length, 1);
  assert.equal(escritas()[0].valores.token_hash, sha256(corpo.token));
});

test("dono entra mesmo quando o registro do acerto falha", async () => {
  const { chamar } = await painel("admin-login", { encerrar: { data: null, error: { message: "fora do ar" } } });
  const { status, corpo } = await chamar({ email: EMAIL, password: SENHA });
  assert.equal(status, 200);
  assert.match(corpo.token, /^[0-9a-f]{64}$/);
});

for (const [nome, reserva, esperado] of RECUSAS) {
  test(`login recusado sem conferir a senha: ${nome}`, async () => {
    const { chamar, escritas } = await painel("admin-login", { reserva });
    const { status, corpo } = await chamar({ email: EMAIL, password: SENHA });
    assert.equal(status, esperado);
    assert.equal(corpo.token, undefined);
    recusaClara(corpo);
    assert.deepEqual(escritas(), []);
  });
}

test("login recusa corpo grande, JSON quebrado e credencial que não é texto antes do banco", async () => {
  const { feito, chamar } = await painel("admin-login");
  assert.equal((await chamar({ email: EMAIL, password: "x".repeat(5_000) })).status, 413);
  assert.equal((await chamar("{")).status, 400);
  assert.equal((await chamar({ email: { a: 1 }, password: ["x"] })).status, 400);
  assert.equal((await chamar({ email: EMAIL })).status, 400);
  assert.deepEqual([feito.rpc, feito.ops], [[], []]);
});

test("sessão que não foi gravada não vira login", async () => {
  const { chamar } = await painel("admin-login", { resultado: () => ({ data: null, error: { message: "detalhe interno" } }) });
  const { status, corpo } = await chamar({ email: EMAIL, password: SENHA });
  assert.equal(status, 500);
  assert.equal(corpo.token, undefined);
  assert.ok(!JSON.stringify(corpo).includes("detalhe interno"));
});

test("sair apaga a sessão só quando o token bate, sem gastar tentativa", async () => {
  const { feito, chamar, escritas } = await painel("admin-login");
  assert.equal((await chamar({ action: "sair", admin_token: TOKEN })).status, 200);
  assert.deepEqual(copia(escritas()), [{ tabela: "admin_sessions", tipo: "delete", filtros: { id: "singleton", token_hash: sha256(TOKEN) } }]);
  assert.deepEqual(feito.rpc, []);

  const outro = await painel("admin-login");
  for (const admin_token of [undefined, "", "curto", { eq: 1 }]) {
    assert.equal((await outro.chamar({ action: "sair", admin_token })).status, 200);
  }
  assert.deepEqual(outro.feito.ops, []);
});

test("sair avisa quando o servidor não conseguiu encerrar a sessão", async () => {
  const { chamar } = await painel("admin-login", { resultado: () => ({ data: null, error: { message: "fora do ar" } }) });
  assert.equal((await chamar({ action: "sair", admin_token: TOKEN })).status, 500);
});

// --- nepotismo-analise ---

test("senha da análise usa limite separado e só erro ocupa vaga", async () => {
  const errada = await painel("nepotismo-analise");
  assert.equal((await errada.chamar({}, { "x-nepo-senha": "chute-errado" })).status, 401);
  assert.equal(errada.feito.rpc.length, 1);
  assert.equal(errada.feito.rpc[0][1].p_escopo, "nepotismo-analise");
  assert.deepEqual(errada.feito.ops, []);
  assert.ok(!errada.feito.log.join("\n").includes("chute-errado"));

  const semSenha = await painel("nepotismo-analise");
  assert.equal((await semSenha.chamar({})).status, 401);
  assert.deepEqual(semSenha.feito.rpc, []);

  const certa = await painel("nepotismo-analise");
  const { status, corpo } = await certa.chamar({}, { "x-nepo-senha": SENHA });
  assert.equal(status, 200);
  assert.deepEqual(corpo.resultado, []);
  assert.deepEqual(certa.feito.rpc.slice(1), [["painel_tentativa_acertou", { p_id: "vaga-1" }]]);
});

for (const [nome, reserva, esperado] of RECUSAS) {
  test(`análise recusada sem ler dados: ${nome}`, async () => {
    const { feito, chamar } = await painel("nepotismo-analise", { reserva });
    const { status, corpo } = await chamar({}, { "x-nepo-senha": SENHA });
    assert.equal(status, esperado);
    recusaClara(corpo);
    assert.deepEqual(feito.ops, []);
  });
}

// --- historia-fotos ---

const foto = (cabecalho, tamanho = 400) => Buffer.concat([Buffer.from(cabecalho), Buffer.alloc(tamanho)]).toString("base64");
const WEBP = foto("RIFF\x00\x00\x00\x00WEBPVP8 ");
const JPEG = foto([0xff, 0xd8, 0xff, 0xe0]);
const PNG = foto([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test("foto da história reserva a vaga do dia, sobe e fica pendente", async () => {
  for (const [imagem, extensao, contentType] of [[WEBP, "webp", "image/webp"], [JPEG, "jpg", "image/jpeg"], [PNG, "png", "image/png"]]) {
    const { feito, chamar, escritas } = await painel("historia-fotos");
    const { status, corpo } = await chamar({ action: "upload", webpBase64: imagem, descricao: "Praça", autorNome: "Maria" });
    assert.deepEqual([status, corpo], [200, { success: true }]);
    assert.equal(feito.rpc.length, 1);
    assert.equal(feito.rpc[0][1].p_escopo, "historia-fotos");
    const [, bucket, path, opcoes] = feito.storage[0];
    assert.equal(bucket, "historia-fotos");
    assert.match(path, new RegExp(`^pendente/[0-9a-f-]{36}\\.${extensao}$`));
    assert.equal(opcoes.contentType, contentType);
    assert.equal(escritas()[0].valores.status, "pendente");
    assert.equal(escritas()[0].valores.storage_path, path);
  }
});

test("arquivo que não é foto é recusado antes de ocupar vaga", async () => {
  const { feito, chamar } = await painel("historia-fotos");
  for (const webpBase64 of [foto("GIF89a"), foto("RIFF\x00\x00\x00\x00WAVEfmt "), foto("<!doctype html>"), "@@@", "", undefined, foto("RIFF\x00\x00\x00\x00WEBP", 10)]) {
    assert.equal((await chamar({ action: "upload", webpBase64 })).status, 400);
  }
  assert.equal((await chamar({ action: "upload", webpBase64: foto("RIFF\x00\x00\x00\x00WEBP", 4_100_000) })).status, 413);
  assert.equal((await chamar({ action: "upload", webpBase64: "A".repeat(5_800_000) })).status, 413);
  assert.deepEqual([feito.rpc, feito.ops, feito.storage], [[], [], []]);
});

test("foto de 4 MB cabe no teto do corpo", async () => {
  const { chamar } = await painel("historia-fotos");
  const limite = foto("RIFF\x00\x00\x00\x00WEBP", 4_000_000 - 12);
  assert.equal((await chamar({ action: "upload", webpBase64: limite, descricao: "é".repeat(500), originalName: "a".repeat(200) })).status, 200);
});

for (const [nome, reserva, esperado] of RECUSAS) {
  test(`foto recusada sem gravar nada: ${nome}`, async () => {
    const { feito, chamar } = await painel("historia-fotos", { reserva });
    const { status, corpo } = await chamar({ action: "upload", webpBase64: WEBP });
    assert.equal(status, esperado);
    recusaClara(corpo);
    assert.deepEqual([feito.storage, feito.ops], [[], []]);
  });
}

test("falha do Storage devolve a vaga e não cria registro", async () => {
  const { feito, chamar, escritas } = await painel("historia-fotos", { upload: { error: { message: "detalhe interno" } } });
  const { status, corpo } = await chamar({ action: "upload", webpBase64: WEBP });
  assert.equal(status, 500);
  assert.ok(!JSON.stringify(corpo).includes("detalhe interno"));
  assert.deepEqual(feito.rpc.slice(1), [["painel_tentativa_devolver", { p_id: "vaga-1" }]]);
  assert.deepEqual(escritas(), []);
});

test("moderação das fotos segue exigindo sessão e não gasta vaga", async () => {
  const { feito, chamar, escritas } = await painel("historia-fotos");
  assert.equal((await chamar({ action: "list" })).status, 401);
  assert.equal((await chamar({ action: "delete", id: "1", admin_token: "0".repeat(64) })).status, 401);
  assert.deepEqual((await chamar({ action: "list", admin_token: TOKEN })).corpo, { fotos: [] });
  assert.equal((await chamar({ action: "set_status", id: "1", status: "aprovada", admin_token: TOKEN })).status, 200);
  assert.deepEqual(escritas().map((op) => [op.tipo, op.valores]), [["update", { status: "aprovada" }]]);
  assert.deepEqual(feito.rpc, []);
});

// --- admin-anuncios-update ---

const anuncio = (extra) => ({ admin_token: TOKEN, id: "a1", ...extra });

test("URL de envio do banner exige sessão e tem caminho gerado no servidor", async () => {
  const { feito, chamar } = await painel("admin-anuncios-update");
  const pedido = { action: "create_upload_url", nome_empresa: "  Padaria do Zé & Filhos / 2 ", path: "../outro.webp" };
  for (const admin_token of [undefined, "", "0".repeat(64)]) {
    assert.equal((await chamar({ ...pedido, admin_token })).status, 401);
  }
  assert.deepEqual(feito.storage, []);

  const { status, corpo } = await chamar({ ...pedido, admin_token: TOKEN });
  assert.equal(status, 200);
  assert.match(corpo.path, /^padaria-do-ze-filhos-2-\d{13}\.webp$/);
  assert.equal(corpo.token, "token-de-envio");
  assert.equal(corpo.public_url, `https://projeto.test/storage/v1/object/public/anuncios/${corpo.path}`);
  assert.deepEqual(feito.storage, [["assinar", "anuncios", corpo.path]]);
  assert.match((await chamar({ ...pedido, admin_token: TOKEN, nome_empresa: "***" })).corpo.path, /^anuncio-\d{13}\.webp$/);
  assert.ok((await chamar({ ...pedido, admin_token: TOKEN, nome_empresa: "a".repeat(900) })).corpo.path.length < 90);
  // O endereço devolvido precisa passar na própria conferência da função.
  assert.equal((await chamar(anuncio({ action: "update_imagem", imagem_url: corpo.public_url }))).status, 200);
});

test("link do anúncio só aceita site ou página do portal", async () => {
  const { chamar, escritas } = await painel("admin-anuncios-update");
  for (const link_destino of ["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,x", "//outro.test", "/\\outro.test", "www.exemplo.test", "ftp://a.test", "https:a.test", "https://", 5]) {
    assert.equal((await chamar(anuncio({ action: "update_link", link_destino }))).status, 400, String(link_destino));
    assert.equal((await chamar(anuncio({ action: "create", nome_empresa: "X", plano: "padrao", link_destino }))).status, 400, String(link_destino));
  }
  assert.deepEqual(escritas(), []);
  for (const [link_destino, gravado] of [[" https://exemplo.test/a?b=1 ", "https://exemplo.test/a?b=1"], ["http://exemplo.test", "http://exemplo.test"], ["/anuncie", "/anuncie"], ["", null], [null, null]]) {
    assert.equal((await chamar(anuncio({ action: "update_link", link_destino }))).status, 200);
    assert.equal(escritas().at(-1).valores.link_destino, gravado);
  }
});

test("banner só aceita imagem do bucket de anúncios do projeto", async () => {
  const { chamar, escritas } = await painel("admin-anuncios-update");
  const publico = "https://projeto.test/storage/v1/object/public";
  for (const imagem_url of ["https://outro.test/a.webp", "https://projeto.test.outro.test/storage/v1/object/public/anuncios/a.webp", `${publico}/classificados/a.webp`, `${publico}/anuncios/../classificados/a.webp`, "http://projeto.test/storage/v1/object/public/anuncios/a.webp", "javascript:alert(1)", 7]) {
    assert.equal((await chamar(anuncio({ action: "update_imagem", imagem_url }))).status, 400, String(imagem_url));
    assert.equal((await chamar(anuncio({ action: "create", nome_empresa: "X", plano: "padrao", imagem_url }))).status, 400, String(imagem_url));
  }
  assert.deepEqual(escritas(), []);
  assert.equal((await chamar(anuncio({ action: "create", nome_empresa: " X ", plano: "padrao", imagem_url: `${publico}/anuncios/a.webp`, whatsapp: "" }))).status, 200);
  assert.deepEqual(escritas()[0].valores, { nome_empresa: "X", plano: "padrao", link_destino: null, whatsapp: null, imagem_url: `${publico}/anuncios/a.webp` });
});

test("anúncios: corpo tem teto e erro do banco não chega ao navegador", async () => {
  const { feito, chamar } = await painel("admin-anuncios-update", {
    resultado: (op) => (op.tabela === "anuncios" ? { data: null, error: { message: "coluna interna x" } } : undefined),
  });
  assert.equal((await chamar(anuncio({ action: "update_link", link_destino: "x".repeat(20_000) }))).status, 413);
  assert.equal((await chamar("{")).status, 400);
  assert.deepEqual(feito.ops, []);
  const { status, corpo } = await chamar(anuncio({ action: "delete" }));
  assert.equal(status, 500);
  assert.deepEqual(corpo, { error: "Erro interno. Tente novamente." });
});

// --- admin-classificados ---

test("anúncio com texto acima do limite volta com o motivo em português, e as outras falhas continuam 500", async () => {
  const recusa = { code: "23514", message: 'new row for relation "classificados" violates check constraint "classificados_tamanhos"' };
  for (const [error, esperado] of [[recusa, 422], [{ code: "57014", message: "canceling statement" }, 500], [null, 200]]) {
    const { chamar, escritas } = await painel("admin-classificados", { resultado: (op) => (op.tabela === "classificados" ? { data: null, error } : undefined) });
    const { status, corpo } = await chamar({ action: "update", id: "c1", updates: { titulo: "x".repeat(201) }, admin_token: TOKEN });
    assert.equal(status, esperado);
    assert.equal(escritas().length, 1);
    if (status !== 422) continue;
    assert.match(corpo.error, /200 caracteres/);
    assert.doesNotMatch(corpo.error, /violates|constraint|classificados_/);
  }
});

// --- admin-cpf-consulta ---

const CPF = "12345678909";
const CPF_FORMATADO = "123.456.789-09";
const consulta = { admin_token: TOKEN, action: "consulta_cpf", cpf: CPF_FORMATADO, justificativa: `Conferir cadastro ${CPF} / ${CPF_FORMATADO}` };
const semCpf = (valor) => { for (const cpf of [CPF, CPF_FORMATADO]) assert.ok(!JSON.stringify(valor).includes(cpf)); };

for (const [nome, fetcher, status] of [
  ["encontrado", () => Response.json({ success: true, data: { cpf: CPF, name: "Fulano", gender: "M" } }), 200],
  ["não encontrado", () => Response.json({ success: false, message: `CPF ${CPF} inexistente` }), 200],
  ["404", () => new Response("", { status: 404 }), 200],
  ["sem crédito", () => new Response("", { status: 401 }), 502],
  ["limite do fornecedor", () => new Response("", { status: 429 }), 429],
  ["fornecedor fora", () => new Response("", { status: 500 }), 502],
  ["falha de rede", (url) => { throw new TypeError(`error sending request for url (${url})`); }, 500],
]) {
  test(`consulta de CPF registra só o CPF mascarado: ${nome}`, async () => {
    const { feito, chamar, escritas } = await painel("admin-cpf-consulta", { fetcher });
    const resposta = await chamar(consulta);
    assert.equal(resposta.status, status);
    assert.equal(feito.fetch.length, 1);
    assert.equal(escritas().length, 1);
    assert.equal(escritas()[0].tabela, "admin_cpf_consulta_log");
    assert.equal(escritas()[0].valores.cpf_mascarado, "***.456.789-**");
    assert.match(escritas()[0].valores.justificativa, /^Conferir cadastro/);
    semCpf(escritas());
    semCpf(feito.log);
    if (nome === "encontrado") assert.equal(resposta.corpo.data.cpf, CPF); // a tela mostra o resultado
    else semCpf(resposta.corpo);
  });
}

// --- telas ---

test("painel envia o banner por URL assinada e encerra a sessão no servidor", async () => {
  const ler = (nome) => readFile(new URL(`../src/components/${nome}`, import.meta.url), "utf8");
  const anuncios = await ler("admin/AnunciosAdmin.tsx");
  assert.match(anuncios, /uploadToSignedUrl\(/);
  assert.doesNotMatch(anuncios, /\.upload\(/);
  assert.match(anuncios, /linkSeguro\(a\.link_destino\)/);
  assert.doesNotMatch(anuncios, /href=\{a\.link_destino\}/);
  const sair = (await ler("admin/AdminClient.tsx")).match(/function logout\(\) \{[\s\S]*?\n {2}\}/)[0];
  assert.match(sair, /action: "sair", admin_token: token/);
  // O Safari devolve PNG quando o canvas pede WebP: sem a troca, fotos do iPhone seriam recusadas.
  assert.match(await ler("historia/HistoriaUpload.tsx"), /blob\.type !== "image\/webp"[^\n]*image\/jpeg/);
});

test("mensagem da função chega à tela mesmo em resposta de erro", async () => {
  const erro = (resposta) => Object.assign(new Error("non-2xx"), { context: resposta });
  assert.equal(await getFunctionErrorMessage(erro(Response.json({ error: "Aguarde." }, { status: 429 })), "Falha"), "Aguarde.");
  for (const caso of [erro(new Response("<html>", { status: 502 })), erro(Response.json({ error: 5 })), erro(undefined), new Error("x"), null]) {
    assert.equal(await getFunctionErrorMessage(caso, "Falha"), "Falha");
  }
});
