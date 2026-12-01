import Image from "next/image";
import { ArrowUpRight, Banknote, ChevronDown, FilePenLine, Landmark, MapPin, Phone, Sprout, Trees, Users } from "lucide-react";
import Instagram from "@/components/icons/InstagramIcon";
import { ANNY_NOVAES } from "@/data/anny-novaes";
import { pageMetadata } from "@/lib/seo";
import { formatarTelefoneBr, linkWhatsapp } from "@/lib/whatsapp";
import FormularioWhatsapp from "./FormularioWhatsapp";
import "./fontes.css";
import s from "./pagina.module.css";

const titulo = "Anny Novaes | Advocacia Agrária em Piracanjuba, GO";
const descricao = "Conheça a atuação de Anny Novaes em Direito Agrário em Piracanjuba, com foco em contratos do agronegócio, regularização de terras e sucessão familiar.";
const { telefone, path, nome } = ANNY_NOVAES;
const whatsapp = linkWhatsapp(telefone, "Olá, Dra. Anny! Gostaria de conversar sobre uma questão de Direito Agrário.");
const instagram = "https://www.instagram.com/annynovaesadv/";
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
    titulo: "Contratos agrários",
    texto: "Arrendamento, parceria rural e compra e venda de imóveis. Análise das cláusulas sobre preço, prazo, uso da terra e responsabilidades de cada parte.",
    Icone: FilePenLine,
  },
  {
    titulo: "Regularização fundiária e CAR",
    texto: "Orientação sobre matrícula, documentos do imóvel e Cadastro Ambiental Rural.",
    Icone: Landmark,
  },
  {
    titulo: "Usucapião rural",
    texto: "Análise do histórico da posse e dos documentos que ajudam a demonstrar a ocupação e o uso da terra.",
    Icone: Sprout,
  },
  {
    titulo: "Inventário e sucessão familiar",
    texto: "Planejamento da transmissão dos imóveis rurais e orientação à família na partilha da propriedade.",
    Icone: Users,
  },
  {
    titulo: "Crédito rural",
    texto: "Análise de cédulas de crédito, garantias e condições para negociar dívidas da atividade rural.",
    Icone: Banknote,
  },
  {
    titulo: "Direito ambiental rural",
    texto: "Orientação jurídica sobre licenciamento, autos de infração e obrigações ambientais do imóvel rural.",
    Icone: Trees,
  },
];

const etapas = [
  { titulo: "Contato", texto: "Envie uma mensagem pelo WhatsApp e conte qual questão gostaria de tratar." },
  { titulo: "Análise", texto: "Na conversa, você recebe orientação sobre os documentos necessários para avaliar o caso." },
  { titulo: "Acompanhamento", texto: "Com os documentos em mãos, você e a advogada discutem as alternativas e os próximos passos." },
];

const perguntas = [
  {
    pergunta: "Atende apenas em Piracanjuba?",
    resposta: "Se o imóvel ou uma das partes está em outra cidade, informe a localização no primeiro contato para consultar a disponibilidade de atendimento.",
  },
  {
    pergunta: "Meu imóvel rural não tem escritura. Por onde começar?",
    resposta: "Reúna os documentos que tiver, como contratos, recibos e registros da posse. Eles ajudam a advogada a entender o histórico do imóvel e avaliar caminhos de regularização.",
  },
  {
    pergunta: "Como funciona a análise de uma dívida rural?",
    resposta: "O primeiro passo é examinar o contrato, os vencimentos, as garantias e os encargos. A partir desses dados, é possível avaliar as alternativas de negociação para o caso.",
  },
  {
    pergunta: "O que vale definir por escrito em um arrendamento?",
    resposta: "Identifique as partes e a área arrendada. Registre também o prazo, a forma de pagamento e o que ficou combinado sobre uso da terra, benfeitorias e devolução do imóvel.",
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
          <p>Orientação jurídica com Anny Novaes para quem vive do campo. Do contrato de arrendamento aos planos para a próxima geração.</p>
          <a className={`${s.botao} ${s.botaoClaro}`} href={whatsapp} target="_blank" rel="noopener noreferrer">
            Fale pelo WhatsApp <span aria-hidden="true"><ArrowUpRight size={18} /></span>
          </a>
        </div>
      </header>

      <section id="atuacao" className={`${s.largura} ${s.secao}`} aria-labelledby="anny-atuacao">
        <span className={s.etiqueta}>Áreas de atuação</span>
        <h2 id="anny-atuacao">Do registro da terra à próxima geração.</h2>
        <div className={s.areas}>
          {areas.map(({ titulo, texto, Icone }) => (
            <div className={s.moldura} key={titulo}>
              <div className={s.cartao}>
                <Icone strokeWidth={1.35} size={30} aria-hidden="true" />
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="sobre" className={s.sobre} aria-labelledby="anny-sobre">
        <div className={`${s.largura} ${s.secao} ${s.duasColunas}`}>
          <div className={s.quadro}>
            <Image src={`${imagens}/assinatura.webp`} alt="Marca de Anny Novaes Advocacia" width={800} height={800} sizes="(max-width: 760px) 85vw, 420px" />
          </div>
          <div>
            <span className={s.etiqueta}>Sobre a advogada</span>
            <h2 id="anny-sobre">Anny Novaes</h2>
            <p className={s.registro}>Anny Rafaella Novaes · OAB/GO 48.106</p>
            <p>Advogada de Piracanjuba, Anny atua em Direito Agrário, com foco nos contratos do agronegócio.</p>
            <p>Quem cede ou recebe uma área para produzir precisa definir como serão o uso da terra, a divisão da produção e a devolução do imóvel. A orientação jurídica ajuda a colocar esses acordos no papel.</p>
          </div>
        </div>
      </section>

      <section className={`${s.largura} ${s.secao}`} aria-labelledby="anny-etapas">
        <span className={s.etiqueta}>Como funciona</span>
        <h2 id="anny-etapas">Do primeiro contato ao acompanhamento.</h2>
        <ol className={s.etapas}>
          {etapas.map(({ titulo, texto }, indice) => (
            <li key={titulo}>
              <span className={s.numero} aria-hidden="true">0{indice + 1}</span>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={s.faq} aria-labelledby="anny-faq">
        <span className={s.etiqueta}>Perguntas frequentes</span>
        <h2 id="anny-faq">Dúvidas comuns do campo</h2>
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
            <h2 id="anny-contato">Vamos conversar sobre a sua terra?</h2>
            <ul className={s.canais}>
              <li><Phone aria-hidden="true" /><a href={whatsapp} target="_blank" rel="noopener noreferrer">{formatarTelefoneBr(telefone)}</a></li>
              <li><MapPin aria-hidden="true" />Piracanjuba, Goiás</li>
              <li><Instagram aria-hidden="true" /><a href={instagram} target="_blank" rel="noopener noreferrer">@annynovaesadv</a></li>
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
