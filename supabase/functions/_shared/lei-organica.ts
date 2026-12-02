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
