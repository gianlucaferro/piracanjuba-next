import type { Metadata } from "next";
import Image from "next/image";
import localFont from "next/font/local";
import Link from "next/link";
import {
  ArrowLeft, ArrowUpRight, Baby, Bandage, Clock, Globe, HeartHandshake, Infinity as Infinito, Layers, MapPin,
  MessageCircleHeart, Navigation, Plus, ShieldCheck, Smile, Sparkles, Sprout,
} from "lucide-react";
import BarraWhatsappEmpresa from "@/components/empresas/BarraWhatsappEmpresa";
import InstagramIcon from "@/components/icons/InstagramIcon";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { formatarTelefoneBr, linkWhatsapp } from "@/lib/whatsapp";
import s from "./pagina.module.css";

const titulos = localFont({
  src: "../pacifico-siqueira-advocacia/fontes/fraunces.woff2",
  weight: "400 700",
  display: "swap",
  variable: "--bruna-titulo",
});
const texto = localFont({
  src: "../manicure/fontes/figtree.woff2",
  weight: "400 800",
  display: "swap",
  variable: "--bruna-texto",
});

// Dados públicos conferidos em 2026-12-03: Instagram @drabrunaribeiror (bio, legendas e CRO-GO 20054),
// perfil no Google Maps (endereço, horário e coordenadas) e informações do operador (especialista em
// Odontopediatria, pacientes de 0 a 16 anos, foco em crianças autistas e atípicas).
const portal = "https://piracanjuba.ai";
const caminho = "/dra-bruna-ribeiro";
const url = portal + caminho;
const imagens = "/empresas/dra-bruna-ribeiro";
const nome = "Dra. Bruna Ribeiro";
const cro = "CRO-GO 20054";
const telefone = "5564992711148";
const instagram = "https://www.instagram.com/drabrunaribeiror/";
// Site próprio da Dra. Bruna, no ar desde 2026-12-04.
const site = "https://drabrunaribeiro.com/";
const mapa = "https://www.google.com/maps?cid=13238616083425045618";
const coordenadas = { latitude: -17.304544, longitude: -49.0349524 };
const waze = `https://waze.com/ul?ll=${coordenadas.latitude},${coordenadas.longitude}&navigate=yes`;
const rua = "Rua Piracanjuba, Quadra 16, Lote 16";
const bairro = "Jardim Goiás";
const cep = "75642-224";
const ID_BOTAO_TOPO = "whatsapp-topo";

const whatsapp = linkWhatsapp(telefone, "Olá, Dra. Bruna! Vi sua página no Piracanjuba.ai e quero agendar uma consulta para meu filho(a). Ele(a) tem ___ anos.");
const whatsappAtipico = linkWhatsapp(telefone, "Olá, Dra. Bruna! Vi sua página no Piracanjuba.ai. Meu filho(a) é autista/atípico(a) e eu gostaria de conversar sobre o atendimento. Ele(a) tem ___ anos.");
const whatsappTrauma = linkWhatsapp(telefone, "Olá, Dra. Bruna! Meu filho(a) bateu a boca e preciso de orientação para uma avaliação. Aconteceu assim:");

// Fontes oficiais citadas na página (Ministério da Saúde), conferidas no texto dos PDFs em 2026-12-03.
const fontePrimeiraConsulta = "https://bvsms.saude.gov.br/bvs/publicacoes/saude_crianca_crescimento_desenvolvimento.pdf";
const fonteAutismo = "https://bvsms.saude.gov.br/bvs/publicacoes/saude_bucal_sistema_unico_saude.pdf";
const fonteGuiaDeficiencia = "https://bvsms.saude.gov.br/bvs/publicacoes/guia_atencao_saude_bucal_pessoa_deficiencia.pdf";
// Lei nº 14.624, de 17 de julho de 2023 (cordão de girassol), conferida no Planalto em 2026-12-03.
const leiGirassol = "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14624.htm";

const titulo = "Dentista em Piracanjuba | Dra. Bruna Ribeiro, odontopediatra";
const descricao = "Dentista em Piracanjuba para bebês, crianças e adolescentes até 16 anos. A Dra. Bruna Ribeiro, odontopediatra, acolhe crianças autistas e atípicas.";

const destaques = [
  { icone: Baby, texto: "Bebês, crianças e adolescentes de 0 a 16 anos" },
  { icone: Infinito, texto: "Crianças autistas e atípicas" },
  { icone: Clock, texto: "Segunda a sexta, das 8h às 18h" },
];

