import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight, Beef, BookOpen, Carrot,
  MapPin, Navigation, Phone, ShoppingBasket, Store,
} from "lucide-react";
import InstagramIcon from "@/components/icons/InstagramIcon";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import s from "./pagina.module.css";

const marca = "Supermercado Floresta";
const caminho = "/supermercado";
const url = `https://piracanjuba.ai${caminho}`;
const ativos = "/empresas/supermercado";
const instagram = "https://www.instagram.com/supermercadoflorestaoficial/";
const whatsapp = "https://wa.me/556436521563";
const encarte = "https://portal.qrofertas.com/supermercadofloresta/";
const titulo = "Supermercado em Cristianópolis | Supermercado Floresta";
const descricao = "Encontre o Supermercado Floresta em Cristianópolis, GO. Veja endereço, telefone e rota das lojas do Setor Floresta e do Centro e consulte o encarte.";
const lojas = [
  {
    id: "setor-floresta", numero: 1, bairro: "Setor Floresta",
    endereco: "Rua Jacarandá, quadra 7, lote 6",
    telefone: "(64) 3652-1563", tel: "+556436521563",
    mapaId: "ChIJramJQCizWJMR1bNpkfdz3IM", cid: "9501596820978643925",
  },
  {
    id: "centro", numero: 2, bairro: "Centro",
    endereco: "Rua Barão do Rio Branco, quadra 15, lote 4",
    telefone: "(64) 3652-1158", tel: "+556436521158",
    mapaId: "ChIJ1-9PuNuyWJMRxD4N4tEP4v4", cid: "18366259624485404356",
  },
];

const base = pageMetadata({
  path: caminho, title: titulo, description: descricao,
  image: `https://piracanjuba.ai${ativos}/compartilhar.jpg`,
  imageAlt: "Supermercado Floresta em Cristianópolis, Goiás",
});
export const metadata: Metadata = {
  ...base,
  title: { absolute: titulo },
  other: {
    "geo.region": "BR-GO", "geo.placename": "Cristianópolis, Goiás",
    // O layout do portal define coordenadas de Piracanjuba. Esta página reúne duas lojas em outra cidade.
    "geo.position": [], ICBM: [],
  },
};

const esquema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage", "@id": `${url}#pagina`, url, name: titulo,
      description: descricao, inLanguage: "pt-BR", isPartOf: { "@id": "https://piracanjuba.ai/#website" },
      mainEntity: lojas.map(({ id }) => ({ "@id": `${url}#${id}` })),
      breadcrumb: { "@id": `${url}#navegacao` },
    },
    {
      "@type": "Organization", "@id": `${url}#marca`, name: marca,
      logo: `https://piracanjuba.ai${ativos}/floresta.webp`, sameAs: [instagram],
    },
    ...lojas.map((loja) => ({
      "@type": "GroceryStore", "@id": `${url}#${loja.id}`, url: `${url}#${loja.id}`,
      name: `${marca} - ${loja.bairro}`, parentOrganization: { "@id": `${url}#marca` },
      telephone: loja.tel, hasMap: `https://www.google.com/maps?cid=${loja.cid}`,
      address: {
        "@type": "PostalAddress", streetAddress: `${loja.endereco}, ${loja.bairro}`,
        addressLocality: "Cristianópolis", addressRegion: "GO", postalCode: "75230-000", addressCountry: "BR",
      },
    })),
    { ...breadcrumbJsonLd([{ name: "Piracanjuba.ai", path: "/" }, { name: marca, path: caminho }]), "@id": `${url}#navegacao` },
  ],
};

