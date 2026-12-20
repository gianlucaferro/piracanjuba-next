/// <reference lib="deno.ns" />
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { origemDeRetorno } from "./doacao.ts";

Deno.test("doação: volta só para o próprio site", () => {
  assertEquals(origemDeRetorno("https://piracanjuba.ai"), "https://piracanjuba.ai");
  assertEquals(origemDeRetorno("https://www.piracanjuba.ai"), "https://www.piracanjuba.ai");
});

Deno.test("doação: origem desconhecida, forjada ou ausente usa o endereço oficial", () => {
  for (const origem of [null, "", "null", "https://piracanjuba.ai.exemplo.com", "http://piracanjuba.ai", "https://exemplo.com", "https://piracanjuba.ai/", "javascript:alert(1)"]) {
    assertEquals(origemDeRetorno(origem), "https://piracanjuba.ai", String(origem));
  }
});
