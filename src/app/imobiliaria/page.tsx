import type { Metadata } from "next";
import Image from "next/image";
import localFont from "next/font/local";
import Link from "next/link";
import {
  ArrowLeft, ArrowUpRight, BadgeCheck, Building2, Calculator, ClipboardCheck, Clock, FileCheck, Globe,
  Handshake, House, KeyRound, Landmark, LandPlot, MapPin, Navigation, Plus, Tractor,
} from "lucide-react";
import BarraWhatsappEmpresa from "@/components/empresas/BarraWhatsappEmpresa";
import InstagramIcon from "@/components/icons/InstagramIcon";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { formatarTelefoneBr, linkWhatsapp } from "@/lib/whatsapp";
import s from "./pagina.module.css";

const titulos = localFont({
  src: "../manicure/fontes/outfit.woff2",
  weight: "400 800",
  display: "swap",
  variable: "--david-titulo",
});
const texto = localFont({
  src: "../manicure/fontes/figtree.woff2",
  weight: "400 800",
  display: "swap",
  variable: "--david-texto",
});

// Dados públicos conferidos em 2026-12-04: site davidimoveis.com (páginas Imobiliária, Correspondente e
// loteamentos), Instagram @imobiliariadavidimoveis (bio e legendas), página no Facebook e perfil no
// Google Maps (endereço, telefone, horário e coordenadas). A foto da fachada foi enviada pelo operador.
const portal = "https://piracanjuba.ai";
const caminho = "/imobiliaria";
const url = portal + caminho;
const imagens = "/empresas/david-imoveis";
const nome = "David Imóveis";
const telefone = "5564992130208";
const site = "https://davidimoveis.com/";
const instagram = "https://www.instagram.com/imobiliariadavidimoveis/";
const facebook = "https://www.facebook.com/davidbastosimoveis/";
const mapa = "https://www.google.com/maps?cid=9788447027475331913";
const coordenadas = { latitude: -17.303, longitude: -49.022 };
const waze = `https://waze.com/ul?ll=${coordenadas.latitude},${coordenadas.longitude}&navigate=yes`;
const rua = "Av. Antônio Batista Arantes, 160";
const bairro = "Centro";
const cep = "75640-000";
const ID_BOTAO_TOPO = "whatsapp-topo";

const whatsapp = linkWhatsapp(telefone, "Olá, David Imóveis! Vi a página de vocês no Piracanjuba.ai e estou procurando um imóvel em Piracanjuba. Procuro:");
const whatsappFinanciamento = linkWhatsapp(telefone, "Olá, David Imóveis! Vi a página no Piracanjuba.ai e quero simular o financiamento de uma casa. A renda da minha família é de R$ ___ por mês.");
const whatsappMcmv = linkWhatsapp(telefone, "Olá, David Imóveis! Vi a página no Piracanjuba.ai e quero saber se me encaixo no Minha Casa Minha Vida. A renda da minha família é de R$ ___ por mês.");
const whatsappVender = linkWhatsapp(telefone, "Olá, David Imóveis! Vi a página no Piracanjuba.ai e quero vender meu imóvel. Ele fica no bairro ___ e é:");

// Faixas do Minha Casa, Minha Vida (áreas urbanas): Portaria MCID nº 333, de 30 de março de 2026, e
// tetos de valor das Faixas 3 e 4 aprovados pelo Conselho Curador do FGTS em 24 de março de 2026.
// Conferidos nas páginas do Ministério das Cidades e da Secom em 2026-12-04.
const fonteMcmv = "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/habitacao/programa-minha-casa-minha-vida/sobre-o-minha-casa-minha-vida-1";
const fonteTetos = "https://www.gov.br/cidades/pt-br/assuntos/noticias-1/noticia-mcid-n-2037";

const titulo = "Imobiliária em Piracanjuba | David Imóveis, Correspondente Caixa";
const descricao = "Imobiliária em Piracanjuba: compra, venda e aluguel de casas, lotes e imóveis rurais, com financiamento Caixa e Minha Casa Minha Vida no mesmo escritório.";

