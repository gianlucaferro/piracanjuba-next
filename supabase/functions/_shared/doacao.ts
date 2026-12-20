// Origin é texto livre fora do navegador: sem esta lista, dava para criar um pagamento verdadeiro do
// Piracanjuba.ai que devolvia a pessoa a um site de terceiro.
const ORIGENS = ["https://piracanjuba.ai", "https://www.piracanjuba.ai"];

/** Endereço do próprio site para onde o Stripe devolve quem doou. */
export function origemDeRetorno(origem: string | null): string {
  return ORIGENS.find((permitida) => permitida === origem) ?? ORIGENS[0];
}
