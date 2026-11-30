import { ExternalLink, Mail } from "lucide-react";
import { NOTAS_DE_FALECIMENTO } from "@/data/saudadesPba";
import { CONTESTACAO_EMAIL } from "@/lib/contestacao";
import { breadcrumbJsonLd, jsonLdScript, pageMetadata } from "@/lib/seo";

const caminho = "/saudades-pba";

export const metadata = pageMetadata({
  title: "Saudades PBA | Notas de falecimento de Piracanjuba",
  description: "Consulte as notas de falecimento de Piracanjuba, com fotos, datas e informações de velório e sepultamento divulgadas pelas funerárias da cidade.",
  path: caminho,
});

export default function SaudadesPbaPage() {
  return (
    <div className="container max-w-6xl py-8 md:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(breadcrumbJsonLd([
        { name: "Início", path: "/" },
        { name: "Saudades PBA", path: caminho },
      ]))} />

      <header className="mb-8 border-b pb-6 md:mb-10">
        <p className="mb-2 text-sm font-medium text-muted-foreground">Obituário de Piracanjuba</p>
        <h1 className="font-serif text-4xl tracking-tight md:text-5xl">Saudades PBA</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Notas de falecimento, locais e horários de despedida divulgados pelas funerárias da cidade.
        </p>
        <a href={`mailto:${CONTESTACAO_EMAIL}?subject=Saudades%20PBA`}
          className="mt-4 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4">
          <Mail size={16} aria-hidden="true" /> Solicitar correção ou retirada
        </a>
      </header>

      <ol aria-label="Notas de falecimento" className="grid items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
        {NOTAS_DE_FALECIMENTO.map((nota) => {
          const origem = `https://www.instagram.com/p/${nota.publicacao}/`;
          const ancora = `nota-${nota.publicacao}`;
          const mensagem = `${nota.nome} | Saudades PBA\nhttps://piracanjuba.ai${caminho}#${ancora}`;
          return (
            <li key={nota.publicacao} id={ancora} className="min-w-0 scroll-mt-20">
              <article className="overflow-hidden rounded-xl border bg-card">
                <header className="space-y-2 p-4 sm:p-5">
                  <h2 className="font-serif text-2xl leading-tight">{nota.nome}</h2>
                  <p className="text-sm">Falecimento em <time dateTime={nota.falecimento}>{nota.falecimento}</time></p>
                </header>
                {/* Reserva o espaço da arte e dos controles antes do carregamento para
                    manter a nota compartilhada no lugar quando o link inclui sua âncora. */}
                <div className="relative bg-white pb-[calc(135%+210px)]">
                  <iframe
                    title={`Nota original com a foto de ${nota.nome}`}
                    src={`${origem}embed/`}
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="absolute inset-0 h-full w-full border-0"
                  />
                </div>
                <div className="space-y-4 p-4 sm:p-5">
                  <dl className="space-y-3 text-sm leading-relaxed">
                    <div><dt className="font-semibold">Velório</dt><dd>{nota.velorio}</dd></div>
                    {nota.sepultamento && (
                      <div><dt className="font-semibold">Sepultamento</dt><dd>{nota.sepultamento}</dd></div>
                    )}
                  </dl>
                  <p className="border-t pt-3 text-sm text-muted-foreground">
                    Nota da {nota.funeraria}.{" "}
                    <a href={origem} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-foreground underline underline-offset-4">
                      Ver no Instagram <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </p>
                  <a href={`https://wa.me/?text=${encodeURIComponent(mensagem)}`}
                    aria-label={`Compartilhar a nota de ${nota.nome} no WhatsApp`}
                    className="inline-flex text-sm font-medium underline underline-offset-4">
                    Compartilhar no WhatsApp
                  </a>
                </div>
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
