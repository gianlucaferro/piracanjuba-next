/// <reference lib="deno.ns" />
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { exigirRotina } from "./service-role-auth.ts";

const CORS = { "Access-Control-Allow-Origin": "*" };

function comAmbiente<T>(vars: Record<string, string>, run: () => T): T {
  const original = Object.getOwnPropertyDescriptor(Deno, "env")!;
  Object.defineProperty(Deno, "env", { configurable: true, value: { get: (nome: string) => vars[nome] } });
  try {
    return run();
  } finally {
    Object.defineProperty(Deno, "env", original);
  }
}
const status = (headers: Record<string, string>, vars: Record<string, string> = { SUPABASE_SERVICE_ROLE_KEY: "interna", CRON_SECRET: "segredo" }) =>
  comAmbiente(vars, () => exigirRotina(new Request("https://x", { method: "POST", headers }), CORS)?.status ?? "passa");

Deno.test("rotina: cron e chave interna passam", () => {
  assertEquals(status({ "x-cron-secret": "segredo" }), "passa");
  assertEquals(status({ authorization: "Bearer interna" }), "passa");
});

Deno.test("rotina: visitante, chave pública e segredo errado recebem 401", () => {
  assertEquals(status({}), 401);
  assertEquals(status({ authorization: "Bearer chave-anon", apikey: "chave-anon" }), 401);
  assertEquals(status({ "x-cron-secret": "errado" }), 401);
});

Deno.test("rotina: sem segredos configurados, ninguém passa", () => {
  assertEquals(status({ "x-cron-secret": "" }, {}), 401);
  assertEquals(status({ "x-cron-secret": "undefined", authorization: "Bearer undefined" }, {}), 401);
});
