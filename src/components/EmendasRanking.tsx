"use client";

import { useMemo } from "react";
import { Trophy } from "lucide-react";
import { rankingDeParlamentares } from "@/lib/emendas";

type EmendaRankingItem = {
  id: string;
  parlamentar_nome: string;
  parlamentar_esfera: string | null;
  valor_empenhado: number | null;
  valor_pago: number | null;
  objeto?: string | null;
  ano: number;
  fonte_url?: string | null;
  atualizado_em?: string;
};

function formatCurrencyShort(v: number) {
  if (v >= 1_000_000) return `R$ ${(v / 1_000_000).toFixed(1).replace(".", ",")} mi`;
  if (v >= 1_000) return `R$ ${(v / 1_000).toFixed(0)} mil`;
  return `R$ ${v.toFixed(0)}`;
}

interface Props {
  emendas: EmendaRankingItem[];
}

export default function EmendasRanking({ emendas }: Props) {
  const ranking = useMemo(
    () => rankingDeParlamentares(emendas).filter((r) => r.pago > 0).slice(0, 10),
    [emendas]
  );

  if (ranking.length === 0) return null;

  const maxValue = ranking[0]?.pago || 1;

  return (
    <div className="stat-card space-y-4">
      <div className="flex items-center gap-2">
        <Trophy className="w-5 h-5 text-primary" />
        <h2 className="font-bold text-foreground">Ranking de parlamentares</h2>
      </div>
      <p className="text-sm text-muted-foreground -mt-2">
        Até 10 deputados e senadores, do maior valor pago para o menor. Emenda de comissão conta para
        quem a apoiou. Emendas de bancada e do relator do orçamento aparecem só na lista abaixo.
      </p>

      {/* Legend */}
      <div className="flex gap-4 text-sm">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-primary" />
          <span className="text-muted-foreground">Estadual</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-accent" />
          <span className="text-muted-foreground">Federal</span>
        </div>
      </div>

      <div className="space-y-3">
        {ranking.map((r, i) => {
          const percent = Math.max(4, Math.round((r.pago / maxValue) * 100));
          return (
            <div key={r.nome} className="grid grid-cols-[minmax(96px,150px)_1fr] items-center gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {i + 1}. {r.nome}
                </p>
                <p className="text-xs text-muted-foreground capitalize">{r.esfera || "federal"}</p>
              </div>
              <div className="min-w-0">
                <div className="h-6 rounded-md bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-r-md ${r.esfera === "estadual" ? "bg-primary" : "bg-accent"}`}
                    style={{ width: `${percent}%` }}
                    aria-label={`${r.nome}: ${formatCurrencyShort(r.pago)} pagos`}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{formatCurrencyShort(r.pago)} pagos</span>
                  <span>{formatCurrencyShort(r.empenhado)} empenhados</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary list below chart */}
      <div className="space-y-1 pt-2 border-t border-border">
        {ranking.slice(0, 5).map((r, i) => (
          <div key={r.nome} className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              <span className="font-semibold text-foreground">{i + 1}º</span> {r.nome}
              <span className="text-muted-foreground/70 ml-1">({r.qtd} {r.qtd === 1 ? "registro" : "registros"})</span>
            </span>
            <span className="font-semibold text-foreground">{formatCurrencyShort(r.pago)} pagos</span>
          </div>
        ))}
      </div>
    </div>
  );
}
