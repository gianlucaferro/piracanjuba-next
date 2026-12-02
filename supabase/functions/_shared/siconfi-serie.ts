// Regras de publicação das séries do SICONFI (orçamento da Câmara e prestação de contas).
//
// Decisão do operador em 2026-12-02: as séries começam em 2022. As declarações de 2021
// de Piracanjuba no SICONFI estão incompletas (RREO do 6º bimestre com a função
// Legislativa sem execução e o Executivo com R$ 13,3 mi empenhados de R$ 124,3 mi;
// RGF do 3º quadrimestre com RCL de R$ 47,6 mi, contra R$ 108,5 mi em 2022).
export const ANO_INICIAL_SICONFI = 2022;

// A RCL é uma só para o município: a Câmara declara no RGF a mesma RCL da Prefeitura.
// Quando a RCL declarada pela Câmara diverge mais que isto da declarada pela Prefeitura
// no mesmo período, o percentual de pessoal da Câmara sai distorcido e a linha é
// descartada (caso real: 3º quadrimestre de 2023, RCL de R$ 23,6 mi contra R$ 114,8 mi).
export const TOLERANCIA_RCL_CAMARA = 0.1;

export interface RclDeclarada {
  rcl: number;
  /** Periodicidade e número do período do RGF, ex.: "Q3" ou "S2". */
  periodo: string;
}

/**
 * Diz se o RGF da Câmara pode ser publicado. Sem RGF da Prefeitura no mesmo período
 * não há referência para comparar, e a linha é mantida como declarada.
 */
export function rgfCamaraCoerente(
  camara: RclDeclarada,
  prefeitura: RclDeclarada | undefined,
  tolerancia = TOLERANCIA_RCL_CAMARA,
): boolean {
  if (!prefeitura || prefeitura.periodo !== camara.periodo || !(prefeitura.rcl > 0)) return true;
  if (!(camara.rcl > 0)) return false;
  return Math.abs(camara.rcl - prefeitura.rcl) / prefeitura.rcl <= tolerancia;
}
