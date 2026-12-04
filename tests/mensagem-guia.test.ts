import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { FICHAS_REBAIXADAS } from "../src/data/empresas-slugs.ts";
import { caminhoCurtoDaPagina, mensagemDoGuia, saudacaoDaEmpresa } from "../src/lib/mensagem-guia.ts";

type Ficha = { slug: string; nome: string; mensagem?: string; telefones: string[] };
const catalogo: Ficha[] = JSON.parse(readFileSync(new URL("../src/data/previas-zap.json", import.meta.url), "utf8"));

test("a mensagem traz a saudação, o endereço da página e o convite para o nome", () => {
  assert.equal(
    mensagemDoGuia("Adelita Cabeleireira", "/zap-pba/adelita-cabeleireira", "Olá, Adelita! Gostaria de saber os horários."),
    "Olá, Adelita! Vim pelo www.piracanjuba.ai/zap-pba/adelita-cabeleireira. Meu nome é ",
  );
  // Ficha rebaixada leva a URL curta da antiga landing, que pode diferir do slug.
  assert.equal(mensagemDoGuia("Kamilla Morranna", "/zap-pba/kamilla-morranna"), "Olá, Kamilla Morranna! Vim pelo www.piracanjuba.ai/kamillamorranna. Meu nome é ");
  // Página contratada e cadastro sem página ficam como vieram.
  assert.equal(caminhoCurtoDaPagina("/box-87-auto-center"), "/box-87-auto-center");
  assert.equal(caminhoCurtoDaPagina("/zap-pba"), "/zap-pba");
});

test("a saudação usa o nome curto da mensagem antiga e cai no nome quando não há um", () => {
  assert.equal(saudacaoDaEmpresa("Bem Baby", "Oi, Jessika! Encontrei a Bem Baby no guia."), "Jessika");
  assert.equal(saudacaoDaEmpresa("2A Sistema de Segurança", "Olá, 2A! Quero saber mais."), "2A");
  assert.equal(saudacaoDaEmpresa("Dr. Arthur Dias Odontologia", "Olá, Dr. Arthur Dias! Gostaria de marcar."), "Dr. Arthur Dias");
  assert.equal(saudacaoDaEmpresa("J.R Radiadores", "Olá, J.R Radiadores! Preciso de um orçamento."), "J.R Radiadores");
  // Ponto de fim de frase antes do "!": a frase não vira saudação.
  assert.equal(saudacaoDaEmpresa("Dra. Sheyla Dib", "Olá, Dra. Sheyla. Quero marcar!"), "Dra. Sheyla Dib");
  assert.equal(saudacaoDaEmpresa("Loja X", "Olá, Loja X. Vocês abrem amanhã!"), "Loja X");
  assert.equal(saudacaoDaEmpresa("Cooperativa X", "Olá! Gostaria de conhecer a cooperativa."), "Cooperativa X");
  assert.equal(saudacaoDaEmpresa("Loja Y", "Olá, gostaria de saber o preço!"), "Loja Y");
  assert.equal(saudacaoDaEmpresa("  Loja Z ", undefined), "Loja Z");
});

test("toda ficha com telefone abre o WhatsApp com o endereço da própria página", () => {
  const curtas = new Map(FICHAS_REBAIXADAS.map(({ slug, curta }) => [slug, curta]));
  for (const ficha of catalogo.filter(({ telefones }) => telefones.length > 0)) {
    const mensagem = mensagemDoGuia(ficha.nome, "/zap-pba/" + ficha.slug, ficha.mensagem);
    const endereco = curtas.has(ficha.slug) ? "/" + curtas.get(ficha.slug) : "/zap-pba/" + ficha.slug;
    assert.ok(mensagem.includes(`Vim pelo www.piracanjuba.ai${endereco}. Meu nome é `), ficha.slug);
    const saudacao = saudacaoDaEmpresa(ficha.nome, ficha.mensagem);
    assert.ok(saudacao.length > 0 && saudacao.length <= ficha.nome.length + 20, ficha.slug);
    // Todo ponto da saudação é de título ("Dr.", "Dra.") ou de sigla: frase inteira quebraria a mensagem.
    assert.doesNotMatch(saudacao.replace(/^Dra?\. /, ""), /\.(?!\p{Lu})/u, ficha.slug);
  }
});
