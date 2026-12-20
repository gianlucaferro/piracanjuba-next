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
  if (typeof valor === "number") return valor;
  const texto = String(valor ?? "").replace(/[R$\s]/g, "");
  if (!texto || texto === "-") return 0;
  if (/^-?(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/.test(texto)) return Number(texto.replace(/\./g, "").replace(",", "."));
  if (/^-?\d+\.\d+$/.test(texto)) return Number(texto);
  throw new Error(`valor fora do formato esperado na fonte: "${texto}"`);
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

/**
 * Tira cópias da mesma emenda. Uma emenda pode ter mais de um processo (a 815 de 2023 pagou duas
 * escolas), então o processo entra na chave quando a fonte informa.
 */
export function semRepeticao<T extends RegistroDaFonte>(registros: T[]): T[] {
  const unicos = new Map<string, T>();
  for (const registro of registros) {
    const campoProcesso = Object.keys(registro).find((campo) => /processo/i.test(campo));
    const processo = campoProcesso ? String(registro[campoProcesso] ?? "").trim() : "";
    unicos.set(`${registro["Numero Emenda"]}|${registro["Exercicio (Ano)"]}|${processo}`, registro);
  }
  return [...unicos.values()];
}