export default function SupermercadoFloresta() {
  return (
    <article className={s.pagina}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(esquema).replace(/</g, "\\u003c") }} />
      <div className={s.cabecalho}>
        <div className={s.largura}>
          <Image src={`${ativos}/floresta.webp`} alt={marca} width={1114} height={227} className={s.logo} sizes="(max-width: 420px) 148px, 206px" loading="eager" />
          <nav aria-label="Navegação do Supermercado Floresta">
            <a className={s.navLojas} href="#lojas">Lojas</a>
            <a className={s.navContato} href="#contato">Contato</a>
            <a className={s.navInsta} href={instagram}><InstagramIcon /> <span>Instagram</span></a>
          </nav>
        </div>
      </div>

      <header className={s.hero}>
        <div className={s.heroGrade}>
          <div className={s.heroTexto}>
            <p className={s.local}><MapPin aria-hidden="true" /> Cristianópolis, Goiás</p>
            <h1>Supermercado <em>em Cristianópolis</em></h1>
            <p className={s.intro}>No Supermercado Floresta, a compra do dia a dia tem dois endereços. Encontre sua loja no Setor Floresta ou no Centro.</p>
            <div className={s.acoes}>
              <a className={s.primario} href="#lojas"><MapPin aria-hidden="true" /> Ver as duas lojas</a>
              <a className={s.secundario} href={whatsapp}>WhatsApp do Setor Floresta <ArrowUpRight aria-hidden="true" /></a>
            </div>
          </div>
          <div className={s.heroFoto}>
            <picture>
              <source media="(max-width: 720px)" srcSet={`${ativos}/hortifruti-loja-mobile.webp`} width={960} height={480} />
              {/* A composição móvel tem um recorte próprio. */}
              <img src={`${ativos}/hortifruti-loja.webp`} alt="Melancias cortadas, melões amarelos e maçãs na banca de hortifrúti do Supermercado Floresta" width={960} height={840} fetchPriority="high" />
            </picture>
            <p className={s.selo}>Entrou Comprou<br />e Economizou!</p>
          </div>
        </div>
      </header>

      <div className={s.faixa}>
        <ul className={s.largura} aria-label="Setores do supermercado">
          <li><ShoppingBasket aria-hidden="true" /> Mercearia</li>
          <li><Carrot aria-hidden="true" /> Hortifrúti</li>
          <li><Beef aria-hidden="true" /> Açougue</li>
        </ul>
      </div>

      <section id="lojas" className={s.lojas} aria-labelledby="titulo-lojas">
        <div className={s.largura}>
          <p className={s.sobretitulo}><span aria-hidden="true" /> Nossas lojas</p>
          <h2 id="titulo-lojas">Onde encontrar o Floresta</h2>
          <p className={s.abertura}>Escolha a unidade em Cristianópolis para traçar a rota ou ligar direto para a loja.</p>
          <div className={s.enderecos}>
            {lojas.map((loja) => {
              const rota = new URL("https://www.google.com/maps/dir/");
              rota.search = new URLSearchParams({
                api: "1", destination: `${marca}, ${loja.bairro}, Cristianópolis, GO`,
                destination_place_id: loja.mapaId,
              }).toString();
              return (
                <section key={loja.id} id={loja.id} className={s.loja} aria-labelledby={`titulo-${loja.id}`}>
                  <div className={s.topoLoja}><p>Loja 0{loja.numero}</p><Store aria-hidden="true" /></div>
                  <h3 id={`titulo-${loja.id}`}>{loja.bairro}</h3>
                  <address>{loja.endereco}<br />{loja.bairro}, Cristianópolis, GO · CEP 75230-000</address>
                  <div className={s.contatosLoja}>
                    <a href={rota.href} aria-label={`Traçar rota para a loja ${loja.bairro}`}><Navigation aria-hidden="true" /> Traçar rota</a>
                    <a href={`tel:${loja.tel}`}><Phone aria-hidden="true" /> {loja.telefone}</a>
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </section>

      <section className={s.contato} id="contato" aria-labelledby="titulo-contato">
        <div className={s.largura}>
          <div className={s.contatoChamada}>
            <p className={s.sobretitulo}><span aria-hidden="true" /> Atendimento</p>
            <h2 id="titulo-contato">Antes de fazer<br /> <em>as compras</em></h2>
            <p>O Floresta aceita Pix, dinheiro e cartões de crédito e débito. Para confirmar o horário, inclusive aos domingos e feriados, consulte o <a className={s.linkTelefone} href="#lojas">telefone da sua unidade</a>.</p>
          </div>
          <div className={s.canais}>
            <a href={whatsapp}><WhatsAppIcon fill="currentColor" /><span><strong>WhatsApp do Setor Floresta</strong><small>(64) 3652-1563</small></span><ArrowUpRight aria-hidden="true" /></a>
            <a href={encarte}><BookOpen aria-hidden="true" /><span><strong>Consultar o encarte</strong><small>Ofertas das duas lojas, quando disponíveis</small></span><ArrowUpRight aria-hidden="true" /></a>
            <a href={instagram}><InstagramIcon /><span><strong>Seguir no Instagram</strong><small>@supermercadoflorestaoficial</small></span><ArrowUpRight aria-hidden="true" /></a>
          </div>
        </div>
      </section>
      <nav className={s.caminho} aria-label="Navegação estrutural">
        <div className={s.largura}><Link href="/">Piracanjuba.ai</Link><span aria-hidden="true">/</span><span aria-current="page">{marca}</span></div>
      </nav>
    </article>
  );
}
