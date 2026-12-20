/// <reference lib="deno.ns" />
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { limiteColeta } from "./firecrawl.ts";

Deno.test("firecrawl: quantidade pedida fica entre 1 e 10", () => {
  assertEquals(["1", "5", "10", "11", "1000", "0", "-3", "abc", null, "2.9"].map((v) => limiteColeta(v, 5)), [1, 5, 10, 10, 10, 5, 5, 5, 5, 2]);
});