const destaques = [
  { icone: Landmark, texto: "Correspondente Caixa Aqui" },
  { icone: BadgeCheck, texto: "Mais de 18 anos no mercado imobiliário" },
  { icone: Clock, texto: "Segunda a sexta, das 8h\u00a0às\u00a017h" },
];

const servicos = [
  {
    icone: House,
    titulo: "Casas à venda",
    texto: "Casas em Piracanjuba para quem quer sair do aluguel ou mudar de bairro, com a simulação do financiamento antes de fechar negócio.",
  },
  {
    icone: LandPlot,
    titulo: "Lotes e loteamentos",
    texto: "Terrenos para construir a casa do seu jeito, como os do loteamento Jardim Europa, com lotes a partir de 250 m².",
  },
  {
    icone: Tractor,
    titulo: "Chácaras e imóveis rurais",
    texto: "Chácaras e áreas rurais em Piracanjuba e região. Procura fazenda? Diga o tamanho e a região que você quer.",
  },
  {
    icone: KeyRound,
    titulo: "Aluguel",
    texto: "Casas e imóveis comerciais para alugar. Conte o bairro e o valor que cabe no seu orçamento.",
  },
  {
    icone: Handshake,
    titulo: "Venda do seu imóvel",
    texto: "Quer vender? A imobiliária anuncia o imóvel e acompanha cada etapa da venda, com atendimento e orientação.",
  },
  {
    icone: Building2,
    titulo: "Imóveis comerciais",
    texto: "Pontos comerciais e galpões para abrir ou ampliar o seu negócio em Piracanjuba.",
  },
];

// Lista da página "Correspondente" do site davidimoveis.com, conferida em 2026-12-04.
const operacoesCaixa = [
  "Crédito imobiliário SBPE e FGTS: contratação e portabilidade",
  "Minha Casa Minha Vida",
  "Consórcio imobiliário",
  "Crédito Real Fácil Caixa, com garantia de imóvel",
  "Seguro residencial",
];

const etapas = [
  {
    icone: Calculator,
    titulo: "Simulação",
    texto: "Com a renda da família e o valor do imóvel, a equipe simula a entrada e as parcelas.",
  },
  {
    icone: FileCheck,
    titulo: "Documentos",
    texto: "A imobiliária indica os documentos necessários e confere a papelada antes do envio.",
  },
  {
    icone: Landmark,
    titulo: "Análise da Caixa",
    texto: "A Caixa analisa o crédito da família e o imóvel. A aprovação depende dessa análise.",
  },
  {
    icone: KeyRound,
    titulo: "Contrato e chaves",
    texto: "Com o crédito aprovado, vêm a assinatura do contrato e o registro no cartório.",
  },
];

const faixas = [
  { faixa: "Faixa 1", renda: "Até R$\u00a03.200", teto: "Conforme a cidade" },
  { faixa: "Faixa 2", renda: "De R$\u00a03.200,01 a R$\u00a05.000", teto: "Conforme a cidade" },
  { faixa: "Faixa 3", renda: "De R$\u00a05.000,01 a R$\u00a09.600", teto: "Até R$\u00a0400\u00a0mil" },
  { faixa: "Faixa 4 (classe média)", renda: "De R$\u00a09.600,01 a R$\u00a013.000", teto: "Até R$\u00a0600\u00a0mil" },
];

const conferir = [
  { titulo: "Estrutura", texto: "Rachaduras, infiltração, telhado e piso." },
  { titulo: "Elétrica e hidráulica", texto: "Fiação, quadro de luz, encanamento e vazamentos." },
  { titulo: "Documentação", texto: "Matrícula do imóvel no cartório e situação do vendedor." },
  { titulo: "Localização", texto: "Distância de escola, comércio e trabalho, e a rua em dia de chuva." },
  { titulo: "Reformas", texto: "Quanto vai custar deixar a casa do jeito que você precisa." },
];

