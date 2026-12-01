import { ArrowUpRight } from "lucide-react";
import { encarteVigente } from "./encarte";
import s from "./pagina.module.css";

export default function OfertasDoEncarte({ encarte }: { encarte: string }) {
  const edicao = encarteVigente(new Date());
  const link = <a href={encarte} className={s.linkEncarte}>Consultar o encarte oficial <ArrowUpRight aria-hidden="true" /></a>;

  if (!edicao) return link;

  return (
    <section className={s.encarteAtual} aria-labelledby="titulo-encarte">
      <h3 id="titulo-encarte">{edicao.nome}</h3>
      <p className={s.validadeEncarte}>
        De <time dateTime={edicao.inicio}>{edicao.inicio}</time> a <time dateTime={edicao.fim}>{edicao.fim}</time> nas lojas do Setor Floresta e do Centro, enquanto durarem os estoques.
      </p>
      <ul className={s.precos}>
        {edicao.produtos.map((produto) => (
          <li key={produto.nome}><span>{produto.nome}</span><strong>{produto.preco}</strong></li>
        ))}
      </ul>
      {link}
    </section>
  );
}
