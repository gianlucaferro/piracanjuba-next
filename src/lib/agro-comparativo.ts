export type ComparativoMunicipio = { nome: string; valor: number };

/** Mesma lista da coleta (MUNICIPIOS_COMPARATIVO_AGRO em supabase/functions/_shared/municipio.ts). */
export const MUNICIPIOS_COMPARATIVO: Record<string, string> = {
  "5217104": "Piracanjuba",
  "5209101": "Goiatuba",
  "5212105": "Joviânia",
  "5203500": "Bom Jesus de Goiás",
  "5213806": "Morrinhos",
  "5206503": "Cromínia",
  "5215306": "Orizona",
};

/** Só entram municípios da lista, e só com todos presentes: faltando um, a posição sairia errada. */
export function extractComparativo(
  indicadores: { categoria: string; chave: string; valor: number | null }[],
  categoria: string,
): ComparativoMunicipio[] {
  const municipios = indicadores.flatMap(i => {
    const nome = MUNICIPIOS_COMPARATIVO[i.chave.replace(/^viz_(leite_)?/, "")];
    return i.categoria === categoria && i.valor !== null && nome ? [{ nome, valor: i.valor }] : [];
  });
  if (new Set(municipios.map(m => m.nome)).size < Object.keys(MUNICIPIOS_COMPARATIVO).length) return [];
  return municipios.sort((a, b) => b.valor - a.valor);
}
