import { Archive, CalendarDays, Files, FileText, Info, Layers, Wallet } from "lucide-react";
import type { GrupoFolhaIndividual, RespostaResumoServidor } from "@/data/servidorResumoApi";
import { formatRemuneracaoPublicada } from "@/lib/formatters";

const categorias = {
  mensal: { titulo: "Salário mensal", icone: Wallet, cor: "border-[#15375c] bg-[#15375c] text-white dark:border-[#44698e] dark:bg-[#183b61]" },
  decimoTerceiro: { titulo: "13º salário", icone: Files, cor: "border-[#dfd6e9] bg-[#f8f5fb] text-[#563d7d] dark:border-[#4f425e] dark:bg-[#292335] dark:text-[#e1cafb]" },
  rescisoes: { titulo: "Rescisões", icone: Archive, cor: "border-border bg-card text-card-foreground" },
  outros: { titulo: "Outros pagamentos", icone: Layers, cor: "border-border bg-card text-card-foreground" },
};

type Categoria = keyof typeof categorias;
const ordem: Categoria[] = ["mensal", "decimoTerceiro", "rescisoes", "outros"];

function descreverDecimo(tipos: string[]) {
  if (tipos.length !== 1) return null;
  if (/^13º SALÁRIO ADIANTAMENTO\s*-\s*RPPS$/i.test(tipos[0])) return "Adiantamento do 13º (RPPS)";
  if (/^13º SALÁRIO ADIANTAMENTO$/i.test(tipos[0])) return "Adiantamento do 13º";
  return tipos[0];
}

function Pagamento({ categoria, grupo }: { categoria: Categoria; grupo: GrupoFolhaIndividual }) {
  const { titulo, icone: Icone, cor } = categorias[categoria];
  const mensal = categoria === "mensal";
  const decimo = categoria === "decimoTerceiro";
  const subtipo = decimo ? descreverDecimo(grupo.tipos) : null;
  const tiposPublicados = grupo.tipos.join(", ") || "Não informado";

  return (
    <section role="group" aria-label={titulo} className={`min-w-0 space-y-3 rounded-xl border p-4 sm:p-5 ${cor}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <h3 className="flex items-center gap-2 text-base font-semibold"><Icone size={18} aria-hidden="true" />{titulo}</h3>
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
          <CalendarDays size={15} aria-hidden="true" />Última competência com registro{" "}
          <time dateTime={grupo.competencia} className="font-semibold tabular-nums">{grupo.competencia}</time>
        </p>
      </div>
      {subtipo && <p className="text-sm">{subtipo}</p>}
      <dl className="flex flex-wrap gap-x-8 gap-y-3">
        {([["Líquido", grupo.liquido], ["Bruto", grupo.bruto]] as const).map(([rotulo, valor]) => (
          <div key={rotulo} className="min-w-0">
            <dt className="text-sm">{rotulo}</dt>
            <dd className={`font-semibold tracking-tight tabular-nums ${mensal ? "text-2xl sm:text-3xl" : "text-xl"}`}>
              {formatRemuneracaoPublicada(valor)}
            </dd>
          </div>
        ))}
      </dl>
      {!decimo && <p className="border-t border-current/25 pt-2 text-sm">Tipos publicados: <strong>{tiposPublicados}</strong></p>}
      {(decimo || grupo.registros > 1) && (
        <details className="border-t border-current/25 text-sm">
          <summary className="cursor-pointer rounded-sm py-3 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
            {grupo.registros > 1 ? `Ver ${grupo.registros} lançamentos` : "Detalhes do 13º salário"}
          </summary>
          {decimo && <p>Tipos publicados: <strong>{tiposPublicados}</strong></p>}
          {grupo.registros > 1 && (
            <ul className="mt-2 space-y-3">
              {grupo.lancamentos.map((item) => (
                <li key={item.id}>
                  <p className="font-semibold">{item.tipo_folha || "Tipo não informado"}</p>
                  <p>Líquido: {formatRemuneracaoPublicada(item.liquido)}</p>
                  <p>Bruto: {formatRemuneracaoPublicada(item.bruto)}</p>
                </li>
              ))}
            </ul>
          )}
        </details>
      )}
    </section>
  );
}

export default function ResumoIndividualPrefeitura({ dados }: { dados: RespostaResumoServidor }) {
  const folha = dados.resumo_folha;
  return (
    <div className="min-w-0 space-y-3 [overflow-wrap:anywhere]">
      {dados.servidor.cargo && <p className="text-base text-foreground/80">{dados.servidor.cargo}</p>}
      {(folha.semRegistroAtual || (folha.semMensalNaUltimaCompetencia && folha.ultimaCompetencia)) && (
        <div className="flex gap-2 rounded-lg border border-[#cfdae6] bg-[#eef3f8] p-3 text-sm text-[#304a62] dark:border-[#485e74] dark:bg-[#202f3e] dark:text-[#d5e3f1]">
          <Info size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-1.5">
            {folha.semRegistroAtual && <p>Não há registros disponíveis para este vínculo em <strong>{folha.competenciaAtual}</strong>.</p>}
            {folha.semMensalNaUltimaCompetencia && folha.ultimaCompetencia && (
              <p>Não há registro mensal para este vínculo em <strong>{folha.ultimaCompetencia}</strong>. Há registros em outras categorias nessa competência.</p>
            )}
          </div>
        </div>
      )}
      {ordem.map((categoria) => {
        const grupo = folha[categoria];
        return grupo && <Pagamento key={categoria} categoria={categoria} grupo={grupo} />;
      })}
      {ordem.filter((categoria) => categoria !== "outros" && !folha[categoria]).map((categoria) => {
        const { titulo, icone: Icone } = categorias[categoria];
        return (
          <div key={categoria} role="group" aria-label={titulo}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b pb-3 text-sm">
            <h3 className="inline-flex items-center gap-2 font-semibold"><Icone size={16} aria-hidden="true" />{titulo}</h3>
            <p className="text-foreground/75">Nenhum registro disponível nesta categoria.</p>
          </div>
        );
      })}
      <p className="text-sm text-foreground/75">Cada categoria mostra sua última competência com registro. A fonte pode complementar os valores publicados.</p>
      <details className="border-y">
        <summary className="cursor-pointer rounded-sm py-3 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
          <FileText size={16} className="mr-2 inline-block" aria-hidden="true" />Resumo em texto
        </summary>
        <p className="whitespace-pre-line pb-3 text-sm leading-relaxed">{dados.resumo}</p>
      </details>
    </div>
  );
}
