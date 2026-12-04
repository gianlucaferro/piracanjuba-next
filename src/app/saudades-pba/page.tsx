import { Mail } from "lucide-react";
import ArquivoDeNotas from "./ArquivoDeNotas";
import { CONTESTACAO_EMAIL } from "@/lib/contestacao";
import { breadcrumbJsonLd, jsonLdScript, pageMetadata } from "@/lib/seo";

const caminho = "/saudades-pba";

export const metadata = pageMetadata({
  title: "Saudades PBA | Notas de falecimento de Piracanjuba",
  description: "Consulte as notas de falecimento de Piracanjuba desde 2012, com datas e informações de velório e sepultamento divulgadas pelas funerárias, por páginas locais e pela imprensa.",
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
          As notas mais antigas vêm de páginas locais e da imprensa, sempre com o link da publicação original.
        </p>
        <a href={`mailto:${CONTESTACAO_EMAIL}?subject=Saudades%20PBA`}
          className="mt-4 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4">
          <Mail size={16} aria-hidden="true" /> Solicitar correção ou retirada
        </a>
      </header>

      <ArquivoDeNotas />
    </div>
  );
}
