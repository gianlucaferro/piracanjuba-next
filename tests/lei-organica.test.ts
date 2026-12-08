import assert from "node:assert/strict";
import test from "node:test";
import {
  artigoCorrespondeABusca,
  artigosCitadosNaPergunta,
  LIMITE_TEXTO_ARTIGO_CHATBOT,
  linhasDosArtigosCitados,
  rotuloArtigoLeiOrganica,
} from "../supabase/functions/_shared/lei-organica.ts";

test("o selo distingue os artigos comuns, os com letra e os das Disposições Transitórias", () => {
  assert.equal(rotuloArtigoLeiOrganica(17), "17");
  assert.equal(rotuloArtigoLeiOrganica(1701), "17-A");
  assert.equal(rotuloArtigoLeiOrganica(1702), "17-B");
  assert.equal(rotuloArtigoLeiOrganica(20101), "201-A");
  assert.equal(rotuloArtigoLeiOrganica(20102), "201-B");
  assert.equal(rotuloArtigoLeiOrganica(21801), "218-A");
  assert.equal(rotuloArtigoLeiOrganica(9001), "1 (Disposições Transitórias)");
  assert.equal(rotuloArtigoLeiOrganica(9016), "16 (Disposições Transitórias)");
  assert.equal(rotuloArtigoLeiOrganica(null), "s/n");
});

test("a busca aceita as duas grafias do artigo com letra e os campos textuais", () => {
  const artigo = { artigo_numero: 1701, artigo_texto: "Reunião", titulo: "Organização", capitulo: "Poder", secao: null };
  for (const termo of ["art. 17-a", "artigo 17-A", "17-A", "reunião", "organização", "poder", ""]) {
    assert.ok(artigoCorrespondeABusca(artigo, termo), termo);
  }
  assert.equal(artigoCorrespondeABusca(artigo, "artigo 17-B"), false);
  assert.equal(artigoCorrespondeABusca(artigo, "art. 1701"), false);
});

test("o chatbot reconhece o artigo citado na pergunta, na numeração do banco", () => {
  const casos: [string, number[]][] = [
    ["O que diz o art. 17-A da Lei Orgânica?", [1701]],
    ["artigo 17-a da lei orgânica", [1701]],
    ["Art. 17A", [1701]],
    ["art. 17 - A", [1701]],
    ["art. 201-A", [20101]],
    ["arts. 1º e 2º da Lei Orgânica", [1, 2]],
    ["artigos 17-A, 17-B e 18", [1701, 1702, 18]],
    ["art. 17 e 18", [17, 18]],
    ["o art. 17-A e o art. 18", [1701, 18]],
    ["o que diz o art 5o", [5]],
    ["Art. 1º, § 2º", [1]],
    ["art. 35, inciso II", [35]],
    ["art. 3 das Disposições Transitórias", [9003]],
    ["art. 3º do ADCT", [9003]],
    ["art. 17 e art. 2 das disposições transitórias", [17, 9002]],
    ["arts. 1, 2, 3, 4, 5 e 6", [1, 2, 3, 4]],
    ["art. 17-A e artigo 17-a", [1701]],
    ["Compare o art. 35, 2º parágrafo, com os arts. 36, 37 e 38 da Lei Orgânica", [35, 36, 37, 38]],
    ["art. 35, 2o paragrafo", [35]],
    ["art. 35 inciso II da Lei Orgânica", [35]],
    ["art. 35 parágrafo único", [35]],
    ["art. 35, 2º parágrafo, e art. 36 inciso I", [35, 36]],
    ["arts. 35 e 36 inciso II da Lei Orgânica", [35, 36]],
    ["arts. 35 e 36 parágrafo único", [35, 36]],
    ["Compare o art. 35, 2 parágrafo, com os arts. 36, 37 e 38", [35, 36, 37, 38]],
    ["arts. 35 e 36 parágrafo 2", [35, 36]],
    ["arts. 35 e 36 parágrafo segundo", [35, 36]],
    ["art. 5 da Lei Orgânica e art. 3 das Disposições Transitórias", [5, 9003]],
    ["art. 3 das Disposições Transitórias e art. 5 da lei", [9003, 5]],
    ["arts. 1 e 2 do ADCT", [9001, 9002]],
    ["Nas Disposições Transitórias, o que dizem o art. 1 e o art. 2?", [9001, 9002]],
  ];
  for (const [pergunta, esperado] of casos) assert.deepEqual(artigosCitadosNaPergunta(pergunta), esperado, pergunta);
});

test("o chatbot não inventa artigo onde não há citação", () => {
  for (const pergunta of ["partido e arte na lei orgânica", "lei orgânica de 2026", "art. 2026", "art. 5-A", "o que a lei orgânica diz da Câmara?", "art. 0"]) {
    assert.deepEqual(artigosCitadosNaPergunta(pergunta), [], pergunta);
  }
});

test("o contexto traz o texto dos artigos citados e avisa o que não existe", () => {
  const artigos = [
    { artigo_numero: 18, titulo: null, artigo_texto: "Art. 18. Cabe à Câmara." },
    { artigo_numero: 1701, titulo: "TÍTULO II", artigo_texto: "Art. 17-A. A Câmara reunir-se-á.\n\n   I -  primeiro;\n  II - segundo." },
  ];
  assert.deepEqual(linhasDosArtigosCitados([1701, 250, 18], artigos), [
    "- Art. 17-A (TÍTULO II):\nArt. 17-A. A Câmara reunir-se-á.\nI - primeiro;\nII - segundo.",
    "- Art. 250: não consta do texto da Lei Orgânica no portal.",
    "- Art. 18:\nArt. 18. Cabe à Câmara.",
  ]);
});

test("o artigo longo é cortado com aviso e link para a íntegra", () => {
  const texto = "x".repeat(LIMITE_TEXTO_ARTIGO_CHATBOT + 500);
  const [linha] = linhasDosArtigosCitados([98], [{ artigo_numero: 98, titulo: null, artigo_texto: texto }]);
  assert.ok(linha.endsWith("[texto cortado; íntegra em https://piracanjuba.ai/prefeitura/lei-organica]"));
  assert.ok(linha.length < LIMITE_TEXTO_ARTIGO_CHATBOT + 150);
});
