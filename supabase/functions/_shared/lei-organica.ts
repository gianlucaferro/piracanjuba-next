export function rotuloArtigoLeiOrganica(numero: number | null): string {
  if (numero === null) return "s/n";

  // As Disposições Transitórias têm numeração própria, de 1 a 16.
  if (numero >= 9001 && numero <= 9016) return `${numero - 9000} (Disposições Transitórias)`;

  // Nos artigos com letra, os dois últimos dígitos indicam a posição no alfabeto.
  const posicao = numero % 100;
  if (numero >= 1000 && posicao >= 1 && posicao <= 26) {
    return `${Math.floor(numero / 100)}-${String.fromCharCode(64 + posicao)}`;
  }
  return String(numero);
}

type ArtigoParaBusca = {
  artigo_numero: number | null;
  artigo_texto: string;
  titulo: string;
  capitulo: string | null;
  secao: string | null;
};

export function artigoCorrespondeABusca(artigo: ArtigoParaBusca, busca: string): boolean {
  const termo = busca.trim().toLowerCase();
  const rotulo = rotuloArtigoLeiOrganica(artigo.artigo_numero);
  return [`Art. ${rotulo}`, `Artigo ${rotulo}`, artigo.artigo_texto, artigo.titulo, artigo.capitulo, artigo.secao]
    .some((campo) => campo?.toLowerCase().includes(termo));
}

const MAX_ARTIGOS_CITADOS = 4;
export const LIMITE_TEXTO_ARTIGO_CHATBOT = 7000;

// Artigos citados numa pergunta ("art. 17-A", "artigo 35", "arts. 1º e 2º"), já na
// numeração do banco: 17-A vira 1701. O artigo n, de 1 a 16, vira 9000 + n quando a
// citação vem seguida das Disposições Transitórias (ou do ADCT), ou quando a pergunta
// fala delas antes de todas as citações. Número de parágrafo, inciso ou alínea não conta.
export function artigosCitadosNaPergunta(pergunta: string): number[] {
  const texto = pergunta.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const qualificaTransitorias = /transitori|\badct\b/;
  // O número logo depois de "art." é sempre artigo ("art. 35 inciso II"). Na continuação
  // da lista, deixa de ser o ordinal seguido de parágrafo, inciso ou alínea
  // ("art. 35, 2º parágrafo") e o número seguido de "parágrafo" sem nada que o
  // identifique ("art. 35, 2 parágrafo"). "arts. 35 e 36 inciso II" e "arts. 35 e 36
  // parágrafo único" mantêm o 36.
  const sufixo = String.raw`(?:\s*[º°]|o(?![a-z])|\s*-\s*[a-z](?![a-z])|[a-z](?![a-z]))?`;
  const primeiro = String.raw`\d{1,3}(?!\d)${sufixo}`;
  const seguinte = String.raw`\d{1,3}(?!\d)(?!(?:\s*[º°]|o)\s*(?:paragrafo|inciso|alinea))(?!\s*paragrafo(?!\s*(?:unico|\d|§|primeiro|segundo|terceiro|quarto|quinto|sexto|setimo|oitavo|nono|decimo)))${sufixo}`;
  const mencoes = [...texto.matchAll(new RegExp(String.raw`\bart(?:igo)?s?\b\.?\s*(${primeiro}(?:\s*(?:,|;|\/|\be\b)\s*${seguinte})*)`, "g"))];
  if (!mencoes.length) return [];

  // O trecho logo depois de cada citação, até a próxima, diz se ela é das Transitórias.
  const fimDe = (m: RegExpMatchArray) => (m.index ?? 0) + m[0].length;
  const transitoriaDepois = mencoes.map((m, i) => {
    const ate = i + 1 < mencoes.length ? (mencoes[i + 1].index ?? texto.length) : texto.length;
    return qualificaTransitorias.test(texto.slice(fimDe(m), Math.min(ate, fimDe(m) + 80)));
  });
  const transitoriaAntes = !transitoriaDepois.some(Boolean) && qualificaTransitorias.test(texto.slice(0, mencoes[0].index ?? 0));

  const numeros: number[] = [];
  mencoes.forEach((mencao, i) => {
    const transitorias = transitoriaDepois[i] || transitoriaAntes;
    for (const parte of mencao[1].matchAll(/(\d{1,3})(?:\s*[º°]|o(?![a-z])|\s*-\s*([a-z])(?![a-z])|([a-z])(?![a-z]))?/g)) {
      const base = Number(parte[1]);
      const letra = parte[2] ?? parte[3];
      let numero: number;
      if (letra) {
        // A convenção do banco só representa letra em artigos a partir do 10.
        if (base < 10) continue;
        numero = base * 100 + (letra.charCodeAt(0) - 96);
      } else {
        numero = transitorias && base >= 1 && base <= 16 ? 9000 + base : base;
      }
      if (base >= 1 && !numeros.includes(numero)) numeros.push(numero);
    }
  });
  return numeros.slice(0, MAX_ARTIGOS_CITADOS);
}

type ArtigoDoChatbot = { artigo_numero: number | null; titulo: string | null; artigo_texto: string };

// Linhas de contexto do chatbot para os artigos citados, na ordem da pergunta. O texto
// vai com as quebras de linha dos incisos; o artigo que não existe é dito como tal,
// para o modelo não procurar a resposta em outro lugar.
export function linhasDosArtigosCitados(citados: number[], artigos: ArtigoDoChatbot[]): string[] {
  return citados.map((numero) => {
    const rotulo = rotuloArtigoLeiOrganica(numero);
    const artigo = artigos.find((a) => a.artigo_numero === numero);
    if (!artigo) return `- Art. ${rotulo}: não consta do texto da Lei Orgânica no portal.`;
    const texto = artigo.artigo_texto.replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
    const cortado = texto.length > LIMITE_TEXTO_ARTIGO_CHATBOT;
    const corpo = cortado
      ? `${texto.slice(0, LIMITE_TEXTO_ARTIGO_CHATBOT)} [texto cortado; íntegra em https://piracanjuba.ai/prefeitura/lei-organica]`
      : texto;
    return `- Art. ${rotulo}${artigo.titulo ? ` (${artigo.titulo})` : ""}:\n${corpo}`;
  });
}
