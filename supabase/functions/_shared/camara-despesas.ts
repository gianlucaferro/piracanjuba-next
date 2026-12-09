// Despesas (empenhos) da Câmara Municipal, lidas da página /despesas/orgao do portal Centi
// (idorgao=3). Funções puras do sync-camara-despesas, separadas para teste.
//
// Até 2026-12-08 o sync buscava o que já existia no mês até o dia 31. Nos meses curtos a data não
// existe, o Postgres recusava a consulta, o erro era ignorado e o mês inteiro era gravado de novo a
// cada execução (2026: 30.187 linhas para 586 empenhos). A chave também deixava de fora o número do
// empenho, e cada correção da Câmara no credor ou na data virava um pagamento a mais.

export type DespesaCamaraFonte = {
  nr: string | null;
  /** data do empenho, AAAA-MM-DD */
  data: string;
  credor: string;
  valor: number;
};

export type DespesaCamaraExistente = {
  id: string;
  descricao: string | null;
  credor: string | null;
  data_pagamento: string | null;
  valor: number | string | null;
  mes: number | null;
};

export type DespesaCamaraNova = {
  ano: number;
  mes: number;
  credor: string;
  data_pagamento: string;
  valor: number;
  descricao: string | null;
  fonte_url: string;
};

export type DespesaCamaraCorrecao = {
  id: string;
  credor: string;
  data_pagamento: string;
  valor: number;
  mes: number;
};

function doisDigitos(n: number): string {
  return String(n).padStart(2, "0");
}

export function parseBRL(str: string): number | null {
  if (!str || str.trim() === "") return null;
  const n = parseFloat(str.replace(/\./g, "").replace(",", ".").trim());
  return isNaN(n) ? null : n;
}

export function parseDateBR(str: string): string | null {
  const m = (str || "").match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, "&");
}

/** Colunas: Nr | Data | Credor | Valor | Anulação | Vlr Liquidado | Vlr Pago | Saldo (sem <tbody>, com cabeçalho). */
export function parseDespesasCamaraHtml(html: string): DespesaCamaraFonte[] {
  const out: DespesaCamaraFonte[] = [];
  const rows = html.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
  for (const row of rows) {
    const cells = [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((m) =>
      decodeEntities(m[1].replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim()
    );
    if (cells.length < 4) continue;
    const data = parseDateBR(cells[1]);
    const credor = cells[2];
    const valor = parseBRL(cells[3]);
    if (data && credor && credor.length > 2 && valor !== null && !/nenhum resultado/i.test(credor)) {
      out.push({ nr: cells[0] || null, data, credor, valor });
    }
  }
  return out;
}

/** Último dia do mês, AAAA-MM-DD. */
export function ultimoDiaDoMes(ano: number, mes: number): string {
  const dia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return `${ano}-${doisDigitos(mes)}-${doisDigitos(dia)}`;
}

export function descricaoEmpenho(nr: string | null): string | null {
  return nr ? `Empenho ${nr}` : null;
}

/** Um pagamento no ano é o número do empenho; sem número, credor, data e valor. */
export function chaveDespesaCamara(
  descricao: string | null,
  credor: string | null,
  data: string | null,
  valor: number | string | null,
): string {
  if (descricao) return `empenho:${descricao}`;
  return `sem-numero:${credor ?? ""}|${data ?? ""}|${Number(valor)}`;
}

export function indexarDespesasCamara(existentes: DespesaCamaraExistente[]): Map<string, DespesaCamaraExistente> {
  const mapa = new Map<string, DespesaCamaraExistente>();
  for (const e of existentes) {
    const chave = chaveDespesaCamara(e.descricao, e.credor, e.data_pagamento, e.valor);
    if (!mapa.has(chave)) mapa.set(chave, e);
  }
  return mapa;
}

/**
 * Compara o mês lido na fonte com o que o banco já tem no ano: empenho novo é inserido; empenho que
 * a Câmara corrigiu (credor, data ou valor) é atualizado na mesma linha; o resto fica como está.
 */
export function planejarDespesasCamara(
  fonte: DespesaCamaraFonte[],
  existentes: Map<string, DespesaCamaraExistente>,
  ano: number,
  mes: number,
  fonteUrl: string,
): { inserir: DespesaCamaraNova[]; corrigir: DespesaCamaraCorrecao[] } {
  const inserir: DespesaCamaraNova[] = [];
  const corrigir: DespesaCamaraCorrecao[] = [];
  const vistos = new Set<string>();
  for (const d of fonte) {
    const descricao = descricaoEmpenho(d.nr);
    const chave = chaveDespesaCamara(descricao, d.credor, d.data, d.valor);
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    const atual = existentes.get(chave);
    if (!atual) {
      inserir.push({ ano, mes, credor: d.credor, data_pagamento: d.data, valor: d.valor, descricao, fonte_url: fonteUrl });
    } else if (
      atual.credor !== d.credor ||
      atual.data_pagamento !== d.data ||
      Number(atual.valor) !== d.valor ||
      atual.mes !== mes
    ) {
      corrigir.push({ id: atual.id, credor: d.credor, data_pagamento: d.data, valor: d.valor, mes });
    }
  }
  return { inserir, corrigir };
}
