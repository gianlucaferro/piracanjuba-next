import type { Metadata } from "next";
import Image from "next/image";
import localFont from "next/font/local";
import Link from "next/link";
import {
  ArrowLeft, ArrowUpRight, CalendarCheck, Clock, CloudRain, Footprints, Layers, MapPin, MessageCircle,
  Plus, Ruler, Scale, ScanSearch, ShieldCheck, Stethoscope, Tractor, TriangleAlert, Wheat,
} from "lucide-react";
import BarraWhatsappEmpresa from "@/components/empresas/BarraWhatsappEmpresa";
import InstagramIcon from "@/components/icons/InstagramIcon";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { formatarTelefoneBr, linkWhatsapp } from "@/lib/whatsapp";
import s from "./pagina.module.css";

const titulos = localFont({
  src: "../../impressao3d/fontes/barlow-condensed-bold.woff2",
  weight: "700",
  display: "swap",
  variable: "--wr-titulo",
});
const texto = localFont({
  src: [
    { path: "../../superfrio-ar-condicionado/fontes/barlow-400.woff2", weight: "400" },
    { path: "../../superfrio-ar-condicionado/fontes/barlow-700.woff2", weight: "700" },
  ],
  display: "swap",
  variable: "--wr-texto",
});

// Dados públicos conferidos em 2026-12-04: Instagram @wiltoncascoswr (desde 2015, Piracanjuba e
// região, WhatsApp), perfil da empresa no Google (endereço, horário e coordenadas) e cadastro
// do CNPJ. Fontes técnicas e lista de cidades documentadas em docs/cascos-wr.md.
const portal = "https://piracanjuba.ai";
const caminho = "/zap-pba/cascos-wr";
const url = portal + caminho;
const imagens = "/empresas/casqueamento";
const nome = "Cascos WR";
const cnpj = "44.515.491/0001-89";
const telefone = "5564992642081";
const instagram = "https://www.instagram.com/wiltoncascoswr/";
const mapa = "https://www.google.com/maps?cid=15516597587999668848";
const coordenadas = { latitude: -17.3039769, longitude: -49.0162388 };
const rua = "Rua Elesbão Dias Pinheiro, 100";
const bairro = "Centro";
const cep = "75640-132";
const ID_BOTAO_TOPO = "whatsapp-topo";

const whatsapp = linkWhatsapp(telefone, "Olá, Cascos WR! Vi a página de casqueamento no Piracanjuba.ai e quero agendar um casqueamento. A fazenda fica em ___ e são ___ animais.");
const whatsappMancando = linkWhatsapp(telefone, "Olá, Cascos WR! Vi a página no Piracanjuba.ai. Tenho vaca mancando e preciso de atendimento. A fazenda fica em ___ e são ___ vacas com problema.");
const whatsappOrcamento = linkWhatsapp(telefone, "Olá, Cascos WR! Vi a página no Piracanjuba.ai e quero um orçamento de casqueamento. A fazenda fica em ___ e são ___ animais.");

// Fontes técnicas citadas na página, conferidas no texto original em 2026-12-04.
const fonteSenar = "https://www.sistemafaep.org.br/wp-content/uploads/2026/02/PR.0132-Casqueamento-Bovinos_web.pdf";
const fonteMsd = "https://www.msdvetmanual.com/pt/musculoskeletal-system/claudica%C3%A7%C3%A3o-em-bovinos/componentes-de-um-programa-de-casqueamento-em-bovinos";

const titulo = "Casqueamento Bovino em Piracanjuba e Região | Cascos WR";
const descricao = "Casqueamento bovino na fazenda, em Piracanjuba (GO), Morrinhos, Caldas Novas, Bela Vista, Pontalina, Pires do Rio e região. Podologia bovina desde 2015.";

