import { ArrowUpRight } from "lucide-react";
import { encarteVigente } from "./encarte.ts";
import s from "./pagina.module.css";

export default function OfertasDoEncarte({ encarte }: { encarte: string }) {
  const edicao = encarteVigente(new Date());

  return (
    <section className={s.encarteAtual} aria-labelledby="titulo-encarte">
      <h3 id="titulo-encarte">{edicao?.nome ?? "Encarte das duas lojas"}</h3>
      {edicao ? (
        <>
          <p className={s.validadeEncarte}>
            De <time dateTime={edicao.inicio}>{edicao.inicio}</time> a <time dateTime={edicao.fim}>{edicao.fim}</time> nas lojas do Setor Floresta e do Centro, enquanto durarem os estoques.
          </p>
          <ul className={s.precos}>
            {edicao.produtos.map((produto) => (
              <li key={produto.nome}><span>{produto.nome}</span><strong>{produto.preco}</strong></li>
            ))}
          </ul>
        </>
      ) : (
        <p className={s.validadeEncarte}>Consulte no encarte do Floresta os produtos, os preços e a validade das campanhas das lojas do Setor Floresta e do Centro.</p>
      )}
      <a href={encarte} className={s.linkEncarte}>Consultar o encarte oficial <ArrowUpRight aria-hidden="true" /></a>
    </section>
  );
}
