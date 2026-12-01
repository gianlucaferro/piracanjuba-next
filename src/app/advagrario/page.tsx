import Image from "next/image";
import { ArrowUpRight, BriefcaseBusiness, ChevronDown, FilePenLine, MapPin, Phone, Sprout, Users } from "lucide-react";
import Instagram from "@/components/icons/InstagramIcon";
import { ANNY_NOVAES } from "@/data/anny-novaes";
import { pageMetadata } from "@/lib/seo";
import { formatarTelefoneBr, linkWhatsapp } from "@/lib/whatsapp";
import FormularioWhatsapp from "./FormularioWhatsapp";
import "./fontes.css";
import s from "./pagina.module.css";

const titulo = "Anny Novaes | Advocacia Agrária em Piracanjuba, GO";
const descricao = "Advocacia em Direito Agrário em Piracanjuba com Anny Novaes. Imobiliário e agronegócio, família e sucessões, contratos e negócios e consultoria trabalhista empresarial.";
const { telefone, path, nome } = ANNY_NOVAES;
const whatsapp = linkWhatsapp(telefone, "Olá, Dra. Anny! Gostaria de conversar sobre uma questão jurídica.");
const instagram = "https://www.instagram.com/anconsultoriajuridica?evlk=MW5nbGR5a2l1MWI3aQ==";
const imagens = "/empresas/advagrario";

const url = `https://piracanjuba.ai${path}`;
const escritorio = {
  "@context": "https://schema.org",
  "@type": "LegalService",
  "@id": `${url}#escritorio`,
  name: nome,
  url,
  telephone: `+${telefone}`,
  sameAs: [instagram],
  address: { "@type": "PostalAddress", addressLocality: "Piracanjuba", addressRegion: "GO", addressCountry: "BR" },
  logo: `https://piracanjuba.ai${imagens}/assinatura.webp`,
};

export const metadata = {
  ...pageMetadata({
    title: titulo,
    description: descricao,
    path,
    image: "https://piracanjuba.ai/empresas/advagrario/social.jpg",
    imageAlt: nome,
  }),
  title: { absolute: titulo },
};

const areas = [
  {
    titulo: "Imobiliário e Agronegócio",
    texto: "Assessoria nas questões patrimoniais, imobiliárias e negociais de quem vive e trabalha no meio rural.",
    Icone: Sprout,
    servicos: [
      "Contratos de compra e venda de imóveis",
      "Arrendamentos rurais",
      "Parcerias agrícolas e pecuárias",
      "Análise de contratos rurais",
      "Negociações imobiliárias",
      "Orientação jurídica para produtores rurais",
      "Organização documental e segurança nas transações",
    ],
  },
  {
    titulo: "Família e Sucessões",
    texto: "Orientação para organizar o patrimônio familiar, proteger direitos e resolver questões de família.",
    Icone: Users,
    servicos: [
      "Inventários judiciais e extrajudiciais",
      "Planejamento sucessório",
      "Partilha de bens",
      "Organização e proteção patrimonial familiar",
      "Orientação jurídica em questões familiares",
      "Questões jurídicas que envolvem os filhos",
      "Acordos e soluções extrajudiciais",
    ],
  },
  {
    titulo: "Contratos e Negócios",
    texto: "Assessoria jurídica para trazer segurança aos contratos, às negociações e às relações comerciais.",
    Icone: FilePenLine,
    servicos: [
      "Elaboração e revisão de contratos",
      "Análise de instrumentos contratuais",
      "Negociação contratual",
      "Estruturação e formalização de negócios",
      "Prevenção de riscos jurídicos",
      "Consultoria em relações comerciais",
    ],
  },
  {
    titulo: "Trabalhista Empresarial",
    texto: "Consultoria preventiva para empresas, empresários e empregadores nas relações de trabalho.",
    Icone: BriefcaseBusiness,
    servicos: [
      "Consultoria trabalhista empresarial",
      "Orientação preventiva ao empregador",
      "Elaboração e revisão de contratos de trabalho",
      "Análise de riscos trabalhistas",
      "Organização de rotinas e procedimentos internos",
      "Adequação de práticas empresariais à legislação trabalhista",
    ],
  },
];

