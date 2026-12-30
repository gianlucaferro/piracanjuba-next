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

export { extractComparativo, type ComparativoMunicipio } from "@/lib/agro-comparativo";
export {
  extractHistoricoBovino, extractHistoricoLeite, extractTrimestral,
  type DadoTrimestral, type HistoricoSerie,
} from "@/lib/agro-series";
