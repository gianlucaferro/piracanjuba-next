import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown, ArrowUpRight, Beef, BookOpen, Carrot, Croissant, CupSoda,
  MapPin, Navigation, Phone, ShoppingBasket, Store,
} from "lucide-react";
import InstagramIcon from "@/components/icons/InstagramIcon";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { formatarTelefoneBr, linkWhatsapp } from "@/lib/whatsapp";
import Historia from "./Historia";
import s from "./pagina.module.css";

const marca = "Supermercado Floresta";
const caminho = "/supermercado";
const url = `https://piracanjuba.ai${caminho}`;
const ativos = "/empresas/supermercado";
const instagram = "https://www.instagram.com/supermercadoflorestaoficial/";
const encarte = "https://portal.qrofertas.com/supermercadofloresta/";
const titulo = "Supermercado em Cristianópolis | Supermercado Floresta";
const descricao = "Supermercado Floresta em Cristianópolis, GO. Consulte o endereço e o WhatsApp de cada loja, o encarte e a promoção de hortifrúti às terças e sextas.";
const lojas = [
  {
    id: "setor-floresta", numero: 1, bairro: "Setor Floresta",
    endereco: "Rua Jacarandá, quadra 7, lote 6",
    telefone: "(64) 3652-1563", tel: "+556436521563", whatsapp: "556436521563",
    mapaId: "ChIJramJQCizWJMR1bNpkfdz3IM", cid: "9501596820978643925",
  },
  {
    id: "centro", numero: 2, bairro: "Centro",
    endereco: "Rua Barão do Rio Branco, quadra 15, lote 4",
    telefone: "(64) 3652-1158", tel: "+556436521158", whatsapp: "5564992248479",
    mapaId: "ChIJ1-9PuNuyWJMRxD4N4tEP4v4", cid: "18366259624485404356",
  },
];

const base = pageMetadata({
  path: caminho, title: titulo, description: descricao,
  image: `https://piracanjuba.ai${ativos}/compartilhar-hortifruti.jpg`,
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
      contactPoint: { "@type": "ContactPoint", contactType: "Atendimento por WhatsApp", telephone: `+${loja.whatsapp}`, url: linkWhatsapp(loja.whatsapp) },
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
            <a href="#lojas">Lojas</a>
            <a href="#quem-somos">Quem somos</a>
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
            <p className={s.intro}>O Supermercado Floresta tem duas lojas em Cristianópolis, GO. Uma fica na Rua Jacarandá, no Setor Floresta, e a outra na Rua Barão do Rio Branco, no Centro. Você encontra açougue, padaria, hortifrúti, bebidas e mercearia.</p>
            <div className={s.acoes}>
              <a className={s.primario} href="#lojas"><MapPin aria-hidden="true" /> Ver as duas lojas</a>
              <a className={s.secundario} href="#promocoes">Ver promoções <ArrowDown aria-hidden="true" /></a>
            </div>
          </div>
          <div className={s.heroFoto}>
            <picture>
              <source media="(max-width: 720px)" srcSet={`${ativos}/hortifruti-floresta-mobile.webp`} width={960} height={480} />
              {/* A composição móvel tem um recorte próprio. */}
              <img
                src={`${ativos}/hortifruti-amplo.webp`}
                srcSet={`${ativos}/hortifruti-amplo-960.webp 960w, ${ativos}/hortifruti-amplo.webp 1536w`}
                sizes="(max-width: 900px) 50vw, (max-width: 1580px) 59vw, 920px"
                alt="Fatias de melancia sobre melões amarelos, ao lado de maçãs na banca de hortifrúti"
                width={1536} height={1024} fetchPriority="high"
              />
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
          <li><Croissant aria-hidden="true" /> Padaria</li>
          <li><CupSoda aria-hidden="true" /> Bebidas</li>
        </ul>
      </div>

      <section id="lojas" className={s.lojas} aria-labelledby="titulo-lojas">
        <div className={s.largura}>
          <p className={s.sobretitulo}><span aria-hidden="true" /> Nossas lojas</p>
          <h2 id="titulo-lojas">Endereços e telefones do Supermercado Floresta em Cristianópolis</h2>
          <p className={s.abertura}>Escolha a sua unidade para traçar a rota, ligar ou falar pelo WhatsApp.</p>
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
                    <a href={`tel:${loja.tel}`} aria-label={`Ligar para a loja ${loja.bairro}: ${loja.telefone}`}><Phone aria-hidden="true" /> {loja.telefone}</a>
                    <a className={s.whatsLoja} href={linkWhatsapp(loja.whatsapp)} aria-label={`WhatsApp ${formatarTelefoneBr(loja.whatsapp)}, loja ${loja.bairro}`}><WhatsAppIcon fill="currentColor" /> WhatsApp {formatarTelefoneBr(loja.whatsapp)}</a>
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </section>

      <section id="promocoes" className={s.promocoes} aria-labelledby="titulo-promocoes">
        <div className={s.largura}>
          <h2 id="titulo-promocoes">Promoções do Floresta</h2>
          <div className={s.gradePromocoes}>
            <div className={s.campanhas}>
              <div><h3>Hortifrúti às terças e sextas</h3><p>Consulte a sua unidade para saber quais frutas, verduras e legumes entram na promoção do dia.</p></div>
              <div><h3>Festival de Cervejas</h3><p>Para saber quais cervejas entram no festival e em que datas, fale com a sua unidade.</p></div>
              <div><h3>Fim de Semana da Economia</h3><p>Confira no encarte os produtos, os preços e a validade de cada edição.</p></div>
            </div>
            <section className={s.encarte} aria-labelledby="titulo-encarte">
              <h3 id="titulo-encarte">Encarte das duas lojas</h3>
              <p>Veja as ofertas do Setor Floresta e do Centro no encarte do supermercado.</p>
              <a href={encarte} className={s.linkEncarte}>Consultar o encarte oficial <ArrowUpRight aria-hidden="true" /></a>
            </section>
          </div>
        </div>
      </section>

      <Historia />

      <section className={s.contato} id="contato" aria-labelledby="titulo-contato">
        <div className={s.largura}>
          <div className={s.contatoChamada}>
            <p className={s.sobretitulo}><span aria-hidden="true" /> Atendimento</p>
            <h2 id="titulo-contato">Antes de fazer<br /> <em>as compras</em></h2>
            <h3>Qual é o horário da minha loja?</h3>
            <p>Para confirmar o horário de funcionamento, inclusive aos domingos e feriados, <a className={s.linkTelefone} href="#lojas">fale com a sua unidade</a>.</p>
            <h3>Quais vales-alimentação o Floresta aceita?</h3>
            <p>O encarte da loja informa que o Floresta aceita Alelo Alimentação, Ticket Alimentação e VR Vale-Alimentação. Também é possível pagar com Pix, dinheiro e cartões de crédito ou débito.</p>
          </div>
          <div className={s.canais}>
            {lojas.map((loja) => (
              <a key={loja.id} href={linkWhatsapp(loja.whatsapp)}><WhatsAppIcon fill="currentColor" /><span><strong>WhatsApp do {loja.bairro}</strong><small>{formatarTelefoneBr(loja.whatsapp)}</small></span><ArrowUpRight aria-hidden="true" /></a>
            ))}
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