// Cidades atendidas, na lista do operador (2026-12-04), com a sede municipal pelas coordenadas
// do IBGE. Trevo Floresta, povoado de Piracanjuba, entra no texto e fica fora do mapa.
// "rotulo" posiciona o nome em volta do ponto no mapa.
type Rotulo = "direita" | "esquerda" | "acima" | "abaixo";
type Cidade = { nome: string; lat: number; lon: number; rotulo: Rotulo };
const centro = { lat: -17.302, lon: -49.017 };
const cidades: Cidade[] = [
  { nome: "Bela Vista de Goiás", lat: -16.9693, lon: -48.9513, rotulo: "direita" },
  { nome: "Hidrolândia", lat: -16.9626, lon: -49.2265, rotulo: "esquerda" },
  { nome: "Professor Jamil", lat: -17.2497, lon: -49.244, rotulo: "abaixo" },
  { nome: "Mairipotaba", lat: -17.2975, lon: -49.4898, rotulo: "esquerda" },
  { nome: "Pontalina", lat: -17.5225, lon: -49.4489, rotulo: "esquerda" },
  { nome: "Morrinhos", lat: -17.7334, lon: -49.1059, rotulo: "esquerda" },
  { nome: "Rio Quente", lat: -17.774, lon: -48.7725, rotulo: "abaixo" },
  { nome: "Caldas Novas", lat: -17.7441, lon: -48.6246, rotulo: "direita" },
  { nome: "Água Limpa", lat: -18.0771, lon: -48.7603, rotulo: "direita" },
  { nome: "Cristianópolis", lat: -17.1987, lon: -48.7034, rotulo: "acima" },
  { nome: "Santa Cruz de Goiás", lat: -17.3155, lon: -48.4809, rotulo: "abaixo" },
  { nome: "Pires do Rio", lat: -17.3019, lon: -48.2768, rotulo: "direita" },
  { nome: "Orizona", lat: -17.0334, lon: -48.2964, rotulo: "direita" },
];
const nomesCidades = cidades.map((c) => c.nome).sort((a, b) => a.localeCompare(b, "pt-BR"));
const listaCidades = nomesCidades.slice(0, -1).join(", ") + " e " + nomesCidades.at(-1);

// Projeção simples em quilômetros, com Piracanjuba no centro do mapa.
function noMapa(lat: number, lon: number) {
  return {
    x: (lon - centro.lon) * Math.cos(centro.lat * (Math.PI / 180)) * 111.32,
    y: -(lat - centro.lat) * 110.574,
  };
}

const numeros = [
  { valor: "7 mm", texto: "é quanto a parede do casco cresce por mês" },
  { valor: "3 mm", texto: "é quanto a sola cresce por mês" },
  { valor: "4 a 6 meses", texto: "intervalo indicado para examinar e casquear vacas de leite" },
  { valor: "3 a 4 meses", texto: "para vacas que já tiveram lesão no casco" },
];

const porque = [
  {
    icone: Scale,
    titulo: "Peso bem dividido",
    texto: "O casqueamento equilibra o apoio entre as duas unhas de cada pata. Com o peso dividido, a vaca pisa firme e o casco sofre menos pressão.",
  },
  {
    icone: Ruler,
    titulo: "Casco no tamanho certo",
    texto: "Quando o desgaste não acompanha o crescimento, o casco fica comprido e muda o ângulo da pata. O corte devolve a forma e a postura.",
  },
  {
    icone: ScanSearch,
    titulo: "Problema visto cedo",
    texto: "No casqueamento, cada casco é lavado e examinado. Ferida, rachadura e deformação aparecem antes de a vaca começar a mancar.",
  },
  {
    icone: ShieldCheck,
    titulo: "Menos vaca mancando",
    texto: "O casqueamento preventivo é uma das principais estratégias contra a manqueira, a claudicação, segundo o Manual MSD de Veterinária.",
  },
];

const sinais = [
  "Vaca mancando ou poupando uma das patas",
  "Passo curto, costas arqueadas ou peso jogado para uma unha",
  "Casco comprido, torto ou com a ponta virada para cima",
  "Ferida, inchaço ou mau cheiro entre as unhas",
];

const problemas = [
  {
    icone: Wheat,
    titulo: "Laminite bovina",
    texto: "Inflamação dentro do casco ligada sobretudo à dieta: pouca fibra e excesso de energia e de carboidratos. É um dos problemas de casco mais importantes nas fazendas de leite de alta produção.",
  },
  {
    icone: CloudRain,
    titulo: "Dermatite digital e interdigital",
    texto: "Infecções da pele do casco e do espaço entre as unhas, favorecidas por umidade, barro e esterco. No período chuvoso, o risco para o rebanho leiteiro aumenta.",
  },
  {
    icone: Layers,
    titulo: "Úlcera de sola",
    texto: "Lesão na sola, nos pontos de maior pressão. O casqueamento alivia a unha machucada, deixando o peso do animal sobre a unha sadia.",
  },
  {
    icone: Footprints,
    titulo: "Piso, cascalho e barro",
    texto: "Piso escorregadio, cascalho nos corredores, barro em volta dos bebedouros e pasto alagado machucam e amolecem o casco.",
  },
];

