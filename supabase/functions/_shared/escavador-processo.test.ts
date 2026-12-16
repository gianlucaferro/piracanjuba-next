/// <reference lib="deno.ns" />

import {
  classificarCategoria,
  classificarPapel,
  colunasDoProcesso,
  desdobramentosDeFamilia,
  detectarSentenca,
  type FonteEscavador,
  type ProcessoEscavador,
  ocultarParticulares,
  resumirAndamento,
  seriaVisivel,
  situacao,
  statusPredito,
  vinculoForte,
} from "./escavador-processo.ts";

function igual(real: unknown, esperado: unknown, caso = "") {
  const a = JSON.stringify(real);
  const b = JSON.stringify(esperado);
  if (a !== b) throw new Error(`${caso}: esperado ${b}, veio ${a}`);
}

const TJ = "5000000-00.2025.8.09.0123";
const TRE = "0600000-00.2024.6.09.0025";
const papel = (polo: string, tipo: string, original = tipo) => ({ polo, tipo_normalizado: tipo, tipo: original });
const fonte = (extra: Partial<FonteEscavador>): FonteEscavador => ({ tipo: "TRIBUNAL", grau: 1, ...extra });
const proc = (numero_cnj: string, fontes: FonteEscavador[], extra: Partial<ProcessoEscavador> = {}): ProcessoEscavador =>
  ({ numero_cnj, fontes, match_documento_por: "DOCUMENTO_TRIBUNAL", ...extra });
const CAMINHO = "PROCESSO CÍVEL E DO TRABALHO -> Processo de Execução -> Execução Fiscal";

Deno.test("vítima com polo ativo não vira autor nem aparece", () => {
  const p = proc(TJ, [fonte({ capa: { area: "CRIMINAL", classe: "Termo Circunstanciado" }, tipos_envolvido_pesquisado: [papel("ATIVO", "Vítima")] })]);
  igual(classificarPapel(p).polo, "vitima");
  igual(seriaVisivel(colunasDoProcesso(p)), false);
});

Deno.test("pessoa no polo ativo de termo circunstanciado é o ofendido", () => {
  const com = (classe: string) => classificarPapel(proc(TJ, [fonte({ capa: { area: "Criminal", classe }, tipos_envolvido_pesquisado: [papel("ATIVO", "Autor", "Polo Ativo")] })])).polo;
  igual(com("278 - PROCESSO CRIMINAL -> Procedimentos Investigatórios -> Termo Circunstanciado"), "vitima");
  igual(com("Crimes de Calúnia, Injúria e Difamação de Competência do Juiz Singular"), "autor");
});

Deno.test("registro mais recente do primeiro grau arquivado encerra o processo", () => {
  const f = (data: string, status: string, arquivado: boolean | null, grau = 1) =>
    fonte({ grau, arquivado, status_predito: status, data_ultima_movimentacao: data });
  igual(statusPredito(proc(TJ, [f("2020-07-28", "INATIVO", true), f("2020-07-08", "ATIVO", null)])), "INATIVO");
  igual(statusPredito(proc(TJ, [f("2025-12-19", "INATIVO", true), f("2026-10-29", "ATIVO", null)])), "ATIVO");
  igual(statusPredito(proc(TJ, [f("2026-02-23", "ATIVO", null), f("2026-09-15", "INATIVO", true, 2)])), "ATIVO");
  igual(statusPredito(proc(TJ, [f("2026-09-15", "INATIVO", null), f("2025-02-23", "ATIVO", null)])), "INATIVO");
});

