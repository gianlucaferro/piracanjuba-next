/** Regras do sync-emendas, separadas para terem teste (a fonte é o CKAN do Estado de Goiás). */

/**
 * Último ano conferido à mão, pagamento por pagamento, em 2026-12-20. A rotina não mexe nele nem nos
 * anteriores: a fonte dela traz autor errado e deixa de fora pagamentos que o Estado confirma.
 */
export const ULTIMO_ANO_CONFERIDO = 2026;

/**
 * Lê o valor da fonte nos dois formatos em que ela publica: "390000.0" e "390.000,00".
 * Até 2026-12-20 todo ponto era tratado como separador de milhar, e "390000.0" virava 3.900.000.
 * Texto que não é número para a carga, em vez de virar zero.
 */
export function valorDaFonte(valor: unknown): number {
  const texto = String(valor ?? "").replace(/[R$\s]/g, "");
  if (!texto || texto === "-") return 0;
  const milhar = typeof valor !== "number" && /^-?(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/.test(texto);
  const numero = Number(milhar ? texto.replace(/\./g, "").replace(",", ".") : /^-?\d+(\.\d+)?$/.test(texto) ? texto : NaN);
  if (!Number.isFinite(numero)) throw new Error(`valor fora do formato esperado na fonte: "${texto.slice(0, 40)}"`);
  return numero;
}

/** Ano com quatro dígitos. Sem ele, a carga para: antes, o ano ilegível virava o ano atual. */
export function anoDaFonte(valor: unknown): number {
  const texto = String(valor ?? "").trim();
  if (!/^20\d{2}$/.test(texto)) throw new Error(`ano fora do formato esperado na fonte: "${texto}"`);
  return Number(texto);
}

const semAcento = (texto: string) => texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Nome civil (como a fonte passou a publicar em 2025) para o nome parlamentar usado pela Alego. */
const NOME_PARLAMENTAR: Record<string, string> = {
  "amilton batista de faria filho": "Amilton Filho",
  "anderson teodoro da cunha": "Anderson Teodoro",
  "andre luiz gomes gontijo": "André do Premium",
  "bruno regiany peixoto pimenta": "Bruno Peixoto",
  "cristiano galindo de carvalho": "Cristiano Galindo",
  "george morais ferreira": "Dr. George Morais",
  "henrique cesar": "Henrique César",
  "leda borges": "Lêda Borges",
  "lincoln graziani pereira da rocha": "Lincoln Tejota",
  "lineu olimpio": "Lineu Olímpio",
  "maria euzebia de lima": "Bia de Lima",
  "veter martins morais": "Veter Martins",
};

export function nomeDoParlamentar(bruto: string): string {
  const nome = (bruto || "").trim().replace(/\s+/g, " ");
  const conhecido = NOME_PARLAMENTAR[semAcento(nome)];
  if (conhecido) return conhecido;
  return nome
    .split(" ")
    .map((palavra) =>
      /^(da|de|do|das|dos|e)$/i.test(palavra)
        ? palavra.toLowerCase()
        : palavra.charAt(0).toUpperCase() + palavra.slice(1).toLowerCase()
    )
    .join(" ");
}

type RegistroDaFonte = Record<string, unknown>;

/** Arquivo de um ano já conferido à mão, pelo nome. Sem ano no nome, precisa ser lido. */
export function recursoConferido(nome: string): boolean {
  const anos = (nome.match(/20\d{2}/g) || []).map(Number);
  return anos.length > 0 && anos.every((ano) => ano <= ULTIMO_ANO_CONFERIDO);
}

const COLUNAS = ["Exercicio (Ano)", "Numero Emenda", "Autor (Deputado)", "Valor Empenho", "OP (Saldo)"];

/** Coluna que mudou de nome para a carga: lida como vazia, a emenda entraria com R$ 0 pago. */
export function exigirColunas(registro: RegistroDaFonte): void {
  const faltam = COLUNAS.filter((coluna) => !(coluna in registro));
  if (faltam.length > 0) throw new Error(`a fonte mudou, faltam as colunas: ${faltam.join(", ")}`);
}

/**
 * Tira só cópias idênticas. A mesma emenda pode ter vários pagamentos legítimos (a 815 de 2023 pagou
 * duas escolas; a 106, três fornecedores no mesmo processo), e todos contam.
 */
export function semRepeticao<T extends RegistroDaFonte>(registros: T[]): T[] {
  const unicos = new Map<string, T>();
  for (const registro of registros) {
    const conteudo = Object.entries(registro).filter(([campo]) => campo !== "_id").sort(([a], [b]) => a.localeCompare(b));
    unicos.set(JSON.stringify(conteudo), registro);
  }
  return [...unicos.values()];
}