const porque = [
  {
    icone: Sprout,
    titulo: "Cuidado para cada fase",
    texto: "Do primeiro dente à troca pelos permanentes, a consulta acompanha o crescimento da boca e os hábitos de cada idade.",
  },
  {
    icone: Smile,
    titulo: "Consulta no tempo da criança",
    texto: "Linguagem simples, um consultório pensado para os pequenos e paciência para que a ida ao dentista não vire medo.",
  },
  {
    icone: ShieldCheck,
    titulo: "Prevenção antes do tratamento",
    texto: "Orientação para a família sobre escovação, doces e rotina, para evitar a cárie antes que ela apareça.",
  },
];

const orientacoesAutismo = [
  "Ambiente tranquilo, com poucos estímulos de som, luz e cheiro",
  "Frases claras e objetivas, sem linguagem figurada",
  "Consultas curtas, com o material organizado antes",
  "Rotina previsível: de preferência, o mesmo dia e horário da semana",
  "Aproximação gradual do que causa medo ou ansiedade",
  "Família presente e participando do cuidado",
];

const antesDaConsulta = [
  "como seu filho se comunica",
  "o que o acalma e o que o incomoda, como barulho, luz, toque ou espera",
  "o melhor horário do dia para ele",
  "como foram as idas anteriores ao dentista",
];

const cuidados = [
  {
    icone: Baby,
    titulo: "Primeira consulta do bebê",
    texto: "Orientação sobre a limpeza da boca desde o primeiro dente, amamentação, mamadeira e hábitos. Bebês prematuros também têm o desenvolvimento dos dentes acompanhado.",
  },
  {
    icone: ShieldCheck,
    titulo: "Prevenção e tratamento de cárie",
    texto: "Avaliação, orientação sobre doces e rotina de escovação e tratamento das cáries que já apareceram.",
  },
  {
    icone: HeartHandshake,
    titulo: "Frenectomia (freio da língua)",
    texto: "Avaliação do freio da língua e do lábio. O consultório tem laser, mas a indicação depende de uma avaliação funcional e individual.",
  },
  {
    icone: Bandage,
    titulo: "Trauma dental",
    texto: "Queda ou batida na boca, dente quebrado, mole ou fora do lugar. Procure avaliação logo depois do acidente.",
  },
  {
    icone: Sprout,
    titulo: "Ulectomia",
    texto: "Pequeno procedimento na gengiva quando um tecido mais espesso atrasa o nascimento do dente permanente.",
  },
  {
    icone: Layers,
    titulo: "Dentes supranumerários",
    texto: "Acompanhamento de dentes a mais, que podem atrapalhar o nascimento e a posição dos outros dentes.",
  },
];

const perguntas = [
  {
    pergunta: "A Dra. Bruna Ribeiro atende adultos?",
    resposta: "Não. A Dra. Bruna é odontopediatra e atende somente bebês, crianças e adolescentes de 0 a 16 anos, em Piracanjuba.",
  },
  {
    pergunta: "Qual a diferença entre dentista e odontopediatra?",
    resposta: "Todo odontopediatra é cirurgião-dentista. A diferença é a especialização em bebês, crianças e adolescentes, com atenção ao crescimento, à troca dos dentes e ao comportamento de cada fase.",
  },
  {
    pergunta: "Com que idade levar a criança ao dentista pela primeira vez?",
    resposta: "O Ministério da Saúde recomenda a primeira consulta entre o nascimento do primeiro dente, que costuma aparecer por volta dos 6 meses, e os 12 meses de idade.",
  },
  {
    pergunta: "A Dra. Bruna atende crianças autistas e atípicas?",
    resposta: "Sim. Crianças autistas e atípicas são um dos focos do atendimento. Antes da consulta, conte pelo WhatsApp como seu filho se comunica e o que o acalma ou incomoda.",
  },
  {
    pergunta: "O atendimento é particular ou por convênio?",
    resposta: "O atendimento é particular. Consulte valores e horários disponíveis pelo WhatsApp.",
  },
  {
    pergunta: "Meu filho caiu e bateu a boca. O que fazer?",
    resposta: "Procure avaliação o quanto antes, mesmo que o dente pareça só um pouco mole ou lascado. Chame a Dra. Bruna no WhatsApp e conte como foi o acidente.",
  },
  {
    pergunta: "Onde fica o consultório e qual é o horário?",
    resposta: `Na ${rua}, ${bairro}, em Piracanjuba (GO). O atendimento é de segunda a sexta, das 8h às 18h.`,
  },
  {
    pergunta: "Como agendar uma consulta?",
    resposta: `Pelo WhatsApp ${formatarTelefoneBr(telefone)} ou pelo direct do Instagram @drabrunaribeiror. Informe a idade da criança e o motivo da consulta.`,
  },
];