const perguntas = [
  {
    pergunta: "Qual imobiliária em Piracanjuba faz financiamento pela Caixa?",
    resposta: "A David Imóveis, no Centro de Piracanjuba, é Correspondente Caixa Aqui. No escritório, ela encaminha o financiamento habitacional pelo SBPE e pelo FGTS, o Minha Casa Minha Vida, a portabilidade do crédito imobiliário e o consórcio imobiliário.",
  },
  {
    pergunta: "Como funciona o financiamento de uma casa em Piracanjuba?",
    resposta: "Primeiro vem a simulação, com a renda da família e o valor do imóvel. Depois a imobiliária reúne os documentos, a Caixa analisa o crédito e o imóvel e, com a aprovação, o contrato é assinado e registrado no cartório.",
  },
  {
    pergunta: "Quem tem direito ao Minha Casa Minha Vida?",
    resposta: "Nas áreas urbanas, famílias com renda bruta mensal de até R$ 13.000, divididas em quatro faixas: até R$ 3.200 (Faixa 1), até R$ 5.000 (Faixa 2), até R$ 9.600 (Faixa 3) e até R$ 13.000 (Faixa 4), segundo a Portaria MCID nº 333, de 30 de março de 2026.",
  },
  {
    pergunta: "Qual o valor máximo do imóvel no Minha Casa Minha Vida?",
    resposta: "Até R$ 400 mil na Faixa 3 e até R$ 600 mil na Faixa 4. Nas Faixas 1 e 2, o teto varia conforme a cidade. Na simulação, a David Imóveis confere em qual faixa a sua família e o imóvel se encaixam.",
  },
  {
    pergunta: "A aprovação do financiamento é garantida?",
    resposta: "Não. O financiamento depende da análise de crédito da Caixa e das regras de cada linha e do programa. A imobiliária ajuda a preparar o pedido, mas quem aprova é o banco.",
  },
  {
    pergunta: "A David Imóveis tem casas para alugar em Piracanjuba?",
    resposta: "Sim. A imobiliária trabalha com aluguel de imóveis residenciais e comerciais. Pergunte pelo WhatsApp quais estão disponíveis no bairro que você procura.",
  },
  {
    pergunta: "A David Imóveis vende lotes?",
    resposta: "Sim. O site da imobiliária apresenta o loteamento Jardim Europa, em Piracanjuba, com lotes a partir de 250 m². Consulte pelo WhatsApp os lotes disponíveis e as condições de pagamento.",
  },
  {
    pergunta: "Quero vender meu imóvel. Como faço?",
    resposta: "Mande pelo WhatsApp o tipo de imóvel, o bairro e fotos, se tiver. A David Imóveis anuncia o imóvel e acompanha a venda até o fechamento.",
  },
  {
    pergunta: "Onde fica a David Imóveis e qual é o horário?",
    resposta: `Na ${rua}, ${bairro}, em Piracanjuba (GO). O escritório abre de segunda a sexta, das 8h às 17h.`,
  },
];

const compartilhamento = {
  url: portal + imagens + "/compartilhar.jpg", width: 1200, height: 630,
  alt: "Logo da David Imóveis, a fachada do escritório e o texto Imobiliária em Piracanjuba",
};
const base = pageMetadata({ title: titulo, description: descricao, path: caminho, image: compartilhamento.url, imageAlt: compartilhamento.alt });
export const metadata: Metadata = {
  ...base,
  title: { absolute: titulo },
  openGraph: { ...base.openGraph, images: [compartilhamento] },
  twitter: { ...base.twitter, card: "summary_large_image", images: [compartilhamento] },
  other: {
    "geo.region": "BR-GO", "geo.placename": "Piracanjuba, Goiás",
    "geo.position": coordenadas.latitude + ";" + coordenadas.longitude,
    ICBM: coordenadas.latitude + ", " + coordenadas.longitude,
  },
};

