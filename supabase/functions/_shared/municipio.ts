// Identificação do município nas APIs públicas (IBGE, SICONFI, PNCP, QEdu e outras).
//
// Código IBGE de 7 dígitos de Piracanjuba-GO, conferido na API de localidades do IBGE
// (servicodados.ibge.gov.br/api/v1/localidades/municipios/5217104) em 2026-12-02.
// Atenção: 5217203 é Piranhas-GO. Até 2026-12-02 quatro syncs usavam esse código e
// gravavam dados de Piranhas como se fossem de Piracanjuba (orçamento da Câmara,
// prestação de contas, PNCP e INEP). tests/codigo-ibge.test.ts barra a volta do erro.
export const PIRACANJUBA_IBGE = "5217104";

// Municípios do comparativo do /agro (coleta sync-agro), conferidos na API de localidades do IBGE
// em 2026-12-29. Até essa data seis dos sete códigos eram de outras cidades (o de "Goiatuba" era o
// de Formosa) e o portal mostrava o rebanho delas. O portal tem a mesma lista em
// src/lib/agro-comparativo.ts; tests/agro-comparativo.test.ts exige que as duas sejam iguais.
export const MUNICIPIOS_COMPARATIVO_AGRO: Record<string, string> = {
  "5217104": "Piracanjuba",
  "5209101": "Goiatuba",
  "5212105": "Joviânia",
  "5203500": "Bom Jesus de Goiás",
  "5213806": "Morrinhos",
  "5206503": "Cromínia",
  "5215306": "Orizona",
};
