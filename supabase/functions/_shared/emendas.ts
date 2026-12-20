/** Regras do sync-emendas, separadas para terem teste (a fonte é o CKAN do Estado de Goiás). */

/**
 * Lê o valor da fonte nos dois formatos em que ela publica: "390000.0" e "390.000,00".
 * Até 2026-12-20 todo ponto era tratado como separador de milhar, e "390000.0" virava 3.900.000.
 */
export function valorDaFonte(valor: unknown): number {
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : 0;
  const texto = String(valor ?? "").replace(/[R$\s]/g, "");
  if (!texto) return 0;
  const milhar = texto.includes(",") || /^-?\d{1,3}(\.\d{3})+$/.test(texto);
  const numero = Number(milhar ? texto.replace(/\./g, "").replace(",", ".") : texto);
  return Number.isFinite(numero) ? numero : 0;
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

type LinhaDeEmenda = { ano: number; valor_pago: number | null };

/**
 * Diz quais anos podem ser trocados pelos dados novos. O banco tem emendas confirmadas nos pagamentos
 * do Estado que a fonte do sync não mostra; por isso o ano só é trocado quando a fonte traz pelo menos
 * a mesma quantidade de emendas e o mesmo valor pago.
 */
export function anosParaSubstituir(atuais: LinhaDeEmenda[], novos: LinhaDeEmenda[]) {
  const resumo = (linhas: LinhaDeEmenda[], ano: number) => {
    const doAno = linhas.filter((linha) => linha.ano === ano);
    return { quantidade: doAno.length, pago: doAno.reduce((soma, linha) => soma + Number(linha.valor_pago || 0), 0) };
  };
  const trocar: number[] = [];
  const manter: number[] = [];
  for (const ano of [...new Set(novos.map((linha) => linha.ano))].sort((a, b) => a - b)) {
    const antes = resumo(atuais, ano);
    const depois = resumo(novos, ano);
    const completo = depois.quantidade >= antes.quantidade && depois.pago >= antes.pago - 0.01;
    (completo ? trocar : manter).push(ano);
  }
  return { trocar, manter };
}