Deno.test("encerrado exige arquivamento ou andamento final; a estimativa do Escavador não basta", () => {
  const inativo = (arquivado: boolean | null) =>
    proc(TJ, [fonte({ arquivado, status_predito: "INATIVO", data_ultima_movimentacao: "2026-11-06" })]);
  const mov = (nome: string, hierarquia = nome, conteudo = nome) => ({ data: "2026-11-06", conteudo, classificacao_predita: { nome, hierarquia } });
  igual(situacao(inativo(true)), "encerrado");
  igual(situacao(inativo(null)), null);
  igual(situacao(inativo(null), [mov("Petição (Outras)")]), null);
  igual(situacao(inativo(null), [mov("Certidão (Outras)"), mov("Definitivo", "Serventuário > Arquivamento > Definitivo")]), "encerrado");
  igual(situacao(inativo(null), [{ conteudo: "Transitado em Julgado em 10/09/2024" }]), "encerrado");
  igual(situacao(inativo(null), [mov("Desarquivamento"), mov("Definitivo", "Serventuário > Arquivamento > Definitivo")]), null);
  igual(situacao(inativo(null), [mov("Provisório", "Serventuário > Arquivamento > Provisório")]), null);
  igual(situacao(inativo(null), [mov("Distribuição"), mov("Certidão de Arquivamento", "Serventuário > Arquivamento")]), null, "recomeçou em outra vara");
  igual(situacao(inativo(null), [mov("Redistribuição"), mov("Definitivo", "Serventuário > Arquivamento > Definitivo")]), "encerrado");
  igual(situacao(inativo(true), [mov("Provisório", "Serventuário > Arquivamento > Provisório")]), null, "arquivo provisório");
  const ativo = proc(TJ, [fonte({ status_predito: "ATIVO", data_ultima_movimentacao: "2026-05-05" })]);
  const hoje = new Date("2026-12-16T12:00:00Z");
  igual(situacao(ativo, [mov("Petição (Outras)")], hoje), "ativo");
  igual(situacao({ ...ativo, data_ultima_movimentacao: "2024-12-17" }, [], hoje), "ativo");
  igual(situacao({ ...ativo, data_ultima_movimentacao: "2023-09-27" }, [], hoje), null, "parado há mais de dois anos");
  igual(situacao(ativo, [{ conteudo: "SENTENÇA ... HOMOLOGO a desistência e JULGO EXTINTO O PROCESSO, sem resolução de mérito" }]), null);
  igual(situacao(inativo(null), [{ conteudo: "ARQUIVOS DIGITAIS INDISPONÍVEIS" }, { conteudo: "Intime-se, sob pena de arquivamento" }]), null);
});

Deno.test("interessado com polo ativo ou passivo não é parte", () => {
  for (const polo of ["ATIVO", "PASSIVO"]) {
    igual(classificarPapel(proc(TJ, [fonte({ tipos_envolvido_pesquisado: [papel(polo, "Interessado")] })])).polo, "interessado", polo);
  }
});

Deno.test("resumo não recebe nome de particulares, só o da pessoa pública e o de empresas", () => {
  const p = proc(TJ, [fonte({ envolvidos: [
    { nome: "Maria Souza", tipo_pessoa: "FISICA" }, { nome: "Maria Souza Lima", tipo_pessoa: "FISICA" },
    { nome: "José Prefeito", tipo_pessoa: "FISICA" }, { nome: "Banco do Brasil", tipo_pessoa: "JURIDICA" },
  ] })]);
  igual(ocultarParticulares("penhora do salário de José Prefeito (CPF nº 111.222.333-44)", p, "José Prefeito"), "penhora do salário de José Prefeito (CPF nº [CPF])");
  igual(ocultarParticulares("MARIA SOUZA LIMA e Maria Souza x José Prefeito e Banco do Brasil", p, "José Prefeito"),
    "[pessoa física] e [pessoa física] x José Prefeito e Banco do Brasil");
});

Deno.test("réu que recorre continua réu", () => {
  const p = proc(TRE, [
    fonte({ grau: 2, capa: { classe: "Recurso Eleitoral" }, tipos_envolvido_pesquisado: [papel("ATIVO", "Recorrente")] }),
    fonte({ grau: 1, capa: { classe: "REPRESENTAÇÃO" }, tipos_envolvido_pesquisado: [papel("DESCONHECIDO", "Representado", "Representada")] }),
  ]);
  igual(classificarPapel(p), { polo: "reu", papel_advogado: false });
});

