// Classificação dos processos devolvidos por GET /api/v2/envolvido/processos (Escavador v2).
// Módulo puro, sem rede nem banco, para o coletor e os testes usarem a mesma regra.

export type PapelPesquisado = { polo?: string | null; tipo?: string | null; tipo_normalizado?: string | null };

export type FonteEscavador = {
  sigla?: string | null;
  tipo?: string | null;
  grau?: number | null;
  arquivado?: boolean | null;
  data_ultima_movimentacao?: string | null;
  segredo_justica?: boolean | null;
  status_predito?: string | null;
  match_documento_por?: string | null;
  tipos_envolvido_pesquisado?: PapelPesquisado[] | null;
  envolvidos?: Envolvido[] | null;
  capa?: {
    classe?: string | null;
    assunto?: string | null;
    area?: string | null;
    classe_normalizada?: { nome?: string | null; path_completo?: string | null } | null;
    assunto_principal_normalizado?: { nome?: string | null; path_completo?: string | null } | null;
    assuntos_normalizados?: Array<{ nome?: string | null; path_completo?: string | null }> | null;
    valor_causa?: { valor?: number | string | null } | null;
  } | null;
};

export type ProcessoEscavador = {
  numero_cnj: string;
  titulo_polo_ativo?: string | null;
  titulo_polo_passivo?: string | null;
  data_inicio?: string | null;
  data_ultima_movimentacao?: string | null;
  estado_origem?: { sigla?: string | null } | null;
  unidade_origem?: { cidade?: string | null; tribunal_sigla?: string | null } | null;
  match_documento_por?: string | null;
  fontes?: FonteEscavador[] | null;
};

type Envolvido = { nome?: string | null; tipo_pessoa?: string | null };

export type Polo = "autor" | "reu" | "interessado" | "terceiro" | "vitima" | "testemunha";
export type TipoCategoria =
  | "civel" | "criminal" | "trabalhista" | "eleitoral" | "tributario" | "administrativo" | "familia" | "outro";

