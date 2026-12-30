export type ComparativoMunicipio = { nome: string; valor: number };

/** Piracanjuba e as nove cidades que fazem divisa. Mesma lista da coleta (MUNICIPIOS_COMPARATIVO_AGRO em supabase/functions/_shared/municipio.ts). */
export const MUNICIPIOS_COMPARATIVO: Record<string, string> = {
  "5217104": "Piracanjuba",
  "5203302": "Bela Vista de Goiás",
  "5204508": "Caldas Novas",
  "5206305": "Cristianópolis",
  "5209705": "Hidrolândia",
  "5212600": "Mairipotaba",
  "5213806": "Morrinhos",
  "5217708": "Pontalina",
  "5218391": "Professor Jamil",
  "5219209": "Santa Cruz de Goiás",
};

export const VIZINHOS_DE_PIRACANJUBA = Object.values(MUNICIPIOS_COMPARATIVO).filter(nome => nome !== "Piracanjuba");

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
