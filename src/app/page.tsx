import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Flower2,
  Trash2,
  Pill,
  ShoppingBag,
  Fuel,
  Phone,
  ExternalLink,
  Megaphone,
  Heart,
  GraduationCap,
  HandHeart,
  DollarSign,
  Wheat,
  ShieldAlert,
  BarChart3,
  FileText,
  TrendingUp,
  Building,
  Trees,
  Trophy,
  Network,
  BusFront,
  Car,
  Users,
  ClipboardList,
  ScrollText,
} from "lucide-react";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import { NOTA_PNTP, temSelo, type NivelPntp } from "@/data/notaTransparencia";
import { ehRepasseDoGoverno } from "@/lib/emendas";
import { pageMetadata } from "@/lib/seo";
import {
  fetchIndicadores,
  fetchEmendas,
  fetchContratosResumo,
} from "@/lib/data/home";
import { AnuncioBannerDestaque, AnuncioBannerPadrao } from "@/components/AnuncioBanner";
import NaMidiaFaixa from "@/components/home/NaMidiaFaixa";
import CotacoesCambio from "@/components/home/CotacoesCambio";
import DengueAlert from "@/components/DengueAlert";
import PlantaoFarmaciasHome from "@/components/PlantaoFarmaciasHome";
import ClimaHeroBadge from "@/components/clima/ClimaHeroBadge";
import { HomeCivicInsights, HomeCivicSearch } from "@/components/home/HomeCivicClient";
import { PRECO_PAGINA_EMPRESA_TEXTO } from "@/data/paginaEmpresa";

export const metadata = pageMetadata({
  title: "Piracanjuba.ai: transparência municipal de Piracanjuba GO com IA",
  description:
    "Portal de transparência municipal de Piracanjuba, Goiás com IA. Câmara, prefeitura, vereadores, contratos, classificados, farmácias e mais.",
  path: "/",
});

export const revalidate = 3600;

// Mesma convenção de /nota-pba: "selo Ouro" quando o nível dá selo, "nível Intermediário" nos demais.
const nivelPntpTexto = (nivel: NivelPntp) => (temSelo(nivel) ? `selo ${nivel}` : `nível ${nivel}`);

function MiniCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="stat-card text-center">
      <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
        {label}
      </p>
      <p className="text-2xl md:text-3xl font-extrabold text-foreground mt-1">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}

function UnavailableCard({ label }: { label: string }) {
  return (
    <div className="stat-card text-center opacity-60">
      <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
        {label}
      </p>
      <p className="text-sm text-muted-foreground mt-2">Em breve</p>
    </div>
  );
}

