import { MUNICIPIOS_COMPARATIVO_AGRO } from "./municipio.ts";

export interface AgroContextRow {
  categoria: string;
  chave: string;
  valor_texto: string | null;
  ano_referencia: number;
}

// Primeiro o que é de Piracanjuba, depois o comparativo e por fim os trimestres de Goiás.
const ORDEM = [
  "pecuaria",
  "producao_animal",
  "lavoura",
  "comparativo_bovino",
  "comparativo_leite",
  "abate_trimestral_go",
  "leite_trimestral_go",
];

function prioridade(categoria: string): number {
  const i = ORDEM.indexOf(categoria);
  return i === -1 ? ORDEM.length : i;
}

/** Linhas de `agro_indicadores` para o contexto da IA: o ano mais novo de cada indicador, em ordem. */
export function buildAgroContextRows(data: AgroContextRow[], maxRows: number): string[] {
  const porIndicador = new Map<string, AgroContextRow>();
  for (const linha of data) {
    const municipio = linha.chave.match(/^viz_(?:leite_)?(\d+)$/)?.[1];
    if (municipio && !(municipio in MUNICIPIOS_COMPARATIVO_AGRO)) continue;
    const id = `${linha.categoria}:${linha.chave}`;
    const atual = porIndicador.get(id);
    if (!atual || linha.ano_referencia > atual.ano_referencia) porIndicador.set(id, linha);
  }
  return [...porIndicador.values()]
    .sort((a, b) =>
      prioridade(a.categoria) - prioridade(b.categoria) ||
      b.ano_referencia - a.ano_referencia ||
      // Nos trimestres a chave termina no período: do mais novo para o mais antigo.
      (a.categoria.includes("trimestral") ? b.chave.localeCompare(a.chave) : a.chave.localeCompare(b.chave))
    )
    .slice(0, maxRows)
    .map((a) => `- [${a.categoria}] ${a.chave}: ${a.valor_texto} (${a.ano_referencia})`);
}