const etapas = [
  { icone: MessageCircle, titulo: "Chame no WhatsApp", texto: "Diga a cidade da fazenda, quantos animais são e se há vaca mancando." },
  { icone: CalendarCheck, titulo: "Dia combinado", texto: "Vocês combinam a data da visita. O atendimento é de segunda a sábado." },
  { icone: Tractor, titulo: "Animal contido no tronco", texto: "Cada vaca entra no tronco de casqueamento, que a mantém firme durante o trabalho, com segurança para ela e para a equipe." },
  { icone: ScanSearch, titulo: "Exame e casqueamento", texto: "Os cascos são limpos, examinados e aparados, com atenção às unhas que precisam de correção." },
];

const perguntas = [
  {
    pergunta: "O que é casqueamento bovino?",
    resposta: "É o corte e o nivelamento dos cascos de vacas e bois. O casqueador apara o excesso de casco e equilibra o apoio entre as duas unhas de cada pata, o que previne lesões e ajuda a tratar as que já existem.",
  },
  {
    pergunta: "Quanto custa o casqueamento bovino?",
    resposta: `O valor depende do número de animais, da distância até a fazenda e de quantas vacas têm lesão no casco. Peça o orçamento à Cascos WR pelo WhatsApp ${formatarTelefoneBr(telefone)}, informando a cidade e o tamanho do lote.`,
  },
  {
    pergunta: "De quanto em quanto tempo devo casquear as vacas?",
    resposta: "Em vacas de leite, a referência é examinar os cascos e, se preciso, casquear a cada 4 a 6 meses. Vacas que já tiveram lesão no casco pedem intervalos de 3 a 4 meses. O piso, o manejo e a idade do animal também contam.",
  },
  {
    pergunta: "Qual a melhor época para o casqueamento preventivo?",
    resposta: "A cartilha de casqueamento do SENAR-PR indica, de preferência, o início do período seco da vaca. O Manual MSD de Veterinária cita também antes do primeiro parto e entre 60 e 150 dias de lactação.",
  },
  {
    pergunta: "O que é podologia bovina?",
    resposta: "É a área que cuida da saúde dos cascos dos bovinos: prevenção, casqueamento e acompanhamento das lesões. O casqueamento é o principal procedimento da podologia bovina.",
  },
  {
    pergunta: "Minha vaca está mancando. O que fazer?",
    resposta: "Peça o exame do casco logo. As doenças do casco evoluem rápido, e o SENAR-PR orienta examinar ao menor sinal de manqueira. Quando a lesão pede medicamento, o tratamento é definido com o médico-veterinário da fazenda.",
  },
  {
    pergunta: "O casqueamento é só para gado de leite?",
    resposta: "É rotina nas fazendas de leite. No gado de corte, costuma ser feito para tratar animais que mancam. Converse com a Cascos WR sobre o seu rebanho.",
  },
  {
    pergunta: "Quais cidades a Cascos WR atende?",
    resposta: `Piracanjuba, a zona rural e Trevo Floresta, além de ${listaCidades}. Se a fazenda fica em outra cidade, consulte pelo WhatsApp.`,
  },
  {
    pergunta: "Como agendar o casqueamento?",
    resposta: `Pelo WhatsApp ${formatarTelefoneBr(telefone)} ou pelo Instagram @wiltoncascoswr, de segunda a sábado, das 7h às 17h. Informe a cidade, o número de animais e se há vaca mancando.`,
  },
];

