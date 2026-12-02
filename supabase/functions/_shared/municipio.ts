// Identificação do município nas APIs públicas (IBGE, SICONFI, PNCP, QEdu e outras).
//
// Código IBGE de 7 dígitos de Piracanjuba-GO, conferido na API de localidades do IBGE
// (servicodados.ibge.gov.br/api/v1/localidades/municipios/5217104) em 2026-12-02.
// Atenção: 5217203 é Piranhas-GO. Até 2026-12-02 quatro syncs usavam esse código e
// gravavam dados de Piranhas como se fossem de Piracanjuba (orçamento da Câmara,
// prestação de contas, PNCP e INEP). tests/codigo-ibge.test.ts barra a volta do erro.
export const PIRACANJUBA_IBGE = "5217104";
