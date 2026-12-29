/**
 * `agro_indicadores` guarda uma linha por ano para a mesma categoria e chave. Fica só a do ano
 * mais novo, qualquer que seja a ordem em que o banco devolve. As séries históricas e trimestrais
 * têm o período na própria chave e passam inteiras.
 */
export function indicadoresMaisRecentes<T extends { categoria: string; chave: string; ano_referencia: number }>(
  linhas: T[],
): T[] {
  const porChave = new Map<string, T>();
  for (const linha of linhas) {
    const id = `${linha.categoria}:${linha.chave}`;
    const atual = porChave.get(id);
    if (!atual || linha.ano_referencia > atual.ano_referencia) porChave.set(id, linha);
  }
  return [...porChave.values()];
}
