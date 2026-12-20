// O que pode virar resumo por IA em summarize-generic. O cliente diz só QUAL registro quer
// ({ origem, id }); o texto e o documento saem do banco. Até 2026-12-19 a função aceitava o
// texto pronto do navegador, e de 2026-12-14 a 2026-12-16 isso foi usado para mandar milhões
// de caracteres por pedido à Claude, por conta do portal.

type Linha = Record<string, unknown>;

interface Origem {
  tabela: string;
  /** Coluna do identificador: uuid em `id`, ou o ano. */
  coluna: "id" | "ano";
  colunas: string;
  tipo: string | ((linha: Linha) => string);
  campos: (linha: Linha) => Array<[rotulo: string, valor: string | null]>;
  /** Pauta ou ata: o resumo destaca o que foi discutido e votado. */
  sessao?: (linha: Linha) => boolean;
  nota?: string;
}

export interface RegistroResumo {
  tipo: string;
  conteudo: string;
  documentoUrl: string | null;
  sessao: boolean;
  /** Resumo já gravado no próprio registro: volta de graça, sem chamar a IA. */
  resumoPronto: string | null;
}

// Nenhum campo real passa de 350 caracteres (medido em 2026-12-19). O corte é para um dado
// estragado na coleta não virar pedido caro.
const MAX_CAMPO = 2_000;

const texto = (valor: unknown): string | null => {
  if (typeof valor !== "string" && typeof valor !== "number") return null;
  return String(valor).trim().slice(0, MAX_CAMPO) || null;
};
const moeda = (valor: unknown): string | null => {
  const numero = valor === null || valor === undefined || valor === "" ? NaN : Number(valor);
  return Number.isFinite(numero) ? numero.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : null;
};

const ATO_PAUTA = 14;
const ATO_ATA = 8;

export const ORIGENS = {
  despesa_prefeitura: {
    tabela: "despesas", coluna: "id", colunas: "favorecido, descricao, data, valor", tipo: "Despesa da Prefeitura",
    campos: (d) => [["Favorecido", texto(d.favorecido)], ["Descrição", texto(d.descricao)], ["Data", texto(d.data)], ["Valor", moeda(d.valor)]],
  },
  despesa_camara: {
    tabela: "camara_despesas", coluna: "id", colunas: "credor, descricao, elemento, valor, data_pagamento, ano", tipo: "Despesa da Câmara",
    campos: (d) => [
      ["Credor", texto(d.credor)], ["Descrição", texto(d.descricao)], ["Elemento", texto(d.elemento)],
      ["Valor", moeda(d.valor)], ["Data do pagamento", texto(d.data_pagamento)], ["Ano", texto(d.ano)],
    ],
  },
  diaria_camara: {
    tabela: "camara_diarias", coluna: "id", colunas: "beneficiario, cargo, destino, motivo, valor, data", tipo: "Diária da Câmara",
    campos: (d) => [
      ["Beneficiário", texto(d.beneficiario)], ["Cargo", texto(d.cargo)], ["Destino", texto(d.destino)],
      ["Motivo", texto(d.motivo)], ["Valor", moeda(d.valor)], ["Data", texto(d.data)],
    ],
  },
  ato_camara: {
    tabela: "camara_atos", coluna: "id",
    colunas: "tipo, tipo_codigo, numero, ano, data_publicacao, descricao, documento_url, resumo_ia",
    tipo: (a) => texto(a.tipo) ?? "Ato da Câmara",
    sessao: (a) => a.tipo_codigo === ATO_PAUTA || a.tipo_codigo === ATO_ATA,
    campos: (a) => [
      ["Tipo", texto(a.tipo)], ["Número", texto(a.numero)], ["Ano", texto(a.ano)],
      ["Data", texto(a.data_publicacao)], ["Descrição", texto(a.descricao)],
    ],
  },
  licitacao_camara: {
    tabela: "camara_licitacoes", coluna: "id",
    colunas: "numero, modalidade, objeto, situacao, data_abertura, valor_estimado, documento_url", tipo: "Licitação da Câmara",
    campos: (l) => [
      ["Número", texto(l.numero)], ["Modalidade", texto(l.modalidade)], ["Objeto", texto(l.objeto)],
      ["Situação", texto(l.situacao)], ["Data de abertura", texto(l.data_abertura)], ["Valor estimado", moeda(l.valor_estimado)],
    ],
  },
  projeto: {
    tabela: "projetos", coluna: "id",
    colunas: "tipo, numero, ano, autor_texto, origem, status, data, ementa, resumo_simples", tipo: "Projeto de Lei",
    campos: (p) => [
      ["Tipo", texto(p.tipo)], ["Número", texto(p.numero)], ["Ano", texto(p.ano)], ["Autor", texto(p.autor_texto)],
      ["Origem", texto(p.origem)], ["Status", texto(p.status)], ["Data", texto(p.data)], ["Ementa", texto(p.ementa)],
      ...(texto(p.resumo_simples) ? [["Resumo existente", texto(p.resumo_simples)] as [string, string | null]] : []),
    ],
  },
  orcamento_camara: {
    tabela: "camara_orcamento", coluna: "ano", colunas: "ano, dotacao, liquidada, periodo_referencia", tipo: "Orçamento da Câmara (duodécimo)",
    campos: (o) => {
      const periodo = Number(o.periodo_referencia);
      const parcial = periodo > 0 && periodo < 6 ? ` (parcial, até o ${periodo}º bimestre)` : "";
      const execucao = Number(o.dotacao) > 0 ? `${((Number(o.liquidada ?? 0) / Number(o.dotacao)) * 100).toFixed(1)}%` : null;
      return [
        ["Ano", texto(o.ano) && `${texto(o.ano)}${parcial}`], ["Orçamento da Câmara (dotação)", moeda(o.dotacao)],
        ["Executado (despesa liquidada)", moeda(o.liquidada)], ["Execução", execucao],
      ];
    },
    nota: "A Câmara é mantida pelo duodécimo repassado pela Prefeitura; estes valores são o orçamento da função Legislativa declarado ao SICONFI/Tesouro Nacional.",
  },
} as const satisfies Record<string, Origem>;