const cidade = (nomeCidade: string) => ({ "@type": "City", name: nomeCidade, containedInPlace: { "@type": "State", name: "Goiás" } });

const esquema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage", "@id": url + "#pagina", url, name: titulo, description: descricao,
      inLanguage: "pt-BR", isPartOf: { "@id": portal + "/#website" }, citation: [fonteMcmv, fonteTetos],
      mainEntity: { "@id": url + "#imobiliaria" }, breadcrumb: { "@id": url + "#navegacao" },
    },
    {
      "@type": "RealEstateAgent", "@id": url + "#imobiliaria", name: nome,
      alternateName: ["Imobiliária David Imóveis", "David Imóveis.com"], url, mainEntityOfPage: { "@id": url + "#pagina" },
      description: descricao, slogan: "O imóvel que você procura, com a garantia que você merece",
      image: portal + imagens + "/fachada.webp", logo: portal + imagens + "/logo.png",
      telephone: "+" + telefone, sameAs: [site, instagram, facebook], hasMap: mapa,
      address: {
        "@type": "PostalAddress", streetAddress: rua + ", " + bairro,
        addressLocality: "Piracanjuba", addressRegion: "GO", postalCode: cep, addressCountry: "BR",
      },
      geo: { "@type": "GeoCoordinates", ...coordenadas },
      areaServed: [cidade("Piracanjuba"), cidade("Goiânia"), cidade("Caldas Novas")],
      openingHoursSpecification: [
        { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "08:00", closes: "17:00" },
      ],
      knowsAbout: [
        "Compra e venda de imóveis", "Aluguel de imóveis", "Financiamento habitacional", "Minha Casa Minha Vida",
        "Correspondente Caixa Aqui", "Loteamentos", "Imóveis rurais",
      ],
      hasOfferCatalog: {
        "@type": "OfferCatalog", name: "Serviços imobiliários e financeiros",
        itemListElement: [
          ...servicos.map(({ titulo: item, texto: detalhe }) => ({
            "@type": "Offer", itemOffered: { "@type": "Service", name: item, description: detalhe },
          })),
          ...operacoesCaixa.map((item) => ({
            "@type": "Offer", itemOffered: { "@type": "Service", name: item, provider: { "@type": "BankOrCreditUnion", name: "Caixa Econômica Federal" } },
          })),
        ],
      },
    },
    {
      "@type": "FAQPage", "@id": url + "#perguntas", url,
      mainEntity: perguntas.map((p) => ({
        "@type": "Question", name: p.pergunta, acceptedAnswer: { "@type": "Answer", text: p.resposta },
      })),
    },
    {
      ...breadcrumbJsonLd([{ name: "Início", path: "/" }, { name: "Zap PBA", path: "/zap-pba" }, { name: "Imobiliária em Piracanjuba", path: caminho }]),
      "@id": url + "#navegacao",
    },
  ],
};

