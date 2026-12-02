/// <reference lib="deno.ns" />

import { rotuloArtigoLeiOrganica } from "./lei-organica.ts";

Deno.test("o chatbot cita a numeração da lei e das Disposições Transitórias", () => {
  const casos: [number | null, string][] = [
    [17, "17"], [1701, "17-A"], [1702, "17-B"], [20102, "201-B"],
    [9001, "1 (Disposições Transitórias)"], [9016, "16 (Disposições Transitórias)"], [null, "s/n"],
  ];
  for (const [numero, esperado] of casos) {
    const rotulo = rotuloArtigoLeiOrganica(numero);
    if (rotulo !== esperado) throw new Error(`Para ${numero}, esperado "${esperado}", recebido "${rotulo}"`);
  }
});
