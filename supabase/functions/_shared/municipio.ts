// Identificação do município nas APIs públicas (IBGE, SICONFI, PNCP, QEdu e outras).
//
// Código IBGE de 7 dígitos de Piracanjuba-GO, conferido na API de localidades do IBGE
// (servicodados.ibge.gov.br/api/v1/localidades/municipios/5217104) em 2026-12-02.
// Atenção: 5217203 é Piranhas-GO. Até 2026-12-02 quatro syncs usavam esse código e
// gravavam dados de Piranhas como se fossem de Piracanjuba (orçamento da Câmara,
// prestação de contas, PNCP e INEP). tests/codigo-ibge.test.ts barra a volta do erro.
export const PIRACANJUBA_IBGE = "5217104";

// Comparativo do /agro (coleta sync-agro): Piracanjuba e as nove cidades que fazem divisa, pela malha
// municipal do IBGE (decisão do operador em 2026-12-29). Antes eram seis cidades da região, e os seis
// códigos eram de outros municípios (o de "Goiatuba" era o de Formosa). O portal tem a mesma lista em
// src/lib/agro-comparativo.ts; tests/agro-comparativo.test.ts exige que as duas sejam iguais.
export const MUNICIPIOS_COMPARATIVO_AGRO: Record<string, string> = {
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
