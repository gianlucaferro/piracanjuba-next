type Linha = { categoria: string; chave: string; valor: number | null; unidade: string | null; ano_referencia: number };

export type HistoricoSerie = { ano: number; valor: number };

export function extractHistoricoBovino(indicadores: Linha[]): HistoricoSerie[] {
  return indicadores
    .filter(i => i.categoria === "historico_bovino" && i.valor !== null)
    .map(i => ({ ano: i.ano_referencia, valor: i.valor! }))
    .sort((a, b) => a.ano - b.ano);
}

/** Só a série oficial do IBGE: até 2026-12-29 o banco guardava estimativas nesta categoria. */
export function extractHistoricoLeite(indicadores: Linha[]): HistoricoSerie[] {
  return indicadores
    .filter(i => i.categoria === "historico_leite" && i.valor !== null && !i.unidade?.includes("estimativa"))
    .map(i => ({ ano: i.ano_referencia, valor: i.valor! }))
    .sort((a, b) => a.ano - b.ano);
}

export type DadoTrimestral = { trimestre: string; valor: number; ano: number };

export function extractTrimestral(indicadores: Linha[], categoria: string): DadoTrimestral[] {
  return indicadores
    .filter(i => i.categoria === categoria && i.valor !== null)
    // A chave termina no período (AAAATT): em ordem de período, os trimestres saem em ordem no tempo.
    .sort((a, b) => a.chave.localeCompare(b.chave))
    .map(i => {
      const code = i.chave.replace(/^(abate_bov_|leite_go_)/, "");
      const ano = parseInt(code.substring(0, 4));
      const tri = parseInt(code.substring(4, 6));
      return { trimestre: `${tri}ºT/${ano}`, valor: i.valor!, ano };
    });
}
