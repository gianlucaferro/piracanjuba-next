/// <reference lib="deno.ns" />

import { artigosCitadosNaPergunta, linhasDosArtigosCitados, rotuloArtigoLeiOrganica } from "./lei-organica.ts";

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

Deno.test("o chatbot acha o artigo citado na pergunta e manda o texto dele", () => {
  const citados = artigosCitadosNaPergunta("O que diz o art. 17-A da Lei Orgânica?");
  if (JSON.stringify(citados) !== "[1701]") throw new Error(`Esperado [1701], recebido ${JSON.stringify(citados)}`);
  const [linha] = linhasDosArtigosCitados(citados, [{ artigo_numero: 1701, titulo: null, artigo_texto: "Art. 17-A. A Câmara reunir-se-á." }]);
  if (linha !== "- Art. 17-A:\nArt. 17-A. A Câmara reunir-se-á.") throw new Error(`Linha inesperada: ${linha}`);
});
