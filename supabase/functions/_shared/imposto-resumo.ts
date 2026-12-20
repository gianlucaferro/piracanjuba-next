// Pedido de explicação de um cartão de /arrecadacao. O cliente manda só o nome do cartão e o ano;
// os valores saem do banco. Antes os números (e qualquer texto) vinham do navegador e a resposta
// ficava no cache mostrado a todos.

type Linha = { tipo: string | null; categoria: string | null; ano: number | null; valor: unknown };

const PROPRIA = "receita_propria";
const daCategoria = (categoria: string) => (linha: Linha) => linha.categoria === categoria;

/** Rótulo do cartão (ArrecadacaoClient.tsx) e quais linhas ele soma. */
const CARTOES: Record<string, (linha: Linha) => boolean> = {
  "Receita Total": () => true,
  "Arrecadação Própria Total": (linha) => linha.tipo === PROPRIA,
  "ISSQN (ISS)": daCategoria("ISSQN"),
  ...Object.fromEntries(
    ["IPTU", "ITBI", "IRRF", "Taxas", "Contribuições", "Cota-parte IPVA", "Cota-parte ICMS", "FPM", "Cota-parte ITR", "FUNDEB"]
      .map((categoria) => [categoria, daCategoria(categoria)]),
  ),
};

export interface PedidoImposto {
  categoria: string;
  ano: number;
}

export function lerPedidoImposto(corpo: unknown, agora = new Date()): PedidoImposto | null {
  if (!corpo || typeof corpo !== "object") return null;
  const { categoria, anoAtual } = corpo as Record<string, unknown>;
  if (typeof categoria !== "string" || !Object.hasOwn(CARTOES, categoria)) return null;
  if (typeof anoAtual !== "number" || !Number.isInteger(anoAtual) || anoAtual < 2000 || anoAtual > agora.getUTCFullYear()) return null;
  return { categoria, ano: anoAtual };
}

export function totaisImposto(linhas: Linha[], { categoria, ano }: PedidoImposto): { atual: number; anterior: number } {
  const soma = (alvo: number) =>
    linhas.filter((linha) => linha.ano === alvo && CARTOES[categoria](linha)).reduce((total, linha) => total + (Number(linha.valor) || 0), 0);
  return { atual: soma(ano), anterior: soma(ano - 1) };
}

/** Chave do cache: muda com os valores, porque a arrecadação do ano corrente cresce a cada coleta. */
export function chaveImposto(categoria: string, { atual, anterior }: { atual: number; anterior: number }): string {
  return `${categoria}:${atual.toFixed(2)}:${anterior.toFixed(2)}`;
}