const compartilhamento = {
  url: portal + imagens + "/compartilhar.jpg", width: 1200, height: 630,
  alt: "Dra. Bruna Ribeiro, odontopediatra, e o texto Dentista em Piracanjuba para bebês, crianças e adolescentes",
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

const esquema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage", "@id": url + "#pagina", url, name: titulo, description: descricao,
      inLanguage: "pt-BR", isPartOf: { "@id": portal + "/#website" },
      citation: [fontePrimeiraConsulta, fonteAutismo, fonteGuiaDeficiencia, leiGirassol],
      mainEntity: { "@id": url + "#consultorio" }, breadcrumb: { "@id": url + "#navegacao" },
    },
    {
      "@type": "Dentist", "@id": url + "#consultorio", name: "Dra. Bruna Ribeiro Odontopediatria",
      alternateName: [nome, "Bruna Ribeiro Odontopediatra"], url, mainEntityOfPage: { "@id": url + "#pagina" },
      description: descricao,
      image: portal + imagens + "/foto-bruna.webp", logo: portal + imagens + "/logo-vertical.svg",
      telephone: "+" + telefone, sameAs: [site, instagram], hasMap: mapa,
      medicalSpecialty: ["https://schema.org/Dentistry", "https://schema.org/Pediatric"],
      audience: { "@type": "PeopleAudience", suggestedMinAge: 0, suggestedMaxAge: 16 },
      address: {
        "@type": "PostalAddress", streetAddress: rua + ", " + bairro,
        addressLocality: "Piracanjuba", addressRegion: "GO", postalCode: cep, addressCountry: "BR",
      },
      geo: { "@type": "GeoCoordinates", ...coordenadas },
      areaServed: { "@type": "City", name: "Piracanjuba", containedInPlace: { "@type": "State", name: "Goiás" } },
      openingHoursSpecification: [
        { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "08:00", closes: "18:00" },
      ],
      knowsAbout: ["Odontopediatria", "Atendimento odontológico de crianças autistas", ...cuidados.map(({ titulo: item }) => item)],
      employee: { "@id": url + "#bruna" },
      hasOfferCatalog: {
        "@type": "OfferCatalog", name: "Atendimentos",
        itemListElement: cuidados.map(({ titulo: item, texto: detalhe }) => ({
          "@type": "Offer", itemOffered: { "@type": "MedicalProcedure", name: item, description: detalhe },
        })),
      },
    },
    {
      "@type": "Person", "@id": url + "#bruna", name: "Bruna Ribeiro", honorificPrefix: "Dra.",
      jobTitle: "Odontopediatra", worksFor: { "@id": url + "#consultorio" }, sameAs: [site + "dra-bruna-ribeiro", instagram],
      identifier: { "@type": "PropertyValue", propertyID: "CRO-GO", value: "20054" },
      image: portal + imagens + "/foto-bruna.webp",
    },
    {
      "@type": "FAQPage", "@id": url + "#perguntas", url,
      mainEntity: perguntas.map((p) => ({
        "@type": "Question", name: p.pergunta, acceptedAnswer: { "@type": "Answer", text: p.resposta },
      })),
    },
    {
      ...breadcrumbJsonLd([{ name: "Início", path: "/" }, { name: "Zap PBA", path: "/zap-pba" }, { name: "Dentista em Piracanjuba", path: caminho }]),
      "@id": url + "#navegacao",
    },
  ],
};

function Dente({ className, claro = false }: { className?: string; claro?: boolean }) {
  return <Image src={imagens + (claro ? "/dente-claro.svg" : "/dente.svg")} width={355} height={371} alt="" className={className} unoptimized />;
}

const angulosPetalas = Array.from({ length: 14 }, (_, i) => (i * 360) / 14);

