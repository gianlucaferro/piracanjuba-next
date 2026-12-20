// Comparação de valor que entra no resumo do contrato. Antes vinha pronta do navegador
// (`outlier_context`) e ia direto para o pedido à IA.
const VEZES = 10;

export function avisoValorAtipico(valor: unknown, mediana: unknown, total: number): string {
  const contrato = Number(valor);
  const meio = Number(mediana);
  if (!(contrato > 0) || !(meio > 0) || contrato < meio * VEZES) return "";
  const emReais = meio.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const vezes = (contrato / meio).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return `A mediana dos contratos é ${emReais}. Este contrato vale ${vezes} vezes a mediana, entre ${total.toLocaleString("pt-BR")} contratos com valor publicado.`;
}