const modalidades = [
  { titulo: "Consultoria preventiva", texto: "Identificar riscos antes de assinar um contrato ou tomar uma decisão, para evitar problemas futuros." },
  { titulo: "Assessoria jurídica", texto: "Acompanhar decisões e relações jurídicas da família, do produtor rural e da empresa." },
  { titulo: "Negociação", texto: "Buscar soluções seguras e equilibradas para as partes envolvidas." },
  { titulo: "Atuação extrajudicial", texto: "Resolver conflitos e formalizar acordos fora do Judiciário." },
  { titulo: "Planejamento patrimonial e empresarial", texto: "Organizar e proteger o patrimônio da família e da empresa." },
];

const perguntas = [
  {
    pergunta: "Posso consultar a advogada antes de fechar um negócio rural?",
    resposta: "Sim. Você pode apresentar a minuta de compra e venda, de arrendamento ou de parceria. Na consulta, é possível discutir os termos já negociados e as cláusulas que ainda precisam de definição.",
  },
  {
    pergunta: "Quando procurar orientação sobre o patrimônio da família?",
    resposta: "A orientação pode começar durante o planejamento da sucessão. Também há atendimento para a família que precisa organizar a partilha de bens ou conduzir um inventário.",
  },
  {
    pergunta: "Minha empresa vai contratar. Que questões posso levar à consulta?",
    resposta: "Você pode levar o contrato de trabalho para revisão e descrever como funcionam as rotinas da empresa. A consultoria ajuda a identificar riscos e a adequar os procedimentos à legislação trabalhista.",
  },
  {
    pergunta: "Como faço o primeiro contato?",
    resposta: "Envie uma mensagem pelo WhatsApp com seu nome e um breve resumo do assunto. Se usar o formulário desta página, poderá conferir o texto no WhatsApp antes de enviá-lo.",
  },
];