Deno.test("representado fora de representação não vira réu", () => {
  const p = proc(TJ, [fonte({ capa: { classe: "Procedimento Comum Cível" }, tipos_envolvido_pesquisado: [papel("DESCONHECIDO", "Representado")] })]);
  igual(classificarPapel(p).polo, "interessado");
});

Deno.test("interessado no tribunal prevalece sobre o diário oficial", () => {
  const p = proc(TRE, [
    fonte({ tipo: "DIARIO_OFICIAL", tipos_envolvido_pesquisado: [papel("ATIVO", "Requerente")] }),
    fonte({ tipos_envolvido_pesquisado: [papel("NENHUM", "Interessado")] }),
  ]);
  igual(classificarPapel(p).polo, "interessado");
});

Deno.test("papel não informado no tribunal é completado pelo diário", () => {
  const p = proc(TRE, [
    fonte({ tipos_envolvido_pesquisado: [papel("DESCONHECIDO", "Outro", "Não informado")] }),
    fonte({ tipo: "DIARIO_OFICIAL", tipos_envolvido_pesquisado: [papel("ATIVO", "Requerente")] }),
  ]);
  igual(classificarPapel(p).polo, "autor");
});

Deno.test("só advogado fica de fora; advogado que também é réu aparece como réu", () => {
  const advogado = papel("ADVOGADO", "Advogado");
  igual(classificarPapel(proc(TJ, [fonte({ tipos_envolvido_pesquisado: [advogado] })])).papel_advogado, true);
  igual(classificarPapel(proc(TJ, [fonte({ tipos_envolvido_pesquisado: [advogado, papel("PASSIVO", "Réu")] })])), { polo: "reu", papel_advogado: false });
});

Deno.test("sem papel conhecido, ou nos dois polos, não aparece", () => {
  igual(classificarPapel(proc(TJ, [fonte({})])), { polo: "interessado", papel_advogado: false });
  igual(classificarPapel(proc(TJ, [fonte({ tipos_envolvido_pesquisado: [papel("ATIVO", "Autor"), papel("PASSIVO", "Réu")] })])).polo, "interessado");
});

Deno.test("ramo vem da Justiça do CNJ e não do nome genérico da classe", () => {
  igual(classificarCategoria(proc(TJ, [fonte({ capa: { area: "Cível", classe: CAMINHO } })])), "tributario");
  igual(classificarCategoria(proc(TJ, [fonte({ capa: { area: "Cível", classe: CAMINHO.replace("Execução Fiscal", "Monitória") } })])), "civel");
  igual(classificarCategoria(proc("0000000-00.2025.5.18.0111", [fonte({ capa: { classe: "Carta Precatória Cível" } })])), "trabalhista");
  igual(classificarCategoria(proc(TRE, [fonte({ capa: { classe: "PRESTAÇÃO DE CONTAS ELEITORAIS" } })])), "eleitoral");
  igual(classificarCategoria(proc(TJ, [fonte({ capa: { area: "Cível", classe: "Ação Civil de Improbidade Administrativa" } })])), "administrativo");
  igual(classificarCategoria(proc(TJ, [fonte({ capa: { classe: "Carta Precatória Criminal" } })])), "criminal");
});

Deno.test("família e violência doméstica ficam ocultas em qualquer fonte", () => {
  for (const capa of [
    { classe: "Divórcio Litigioso" },
    { area: "Criminal", classe: "Medidas Protetivas de Urgência (Lei Maria da Penha)" },
    { classe: "Procedimento Comum Cível", assunto_principal_normalizado: { path_completo: "DIREITO CIVIL > Família > Dissolução" } },
  ]) igual(classificarCategoria(proc(TJ, [fonte({}), fonte({ capa })])), "familia", JSON.stringify(capa));
});