export type NomeOrigem = keyof typeof ORIGENS;
export interface PedidoResumo {
  origem: NomeOrigem;
  id: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ANO = /^20\d{2}$/;

/** Lê só `origem` e `id`. Qualquer outro campo do corpo é ignorado. */
export function lerPedidoResumo(corpo: unknown): PedidoResumo | null {
  if (!corpo || typeof corpo !== "object") return null;
  const { origem, id } = corpo as Record<string, unknown>;
  if (typeof origem !== "string" || typeof id !== "string" || !Object.hasOwn(ORIGENS, origem)) return null;
  const nome = origem as NomeOrigem;
  const formato = ORIGENS[nome].coluna === "ano" ? ANO : UUID;
  // `$` casa antes de uma quebra de linha final, por isso o tamanho também é conferido.
  if (!formato.test(id) || id.length !== (ORIGENS[nome].coluna === "ano" ? 4 : 36)) return null;
  return { origem: nome, id };
}

/** Só o pedaço do cliente do Supabase usado aqui. Os tipos dele estouram a inferência: converter na chamada. */
export interface BancoLeitura {
  from(tabela: string): {
    select(colunas: string): {
      eq(coluna: string, valor: string | number): {
        maybeSingle(): PromiseLike<{ data: unknown; error: unknown }>;
      };
    };
  };
}

export async function buscarRegistro(db: BancoLeitura, pedido: PedidoResumo): Promise<RegistroResumo | null> {
  const origem: Origem = ORIGENS[pedido.origem];
  const { data, error } = await db.from(origem.tabela).select(origem.colunas)
    .eq(origem.coluna, origem.coluna === "ano" ? Number(pedido.id) : pedido.id).maybeSingle();
  if (error) throw new Error(`Falha ao ler ${origem.tabela}`);
  if (!data) return null;
  const linha = data as Linha;
  const linhas = origem.campos(linha).map(([rotulo, valor]) => `- ${rotulo}: ${valor ?? "não informado"}`);
  return {
    tipo: typeof origem.tipo === "function" ? origem.tipo(linha) : origem.tipo,
    conteudo: [...linhas, ...(origem.nota ? [`- ${origem.nota}`] : [])].join("\n"),
    documentoUrl: texto(linha.documento_url),
    sessao: origem.sessao?.(linha) ?? false,
    // Sem o corte dos campos: este texto volta inteiro para a tela, não entra em pedido.
    resumoPronto: typeof linha.resumo_ia === "string" ? linha.resumo_ia.trim() || null : null,
  };
}

/**
 * Chave do cache: o registro e o SHA-256 do que foi lido dele. A chave antiga usava o texto do
 * cliente com um hash de 32 bits, então dava para gravar um resumo falso na chave de um registro real.
 */
export async function chaveCache(
  pedido: PedidoResumo,
  registro: Pick<RegistroResumo, "tipo" | "conteudo" | "documentoUrl">,
): Promise<string> {
  const base = JSON.stringify([registro.tipo, registro.conteudo, registro.documentoUrl]);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(base)));
  return `${pedido.origem}:${pedido.id}:${Array.from(hash.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/** Chave do resumo feito sem ler o documento do registro: vale só no dia, e o próximo tenta o documento de novo. */
export const chaveSemDocumento = (chave: string, agora: Date) => `${chave}:sem-documento:${agora.toISOString().slice(0, 10)}`;