// Flor desenhada à mão em SVG, no estilo do cordão de girassol das deficiências ocultas.
function FormasGirassol() {
  return (
    <>
      {angulosPetalas.map((angulo) => (
        <ellipse key={"f" + angulo} cx="0" cy="-30" rx="8.5" ry="19" transform={`rotate(${angulo})`}
          fill="#f2ae0c" stroke="#cf8600" strokeWidth="1.2" />
      ))}
      {angulosPetalas.map((angulo) => (
        <ellipse key={"d" + angulo} cx="0" cy="-27" rx="7" ry="15" transform={`rotate(${angulo + 180 / 14})`}
          fill="#ffcb2f" />
      ))}
      <circle r="18" fill="#6d3f1c" />
      <circle r="12" fill="#8a5528" />
      <circle r="5" fill="#5a3314" />
    </>
  );
}

function Girassol({ className, tamanho = 24 }: { className?: string; tamanho?: number }) {
  return (
    <svg className={className} width={tamanho} height={tamanho} viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">
      <FormasGirassol />
    </svg>
  );
}

function FitaGirassol() {
  return (
    <svg className={s.fita} aria-hidden="true" focusable="false">
      <defs>
        <pattern id="fita-girassol" width="64" height="48" patternUnits="userSpaceOnUse">
          <rect width="64" height="48" fill="#11784a" />
          <g transform="translate(32 24) scale(0.34)"><FormasGirassol /></g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#fita-girassol)" />
    </svg>
  );
}

