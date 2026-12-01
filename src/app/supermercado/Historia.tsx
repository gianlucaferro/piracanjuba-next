import Image from "next/image";
import s from "./historia.module.css";

const pastaFotos = "/empresas/supermercado/historia";
const larguraFoto = "(max-width: 680px) calc(100vw - 40px), (max-width: 1023px) 44vw, (max-width: 1260px) 31vw, 380px";

export default function Historia() {
  return (
    <section id="quem-somos" className={s.historia} aria-labelledby="titulo-quem-somos">
      <div className={s.conteudo}>
        <div className={s.apresentacao}>
          <h2 id="titulo-quem-somos">Quem somos</h2>
          <p className={s.subtitulo}>Supermercado Floresta. Uma história de trabalho, dedicação e crescimento.</p>
        </div>
        <div className={s.relato}>
          <ol className={s.marcos} role="list">
            <li className={s.comFoto}>
              <Image
                src={`${pastaFotos}/fachada-2013.webp`}
                alt="Fachada de esquina do Comercial Floresta em 2013, com paredes claras, faixa azul e o nome pintado na parede."
                width={1280} height={720} sizes={larguraFoto} loading="lazy" className={s.foto}
              />
              <p>Nossa história começou em <strong>2013</strong>, com o nascimento do Comercial Floresta. Um sonho que se transformou em realidade, começando de forma simples, com apenas um funcionário, muita determinação e vontade de crescer.</p>
            </li>
            <li className={s.comFoto}>
              <Image
                src={`${pastaFotos}/fachada-2015.webp`}
                alt="Fachada laranja do Comercial Floresta em 2015, com letreiros azuis sobre as entradas da esquina."
                width={1280} height={720} sizes={larguraFoto} loading="lazy" className={s.foto}
              />
              <p>Em <strong>2015</strong>, demos mais um importante passo em nossa trajetória, expandindo nossas atividades e fortalecendo nossa presença no comércio local.</p>
            </li>
            <li className={s.comFoto}>
              <Image
                src={`${pastaFotos}/fachada-2021.webp`}
                alt="Fachada branca e azul do Supermercado Floresta em 2021, com a marca sobre a entrada e carrinhos na calçada."
                width={1280} height={960} sizes={larguraFoto} loading="lazy" className={s.foto}
              />
              <p>No ano de <strong>2021</strong>, vivemos uma nova fase de crescimento, com a abertura de uma nova unidade e o início de uma identidade que passou a representar nossa empresa: Supermercado Floresta.</p>
            </li>
            <li className={s.semFoto}><p>Em <strong>2025</strong>, ampliamos ainda mais nossos horizontes com a abertura da nossa segunda loja, levando mais opções, qualidade e comodidade aos nossos clientes.</p></li>
            <li className={s.semFoto}><p>E em <strong>2026</strong>, demos mais um grande passo, ampliando novamente nossa estrutura, investindo em melhorias e buscando oferecer uma experiência de compras cada vez melhor.</p></li>
          </ol>
          <div className={s.fecho}>
            <p>Hoje, temos orgulho de olhar para trás e ver o quanto crescemos. De um pequeno comércio, iniciado com apenas um funcionário, nos tornamos uma empresa com duas unidades e uma equipe de aproximadamente 40 colaboradores.</p>
            <p>Mas, acima de tudo, acreditamos que nossa maior conquista é fazer parte da vida das pessoas e da história de Cristianópolis.</p>
            <p>Seguimos crescendo sem esquecer nossas origens, valorizando nossos clientes, reconhecendo nossos colaboradores e trabalhando todos os dias para oferecer qualidade, bom atendimento e preços justos.</p>
            <p><strong>Supermercado Floresta: nossa história é feita de trabalho, confiança e compromisso com você!</strong></p>
          </div>
        </div>
      </div>
    </section>
  );
}