const compartilhamento = {
  url: portal + "/marcas-zap/compartilhar/cascos-wr.jpg?v=2", width: 1200, height: 630,
  alt: "Logo da Cascos WR, casqueador trabalhando numa vaca no tronco e o texto Casqueamento bovino em Piracanjuba e região",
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

const areaAtendida = [
  { "@type": "City", name: "Piracanjuba", containedInPlace: { "@type": "State", name: "Goiás" } },
  { "@type": "Place", name: "Trevo Floresta", containedInPlace: { "@type": "City", name: "Piracanjuba" } },
  ...nomesCidades.map((cidade) => ({ "@type": "City", name: cidade, containedInPlace: { "@type": "State", name: "Goiás" } })),
];

const esquema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage", "@id": url + "#pagina", url, name: titulo, description: descricao,
      inLanguage: "pt-BR", isPartOf: { "@id": portal + "/#website" },
      primaryImageOfPage: portal + imagens + "/atendimento-no-tronco.webp",
      citation: [fonteSenar, fonteMsd],
      about: { "@id": url + "#servico" },
      mainEntity: { "@id": url + "#empresa" }, breadcrumb: { "@id": url + "#navegacao" },
    },
    {
      "@type": "LocalBusiness", "@id": url + "#empresa", name: nome,
      alternateName: ["Cascos WR Podologia Bovina", "Cascos WR Conforto Animal"],
      url, mainEntityOfPage: { "@id": url + "#pagina" },
      description: "Casqueamento bovino e podologia bovina na fazenda, em Piracanjuba (GO) e região, desde 2015.",
      slogan: "A saúde do rebanho começa pelos cascos.",
      logo: portal + imagens + "/logo-512.png",
      image: ["atendimento-no-tronco", "manejo-no-galpao", "detalhe-do-casco", "equipe", "profissional-em-campo"]
        .map((foto) => portal + imagens + "/" + foto + ".webp"),
      telephone: "+" + telefone, sameAs: [instagram], hasMap: mapa,
      taxID: cnpj, foundingDate: "2015",
      founder: { "@id": url + "#wilton" },
      address: {
        "@type": "PostalAddress", streetAddress: rua + ", " + bairro,
        addressLocality: "Piracanjuba", addressRegion: "GO", postalCode: cep, addressCountry: "BR",
      },
      geo: { "@type": "GeoCoordinates", ...coordenadas },
      areaServed: areaAtendida,
      openingHoursSpecification: [
        { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "07:00", closes: "17:00" },
      ],
      knowsAbout: ["Casqueamento bovino", "Podologia bovina", "Casqueamento preventivo", "Laminite bovina", "Dermatite digital", "Claudicação em bovinos"],
      makesOffer: { "@type": "Offer", itemOffered: { "@id": url + "#servico" } },
    },
    {
      "@type": "Service", "@id": url + "#servico", name: "Casqueamento bovino",
      serviceType: "Casqueamento bovino",
      alternateName: ["Podologia bovina", "Casqueamento de vacas", "Casqueamento de bovinos", "Casqueamento preventivo"],
      description: "Casqueamento preventivo e cuidado dos cascos de vacas que já mancam, com o animal contido no tronco, na fazenda do cliente.",
      provider: { "@id": url + "#empresa" }, areaServed: areaAtendida,
    },
    {
      "@type": "Person", "@id": url + "#wilton", name: "Wilton Rodrigues da Silva",
      jobTitle: "Casqueador", worksFor: { "@id": url + "#empresa" }, sameAs: [instagram],
    },
    {
      "@type": "FAQPage", "@id": url + "#perguntas", url,
      mainEntity: perguntas.map((p) => ({
        "@type": "Question", name: p.pergunta, acceptedAnswer: { "@type": "Answer", text: p.resposta },
      })),
    },
    {
      ...breadcrumbJsonLd([{ name: "Início", path: "/" }, { name: "Zap PBA", path: "/zap-pba" }, { name: "Cascos WR", path: caminho }]),
      "@id": url + "#navegacao",
    },
  ],
};

/** Pegada de bovino, as duas unhas do casco, como no selo da marca. */
function Pegada({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M11 2.5C7.2 2.5 4.6 7 4.6 12.4c0 5 2 9.1 4.9 9.1 1 0 1.5-.8 1.5-2.1Z" />
      <path fill="currentColor" d="M13 2.5c3.8 0 6.4 4.5 6.4 9.9 0 5-2 9.1-4.9 9.1-1 0-1.5-.8-1.5-2.1Z" />
    </svg>
  );
}

/** Manchas de vaca holandesa, desenhadas em SVG, só como enfeite. */
function Manchas({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M58 18c26-10 58 2 66 26s-6 44-30 54-52 4-62-18 0-52 26-62Z" />
      <path fill="currentColor" d="M150 92c18-4 38 8 38 28s-14 34-32 32-30-12-30-30 6-26 24-30Z" />
      <path fill="currentColor" d="M44 136c14-2 26 8 24 22s-14 20-26 18-18-12-16-22 6-16 18-18Z" />
    </svg>
  );
}