export default function DraBrunaRibeiro() {
  return (
    <article className={`${titulos.variable} ${texto.variable} ${s.pagina}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(esquema).replace(/</g, "\\u003c") }} />

      <header className={s.capa}>
        <div className={s.miolo}>
          <div className={s.topo}>
            <Link href="/zap-pba"><ArrowLeft size={15} aria-hidden="true" /> Guia Zap PBA</Link>
            <nav aria-label="Nesta página">
              <a href="#autismo">Autismo</a><a href="#atendimentos">Atendimentos</a><a href="#consultorio">Consultório</a>
            </nav>
          </div>
          <div className={s.capaGrade}>
            <div className={s.abertura}>
              <Image src={imagens + "/logo-horizontal.svg"} width={1671} height={478} alt="Dra. Bruna Ribeiro, cirurgiã-dentista"
                className={s.logo} loading="eager" unoptimized />
              <p className={s.credencial}>Odontopediatra · {cro}</p>
              <h1>Dentista em Piracanjuba <span>para bebês, crianças e adolescentes</span></h1>
              <p className={s.lide}>
                A Dra. Bruna Ribeiro é especialista em Odontopediatria e atende, de forma particular, pacientes de 0 a 16 anos
                no {bairro}. Crianças autistas e atípicas são um dos focos do consultório, com consulta no ritmo de cada uma.
              </p>
              <div className={s.acoes}>
                <a id={ID_BOTAO_TOPO} href={whatsapp} className={s.botao}><WhatsAppIcon fill="currentColor" /> Agendar pelo WhatsApp</a>
                <a href="#consultorio" className={s.atalho}><MapPin size={17} aria-hidden="true" /> Ver endereço</a>
              </div>
              <ul className={s.destaques}>
                {destaques.map(({ icone: Icone, texto: item }) => (
                  <li key={item}><Icone size={18} strokeWidth={1.9} aria-hidden="true" /> {item}</li>
                ))}
              </ul>
            </div>
            <figure className={s.retrato}>
              <div className={s.moldura}>
                <Image src={imagens + "/foto-bruna.webp"} width={1080} height={1350} preload
                  sizes="(max-width: 520px) 86vw, (max-width: 900px) 420px, 460px"
                  alt="Dra. Bruna Ribeiro sorrindo, de blazer lilás, escovando os dentes de um ursinho de pelúcia" />
              </div>
              <Sparkles className={s.brilho} size={30} strokeWidth={1.4} aria-hidden="true" />
              <figcaption>
                <Dente className={s.denteLegenda} />
                <span><span className={s.semQuebra}>Atendimento particular ·</span>{" "}<span className={s.semQuebra}>{formatarTelefoneBr(telefone)}</span></span>
              </figcaption>
            </figure>
          </div>
        </div>
      </header>

      <section className={s.porque} aria-labelledby="titulo-porque">
        <div className={s.miolo}>
          <div className={s.cabecalho}>
            <p className={s.antetitulo}>Odontopediatria em Piracanjuba</p>
            <h2 id="titulo-porque">Procurando dentista <em>para o seu filho?</em></h2>
            <p>A Odontopediatria é a especialidade da Odontologia dedicada a bebês, crianças e adolescentes. Na prática, isso muda a consulta em três pontos.</p>
          </div>
          <ul className={s.cartoes}>
            {porque.map(({ icone: Icone, titulo: item, texto: detalhe }) => (
              <li key={item}>
                <span className={s.iconeCartao}><Icone size={24} strokeWidth={1.7} aria-hidden="true" /></span>
                <h3>{item}</h3>
                <p>{detalhe}</p>
              </li>
            ))}
          </ul>
          <p className={s.aviso}>
            <strong>Atendimento exclusivo de 0 a 16 anos.</strong> A Dra. Bruna não atende adultos.
          </p>
        </div>
      </section>

      <section id="autismo" className={s.autismo} aria-labelledby="titulo-autismo">
        <div className={s.miolo + " " + s.autismoGrade}>
          <div>
            <p className={s.antetituloClaro}><Girassol tamanho={22} /> Autismo e outras condições</p>
            <h2 id="titulo-autismo">Dentista para crianças <em>autistas e atípicas</em></h2>
            <p>
              Para muitas crianças autistas ou com outras condições do neurodesenvolvimento, ir ao dentista exige mais do que técnica:
              exige previsibilidade, paciência e uma família bem informada. Esse é um dos focos do atendimento da Dra. Bruna.
            </p>
            <div className={s.antes}>
              <h3><MessageCircleHeart size={20} aria-hidden="true" /> Antes da primeira consulta, conte à Dra. Bruna</h3>
              <ul>
                {antesDaConsulta.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <a href={whatsappAtipico} className={s.botaoClaro}><WhatsAppIcon fill="currentColor" /> Conversar sobre o atendimento</a>
            </div>
          </div>
          <div className={s.orientacoes}>
            <h3>O que o Ministério da Saúde orienta para a consulta de pessoas autistas</h3>
            <ul>
              {orientacoesAutismo.map((item) => <li key={item}><span aria-hidden="true">✓</span> {item}</li>)}
            </ul>
            <div className={s.fontes}>
              <a href={fonteAutismo}>A saúde bucal no SUS, Ministério da Saúde (PDF) <ArrowUpRight size={14} aria-hidden="true" /></a>
              <a href={fonteGuiaDeficiencia}>Guia de saúde bucal da pessoa com deficiência (PDF) <ArrowUpRight size={14} aria-hidden="true" /></a>
            </div>
          </div>
        </div>
        <div className={s.miolo + " " + s.girassol}>
          <FitaGirassol />
          <div className={s.girassolConteudo}>
            <Girassol className={s.girassolFlor} tamanho={84} />
            <div>
              <h3>Seu filho usa o cordão de girassol? Pode vir com ele.</h3>
              <p>
                O cordão com desenhos de girassóis é o símbolo nacional de identificação de pessoas com deficiências ocultas,
                como o autismo. Na chegada ao consultório, ele já avisa à Dra. Bruna que a criança pode precisar de mais tempo,
                de menos estímulos e de uma espera tranquila.
              </p>
              <p className={s.girassolNota}>
                O uso é opcional: sem o cordão, a criança tem os mesmos direitos.{" "}
                <a href={leiGirassol}>Lei nº 14.624, de 17 de julho de 2023 <ArrowUpRight size={14} aria-hidden="true" /></a>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="atendimentos" className={s.atendimentos} aria-labelledby="titulo-atendimentos">
        <div className={s.miolo}>
          <div className={s.cabecalho}>
            <p className={s.antetitulo}>Atendimentos</p>
            <h2 id="titulo-atendimentos">Do primeiro dente <em>à adolescência</em></h2>
            <p>Alguns dos cuidados que a Dra. Bruna Ribeiro oferece no consultório em Piracanjuba.</p>
          </div>
          <ul className={s.grade}>
            {cuidados.map(({ icone: Icone, titulo: item, texto: detalhe }) => (
              <li key={item}>
                <Icone size={26} strokeWidth={1.6} aria-hidden="true" />
                <h3>{item}</h3>
                <p>{detalhe}</p>
              </li>
            ))}
          </ul>
          <p className={s.trauma}>
            <Bandage size={18} aria-hidden="true" /> Seu filho bateu a boca?{" "}
            <a href={whatsappTrauma}>Chame a Dra. Bruna no WhatsApp e conte como foi <ArrowUpRight size={15} aria-hidden="true" /></a>
          </p>
        </div>
      </section>

      <section className={s.primeira} aria-labelledby="titulo-primeira">
        <div className={s.miolo + " " + s.primeiraGrade}>
          <h2 id="titulo-primeira">Quando levar a criança ao dentista <em>pela primeira vez?</em></h2>
          <div>
            <p className={s.resposta}>
              Entre o nascimento do primeiro dente, que costuma aparecer por volta dos 6 meses, e os 12 meses de idade.
            </p>
            <p>
              É o que recomenda o Ministério da Saúde. Segundo o mesmo documento, crianças levadas ao dentista até o primeiro ano
              de vida têm menos chance de precisar de atendimento de urgência ao longo da infância.
            </p>
            <a className={s.link} href={fontePrimeiraConsulta}>Saúde da criança: crescimento e desenvolvimento, Ministério da Saúde (PDF) <ArrowUpRight size={14} aria-hidden="true" /></a>
          </div>
        </div>
      </section>

      <section id="consultorio" className={s.consultorio} aria-labelledby="titulo-consultorio">
        <div className={s.miolo + " " + s.consultorioGrade}>
          <div className={s.endereco}>
            <p className={s.antetitulo}><MapPin size={16} aria-hidden="true" /> Consultório em Piracanjuba</p>
            <h2 id="titulo-consultorio">No {bairro}</h2>
            <address>{rua}<br />{bairro}, Piracanjuba (GO)<br />CEP {cep}</address>
            <div className={s.acoesEndereco}>
              <a href={waze} className={s.botao}><Navigation size={17} aria-hidden="true" /> Abrir rota no Waze</a>
              <a href={mapa} className={s.link}>Ver no Google Maps <ArrowUpRight size={15} aria-hidden="true" /></a>
            </div>
            <p className={s.regiao}>
              Vem de Professor Jamil, Cristianópolis, Bela Vista de Goiás ou Morrinhos? O consultório fica em Piracanjuba.
              Combine o horário pelo WhatsApp antes de sair.
            </p>
          </div>
          <dl className={s.dados}>
            <div>
              <dt><Clock size={17} aria-hidden="true" /> Horário</dt>
              <dd>
                <table className={s.horarios}>
                  <caption className={s.somenteLeitor}>Horário de atendimento</caption>
                  <tbody>
                    <tr><th scope="row">Segunda a sexta</th><td>8h às 18h</td></tr>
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
              <dt><Globe size={17} aria-hidden="true" /> Site oficial</dt>
              <dd><a className={s.link} href={site}>drabrunaribeiro.com <ArrowUpRight size={15} aria-hidden="true" /></a></dd>
            </div>
            <div>
              <dt><InstagramIcon width={17} height={17} /> Instagram</dt>
              <dd><a className={s.link} href={instagram}>@drabrunaribeiror <ArrowUpRight size={15} aria-hidden="true" /></a></dd>
            </div>
          </dl>
        </div>
      </section>

      <section id="perguntas" className={s.perguntas} aria-labelledby="titulo-perguntas">
        <div className={s.miolo + " " + s.perguntasGrade}>
          <div className={s.cabecalho}>
            <h2 id="titulo-perguntas">Perguntas <em>frequentes</em></h2>
            <p>Dúvidas comuns de quem procura dentista infantil em Piracanjuba.</p>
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
          <Dente className={s.denteConvite} claro />
          <div>
            <h2 id="titulo-convite">Agende a consulta <em>do seu filho</em></h2>
            <p>Mande pelo WhatsApp a idade da criança e o motivo da consulta. A Dra. Bruna responde com os horários disponíveis.</p>
          </div>
          <a href={whatsapp} className={s.botaoClaro}><WhatsAppIcon fill="currentColor" /> Falar com a Dra. Bruna</a>
        </div>
        <p className={s.miolo + " " + s.rodapeCredencial}>{nome} · Odontopediatra · {cro}</p>
      </section>

      <BarraWhatsappEmpresa alvoId={ID_BOTAO_TOPO}>
        <a href={whatsapp} className={s.botaoBarra}><WhatsAppIcon fill="currentColor" /> Agendar pelo WhatsApp</a>
      </BarraWhatsappEmpresa>
      {/* A barra nasce escondida (sem piscar na carga) e quem está sem JavaScript a recebe por esta regra. */}
      <noscript>
        <style>{"[data-barra-empresa]{translate:none;transform:none}"}</style>
      </noscript>
    </article>
  );
}
