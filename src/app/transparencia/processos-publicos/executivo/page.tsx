import Link from "next/link";
import { ArrowLeft, Scale } from "lucide-react";
import { pageMetadata } from "@/lib/seo";
import { fetchPessoasPublicasResumo, fetchProcessosDoExecutivo } from "@/lib/data/processos-publicos";
import ProcessosPanel from "@/components/processos/ProcessosPanel";

export const metadata = pageMetadata({
  title: "Processos judiciais da prefeita e do vice de Piracanjuba",
  description:
    "Processos judiciais públicos em que a prefeita e o vice-prefeito de Piracanjuba GO são autores ou réus, com tribunal, assunto, situação e último andamento.",
  path: "/transparencia/processos-publicos/executivo",
});

export const revalidate = 3600;

const CHEFIA = [
  { cargo: "prefeito", ancora: "prefeita", rotulo: "Prefeita" },
  { cargo: "vice_prefeito", ancora: "vice-prefeito", rotulo: "Vice-prefeito" },
];

export default async function ProcessosExecutivoPage() {
  const [pessoas, processos] = await Promise.all([fetchPessoasPublicasResumo(), fetchProcessosDoExecutivo()]);

  return (
    <div className="container py-6 md:py-10 space-y-8 max-w-4xl">
      <header className="space-y-3">
        <Link
          href="/transparencia/processos-publicos"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4" /> Todos os agentes públicos
        </Link>
        <h1 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-2">
          <Scale className="w-7 h-7 text-amber-600 shrink-0" />
          Processos judiciais da prefeita e do vice
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Processos públicos em que a prefeita ou o vice-prefeito aparecem como autor ou réu. Ser parte em um
          processo não significa culpa nem irregularidade. Ações contra atos da Prefeitura, como mandados de
          segurança, costumam incluir quem ocupa o cargo, e processos anteriores ao mandato também entram na lista.
        </p>
      </header>

      {CHEFIA.map(({ cargo, ancora, rotulo }) => {
        const pessoa = pessoas.find((p) => p.cargo_categoria === cargo);
        if (!pessoa) return null;
        return (
          <section key={cargo} id={ancora} className="scroll-mt-20 space-y-3">
            <h2 className="text-lg font-semibold text-foreground">
              {rotulo}: {pessoa.nome}
            </h2>
            {processos ? (
              <ProcessosPanel
                processos={processos.filter((p) => p.pessoa_id === pessoa.id)}
                nomePessoa={pessoa.nome_publico || pessoa.nome}
                ultimaAtualizacao={pessoa.ultima_atualizacao}
              />
            ) : (
              <p className="stat-card text-sm text-muted-foreground">
                Não foi possível carregar os processos agora. Tente de novo mais tarde.
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}