function MapaCidades() {
  const deslocamento: Record<Rotulo, { dx: number; dy: number; ancora: "start" | "end" | "middle" }> = {
    direita: { dx: 3.4, dy: 1.7, ancora: "start" },
    esquerda: { dx: -3.4, dy: 1.7, ancora: "end" },
    acima: { dx: 0, dy: -3.6, ancora: "middle" },
    abaixo: { dx: 0, dy: 6.8, ancora: "middle" },
  };
  const pontos = cidades.map((c) => ({ ...c, ...noMapa(c.lat, c.lon) }));
  // Enquadramento calculado pelas cidades, com folga para os nomes à esquerda e à direita.
  const xs = pontos.map((p) => p.x).concat(0);
  const ys = pontos.map((p) => p.y).concat(0);
  const minX = Math.min(...xs) - 42;
  const maxX = Math.max(...xs) + 36;
  const minY = Math.min(...ys) - 12;
  const maxY = Math.max(...ys) + 12;
  return (
    <svg className={s.mapa} viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} role="img"
      aria-labelledby="mapa-titulo mapa-descricao">
      <title id="mapa-titulo">Mapa das cidades atendidas pela Cascos WR</title>
      <desc id="mapa-descricao">
        Piracanjuba no centro, ligada por linhas às cidades atendidas: {listaCidades}.
      </desc>
      {pontos.map((p) => (
        <line key={"l" + p.nome} x1={0} y1={0} x2={p.x} y2={p.y} className={s.rota} />
      ))}
      {pontos.map((p) => {
        const rotulo = deslocamento[p.rotulo];
        return (
          <g key={p.nome}>
            <circle cx={p.x} cy={p.y} r={1.9} className={s.pontoDestaque} />
            <text x={p.x + rotulo.dx} y={p.y + rotulo.dy} textAnchor={rotulo.ancora} className={s.cidadeRotulo}>{p.nome}</text>
          </g>
        );
      })}
      <circle r="4.2" className={s.centroAnel} />
      <circle r="2.4" className={s.centro} />
      <text y="-6.5" textAnchor="middle" className={s.centroRotulo}>Piracanjuba</text>
    </svg>
  );
}