const simples = (s: string | null | undefined) =>
  (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/** Fontes de tribunal antes dos diários, e o primeiro grau antes dos recursos. */
function ordenarFontes(proc: ProcessoEscavador): FonteEscavador[] {
  const peso = (f: FonteEscavador) => (simples(f.tipo) === "tribunal" ? 0 : 100) + (f.grau ?? 50);
  return [...(proc.fontes ?? [])].sort((a, b) => peso(a) - peso(b));
}

/** "436 - PROCESSO CÍVEL E DO TRABALHO -> ... -> Monitória" vira "Monitória". */
export function ultimoNivel(texto: string | null | undefined): string | null {
  const t = (texto ?? "").split(/\s*->\s*/).pop()?.replace(/^\d+\s*-\s*/, "").trim();
  return t || null;
}

/** "(4980) Nota Promissória | (7717) Títulos de Crédito" vira "Nota Promissória". */
function primeiroAssunto(texto: string | null | undefined): string | null {
  const t = ultimoNivel((texto ?? "").split("|")[0])?.replace(/^\(\d+\)\s*/, "").trim();
  return t || null;
}

const FAMILIA =
  /\bfamilia\b|divorcio|separacao (judicial|consensual|litigiosa|de corpos)|alimentos|\bguarda\b|uniao estavel|paternidade|maternidade|regulamentacao de visitas|alienacao parental|adocao|interdicao|curatela|tutela e curatela|inventario|arrolamento|sucessoes|infancia|crianca e (do )?adolescente|registro civil|registro de (obito|nascimento|casamento)|violencia domestica|maria da penha|medidas? protetivas?/;

/**
 * Ramo do processo. O quarto campo do CNJ (J) define a Justiça; o texto da classe não serve para
 * isso, porque a tabela do CNJ põe ações cíveis e execuções fiscais sob "PROCESSO CÍVEL E DO TRABALHO".
 */
export function classificarCategoria(proc: ProcessoEscavador): TipoCategoria {
  const fontes = proc.fontes ?? [];
  const classes = fontes.map((f) => simples(`${f.capa?.classe ?? ""} ${f.capa?.classe_normalizada?.path_completo ?? ""}`)).join(" | ");
  const assuntos = fontes.map((f) => simples([
    f.capa?.assunto,
    f.capa?.assunto_principal_normalizado?.path_completo,
    ...(f.capa?.assuntos_normalizados ?? []).map((a) => a.path_completo ?? a.nome),
  ].filter(Boolean).join(" "))).join(" | ");
  const areas = fontes.map((f) => simples(f.capa?.area)).filter(Boolean);

  // Vem primeiro: ação de família, registro civil ou violência doméstica nunca é exibida, seja qual for o ramo.
  if (FAMILIA.test(classes) || FAMILIA.test(assuntos)) return "familia";

  const justica = proc.numero_cnj.match(/^\d{7}-\d{2}\.\d{4}\.(\d)\./)?.[1];
  if (justica === "6") return "eleitoral";
  if (justica === "5") return "trabalhista";

  const criminal = /processo criminal|acao penal|inquerito policial|termo circunstanciado|carta precatoria criminal|habeas corpus criminal|execucao da pena|liberdade provisoria|prisao em flagrante|crimes? de|peticao criminal/;
  if (areas.some((a) => a.includes("criminal") || a.includes("penal")) || criminal.test(classes)) return "criminal";
  if (/execucao fiscal|tributari/.test(classes) || areas.includes("fiscal") || /direito tributario/.test(assuntos)) return "tributario";
  if (/improbidade|acao popular/.test(classes) || /improbidade/.test(assuntos)) return "administrativo";
  if (areas.some((a) => a.includes("administra"))) return "administrativo";
  if (areas.some((a) => a.includes("civel")) || /processo civel|civel|monitoria|titulo extrajudicial|mandado de seguranca|usucapiao|posse/.test(classes)) return "civel";
  return "outro";
}

const ORIGEM_PASSIVA =
  /^(reu|requerido|executado|reclamado|investigado|indiciado|denunciado|acusado|querelado|impetrado|embargado|noticiado|impugnado|excepto|promovido|litisconsorte passivo)/;
const ORIGEM_ATIVA =
  /^(autor|requerente|exequente|reclamante|querelante|impetrante|paciente|embargante|noticiante|impugnante|excipiente|promovente|litisconsorte ativo)/;

/**
 * Papel da pessoa pesquisada, pelo campo oficial tipos_envolvido_pesquisado.
 * - Vítima vem com polo ATIVO no Escavador, por isso o tipo é lido antes do polo.
 * - O papel de origem (réu, autor, representado) vale mais que o de recurso: quem perde e recorre
 *   vira "Recorrente", polo ATIVO, mas continua sendo a parte processada.
 * - O registro do tribunal vale mais que o do diário oficial, salvo quando o tribunal não informa o papel.
 * - Na dúvida, "interessado", que não é exibido.
 */
export function classificarPapel(proc: ProcessoEscavador): { polo: Polo; papel_advogado: boolean } {
  const fontes = ordenarFontes(proc);
  const ehAdvogado = (t: PapelPesquisado) => simples(t.polo) === "advogado" || simples(t.tipo_normalizado) === "advogado";
  const tipoDe = (t: PapelPesquisado) => simples(t.tipo_normalizado ?? t.tipo);
  const papeis = (f: FonteEscavador) => (f.tipos_envolvido_pesquisado ?? []).filter((t) => !ehAdvogado(t));
  const todos = fontes.flatMap((f) => f.tipos_envolvido_pesquisado ?? []);
  const partes = fontes.flatMap(papeis);
  const resposta = (polo: Polo) => ({ polo, papel_advogado: false });

  if (partes.length === 0) return { polo: "interessado", papel_advogado: todos.length > 0 };
  if (partes.some((t) => /vitima|ofendid/.test(tipoDe(t)))) return resposta("vitima");
  if (partes.some((t) => /testemunha/.test(tipoDe(t)))) return resposta("testemunha");

  const comPessoa = fontes.filter((f) => papeis(f).length > 0);
  const informado = (t: PapelPesquisado) => simples(t.tipo) !== "nao informado";
  const doTribunal = comPessoa.filter((f) => simples(f.tipo) === "tribunal" && papeis(f).some(informado));
  const validas = doTribunal.length > 0 ? doTribunal : comPessoa;

  for (const f of validas) {
    // "Representado" só é a parte processada nas representações; fora delas, é quem tem representante legal.
    const representacao = /representacao/.test(simples(f.capa?.classe));
    const passivo = papeis(f).some((t) => ORIGEM_PASSIVA.test(tipoDe(t)) || (representacao && tipoDe(t) === "representado"));
    const ativo = papeis(f).some((t) => ORIGEM_ATIVA.test(tipoDe(t)) && simples(t.polo) === "ativo");
    if (ativo && passivo) return resposta("interessado");
    if (passivo) return resposta("reu");
    if (ativo) {
      // Nesses procedimentos quem acusa é o Ministério Público; a pessoa no polo ativo é o ofendido.
      const ofendido = /termo circunstanciado|inquerito policial|prisao em flagrante/.test(simples(f.capa?.classe));
      return resposta(ofendido ? "vitima" : "autor");
    }
  }

  // "Interessado" pode vir com polo ativo ou passivo, e nem por isso é parte.
  if (validas.flatMap(papeis).some((t) => tipoDe(t) === "interessado")) return resposta("interessado");

  const polos = new Set(validas.flatMap(papeis).map((t) => simples(t.polo)));
  if (polos.size === 1 && polos.has("passivo")) return resposta("reu");
  if (polos.size === 1 && polos.has("ativo")) return resposta("autor");
  return resposta(polos.has("terceiro") ? "terceiro" : "interessado");
}

/** O sigilo vem por fonte; basta uma fonte em segredo para o processo não aparecer. */
export const emSegredo = (proc: ProcessoEscavador) => (proc.fontes ?? []).some((f) => f.segredo_justica === true);

/** Registros do tribunal no primeiro grau, do mais recente para o mais antigo. */
const primeiroGrau = (proc: ProcessoEscavador) =>
  (proc.fontes ?? [])
    .filter((f) => simples(f.tipo) === "tribunal" && f.grau === 1 && f.data_ultima_movimentacao)
    .sort((a, b) => b.data_ultima_movimentacao!.localeCompare(a.data_ultima_movimentacao!));

/**
 * Um processo pode ter dois registros no primeiro grau (troca de sistema ou de vara). Vale o mais
 * recente: se ele está arquivado ou inativo, o registro antigo ainda "ativo" não conta.
 */
export function statusPredito(proc: ProcessoEscavador): "ATIVO" | "INATIVO" | null {
  const recentes = primeiroGrau(proc);
  if (recentes[0]?.arquivado === true) return "INATIVO";
  const s = (recentes[0]?.status_predito ? [recentes[0]] : proc.fontes ?? []).map((f) => (f.status_predito ?? "").toUpperCase());
  return s.includes("ATIVO") ? "ATIVO" : s.includes("INATIVO") ? "INATIVO" : null;
}

/**
 * O que os últimos andamentos dizem, do mais recente para o mais antigo: "fim" para arquivamento,
 * baixa ou trânsito em julgado; "aberto" para desarquivamento ou arquivo provisório; null se nada dizem.
 */
function desfecho(movimentacoes: MovimentacaoEscavador[]): "fim" | "aberto" | null {
  for (const m of movimentacoes.slice(0, 8)) {
    const classe = simples(`${m.classificacao_predita?.hierarquia ?? ""} ${m.classificacao_predita?.nome ?? ""}`);
    const texto = simples(m.conteudo);
    if (/desarquiva|reativa|provisori/.test(classe) || /^(processo |autos )?(desarquivad|reativad|arquivad[oa]s? provisori)/.test(texto)) return "aberto";
    // Nova distribuição depois do arquivo: o caso recomeçou em outra vara. "Redistribuição" é só troca interna.
    if (simples(m.classificacao_predita?.nome) === "distribuicao") return "aberto";
    if (/arquivamento|baixa definitiva|transito em julgado/.test(classe)) return "fim";
    if (/^(processo |autos )?(arquivad[oa]s?|transitad[oa]s? em julgado|baixa definitiva|baixad[oa]s? definitiv)/.test(texto)) return "fim";
  }
  return null;
}

/** Decisão recente que extingue o processo ou devolve a carta precatória, ainda sem baixa no sistema. */
const extinto = (movimentacoes: MovimentacaoEscavador[]) =>
  movimentacoes.slice(0, 5).some((m) =>
    /(julgo|declaro) extint[oa]|extingo (o processo|a execucao|o feito)|devolva-se a (presente )?carta precatoria/.test(simples(m.conteudo)));

/**
 * Situação exibida. "INATIVO" é uma estimativa do Escavador e aparece até em processo com petição
 * recente: só o arquivamento no tribunal ou um andamento final permite dizer "encerrado".
 * "ATIVO" também é estimativa: sem andamento há mais de dois anos, a situação fica sem confirmação.
 */
export function situacao(
  proc: ProcessoEscavador,
  movimentacoes: MovimentacaoEscavador[] = [],
  hoje = new Date(),
): "ativo" | "encerrado" | null {
  const predito = statusPredito(proc);
  if (predito === "ATIVO") {
    const limite = new Date(hoje);
    limite.setUTCFullYear(limite.getUTCFullYear() - 2);
    const parado = !!proc.data_ultima_movimentacao && proc.data_ultima_movimentacao.slice(0, 10) < limite.toISOString().slice(0, 10);
    return parado || extinto(movimentacoes) ? null : "ativo";
  }
  if (predito !== "INATIVO") return null;
  const fim = desfecho(movimentacoes);
  if (fim) return fim === "fim" ? "encerrado" : null;
  const recentes = primeiroGrau(proc);
  const arquivado = recentes.length > 0
    ? recentes[0].arquivado === true
    : (proc.fontes ?? []).some((f) => f.arquivado === true);
  return arquivado ? "encerrado" : null;
}

const VINCULO_FORTE = new Set([
  "DOCUMENTO_TRIBUNAL", "DOCUMENTO_TRIBUNAL_OUTRA_FONTE", "NOME_EXATO_UNICO", "NOME_EXATO_MUNICIPIO",
]);

/** Só documento, nome sem homônimo no país ou nome exato no mesmo município ligam o processo à pessoa. */
export function vinculoForte(proc: ProcessoEscavador): boolean {
  return [proc.match_documento_por, ...(proc.fontes ?? []).map((f) => f.match_documento_por)]
    .some((m) => VINCULO_FORTE.has(m ?? ""));
}

/** Colunas de processo_judicial que saem do Escavador (sem id da pessoa, payload nem carimbos). */
export function colunasDoProcesso(proc: ProcessoEscavador) {
  const fontes = ordenarFontes(proc);
  const capa = fontes.find((f) => f.capa?.classe)?.capa ?? fontes.find((f) => f.capa)?.capa ?? null;
  const assunto = capa?.assunto_principal_normalizado?.nome ?? primeiroAssunto(capa?.assunto);
  const valor = Number(capa?.valor_causa?.valor ?? NaN);
  return {
    numero_processo: proc.numero_cnj,
    tribunal: proc.unidade_origem?.tribunal_sigla ?? fontes[0]?.sigla ?? null,
    comarca: proc.unidade_origem?.cidade ?? null,
    uf: proc.estado_origem?.sigla ?? null,
    classe: capa?.classe_normalizada?.nome ?? ultimoNivel(capa?.classe),
    assunto,
    objeto_resumo: assunto,
    tipo_categoria: classificarCategoria(proc),
    ...classificarPapel(proc),
    data_distribuicao: proc.data_inicio ?? null,
    data_ultima_movimentacao: proc.data_ultima_movimentacao ?? null,
    status: situacao(proc),
    status_predito: statusPredito(proc),
    valor_causa: Number.isFinite(valor) ? valor : null,
    segredo_justica: emSegredo(proc),
  };
}

/** Espelha a coluna gerada visivel_publico da tabela processo_judicial. */
export const seriaVisivel = (c: ReturnType<typeof colunasDoProcesso>) =>
  !c.segredo_justica && (c.polo === "autor" || c.polo === "reu") && c.tipo_categoria !== "familia" && !c.papel_advogado;

const nomeParte = (titulo: string | null | undefined) =>
  simples(titulo).replace(/ e outros$/, "").replace(/\s+/g, " ").trim();

/**
 * Números de processos que são desdobramento de uma ação de família da mesma pessoa: a outra parte
 * é a mesma (o nome pode ganhar ou perder o sobrenome de casado). Saem da exibição junto com ela.
 */
export function desdobramentosDeFamilia(procs: ProcessoEscavador[], nomePessoa: string): Set<string> {
  const pessoa = nomeParte(nomePessoa);
  const mesmoNome = (a: string, b: string) => a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `);
  const outraParte = (p: ProcessoEscavador) =>
    [nomeParte(p.titulo_polo_ativo), nomeParte(p.titulo_polo_passivo)].filter((n) => n && !mesmoNome(n, pessoa));
  const instituicao = /^(ministerio publico|estado|municipio|uniao|goias|promotor|defensoria|instituto|banco|justica)\b/;
  const familiares = procs
    .filter((p) => classificarCategoria(p) === "familia")
    .flatMap(outraParte)
    .filter((n) => n.split(" ").length >= 3 && !instituicao.test(n));
  return new Set(
    procs
      .filter((p) => classificarCategoria(p) !== "familia")
      .filter((p) => outraParte(p).some((n) => familiares.some((f) => mesmoNome(f, n))))
      .map((p) => p.numero_cnj),
  );
}

type MovimentacaoEscavador = {
  data?: string | null;
  conteudo?: string | null;
  classificacao_predita?: { nome?: string | null; hierarquia?: string | null } | null;
};

/**
 * Procura uma sentença entre os andamentos. Só vale a classificação do andamento ou o texto que
 * começa pelo ato: "cumprimento de sentença" e "conclusos para sentença" não são sentença.
 */
export function detectarSentenca(movimentacoes: MovimentacaoEscavador[]): { tem: boolean; resumo: string | null } {
  for (const m of movimentacoes) {
    const classe = simples(`${m.classificacao_predita?.hierarquia ?? ""} ${m.classificacao_predita?.nome ?? ""}`);
    const texto = simples(m.conteudo);
    const naoEhSentenca = /cumprimento de sentenca|(conclus[oa]s?|concluso|autos?) (os autos )?para (a )?(sentenca|julgamento)|sentenca (normativa|arbitral)/;
    const pelaClasse = /\b(sentenca|transito em julgado)\b/.test(classe) && !naoEhSentenca.test(classe);
    const peloTexto = /^(sentenca|julgad[oa] (im)?procedente|julgo (im)?procedente|transitad[oa] em julgado|homologada a transacao|extinto o processo)/.test(texto)
      && !naoEhSentenca.test(texto);
    if (pelaClasse || peloTexto) {
      const [ano, mes, dia] = (m.data ?? "").slice(0, 10).split("-");
      // Sem o texto bruto do andamento, que pode trazer nome e documento de terceiros.
      const rotulo = m.classificacao_predita?.nome ?? "Sentença";
      return { tem: true, resumo: dia ? `${dia}/${mes}/${ano}: ${rotulo}` : rotulo };
    }
  }
  return { tem: false, resumo: null };
}

/** Tira o CPF e o nome das outras pessoas físicas do processo, para o resumo público não citar particulares. */
export function ocultarParticulares(texto: string, proc: ProcessoEscavador, nomePessoa: string): string {
  const pessoa = simples(nomePessoa);
  const nomes = new Set(
    (proc.fontes ?? [])
      .flatMap((f) => f.envolvidos ?? [])
      .filter((e) => simples(e.tipo_pessoa) === "fisica")
      .map((e) => (e.nome ?? "").trim())
      .filter((n) => n.includes(" ") && !simples(n).startsWith(pessoa)),
  );
  return [...nomes]
    .sort((a, b) => b.length - a.length)
    .reduce((t, n) => t.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "[pessoa física]"), texto)
    .replace(/\d{3}\.\d{3}\.\d{3}-\d{2}/g, "[CPF]");
}

/** Encurta um andamento sem perder a conclusão: nas decisões, o que o juiz decidiu está no fim do texto. */
export function resumirAndamento(conteudo: string | null | undefined, limite: number): string {
  const texto = (conteudo ?? "").replace(/\s+/g, " ").trim();
  if (texto.length <= limite) return texto;
  const inicio = Math.floor(limite / 3);
  return `${texto.slice(0, inicio)} [...] ${texto.slice(-(limite - inicio))}`;
}