export default async function HomePage() {
  const [indicadores, contratos, emendas] = await Promise.all([
    fetchIndicadores().catch(() => []),
    fetchContratosResumo().catch(() => null),
    fetchEmendas(new Date().getFullYear())
      .then((lista) => lista.filter((e) => !ehRepasseDoGoverno(e.parlamentar_nome)))
      .catch(() => []),
  ]);

  const indicadorMap = new Map(indicadores.map((i) => [i.chave, i]));
  const pop = indicadorMap.get("populacao");
  const pib = indicadorMap.get("pib_per_capita");
  const ideb = indicadorMap.get("ideb_anos_iniciais");
  const saneamento = indicadorMap.get("saneamento_cobertura");
  const salarioMedio = indicadorMap.get("salario_medio_formal");
  const pessoalOcupado = indicadorMap.get("pessoal_ocupado_formal");
  const popMeioSm = indicadorMap.get("populacao_ate_meio_sm");
  const frota = indicadorMap.get("frota_veiculos");
  const idhm = indicadorMap.get("idhm");

  const totalEmendas = emendas.reduce((s, e) => s + (e.valor_pago || 0), 0);

  return (
    <>
      {/* Hero */}
      <section
        className="relative overflow-hidden text-white"
        style={{
          background:
            "linear-gradient(to bottom right, hsl(220,60%,15%), hsl(160,40%,18%))",
        }}
      >
        <Image
          src="/hero-piracanjuba.webp"
          alt="Ilustração da torre da Praça do Relógio, em Piracanjuba"
          fill
          priority
          fetchPriority="high"
          loading="eager"
          sizes="100vw"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-60"
        />
        <ClimaHeroBadge />
        {/* Mobile: pt-14 dá espaço pro ClimaHeroBadge ficar no canto superior esquerdo sem cobrir o logo */}
        <div className="container relative pt-14 pb-10 md:py-16">
          <div className="flex items-center gap-5 md:gap-8">
            <Image
              src="/icon-192.png"
              alt="Piracanjuba.ai"
              width={112}
              height={112}
              className="w-20 h-20 md:w-28 md:h-28 rounded-2xl object-contain bg-white/15 p-2 flex-shrink-0 shadow-lg"
              priority
            />
            <div>
              <h1 className="text-2xl md:text-4xl font-extrabold leading-tight tracking-tight">
                Transparência pública
                <br />
                <span className="text-white/90">de Piracanjuba, GO</span>
              </h1>
              <p className="mt-3 text-white/75 text-sm md:text-base max-w-lg leading-relaxed">
                Dados públicos de Piracanjuba organizados em um único ambiente, com base
                oficial e inteligência artificial.
              </p>
              <HomeCivicSearch variant="hero" />
            </div>
          </div>
        </div>
      </section>

      <div className="container py-8 space-y-10">
        <CotacoesCambio />

        {/* Na mídia: logos dos principais veículos que citaram o projeto
            (no lugar do bloco "Hoje em Piracanjuba", decisão do operador de 2026-11-17) */}
        <NaMidiaFaixa />

        {/* Banners de destaque (rodízio dos anúncios ativos do plano destaque) */}
        <AnuncioBannerDestaque />

        {/* Destaque: Nota de transparência da cidade (PNTP/ATRICON) */}
        <Link
          href="/nota-pba"
          className="block rounded-xl border border-amber-500/40 bg-gradient-to-r from-amber-500/15 to-amber-500/5 p-4 sm:p-5 hover:from-amber-500/25 transition-colors group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6 text-amber-600" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400 mb-0.5">
                Nota de transparência da cidade · {NOTA_PNTP.ano}
              </p>
              <p className="text-sm sm:text-base font-bold text-foreground leading-snug">
                {/* A posição é de cada poder, não da cidade: Prefeitura e Câmara são avaliadas em separado. */}
                No Ranking da Transparência {NOTA_PNTP.ano} do TCM-GO, a Prefeitura de Piracanjuba ficou em{" "}
                {NOTA_PNTP.executivo.posicao}º de {NOTA_PNTP.executivo.total} municípios de Goiás (
                {nivelPntpTexto(NOTA_PNTP.executivo.nivel)}); a Câmara Municipal, em {NOTA_PNTP.legislativo.posicao}º (
                {nivelPntpTexto(NOTA_PNTP.legislativo.nivel)}).
              </p>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-amber-700 dark:text-amber-400 group-hover:underline shrink-0">
              Ver nota de transparência <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </Link>

        {/* Atalhos */}
        <section
          aria-labelledby="heading-atalhos"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3"
        >
          <h2 id="heading-atalhos" className="sr-only">Serviços rápidos</h2>
          <Link href="/zap-pba" className="stat-card card-hover flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-[#25D366]/10 flex items-center justify-center shrink-0">
              <WhatsAppIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">
                Zap <span className="text-[#25D366]">PBA</span>
              </p>
              <p className="text-sm text-muted-foreground">WhatsApp de estabelecimentos</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-[#25D366] transition-colors" />
          </Link>
          <Link href="/coleta-lixo" className="stat-card card-hover flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <Trash2 className="w-5 h-5 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">Coleta de Lixo</p>
              <p className="text-sm text-muted-foreground">Dias e orientações sobre a coleta</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-primary transition-colors" />
          </Link>
          <Link href="/plantao-farmacias" className="stat-card card-hover flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-orange-500/10 flex items-center justify-center shrink-0">
              <Pill className="w-5 h-5 text-orange-500" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">Farmácias de Plantão</p>
              <p className="text-sm text-muted-foreground">Quem está aberto esta semana</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-orange-500 transition-colors" />
          </Link>
          <Link href="/saudades-pba" className="stat-card card-hover flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
              <Flower2 className="w-5 h-5 text-muted-foreground" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">Saudades PBA</p>
              <p className="text-sm text-muted-foreground">Notas de falecimento</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-primary transition-colors" aria-hidden />
          </Link>
        </section>

        {/* Compra e Venda + atalhos de transparência (a última linha, da Câmara,
            dá link no HTML para /vereadores: achado LINK-02 da auditoria de SEO de 2026-11-17) */}
        <section aria-label="Mais serviços" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link href="/compra-e-venda" className="stat-card card-hover flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-[#25D366]/10 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5 text-[#25D366]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">
                Compra e Venda <span className="text-[#25D366]">PBA</span>
              </p>
              <p className="text-sm text-muted-foreground">Anuncie grátis: imóveis, veículos e mais</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-[#25D366] transition-colors" />
          </Link>
          <Link href="/pba-fipe" className="stat-card card-hover flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <Car className="w-5 h-5 text-primary" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">Consultar tabela FIPE</p>
              <p className="text-sm text-muted-foreground">Preço médio de carros, motos e caminhões</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-primary transition-colors" aria-hidden />
          </Link>
          <Link href="/prefeitura/servidores" className="stat-card card-hover flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">Salários dos Servidores</p>
              <p className="text-sm text-muted-foreground">Remuneração da folha municipal</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-primary transition-colors" />
          </Link>
          <Link href="/prefeitura/contratos" className="stat-card card-hover flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">Contratos da Prefeitura</p>
              <p className="text-sm text-muted-foreground">Contratos e fornecedores do Executivo</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-blue-600 transition-colors" />
          </Link>
          <Link href="/postos-combustivel" className="stat-card card-hover flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-orange-500/10 flex items-center justify-center shrink-0">
              <Fuel className="w-5 h-5 text-orange-500" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">
                Postos de Combustível <span className="text-orange-500">PBA</span>
              </p>
              <p className="text-sm text-muted-foreground">Bandeira, produtos e situação na ANP</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-orange-500 transition-colors" />
          </Link>
          <Link href="/grupos-economicos" className="stat-card card-hover flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-violet-500/10 flex items-center justify-center shrink-0">
              <Network className="w-5 h-5 text-violet-500" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">Grupos Econômicos</p>
              <p className="text-sm text-muted-foreground">Fornecedores que dividem os mesmos sócios</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-violet-500 transition-colors" />
          </Link>
          <Link href="/horarios-onibus" className="stat-card card-hover flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-teal-500/10 flex items-center justify-center shrink-0">
              <BusFront className="w-5 h-5 text-teal-600 dark:text-teal-400" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">Horários ônibus rodoviária</p>
              <p className="text-sm text-muted-foreground">Saídas, destinos e empresas de ônibus</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-teal-600 transition-colors" aria-hidden />
          </Link>
          <Link href="/vereadores" className="stat-card card-hover flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-primary" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">Vereadores de Piracanjuba</p>
              <p className="text-sm text-muted-foreground">Partido, mandato e atuação de cada vereador</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-primary transition-colors" aria-hidden />
          </Link>
          <Link href="/atuacao-parlamentar" className="stat-card card-hover flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5 text-amber-600 dark:text-amber-400" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">Atuação parlamentar</p>
              <p className="text-sm text-muted-foreground">Requerimentos, indicações e moções dos vereadores</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-amber-600 transition-colors" aria-hidden />
          </Link>
          <Link href="/camara/projetos" className="stat-card card-hover flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center shrink-0">
              <ScrollText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">Projetos de lei da Câmara</p>
              <p className="text-sm text-muted-foreground">Projetos, resoluções e decretos legislativos</p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 group-hover:text-indigo-600 transition-colors" aria-hidden />
          </Link>
        </section>

        {/* Plantão de Farmácias */}
        <PlantaoFarmaciasHome />

        {/* Alerta Dengue */}
        <DengueAlert />

        {/* Contatos Úteis (resumo) */}
        <section aria-labelledby="heading-contatos">
          <div className="flex items-center justify-between mb-4">
            <h2 id="heading-contatos" className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Phone className="w-5 h-5 text-primary" />
              Contatos Úteis
            </h2>
            <Link href="/contatos" className="text-sm text-primary hover:underline flex items-center gap-1">
              Ver todos os contatos <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <a href="https://wa.me/5564999719063" target="_blank" rel="noopener noreferrer" className="stat-card card-hover flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-[#25D366]/10">
                <WhatsAppIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground">Polícia Militar</p>
                <p className="text-sm text-muted-foreground">(64) 99971-9063</p>
              </div>
              <ExternalLink className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </a>
            <a href="https://wa.me/5562984940249" target="_blank" rel="noopener noreferrer" className="stat-card card-hover flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-[#25D366]/10">
                <WhatsAppIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground">Bombeiros</p>
                <p className="text-sm text-muted-foreground">(62) 98494-0249</p>
              </div>
              <ExternalLink className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </a>
            <a
              href={`https://wa.me/5564933008200?text=${encodeURIComponent("Olá, gostaria de solicitar a troca de lâmpada de poste.\n\nNúmero do poste: \n\nEndereço: \n\nAnexe foto do local.")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="stat-card card-hover flex items-center gap-3 group"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-[#25D366]/10">
                <WhatsAppIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground">Troca de Lâmpada de Poste</p>
                <p className="text-sm text-muted-foreground">(64) 93300-8200</p>
              </div>
              <ExternalLink className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </a>
          </div>
        </section>

        {/* Anuncie CTA */}
        <section aria-label="Anuncie no Piracanjuba.ai">
          <div className="stat-card border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
            <div className="flex items-start gap-4 flex-col sm:flex-row">
              <div className="p-2.5 rounded-xl bg-primary/10 shrink-0">
                <Megaphone className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-foreground">Sua empresa no Piracanjuba.ai</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Página própria em piracanjuba.ai/suaempresa, com logo, serviços e botão de WhatsApp. {PRECO_PAGINA_EMPRESA_TEXTO} em pagamento único.
                </p>
              </div>
              <Link
                href="/anuncie"
                className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium bg-[#15803d] text-white hover:bg-[#166534] transition-colors"
              >
                Anunciar minha empresa
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Piracanjuba em Dados */}
        <section aria-labelledby="heading-dados">
          <h2 id="heading-dados" className="text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-primary" />
            Piracanjuba em Dados
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Link href="/saude" className="stat-card card-hover flex flex-col items-center gap-2 py-5 group text-center">
              <Heart className="w-7 h-7 text-red-500 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-medium text-foreground">Saúde</span>
              <span className="text-xs text-muted-foreground leading-tight">Dengue, profissionais, estabelecimentos</span>
            </Link>
            <Link href="/educacao" className="stat-card card-hover flex flex-col items-center gap-2 py-5 group text-center">
              <GraduationCap className="w-7 h-7 text-blue-500 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-medium text-foreground">Educação</span>
              <span className="text-xs text-muted-foreground leading-tight">IDEB, escolas, matrículas, investimento</span>
            </Link>
            <Link href="/beneficios-sociais" className="stat-card card-hover flex flex-col items-center gap-2 py-5 group text-center">
              <HandHeart className="w-7 h-7 text-purple-500 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-medium text-foreground">Social</span>
              <span className="text-xs text-muted-foreground leading-tight">Bolsa Família, CadÚnico, assistência</span>
            </Link>
            <Link href="/arrecadacao" className="stat-card card-hover flex flex-col items-center gap-2 py-5 group text-center">
              <DollarSign className="w-7 h-7 text-green-600 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-medium text-foreground">Impostos</span>
              <span className="text-xs text-muted-foreground leading-tight">Arrecadação, IPTU, ISS, receitas</span>
            </Link>
            <Link href="/agro" className="stat-card card-hover flex flex-col items-center gap-2 py-5 group text-center">
              <Wheat className="w-7 h-7 text-amber-600 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-medium text-foreground">Agro</span>
              <span className="text-xs text-muted-foreground leading-tight">PIB agro, produtividade, ranking</span>
            </Link>
            <Link href="/seguranca" className="stat-card card-hover flex flex-col items-center gap-2 py-5 group text-center">
              <ShieldAlert className="w-7 h-7 text-orange-500 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-medium text-foreground">Segurança</span>
              <span className="text-xs text-muted-foreground leading-tight">Ocorrências, PM, Bombeiros</span>
            </Link>
            <Link href="/economia" className="stat-card card-hover flex flex-col items-center gap-2 py-5 group text-center">
              <TrendingUp className="w-7 h-7 text-emerald-600 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-medium text-foreground">Economia Local</span>
              <span className="text-xs text-muted-foreground leading-tight">Empregos, salários, empresas, PIB</span>
            </Link>
            <Link href="/infraestrutura" className="stat-card card-hover flex flex-col items-center gap-2 py-5 group text-center">
              <Building className="w-7 h-7 text-slate-600 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-medium text-foreground">Infraestrutura</span>
              <span className="text-xs text-muted-foreground leading-tight">Saneamento, energia, conectividade</span>
            </Link>
            <Link href="/meio-ambiente" className="stat-card card-hover flex flex-col items-center gap-2 py-5 group text-center">
              <Trees className="w-7 h-7 text-emerald-700 group-hover:scale-110 transition-transform" />
              <span className="text-sm font-medium text-foreground">Meio Ambiente</span>
              <span className="text-xs text-muted-foreground leading-tight">MapBiomas, desmatamento, queimadas</span>
            </Link>
          </div>
          {/* CTA pro hub completo de dados */}
          <div className="mt-3 text-center">
            <Link
              href="/dados-pba"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground hover:opacity-80 transition-opacity"
            >
              Ver Dados <span className="text-[#25D366] font-bold">PBA</span> completo
              <ArrowRight className="w-4 h-4 text-primary" />
            </Link>
          </div>
        </section>

        {/* Anúncio padrão */}
        <AnuncioBannerPadrao />

        {/* Indicadores */}
        <section aria-labelledby="heading-indicadores">
          <h2 id="heading-indicadores" className="text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-primary" />
            Indicadores do Município
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {pop ? <MiniCard label="População" value={pop.valor_texto || "—"} sub={`IBGE est. ${pop.ano_referencia}`} /> : <UnavailableCard label="População" />}
            {pib ? <MiniCard label="PIB per capita" value={pib.valor_texto || "—"} sub={`IBGE ${pib.ano_referencia}`} /> : <UnavailableCard label="PIB per capita" />}
            {ideb ? <MiniCard label="IDEB Anos Iniciais" value={ideb.valor_texto || "—"} sub={`INEP ${ideb.ano_referencia}`} /> : <UnavailableCard label="IDEB Anos Iniciais" />}
            {saneamento ? <MiniCard label="Saneamento" value={saneamento.valor_texto || "—"} sub={`Cobertura ${saneamento.ano_referencia}`} /> : <UnavailableCard label="Saneamento" />}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mt-3">
            {salarioMedio ? <MiniCard label="Salário médio formal" value={salarioMedio.valor_texto || "—"} sub={`IBGE ${salarioMedio.ano_referencia}`} /> : <UnavailableCard label="Salário médio formal" />}
            {pessoalOcupado ? <MiniCard label="Empregos formais" value={pessoalOcupado.valor_texto || "—"} sub={`IBGE ${pessoalOcupado.ano_referencia}`} /> : <UnavailableCard label="Empregos formais" />}
            {popMeioSm ? <MiniCard label="Pop. até ½ salário mín." value={popMeioSm.valor_texto || "—"} sub={`Censo ${popMeioSm.ano_referencia}`} /> : <UnavailableCard label="Pop. até ½ salário mín." />}
            {frota ? <MiniCard label="Frota de veículos" value={frota.valor_texto || frota.valor?.toLocaleString("pt-BR") || "—"} sub={`SENATRAN ${frota.ano_referencia}`} /> : <UnavailableCard label="Frota de veículos" />}
            {idhm ? <MiniCard label="IDHM" value={`${idhm.valor_texto || "—"} (Alto)`} sub={`PNUD ${idhm.ano_referencia}`} /> : <UnavailableCard label="IDHM" />}
          </div>
        </section>

        {/* Emendas */}
        {emendas.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
              <DollarSign className="w-5 h-5 text-primary" />
              Emendas Parlamentares ({new Date().getFullYear()})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <MiniCard label="Valor já pago" value={totalEmendas.toLocaleString("pt-BR", { style: "currency", currency: "BRL", notation: "compact" })} />
              <Link href="/emendas" className="stat-card card-hover flex items-center gap-3 group">
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">{emendas.length} registros de emendas do orçamento do ano</p>
                  <p className="text-sm font-semibold text-foreground">Ver emendas parlamentares →</p>
                </div>
              </Link>
            </div>
          </section>
        )}

        {/* Contratos resumo */}
        {contratos && contratos.ativos > 0 && (
          <section>
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-primary" />
              Contratos Ativos
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <MiniCard label="Contratos ativos" value={contratos.ativos.toString()} />
              <MiniCard label="Valor total" value={contratos.valorTotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL", notation: "compact" })} />
              {contratos.maiorFornecedor.nome && (
                <MiniCard label="Maior fornecedor" value={contratos.maiorFornecedor.nome.slice(0, 20)} sub={contratos.maiorFornecedor.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", notation: "compact" })} />
              )}
            </div>
          </section>
        )}

        <HomeCivicInsights />
      </div>
    </>
  );
}
