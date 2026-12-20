import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";
import vm from "node:vm";

// Envio de foto com bucket, ficha e vaga em memória: o que importa é o que sobra depois de cada falha.
// Limite, sessão do painel e recusas ficam em painel-seguranca.test.mjs.

const base = new URL("../supabase/functions/", import.meta.url);
const foto = (cabecalho, tamanho = 400) => Buffer.concat([Buffer.from(cabecalho), Buffer.alloc(tamanho)]).toString("base64");
const WEBP = foto("RIFF\x00\x00\x00\x00WEBPVP8 ");
const JPEG = foto([0xff, 0xd8, 0xff, 0xe0]);
const PNG = foto([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** O bucket antes (sem restrição) e depois da migration que fecha a gravação pública. */
const BUCKETS = { atual: null, restrito: ["image/webp", "image/jpeg", "image/png"] };

/** Como o supabase-js devolve a falha do INSERT: recusa do banco, queda de rede, prazo do banco e erro do caminho até ele. */
const RECUSA = { error: { code: "23514", message: "detalhe interno" }, status: 400 };
const QUEDA = { error: { code: "", message: "TypeError: fetch failed" }, status: 0 };
const AMBIGUAS = [QUEDA, { error: { code: "57014", message: "canceling statement" }, status: 500 }, { error: { message: "<html>" }, status: 502 }, { error: { message: "<html>" }, status: 408 }];

/** `gravou`: a ficha entra no banco apesar da falha, `"antes"` ou `"depois"` de a função conferir. */
async function envio({ tipos = null, falhaNaFicha = null, gravou = null, falhaAoConferir = null, falhaAoRemover = null } = {}) {
  const estado = { arquivos: new Map(), fichas: [], vagas: new Set(), log: [] };
  let atrasada = null;
  const escrever = (...partes) => estado.log.push(partes.join(" "));
  const client = {
    async rpc(fn, args) {
      if (fn === "painel_tentativa_reservar") {
        estado.vagas.add("vaga-1");
        return { data: { permitido: true, id: "vaga-1" }, error: null };
      }
      estado.vagas.delete(args.p_id);
      return { data: null, error: null };
    },
    from: () => ({
      async insert(ficha) {
        if (!falhaNaFicha || gravou === "antes") estado.fichas.push(JSON.parse(JSON.stringify(ficha)));
        if (gravou === "depois") atrasada = JSON.parse(JSON.stringify(ficha));
        return falhaNaFicha ?? { error: null, status: 201 };
      },
      select: () => ({
        eq: (coluna, valor) => ({
          async maybeSingle() {
            const achada = estado.fichas.find((ficha) => ficha[coluna] === valor) ?? null;
            if (atrasada) estado.fichas.push(atrasada);
            return falhaAoConferir ? { data: null, error: falhaAoConferir } : { data: achada, error: null };
          },
        }),
      }),
    }),
    storage: {
      from: () => ({
        async upload(path, _bytes, { contentType }) {
          if (tipos && !tipos.includes(contentType)) return { error: { message: "mime type not supported" } };
          estado.arquivos.set(path, contentType);
          return { error: null };
        },
        async remove(paths) {
          if (falhaAoRemover) return { data: null, error: falhaAoRemover };
          for (const path of paths) estado.arquivos.delete(path);
          return { data: [], error: null };
        },
      }),
    },
  };
  const env = { SUPABASE_URL: "https://projeto.test", SUPABASE_SERVICE_ROLE_KEY: "chave-interna" };
  const context = vm.createContext({
    console: { log: escrever, warn: escrever, error: escrever },
    Request, Response, Headers, URL, TextEncoder, TextDecoder, Uint8Array, atob, crypto: webcrypto,
    Deno: { env: { get: (nome) => env[nome] }, serve: (handler) => { context.handler = handler; } },
    createClient: () => client,
  });
  for (const arquivo of ["_shared/admin-session-auth.ts", "_shared/ratelimit.ts", "_shared/admin-tentativas.ts", "historia-fotos/index.ts"]) {
    const texto = await readFile(new URL(arquivo, base), "utf8");
    vm.runInContext(stripTypeScriptTypes(texto.replace(/^import[\s\S]*?;\n/gm, "").replace(/^export /gm, "")), context, { filename: arquivo });
  }
  return {
    estado,
    async enviar(campos) {
      const resposta = await context.handler(new Request("https://projeto.test/f", {
        method: "POST", headers: { "x-forwarded-for": "203.0.113.7" }, body: JSON.stringify({ action: "upload", ...campos }),
      }));
      return { status: resposta.status, corpo: await resposta.json() };
    },
  };
}

test("foto que o formulário antigo ou o novo manda entra com o bucket de hoje e com o restrito", async () => {
  for (const [bucket, tipos] of Object.entries(BUCKETS)) {
    for (const [webpBase64, extensao, tipo] of [[WEBP, "webp", "image/webp"], [JPEG, "jpg", "image/jpeg"], [PNG, "png", "image/png"]]) {
      const { estado, enviar } = await envio({ tipos });
      assert.deepEqual(await enviar({ webpBase64 }), { status: 200, corpo: { success: true } }, `${tipo}, bucket ${bucket}`);
      const [[path, gravado]] = estado.arquivos;
      assert.match(path, new RegExp(`^pendente/[0-9a-f-]{36}\\.${extensao}$`));
      assert.equal(gravado, tipo);
      assert.equal(estado.fichas[0].storage_path, path);
    }
  }
});

test("assinatura de PNG incompleta é recusada", async () => {
  const { estado, enviar } = await envio();
  assert.equal((await enviar({ webpBase64: foto([0x89, 0x50, 0x4e, 0x47, 0x00, 0x00, 0x00, 0x00]) })).status, 400);
  assert.deepEqual([estado.arquivos.size, estado.vagas.size], [0, 0]);
});

test("ficha que o banco recusou tira a foto do bucket, devolve a vaga e avisa", async () => {
  const { estado, enviar } = await envio({ falhaNaFicha: RECUSA });
  const { status, corpo } = await enviar({ webpBase64: WEBP });
  assert.equal(status, 500);
  assert.match(corpo.error, /[Tt]ente novamente/);
  assert.ok(!JSON.stringify(corpo).includes("detalhe interno"));
  assert.deepEqual([estado.arquivos.size, estado.fichas.length, estado.vagas.size], [0, 0, 0]);
  assert.match(estado.log.join("\n"), /detalhe interno/);
});

test("ficha que gravou mas perdeu a resposta vale: a foto fica e a pessoa é avisada do envio", async () => {
  for (const falhaNaFicha of [QUEDA, RECUSA]) {
    const { estado, enviar } = await envio({ falhaNaFicha, gravou: "antes" });
    assert.deepEqual(await enviar({ webpBase64: WEBP }), { status: 200, corpo: { success: true } });
    assert.deepEqual([estado.arquivos.size, estado.fichas.length, estado.vagas.size], [1, 1, 1]);
    assert.ok(estado.arquivos.has(estado.fichas[0].storage_path));
  }
});

test("sem a recusa do banco a foto fica, porque a ficha ainda pode entrar, e o caminho vai para o log", async () => {
  for (const falhaNaFicha of AMBIGUAS) {
    for (const gravou of ["depois", null]) {
      const { estado, enviar } = await envio({ falhaNaFicha, gravou });
      const { status, corpo } = await enviar({ webpBase64: WEBP });
      const caso = `${falhaNaFicha.status} ${gravou}`;
      assert.equal(status, 500, caso);
      assert.match(corpo.error, /[Tt]ente novamente/);
      assert.deepEqual([estado.arquivos.size, estado.vagas.size], [1, 0], caso);
      const [path] = estado.arquivos.keys();
      for (const ficha of estado.fichas) assert.equal(ficha.storage_path, path, caso);
      assert.ok(estado.log.join("\n").includes(path), caso);
    }
  }
});

test("recusa que não deu para conferir também deixa a foto no bucket e no log", async () => {
  const { estado, enviar } = await envio({ falhaNaFicha: RECUSA, falhaAoConferir: { message: "banco fora" } });
  assert.equal((await enviar({ webpBase64: WEBP })).status, 500);
  assert.deepEqual([estado.arquivos.size, estado.vagas.size], [1, 0]);
  const log = estado.log.join("\n");
  assert.ok(log.includes([...estado.arquivos.keys()][0]) && log.includes("banco fora"), log);
});

test("foto que não sai do bucket fica no log com o caminho, e a pessoa recebe o mesmo aviso", async () => {
  const { estado, enviar } = await envio({ falhaNaFicha: RECUSA, falhaAoRemover: { message: "y" } });
  const { status, corpo } = await enviar({ webpBase64: WEBP });
  assert.equal(status, 500);
  assert.match(corpo.error, /[Tt]ente novamente/);
  assert.ok(estado.log.join("\n").includes([...estado.arquivos.keys()][0]));
});

test("texto que o banco recusaria é limpo antes de virar ficha", async () => {
  const { estado, enviar } = await envio();
  const descricao = `${"a".repeat(499)}😀 fim`;
  assert.equal((await enviar({ webpBase64: WEBP, descricao, originalName: "pra\u0000ça.jpg", autorNome: 7 })).status, 200);
  const [ficha] = estado.fichas;
  assert.ok(ficha.descricao.isWellFormed() && ficha.descricao.length <= 500);
  assert.deepEqual([ficha.original_name, ficha.autor_nome], ["praça.jpg", null]);
});
