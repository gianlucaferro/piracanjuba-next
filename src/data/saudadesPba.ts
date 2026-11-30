// A data de falecimento vem da arte ou da legenda publicada pela funerária.
// A chave é a da publicação original, inclusive em notas compartilhadas entre perfis.
type NotaDeFalecimento = {
  publicacao: string;
  nome: string;
  falecimento: string;
  funeraria: string;
  velorio: string;
  sepultamento?: string;
};

export const NOTAS_DE_FALECIMENTO: readonly NotaDeFalecimento[] = [
  {
    publicacao: "DgYSPJuCo1R",
    nome: "Luciano Pires do Prado",
    falecimento: "2026-11-30",
    funeraria: "Pax Aliança",
    velorio: "2026-11-30, às 16h, na Pax Aliança, ao lado do Cemitério Santo Agostinho.",
    sepultamento: "Anunciado para as 18h.",
  },
  {
    publicacao: "DgNturzC7Z8",
    nome: "Teresinha Rodrigues Chaveiro",
    falecimento: "2026-11-26",
    funeraria: "Pax Aliança",
    velorio: "2026-11-26, às 17h, na Pax Aliança, ao lado do Cemitério Santo Agostinho.",
  },
  {
    publicacao: "DgOCkHyBclK",
    nome: "Valdivino Ferreira de Menezes",
    falecimento: "2026-11-26",
    funeraria: "Funerária Padrão",
    velorio: "Previsto para 2026-11-26, às 20h30, na sala da Pax Aliança.",
  },
  {
    publicacao: "DgLsT3UtEgS",
    nome: "Deusimar Dias de Souza",
    falecimento: "2026-11-25",
    funeraria: "Funerária Padrão",
    velorio: "Previsto para 2026-11-26, às 6h, na sala da Pax Aliança.",
    sepultamento: "2026-11-26, às 16h, no Cemitério São Vicente.",
  },
  {
    publicacao: "DfFydgVP3s_",
    nome: "Sebastiana Barroso de Brito",
    falecimento: "2026-10-29",
    funeraria: "Funerária Paz Eterna",
    velorio: "2026-10-29, às 16h, na Paz Eterna, em frente ao Hospital Municipal.",
    sepultamento: "2026-10-30, às 9h, no Cemitério Santo Agostinho.",
  },
  {
    publicacao: "DeM1tAxRCe_",
    nome: "Ovidio Correia de Souza",
    falecimento: "2026-10-07",
    funeraria: "Funerária Paz Eterna",
    velorio: "2026-10-07, às 14h, na Paz Eterna, em frente ao Hospital Municipal.",
    sepultamento: "Anunciado para as 17h, no Cemitério São Vicente de Paulo.",
  },
];