export default function Casqueamento() {
  return (
    <article className={`${titulos.variable} ${texto.variable} ${s.pagina}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(esquema).replace(/</g, "\\u003c") }} />

      <header className={s.capa}>
        <div className={s.miolo}>
          <div className={s.topo}>
            <Link href="/zap-pba"><ArrowLeft size={15} aria-hidden="true" /> Guia Zap PBA</Link>
            <nav aria-label="Nesta página">
              <a href="#por-que">Por que casquear</a><a href="#quando">Quando</a><a href="#cidades">Cidades</a><a href="#perguntas">Dúvidas</a>
            </nav>
          </div>
          <div className={s.capaGrade}>
            <div className={s.abertura}>
              <Image src={imagens + "/logo.webp"} width={720} height={720} alt="Cascos WR, podologia bovina"
                className={s.logo} loading="eager" unoptimized />
              <p className={s.credencial}><Pegada className={s.pegadaPequena} /> Podologia bovina · Desde 2015</p>
              <h1>Casqueamento bovino <span>em Piracanjuba e região</span></h1>
              <p className={s.lide}>
                A Cascos WR faz o casqueamento preventivo do rebanho e cuida das vacas que já estão mancando, na sua fazenda
                e com o animal contido no tronco. Atende Piracanjuba, a zona rural e cidades da região, como Morrinhos,
                Bela Vista de Goiás, Caldas Novas e Pires do Rio.
              </p>
              <div className={s.acoes}>
                <a id={ID_BOTAO_TOPO} href={whatsapp} className={s.botao}><WhatsAppIcon fill="currentColor" /> Agendar casqueamento</a>
                <a href="#cidades" className={s.atalho}><MapPin size={17} aria-hidden="true" /> Ver cidades atendidas</a>
              </div>
              <ul className={s.destaques}>
                <li><Pegada className={s.pegadaPequena} /> Atendimento na fazenda</li>
                <li><ShieldCheck size={17} strokeWidth={2} aria-hidden="true" /> Preventivo e vaca mancando</li>
                <li><Clock size={17} strokeWidth={2} aria-hidden="true" /> Segunda a sábado, das 7h às 17h</li>
              </ul>
            </div>
            <figure className={s.retrato}>
              <div className={s.moldura}>
                <Image src={imagens + "/atendimento-no-tronco.webp"} width={1200} height={1500} preload
                  sizes="(max-width: 520px) 86vw, (max-width: 900px) 420px, 460px"
                  alt="Casqueador da Cascos WR trabalhando no casco de uma vaca holandesa contida no tronco, num galpão de fazenda" />
              </div>
              <figcaption>
                <WhatsAppIcon fill="currentColor" className={s.iconeLegenda} />
                <span><span className={s.semQuebra}>WhatsApp</span>{" "}<span className={s.semQuebra}>{formatarTelefoneBr(telefone)}</span></span>
              </figcaption>
            </figure>
          </div>
        </div>
      </header>

      <section className={s.definicao} aria-labelledby="titulo-definicao">
        <div className={s.miolo + " " + s.definicaoGrade}>
          <div>
            <p className={s.antetitulo}><Pegada className={s.pegadaPequena} /> Podologia bovina</p>
            <h2 id="titulo-definicao">O que é <em>casqueamento bovino?</em></h2>
          </div>
          <div className={s.definicaoTexto}>
            <p className={s.resposta}>
              Casqueamento bovino é o corte e o nivelamento dos cascos de vacas e bois. O casqueador apara o excesso de casco
              e equilibra o apoio entre as duas unhas de cada pata, o que previne lesões e ajuda a tratar as que já existem.
            </p>
            <p>
              É o principal procedimento da podologia bovina, a área que cuida da saúde dos cascos. Como o casco cresce o
              tempo todo, o corte precisa ser repetido de tempos em tempos.
            </p>
          </div>
        </div>
        <div className={s.miolo}>
          <ul className={s.numeros}>
            {numeros.map(({ valor, texto: detalhe }) => (
              <li key={valor}><strong>{valor}</strong><span>{detalhe}</span></li>
            ))}
          </ul>
          <p className={s.fonteNumeros}>
            Fonte dos números: <a href={fonteMsd}>Componentes de um programa de casqueamento em bovinos, Manual MSD de Veterinária <ArrowUpRight size={14} aria-hidden="true" /></a>
          </p>
        </div>
      </section>

      <section id="por-que" className={s.porque} aria-labelledby="titulo-porque">
        <Manchas className={s.manchaPorque} />
        <div className={s.miolo}>
          <div className={s.cabecalho}>
            <p className={s.antetituloClaro}>Por que casquear</p>
            <h2 id="titulo-porque">A saúde do rebanho <em>começa pelos cascos</em></h2>
            <p>
              Para o SENAR-PR, o casqueamento e o pedilúvio são as formas mais viáveis de controlar as doenças de casco, e
              valem para qualquer propriedade. Na prática, o casqueamento muda quatro coisas.
            </p>
          </div>
          <ul className={s.cartoes}>
            {porque.map(({ icone: Icone, titulo: item, texto: detalhe }) => (
              <li key={item}>
                <span className={s.iconeCartao}><Icone size={24} strokeWidth={1.8} aria-hidden="true" /></span>
                <h3>{item}</h3>
                <p>{detalhe}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="quando" className={s.quando} aria-labelledby="titulo-quando">
        <div className={s.miolo + " " + s.quandoGrade}>
          <div>
            <p className={s.antetitulo}><CalendarCheck size={16} aria-hidden="true" /> Calendário do rebanho</p>
            <h2 id="titulo-quando">De quanto em quanto tempo <em>casquear as vacas?</em></h2>
          </div>
          <div className={s.quandoTexto}>
            <p className={s.resposta}>
              Em vacas de leite, a referência é examinar os cascos e, se preciso, casquear a cada 4 a 6 meses. Vacas que já
              tiveram lesão no casco pedem intervalos de 3 a 4 meses.
            </p>
            <ul className={s.momentos}>
              <li><strong>Antes do primeiro parto</strong></li>
              <li><strong>Entre 60 e 150 dias de lactação</strong></li>
              <li><strong>Antes da secagem</strong>, o momento que a cartilha do SENAR-PR indica para o preventivo</li>
            </ul>
            <p>
              No gado de corte, o casqueamento não costuma ser rotina: é feito principalmente para tratar animais que mancam.
              O intervalo certo também depende do piso, do manejo e da idade de cada animal. Converse com a Cascos WR para
              montar o calendário do seu rebanho.
            </p>
            <div className={s.fontes}>
              <a href={fonteMsd}>Manual MSD de Veterinária: programa de casqueamento em bovinos <ArrowUpRight size={14} aria-hidden="true" /></a>
              <a href={fonteSenar}>SENAR-PR: Bovinocultura, casqueamento (PDF) <ArrowUpRight size={14} aria-hidden="true" /></a>
            </div>
          </div>
        </div>
      </section>

      <section className={s.sinais} aria-labelledby="titulo-sinais">
        <div className={s.miolo + " " + s.sinaisGrade}>
          <figure className={s.fotoSinais}>
            <Image src={imagens + "/detalhe-do-casco.webp"} width={1200} height={1600}
              sizes="(max-width: 900px) 86vw, 420px"
              alt="Vaca holandesa contida no tronco de casqueamento, com uma das patas dianteiras erguida para o trabalho no casco" />
          </figure>
          <div>
            <p className={s.antetitulo}><TriangleAlert size={16} aria-hidden="true" /> Manqueira em bovinos</p>
            <h2 id="titulo-sinais">Sinais de que a vaca <em>precisa de casqueamento</em></h2>
            <ul className={s.listaSinais}>
              {sinais.map((item) => <li key={item}><Pegada className={s.pegadaLista} /> {item}</li>)}
            </ul>
            <p className={s.alerta}>
              As doenças do casco evoluem rápido. Por isso, o SENAR-PR orienta examinar o casco ao menor sinal de manqueira.
            </p>
            <a href={whatsappMancando} className={s.botao}><WhatsAppIcon fill="currentColor" /> Tenho vaca mancando</a>
          </div>
        </div>
      </section>

      <section className={s.problemas} aria-labelledby="titulo-problemas">
        <div className={s.miolo}>
          <div className={s.cabecalho}>
            <p className={s.antetitulo}><Stethoscope size={16} aria-hidden="true" /> Problemas de casco</p>
            <h2 id="titulo-problemas">Laminite, dermatite e <em>outras causas de manqueira</em></h2>
            <p>
              Segundo o SENAR-PR, os problemas de casco vêm de quatro fatores: nutrição, ambiente, infecções e genética. Mais
              da metade está ligada à alimentação.
            </p>
          </div>
          <ul className={s.grade}>
            {problemas.map(({ icone: Icone, titulo: item, texto: detalhe }) => (
              <li key={item}>
                <Icone size={26} strokeWidth={1.7} aria-hidden="true" />
                <h3>{item}</h3>
                <p>{detalhe}</p>
              </li>
            ))}
          </ul>
          <p className={s.aviso}>
            <strong>Medicamento é com o veterinário.</strong> O casqueamento trata o casco; quando a lesão pede remédio, o
            tratamento é definido com o médico-veterinário da fazenda.
          </p>
        </div>
      </section>

      <section className={s.atendimento} aria-labelledby="titulo-atendimento">
        <div className={s.miolo}>
          <div className={s.cabecalho}>
            <p className={s.antetitulo}><Tractor size={16} aria-hidden="true" /> Na sua fazenda</p>
            <h2 id="titulo-atendimento">Como é o <em>atendimento</em></h2>
          </div>
          <ol className={s.etapas}>
            {etapas.map(({ icone: Icone, titulo: item, texto: detalhe }, i) => (
              <li key={item}>
                <span className={s.numeroEtapa}>{i + 1}</span>
                <Icone size={22} strokeWidth={1.8} aria-hidden="true" />
                <h3>{item}</h3>
                <p>{detalhe}</p>
              </li>
            ))}
          </ol>
          <div className={s.galeria}>
            <figure>
              <Image src={imagens + "/manejo-no-galpao.webp"} width={1200} height={1378}
                sizes="(max-width: 640px) 90vw, (max-width: 960px) 45vw, 360px"
                alt="Membro da equipe da Cascos WR ao lado do tronco de casqueamento, com uma vaca holandesa contida, num galpão coberto" />
              <figcaption>O tronco mantém a vaca firme durante o casqueamento.</figcaption>
            </figure>
            <figure>
              <Image src={imagens + "/profissional-em-campo.webp"} width={1104} height={1380}
                sizes="(max-width: 640px) 90vw, (max-width: 960px) 45vw, 360px"
                alt="Casqueador da Cascos WR de chapéu e luvas, em pé ao lado do tronco de casqueamento, numa fazenda" />
              <figcaption>Atendimento na fazenda, com equipamento da equipe.</figcaption>
            </figure>
            <figure>
              <Image src={imagens + "/equipe.webp"} width={1200} height={1320}
                sizes="(max-width: 640px) 90vw, (max-width: 960px) 45vw, 360px"
                alt="Dois integrantes da equipe Cascos WR sorrindo, com camisas azuis da marca, fazendo sinal de positivo" />
              <figcaption>Equipe Cascos WR.</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section id="cidades" className={s.cidades} aria-labelledby="titulo-cidades">
        <div className={s.miolo}>
          <div className={s.cabecalho}>
            <p className={s.antetituloClaro}><MapPin size={16} aria-hidden="true" /> Área de atendimento</p>
            <h2 id="titulo-cidades">Cidades atendidas <em>pela Cascos WR</em></h2>
            <p>
              A Cascos WR sai de Piracanjuba e atende fazendas da cidade, da zona rural, inclusive Trevo Floresta, e de{" "}
              {cidades.length} cidades da região.
            </p>
          </div>
          <div className={s.cidadesGrade}>
            <MapaCidades />
            <div className={s.faixas}>
              <div>
                <h3>Piracanjuba</h3>
                <p>Cidade, zona rural e Trevo Floresta</p>
              </div>
              <div>
                <h3>Região</h3>
                <ul>
                  {nomesCidades.map((cidade) => <li key={cidade}>{cidade}</li>)}
                </ul>
              </div>
              <p className={s.notaDistancia}>
                A fazenda fica em outra cidade? <a href={whatsapp}>Consulte pelo WhatsApp</a>.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className={s.contato} aria-labelledby="titulo-contato">
        <div className={s.miolo + " " + s.contatoGrade}>
          <div>
            <p className={s.antetitulo}><Pegada className={s.pegadaPequena} /> Quem atende</p>
            <h2 id="titulo-contato">Cascos WR, <em>de Piracanjuba</em></h2>
            <p className={s.sobre}>
              A Cascos WR trabalha com podologia bovina desde 2015 e tem à frente o casqueador Wilton Rodrigues. O lema da
              equipe resume o trabalho: a saúde do rebanho começa pelos cascos.
            </p>
            <div className={s.acoesContato}>
              <a href={whatsappOrcamento} className={s.botao}><WhatsAppIcon fill="currentColor" /> Pedir orçamento</a>
              <a href={mapa} className={s.link}>Ver no Google Maps <ArrowUpRight size={15} aria-hidden="true" /></a>
            </div>
          </div>
          <dl className={s.dados}>
            <div>
              <dt><WhatsAppIcon fill="currentColor" /> WhatsApp</dt>
              <dd><a className={s.telefone} href={whatsapp}>{formatarTelefoneBr(telefone)} <ArrowUpRight size={18} aria-hidden="true" /></a></dd>
            </div>
            <div>
              <dt><Clock size={17} aria-hidden="true" /> Horário</dt>
              <dd>
                <table className={s.horarios}>
                  <caption className={s.somenteLeitor}>Horário de atendimento</caption>
                  <tbody>
                    <tr><th scope="row">Segunda a sábado</th><td>7h às 17h</td></tr>
                    <tr><th scope="row">Domingo</th><td>Fechado</td></tr>
                  </tbody>
                </table>
              </dd>
            </div>
            <div>
              <dt><InstagramIcon width={17} height={17} /> Instagram</dt>
              <dd><a className={s.link} href={instagram}>@wiltoncascoswr <ArrowUpRight size={15} aria-hidden="true" /></a></dd>
            </div>
            <div>
              <dt><MapPin size={17} aria-hidden="true" /> Base em Piracanjuba</dt>
              <dd><address>{rua}, {bairro}<br />Piracanjuba (GO), CEP {cep}</address></dd>
            </div>
          </dl>
        </div>
      </section>

      <section id="perguntas" className={s.perguntas} aria-labelledby="titulo-perguntas">
        <div className={s.miolo + " " + s.perguntasGrade}>
          <div className={s.cabecalho}>
            <h2 id="titulo-perguntas">Perguntas <em>frequentes</em></h2>
            <p>Dúvidas comuns de quem procura casqueamento bovino em Piracanjuba e região.</p>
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
        <Manchas className={s.manchaConvite} />
        <div className={s.miolo + " " + s.conviteGrade}>
          <Image src={imagens + "/logo.webp"} width={720} height={720} alt="" className={s.logoConvite} unoptimized />
          <div>
            <h2 id="titulo-convite">Agende o casqueamento <em>do seu rebanho</em></h2>
            <p>Mande pelo WhatsApp a cidade da fazenda e o número de animais. A Cascos WR responde com a data da visita.</p>
          </div>
          <a href={whatsapp} className={s.botaoClaro}><WhatsAppIcon fill="currentColor" /> Falar com a Cascos WR</a>
        </div>
        <p className={s.miolo + " " + s.rodapeCredencial}>{nome} · Podologia bovina · CNPJ {cnpj} · Piracanjuba (GO)</p>
      </section>

      <BarraWhatsappEmpresa alvoId={ID_BOTAO_TOPO}>
        <a href={whatsapp} className={s.botaoBarra}><WhatsAppIcon fill="currentColor" /> Agendar casqueamento</a>
      </BarraWhatsappEmpresa>
      {/* A barra nasce escondida (sem piscar na carga) e quem está sem JavaScript a recebe por esta regra. */}
      <noscript>
        <style>{"[data-barra-empresa]{translate:none;transform:none}"}</style>
      </noscript>
    </article>
  );
}
