export type EmendaDoRanking = {
  parlamentar_nome: string | null;
  parlamentar_esfera: string | null;
  valor_empenhado: number | null;
  valor_pago: number | null;
};

export type PosicaoNoRanking = { nome: string; esfera: string; empenhado: number; pago: number; qtd: number };

/** Emenda de grupo (bancada, comissão, relator do orçamento) não tem um parlamentar para o ranking. */
export function ehAutoriaColetiva(nome: string | null): boolean {
  return /^(bancada|comiss[aã]o|relator)/i.test((nome || "").trim());
}

/** Repasse do governo não é emenda parlamentar. */
export function ehRepasseDoGoverno(nome: string | null): boolean {
  return /^governo/i.test((nome || "").trim());
}

/** Soma por parlamentar, do maior valor pago para o menor. O empenhado desempata. */
export function rankingDeParlamentares(emendas: EmendaDoRanking[]): PosicaoNoRanking[] {
  const porNome = new Map<string, PosicaoNoRanking>();
  for (const e of emendas) {
    const nome = e.parlamentar_nome;
    if (!nome || ehRepasseDoGoverno(nome) || ehAutoriaColetiva(nome)) continue;
    const posicao = porNome.get(nome) || { nome, esfera: e.parlamentar_esfera || "federal", empenhado: 0, pago: 0, qtd: 0 };
    posicao.empenhado += Number(e.valor_empenhado || 0);
    posicao.pago += Number(e.valor_pago || 0);
    posicao.qtd += 1;
    porNome.set(nome, posicao);
  }
  return [...porNome.values()].sort((a, b) => b.pago - a.pago || b.empenhado - a.empenhado);
}
