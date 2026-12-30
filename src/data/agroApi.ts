import { supabase } from "@/integrations/supabase/client";

export type AgroIndicador = {
  id: string;
  categoria: string;
  chave: string;
  valor: number | null;
  valor_texto: string | null;
  unidade: string | null;
  ano_referencia: number;
  fonte_url: string | null;
};

export async function fetchAgroIndicadores(): Promise<AgroIndicador[]> {
  const { data, error } = await supabase
    .from("agro_indicadores")
    .select("*")
    .order("categoria")
    .order("chave");
  if (error) throw error;
  return (data || []) as AgroIndicador[];
}

export type HistoricoSerie = { ano: number; valor: number };
export type HistoricoBovino = HistoricoSerie;

export function extractHistoricoBovino(indicadores: AgroIndicador[]): HistoricoSerie[] {
  return indicadores
    .filter(i => i.categoria === "historico_bovino" && i.valor !== null)
    .map(i => ({ ano: i.ano_referencia, valor: i.valor! }))
    .sort((a, b) => a.ano - b.ano);
}

export function extractHistoricoLeite(indicadores: AgroIndicador[]): HistoricoSerie[] {
  return indicadores
    .filter(i => i.categoria === "historico_leite" && i.valor !== null)
    .map(i => ({ ano: i.ano_referencia, valor: i.valor! }))
    .sort((a, b) => a.ano - b.ano);
}

export { extractComparativo, type ComparativoMunicipio } from "@/lib/agro-comparativo";

export type DadoTrimestral = { trimestre: string; valor: number; ano: number };

export function extractTrimestral(indicadores: AgroIndicador[], categoria: string): DadoTrimestral[] {
  return indicadores
    .filter(i => i.categoria === categoria && i.valor !== null)
    .map(i => {
      const code = i.chave.replace(/^(abate_bov_|leite_go_)/, "");
      const ano = parseInt(code.substring(0, 4));
      const tri = parseInt(code.substring(4, 6));
      return { trimestre: `${tri}ºT/${ano}`, valor: i.valor!, ano };
    })
    .sort((a, b) => a.trimestre.localeCompare(b.trimestre));
}
