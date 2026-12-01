import { brazilDate } from "../../lib/civic-day.ts";

const superOfertas = {
  nome: "Super Ofertas",
  inicio: "2026-11-30",
  fim: "2026-12-03",
  produtos: [
    { nome: "Arroz Cristal, 5 kg", preco: "R$ 27,99 o pacote" },
    { nome: "Feijão carioca Taiti, 1 kg", preco: "R$ 6,99 o pacote" },
    { nome: "Filé de peito de frango", preco: "R$ 18,99 por kg" },
  ],
};

export function encarteVigente(agora: Date) {
  const dia = brazilDate(agora);
  return dia >= superOfertas.inicio && dia <= superOfertas.fim ? superOfertas : null;
}