export default function DavidImoveis() {
  return (
    <article className={`${titulos.variable} ${texto.variable} ${s.pagina}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(esquema).replace(/</g, "\\u003c") }} />

      <header className={s.capa}>
        <div className={s.miolo}>
          <div className={s.topo}>
            <Link href="/zap-pba"><ArrowLeft size={15} aria-hidden="true" /> Guia Zap PBA</Link>
            <nav aria-label="Nesta página">
              <a href="#imoveis">Imóveis</a><a href="#financiamento">Financiamento</a>
              <a href="#minha-casa-minha-vida">Minha Casa Minha Vida</a><a href="#escritorio">Escritório</a>
            </nav>
          </div>
          <div className={s.capaGrade}>
            <div className={s.abertura}>
              <Image src={imagens + "/logo.webp"} width={960} height={408} alt="David Imóveis.com"
                className={s.logo} loading="eager" />
              <h1>Imobiliária em Piracanjuba <span>compra, venda, aluguel e financiamento da casa própria</span></h1>
              <p className={s.lide}>
                A David Imóveis tem escritório no {bairro} de Piracanjuba e mais de 18 anos no mercado imobiliário. Como
                Correspondente Caixa Aqui, cuida no mesmo lugar da escolha do imóvel e do financiamento, inclusive pelo
                Minha Casa Minha Vida.
              </p>
              <div className={s.acoes}>
                <a id={ID_BOTAO_TOPO} href={whatsapp} className={s.botao}><WhatsAppIcon fill="currentColor" /> Falar pelo WhatsApp</a>
                <a href="#financiamento" className={s.atalho}><Calculator size={18} aria-hidden="true" /> Simular financiamento</a>
              </div>
            </div>
            <figure className={s.fachada}>
              <div className={s.moldura}>
                <Image src={imagens + "/fachada.webp"} width={416} height={738} preload
                  sizes="(max-width: 640px) 70vw, 340px"
                  alt="Fachada da David Imóveis em Piracanjuba: totem branco com a faixa azul Imobiliária e o logo David Imóveis.com" />
              </div>
              <figcaption>
                <MapPin size={17} aria-hidden="true" />
                <span>{rua} · {bairro}</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </header>

      <div className={s.faixa}>
        <ul className={s.miolo + " " + s.destaques}>
          {destaques.map(({ icone: Icone, texto: item }) => (
            <li key={item}><Icone size={20} strokeWidth={1.9} aria-hidden="true" /> {item}</li>
          ))}
        </ul>
      </div>

      <section id="imoveis" className={s.servicos} aria-labelledby="titulo-imoveis">
        <div className={s.miolo}>
          <div className={s.cabecalho}>
            <p className={s.antetitulo}>Imóveis em Piracanjuba e região</p>
            <h2 id="titulo-imoveis">Comprar, vender ou alugar <em>com quem conhece a cidade</em></h2>
            <p>A David Imóveis trabalha com imóveis residenciais, comerciais e rurais em Piracanjuba, Goiânia, Caldas Novas e região.</p>
          </div>
          <ul className={s.grade}>
            {servicos.map(({ icone: Icone, titulo: item, texto: detalhe }) => (
              <li key={item}>
                <span className={s.icone}><Icone size={24} strokeWidth={1.7} aria-hidden="true" /></span>
                <h3>{item}</h3>
                <p>{detalhe}</p>
              </li>
            ))}
          </ul>
          <p className={s.vender}>
            <Handshake size={19} aria-hidden="true" /> Tem um imóvel para vender?{" "}
            <a href={whatsappVender}>Conte para a David Imóveis pelo WhatsApp <ArrowUpRight size={15} aria-hidden="true" /></a>
          </p>
        </div>
      </section>

      <section id="financiamento" className={s.financiamento} aria-labelledby="titulo-financiamento">
        <div className={s.miolo}>
          <div className={s.financiamentoGrade}>
            <div>
              <p className={s.antetituloClaro}><Landmark size={17} aria-hidden="true" /> Correspondente Caixa Aqui</p>
              <h2 id="titulo-financiamento">Financiamento de casa em Piracanjuba <em>no escritório da imobiliária</em></h2>
              <p className={s.textoClaro}>
                A David Imóveis é Correspondente Caixa Aqui autorizado. Na prática, a simulação, os documentos e o
                acompanhamento do pedido de financiamento ficam no mesmo escritório do {bairro} onde você escolhe o imóvel.
              </p>
              <a href={whatsappFinanciamento} className={s.botaoClaro}><WhatsAppIcon fill="currentColor" /> Simular meu financiamento</a>
            </div>
            <div className={s.operacoes}>
              <h3>Operações da Caixa no escritório</h3>
              <ul>
                {operacoesCaixa.map((item) => <li key={item}><span aria-hidden="true">✓</span> {item}</li>)}
              </ul>
              <p className={s.nota}>
                Também no escritório: empréstimo consignado para aposentados do INSS e servidores públicos de Piracanjuba
                e do Estado de Goiás, conta corrente, cartão de crédito e consórcio de veículo.
              </p>
            </div>
          </div>
          <ol className={s.etapas} aria-label="Etapas do financiamento">
            {etapas.map(({ icone: Icone, titulo: item, texto: detalhe }, indice) => (
              <li key={item}>
                <span className={s.numero}>{indice + 1}</span>
                <Icone size={24} strokeWidth={1.7} aria-hidden="true" />
                <h3>{item}</h3>
                <p>{detalhe}</p>
              </li>
            ))}
          </ol>
          <p className={s.ressalva}>Financiamento sujeito à análise de crédito da Caixa e às regras de cada linha e programa.</p>
        </div>
      </section>

      <section id="minha-casa-minha-vida" className={s.mcmv} aria-labelledby="titulo-mcmv">
        <div className={s.miolo + " " + s.mcmvGrade}>
          <div>
            <p className={s.antetitulo}>Programa do governo federal</p>
            <h2 id="titulo-mcmv">Minha Casa Minha Vida <em>em Piracanjuba</em></h2>
            <p className={s.paragrafo}>
              No Minha Casa Minha Vida, os juros do financiamento dependem da faixa de renda da família: quanto menor a
              renda, menor a taxa. A David Imóveis ajuda a encontrar um imóvel que se encaixe no programa e cuida da
              papelada até a aprovação do financiamento.
            </p>
            <p className={s.paragrafo}>
              Na Faixa 1, parte das moradias vem de empreendimentos subsidiados, com cadastro feito pela prefeitura.
            </p>
            <a href={whatsappMcmv} className={s.botao}><WhatsAppIcon fill="currentColor" /> Saber se me encaixo</a>
          </div>
          <div className={s.tabelaCaixa}>
            <table className={s.tabela}>
              <caption>Faixas do programa nas áreas urbanas</caption>
              <thead>
                <tr><th scope="col">Faixa</th><th scope="col">Renda bruta da família por mês</th><th scope="col">Valor do imóvel</th></tr>
              </thead>
              <tbody>
                {faixas.map(({ faixa, renda, teto }) => (
                  <tr key={faixa}><th scope="row">{faixa}</th><td data-rotulo="Renda bruta da família por mês">{renda}</td><td data-rotulo="Valor do imóvel">{teto}</td></tr>
                ))}
              </tbody>
            </table>
            <div className={s.fontes}>
              <a href={fonteMcmv}>Faixas de renda: Portaria MCID nº 333, de 30 de março de 2026 <ArrowUpRight size={14} aria-hidden="true" /></a>
              <a href={fonteTetos}>Tetos de valor das Faixas 3 e 4: Ministério das Cidades <ArrowUpRight size={14} aria-hidden="true" /></a>
            </div>
          </div>
        </div>
      </section>

      <section className={s.conferir} aria-labelledby="titulo-conferir">
        <div className={s.miolo}>
          <div className={s.cabecalho}>
            <p className={s.antetitulo}><ClipboardCheck size={16} aria-hidden="true" /> O barato pode sair caro</p>
            <h2 id="titulo-conferir">Antes de comprar, <em>confira o imóvel</em></h2>
            <p>O preço não deve ser o único critério. Uma oferta aparentemente vantajosa pode esconder gastos que só aparecem depois da mudança.</p>
          </div>
          <ul className={s.lista}>
            {conferir.map(({ titulo: item, texto: detalhe }) => (
              <li key={item}><strong>{item}</strong><span>{detalhe}</span></li>
            ))}
          </ul>
        </div>
      </section>

      <section id="escritorio" className={s.escritorio} aria-labelledby="titulo-escritorio">
        <div className={s.miolo + " " + s.escritorioGrade}>
          <div className={s.endereco}>
            <p className={s.antetitulo}><MapPin size={16} aria-hidden="true" /> Escritório em Piracanjuba</p>
            <h2 id="titulo-escritorio">No {bairro}, na avenida Antônio Batista Arantes</h2>
            <address>{rua}<br />{bairro}, Piracanjuba (GO)<br />CEP {cep}</address>
            <div className={s.acoesEndereco}>
              <a href={waze} className={s.botao}><Navigation size={17} aria-hidden="true" /> Abrir rota no Waze</a>
              <a href={mapa} className={s.link}>Ver no Google Maps <ArrowUpRight size={15} aria-hidden="true" /></a>
            </div>
          </div>
          <dl className={s.dados}>
            <div>
              <dt><Clock size={17} aria-hidden="true" /> Horário</dt>
              <dd>
                <table className={s.horarios}>
                  <caption className={s.somenteLeitor}>Horário do escritório</caption>
                  <tbody>
                    <tr><th scope="row">Segunda a sexta</th><td>8h às 17h</td></tr>
                    <tr><th scope="row">Sábado e domingo</th><td>Fechado</td></tr>
                  </tbody>
                </table>
              </dd>
            </div>
            <div>
              <dt><WhatsAppIcon fill="currentColor" /> WhatsApp</dt>
              <dd><a className={s.telefone} href={whatsapp}>{formatarTelefoneBr(telefone)} <ArrowUpRight size={18} aria-hidden="true" /></a></dd>
            </div>
            <div>
              <dt><InstagramIcon width={17} height={17} /> Redes e site</dt>
              <dd className={s.redes}>
                <a className={s.link} href={instagram}>@imobiliariadavidimoveis <ArrowUpRight size={15} aria-hidden="true" /></a>
                <a className={s.link} href={facebook}>Facebook <ArrowUpRight size={15} aria-hidden="true" /></a>
                <a className={s.link} href={site}><Globe size={15} aria-hidden="true" /> davidimoveis.com <ArrowUpRight size={15} aria-hidden="true" /></a>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section id="perguntas" className={s.perguntas} aria-labelledby="titulo-perguntas">
        <div className={s.miolo + " " + s.perguntasGrade}>
          <div className={s.cabecalho}>
            <h2 id="titulo-perguntas">Perguntas <em>frequentes</em></h2>
            <p>Dúvidas comuns de quem procura imobiliária, financiamento e Minha Casa Minha Vida em Piracanjuba.</p>
          </div>
          <div className={s.listaPerguntas}>
            {perguntas.map(({ pergunta, resposta }) => (
              <details key={pergunta}>
                <summary>{pergunta}<Plus size={19} aria-hidden="true" /></summary>
                <p>{resposta}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className={s.convite} aria-labelledby="titulo-convite">
        <div className={s.miolo + " " + s.conviteGrade}>
          <Image src={imagens + "/logo-claro.webp"} width={960} height={408} alt="" className={s.logoConvite} />
          <div>
            <h2 id="titulo-convite">Seu próximo imóvel <em>começa aqui</em></h2>
            <p>Diga pelo WhatsApp o que você procura, o bairro e a faixa de valor. A equipe responde com as opções e a simulação.</p>
          </div>
          <a href={whatsapp} className={s.botaoClaro}><WhatsAppIcon fill="currentColor" /> Falar com a David Imóveis</a>
        </div>
        <p className={s.miolo + " " + s.rodapeMarca}>{nome} · Imobiliária e Correspondente Caixa Aqui em Piracanjuba (GO)</p>
      </section>

      <BarraWhatsappEmpresa alvoId={ID_BOTAO_TOPO}>
        <a href={whatsapp} className={s.botaoBarra}><WhatsAppIcon fill="currentColor" /> Falar pelo WhatsApp</a>
      </BarraWhatsappEmpresa>
      {/* A barra nasce escondida (sem piscar na carga) e quem está sem JavaScript a recebe por esta regra. */}
      <noscript>
        <style>{"[data-barra-empresa]{translate:none;transform:none}"}</style>
      </noscript>
    </article>
  );
}
