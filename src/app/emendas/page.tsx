import { DollarSign } from "lucide-react";
import { pageMetadata } from "@/lib/seo";
import { fetchEmendas } from "@/lib/data/listings";
import { ehRepasseDoGoverno } from "@/lib/emendas";
import EmendasClient from "./EmendasClient";

export const metadata = pageMetadata({
  title: "Emendas Parlamentares para Piracanjuba GO",
  description:
    "Emendas parlamentares federais e estaduais destinadas a Piracanjuba: autor ou apoiador, valor empenhado, valor pago e objeto.",
  path: "/emendas",
});

export const revalidate = 3600;

function fmtBRL(n: number | string | null | undefined) {
  if (n == null) return "-";
  return Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default async function EmendasPage() {
  const emendas = await fetchEmendas();
  const nominais = emendas.filter((e) => !ehRepasseDoGoverno(e.parlamentar_nome));
  const totalPagoNominal = nominais.reduce((s, e) => s + Number(e.valor_pago || 0), 0);
  const anos = nominais.map((e) => Number(e.ano)).filter(Boolean);
  const periodo = anos.length > 0 ? ` de ${Math.min(...anos)} a ${Math.max(...anos)}` : "";

  return (
    <>
      <section className="bg-gradient-to-br from-primary/15 to-primary/5 border-b border-border">
        <div className="container py-10 md:py-14">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground flex items-center gap-3">
            <DollarSign className="w-8 h-8 text-primary" />
            Emendas Parlamentares
          </h1>
          <p className="mt-3 text-muted-foreground max-w-2xl">
            {nominais.length} registros de emendas para Piracanjuba{periodo}, somando {fmtBRL(totalPagoNominal)}{" "}
            pagos. São emendas de deputados, senadores, bancadas, comissões e do relator do orçamento. Para ver um
            ano só, use os filtros.
          </p>
        </div>
      </section>

      <div className="container py-8">
        <EmendasClient emendas={nominais} />
        <p className="mt-6 text-sm text-muted-foreground">
          Empenhado é o dinheiro reservado para a emenda. Pago é o que já foi enviado, à Prefeitura ou a entidades
          da cidade. O ano é o do orçamento: o pagamento pode ter saído depois. Emendas federais: Portal da
          Transparência, desde 2015, só com a parte de Piracanjuba. Emenda de comissão conta para o parlamentar
          que aparece como apoiador no registro oficial. O link de cada emenda federal mostra o valor total,
          que pode atender várias cidades. Emendas estaduais: Dados Abertos de Goiás, desde 2019. As
          emendas de 2015 a 2026 foram conferidas em 20 de dezembro de 2026, com pagamentos do Estado até 30 de
          novembro e da União até 16 de dezembro.
        </p>
      </div>
    </>
  );
}
