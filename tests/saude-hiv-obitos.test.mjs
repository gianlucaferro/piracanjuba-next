import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";
import vm from "node:vm";

// A tabela 2681 do IBGE conta todas as mortes do município. Até 2026-12-20 elas entravam no
// portal como óbitos por HIV (241 em 2022, quando o estado registra de 1 a 3 por ano).
test("sync-saude-hiv não publica o total de mortes do município como óbitos por HIV", async () => {
  const fonte = await readFile(new URL("../supabase/functions/sync-saude-hiv/index.ts", import.meta.url), "utf8");
  const gravadas = [];
  const pedidos = [];
  const tabela = (nome) => {
    const consulta = {
      select: () => consulta, eq: () => consulta, limit: () => consulta, update: () => consulta,
      single: async () => ({ data: { id: "log" }, error: null }),
      insert: (linha) => { if (nome === "saude_indicadores") gravadas.push(linha); return consulta; },
      then: (ok) => Promise.resolve({ data: [], error: null }).then(ok),
    };
    return consulta;
  };
  const contexto = {
    console: { log() {}, error() {} }, Request, Response, URL, Date,
    createClient: () => ({ from: tabela }),
    exigirRotina: () => null, // a credencial da rotina tem teste próprio, funcoes-protegidas.test.ts
    Deno: { env: { get: () => "ficticio" }, serve: (rotina) => { contexto.rotina = rotina; } },
    // Toda fonte responde; a do IBGE traz as mortes do município, e a do SINAN, uma notificação.
    fetch: async (endereco) => {
      pedidos.push(String(endereco));
      if (String(endereco).includes("sidra")) return Response.json([{}, { D3C: "2022", V: "241" }]);
      return Response.json(String(endereco).includes("sinan") ? [{ dt_notificacao: "2024-05-10" }] : []);
    },
  };
  vm.runInNewContext(stripTypeScriptTypes(fonte.replace(/^import[\s\S]*?;\n/gm, "")), contexto);
  const resposta = await contexto.rotina(new Request("https://exemplo.test/", { method: "POST" }));

  assert.equal(resposta.status, 200);
  assert.deepEqual(gravadas.filter((linha) => linha.indicador === "obitos_anual"), []);
  assert.deepEqual(pedidos.filter((endereco) => endereco.includes("sidra")), []);
  assert.ok(gravadas.some((linha) => linha.categoria === "hiv"), "as notificações continuam entrando");
});