Deno.test("desdobramento de ação de família sai junto, sem levar outros processos", () => {
  const reu = [papel("PASSIVO", "Réu")];
  const numero = (n: number) => `000000${n}-00.2014.8.13.0702`;
  const lista = [
    proc(numero(1), [fonte({ capa: { assunto: "Família | Dissolução" }, tipos_envolvido_pesquisado: reu })], { titulo_polo_ativo: "Maria das Dores Lima Souza", titulo_polo_passivo: "José Souza" }),
    proc(numero(2), [fonte({ capa: { classe: "Impugnação ao Valor da Causa" }, tipos_envolvido_pesquisado: reu })], { titulo_polo_ativo: "José Souza", titulo_polo_passivo: "Maria das Dores Lima" }),
    proc(numero(3), [fonte({ capa: { classe: "Monitória" }, tipos_envolvido_pesquisado: reu })], { titulo_polo_ativo: "Banco do Brasil S.A", titulo_polo_passivo: "José Souza" }),
  ];
  igual([...desdobramentosDeFamilia(lista, "José Souza")], [numero(2)]);
  // Outra grafia do próprio nome na ação de família não pode arrastar os demais processos da pessoa.
  const grafia = [
    proc(numero(4), [fonte({ capa: { assunto: "Família" } })], { titulo_polo_ativo: "José Souza Silva", titulo_polo_passivo: "Maria das Dores Lima" }),
    proc(numero(5), [fonte({ capa: { classe: "Monitória" } })], { titulo_polo_ativo: "Banco do Brasil S.A", titulo_polo_passivo: "José Souza Silva" }),
  ];
  igual([...desdobramentosDeFamilia(grafia, "José Souza")], []);
});

Deno.test("sigilo em qualquer fonte oculta o processo", () => {
  const base = { capa: { area: "Cível", classe: "1 - PROCESSO CÍVEL E DO TRABALHO -> Monitória" }, tipos_envolvido_pesquisado: [papel("PASSIVO", "Réu")] };
  const aberto = colunasDoProcesso(proc(TJ, [fonte({ ...base, status_predito: "INATIVO" })]));
  igual([aberto.status, aberto.status_predito, aberto.classe, seriaVisivel(aberto)], [null, "INATIVO", "Monitória", true]);
  igual(seriaVisivel(colunasDoProcesso(proc(TJ, [fonte(base), fonte({ segredo_justica: true })]))), false);
});

Deno.test("vínculo só por estado ou por advogado em comum é fraco", () => {
  const com = (m: string | null) => vinculoForte(proc(TJ, [fonte({ match_documento_por: m })], { match_documento_por: m }));
  igual(["DOCUMENTO_TRIBUNAL", "NOME_EXATO_UNICO", "NOME_EXATO_MUNICIPIO"].map(com), [true, true, true]);
  igual(["NOME_EXATO_ESTADO", "MESMO_ADVOGADO_OUTRO_PROCESSO", null].map(com), [false, false, false]);
});

Deno.test("cumprimento de sentença e conclusos para sentença não contam como sentença", () => {
  const mov = (conteudo: string, hierarquia = "") => ({ data: "2025-03-04", conteudo, classificacao_predita: hierarquia ? { hierarquia, nome: hierarquia } : null });
  igual(detectarSentenca([mov("Conclusos para sentença"), mov("Iniciado o cumprimento de sentença"), mov("x", "Cumprimento de Sentença")]).tem, false);
  igual(detectarSentenca([mov("Juntada"), mov("x", "Sentença")]), { tem: true, resumo: "04/03/2025: Sentença" });
  igual(detectarSentenca([mov("Julgado improcedente o pedido")]).tem, true);
});

Deno.test("andamento longo mantém o começo e a conclusão", () => {
  igual(resumirAndamento("  curto  demais ", 50), "curto demais");
  const longo = resumirAndamento(`DECISÃO ${"relatório ".repeat(500)}DESIGNO AUDIÊNCIA para 10 de março`, 300);
  igual([longo.startsWith("DECISÃO"), longo.endsWith("DESIGNO AUDIÊNCIA para 10 de março"), longo.length < 320], [true, true, true]);
});