export default function AnnyNovaes() {
  return (
    <article className={s.pagina} aria-labelledby="anny-titulo">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(escritorio).replace(/</g, "\\u003c") }} />
      <header className={s.hero} id="inicio">
        <Image className={s.paisagem} src={`${imagens}/hero-campo.jpg`} fill sizes="(max-width: 760px) max(67rem, calc(162vh - 6rem)), 100vw" loading="eager" fetchPriority="high" alt="" />
        <nav className={s.navegacao} aria-label="Menu de Anny Novaes Advocacia">
          <a className={s.identidade} href="#inicio" aria-label="Anny Novaes, início">
            <Image src={`${imagens}/marca.webp`} width={38} height={38} alt="" />
            <span>Anny Novaes</span>
          </a>
          <div className={s.ancoras}>
            <a href="#inicio">Início</a>
            <a href="#atuacao">Atuação</a>
            <a href="#sobre">Sobre</a>
            <a href="#contato">Contato</a>
          </div>
          <a className={s.zapMenu} href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </nav>
        <div className={`${s.largura} ${s.abertura}`}>
          <span className={s.etiqueta}>Piracanjuba · Goiás</span>
          <h1 id="anny-titulo">Advocacia em <em>Direito Agrário</em></h1>
          <p>Anny Novaes orienta produtores rurais na compra e venda de imóveis, no arrendamento de terras e nas parcerias agrícolas e pecuárias.</p>
          <a className={`${s.botao} ${s.botaoClaro}`} href={whatsapp} target="_blank" rel="noopener noreferrer">
            Fale pelo WhatsApp <span aria-hidden="true"><ArrowUpRight size={18} /></span>
          </a>
        </div>
      </header>

      <section id="atuacao" className={`${s.largura} ${s.secao}`} aria-labelledby="anny-atuacao">
        <span className={s.etiqueta}>Áreas de atuação</span>
        <h2 id="anny-atuacao">Direito para o campo, a família e a empresa.</h2>
        <div className={s.areas}>
          {areas.map(({ titulo, texto, Icone, servicos }, indice) => (
            <div className={s.moldura} key={titulo}>
              <div className={s.cartao}>
                <div>
                  <Icone strokeWidth={1.35} size={30} aria-hidden="true" />
                  <h3>{titulo}</h3>
                  <p>{texto}</p>
                </div>
                <details className={s.servicos} open={indice === 0}>
                  <summary>
                    <span>Serviços<span className="sr-only"> de {titulo}</span></span>
                    <ChevronDown size={17} aria-hidden="true" />
                  </summary>
                  <ul>
                    {servicos.map((servico) => <li key={servico}>{servico}</li>)}
                  </ul>
                </details>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="sobre" className={s.sobre} aria-labelledby="anny-sobre">
        <div className={`${s.largura} ${s.secao} ${s.duasColunas}`}>
          <div className={s.quadro}>
            <Image src={`${imagens}/anny-novaes.webp`} alt="Anny Novaes" width={1440} height={1800} sizes="(max-width: 760px) min(29rem, 100vw), (max-width: 1152px) 45vw, 500px" />
          </div>
          <div>
            <span className={s.etiqueta}>Sobre a advogada</span>
            <h2 id="anny-sobre">Anny Novaes</h2>
            <p className={s.registro}>Anny Rafaella Novaes · OAB/GO 48.106</p>
            <p>Advogada de Piracanjuba, Anny atua nos contratos e nas negociações imobiliárias do agronegócio. Seu trabalho também abrange o patrimônio das famílias e as relações comerciais e trabalhistas das empresas.</p>
            <p>Na consultoria preventiva, a conversa pode começar antes de uma decisão, como comprar uma propriedade ou transmitir bens aos filhos. Quando já existe uma questão a resolver, Anny assessora a negociação e a formalização de acordos.</p>
          </div>
        </div>
      </section>

      <section className={`${s.largura} ${s.secao}`} aria-labelledby="anny-modalidades">
        <h2 id="anny-modalidades">Formas de atendimento</h2>
        <ul className={s.modalidades}>
          {modalidades.map(({ titulo, texto }) => (
            <li key={titulo}>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={s.faq} aria-labelledby="anny-faq">
        <span className={s.etiqueta}>Perguntas frequentes</span>
        <h2 id="anny-faq">Dúvidas sobre o atendimento</h2>
        <div className={s.perguntas}>
          {perguntas.map(({ pergunta, resposta }) => (
            <details key={pergunta} name="perguntas-anny">
              <summary>{pergunta}<ChevronDown size={18} aria-hidden="true" /></summary>
              <p>{resposta}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={s.contato} id="contato" aria-labelledby="anny-contato">
        <div className={`${s.largura} ${s.secao} ${s.duasColunas}`}>
          <div>
            <span className={s.etiqueta}>Contato</span>
            <h2 id="anny-contato">Fale com Anny Novaes</h2>
            <ul className={s.canais}>
              <li><Phone aria-hidden="true" /><a href={whatsapp} target="_blank" rel="noopener noreferrer">{formatarTelefoneBr(telefone)}</a></li>
              <li><MapPin aria-hidden="true" />Piracanjuba, Goiás</li>
              <li><Instagram aria-hidden="true" /><a href={instagram} target="_blank" rel="noopener noreferrer">@anconsultoriajuridica</a></li>
            </ul>
          </div>
          <FormularioWhatsapp telefone={telefone} />
        </div>
      </section>

      <footer className={s.rodape}>
        <div className={s.largura}>
          <p><em>Anny Novaes</em> · Advocacia Agrária · OAB/GO 48.106</p>
          <p>Piracanjuba, GO</p>
        </div>
      </footer>
    </article>
  );
}
