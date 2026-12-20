// Comparação de valor que entra no resumo do contrato. Antes vinha pronta do navegador
// (`outlier_context`) e ia direto para o pedido à IA.
const VEZES = 10;

type Faixa = (de: number, ate: number) => PromiseLike<{ data: Array<{ valor: unknown }> | null; error: unknown }>;

/** Mediana lendo só os contratos do meio da ordem de valor. Sem contagem ou com falha na leitura, null. */
export async function medianaDe(total: number | null, faixa: Faixa): Promise<number | null> {
  if (!total) return null;
  const de = Math.floor((total - 1) / 2);
  const ate = Math.floor(total / 2);
  const { data, error } = await faixa(de, ate);
  if (error || data?.length !== ate - de + 1) return null;
  return data.reduce((soma, linha) => soma + Number(linha.valor), 0) / data.length;
}

export function avisoValorAtipico(valor: unknown, mediana: unknown, total: number): string {
  const contrato = Number(valor);
  const meio = Number(mediana);
  if (!(contrato > 0) || !(meio > 0) || contrato < meio * VEZES) return "";
  const emReais = meio.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const vezes = (contrato / meio).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return `A mediana dos contratos é ${emReais}. Este contrato vale ${vezes} vezes a mediana, entre ${total.toLocaleString("pt-BR")} contratos com valor publicado.`;
}
