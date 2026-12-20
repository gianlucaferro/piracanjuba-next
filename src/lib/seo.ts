// Sem imports com "@/": os testes em tests/ importam este arquivo direto no Node.
import { FONTES_CAMARA, FONTES_PREFEITURA } from "./fontes-oficiais.ts";
import type { Metadata } from "next";

const SITE_URL = "https://piracanjuba.ai";

/** Imagem de compartilhamento padrão (1200x630), usada quando a página não tem imagem própria. */
export const OG_IMAGEM_PADRAO = {
  url: "/og/piracanjuba-ai.png",
  width: 1200,
  height: 630,
  alt: "Piracanjuba.ai: transparência pública de Piracanjuba, GO",
} as const;

/**
 * Diretivas de robots das páginas indexáveis. Ficam no layout raiz e chegam às páginas por
 * herança: o merge de metadata do Next é raso e a chave definida no segmento mais próximo da
 * página substitui a do layout inteira (node_modules/next/dist/docs/01-app/03-api-reference/
 * 04-functions/generate-metadata.md, seção "Merging"). Por isso pageMetadata só devolve a
 * chave robots quando a página é noindex; nas demais a chave fica ausente e vale esta.
 */
export const ROBOTS_INDEXAVEL = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
} as const satisfies NonNullable<Metadata["robots"]>;

export function pageMetadata(opts: {
  title: string;
  description: string;
  path?: string;
  image?: string;
  /** Texto alternativo da imagem de compartilhamento. Padrão: o título da página. */
  imageAlt?: string;
  type?: "website" | "article";
  noIndex?: boolean;
}): Metadata {
  const url = opts.path ? `${SITE_URL}${opts.path}` : SITE_URL;
  const ogImage = opts.image ? { url: opts.image, alt: opts.imageAlt ?? opts.title } : OG_IMAGEM_PADRAO;

  return {
    title: opts.title,
    description: opts.description,
    // Sem path, sem canonical: melhor nenhum do que apontar para a home por engano.
    ...(opts.path ? { alternates: { canonical: opts.path } } : {}),
    // Chave ausente (e não undefined) quando indexável, para herdar ROBOTS_INDEXAVEL do layout.
    ...(opts.noIndex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: opts.type || "website",
      locale: "pt_BR",
      url,
      siteName: "Piracanjuba.ai",
      title: opts.title,
      description: opts.description,
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: opts.title,
      description: opts.description,
      images: [ogImage],
    },
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

// ===== IDs canônicos pra @graph =====
//
// Schema.org permite usar @id como URI estável. Isso permite:
// - Referenciar entidades sem duplicar dados
// - Google entender que GovernmentOrganization "Prefeitura" e
//   NewsMediaOrganization "Piracanjuba.ai" sao distintos
// - Outros schemas (Article, Dataset) apontam pra essas entidades via @id
const ID = {
  site: `${SITE_URL}/#website`,
  org: `${SITE_URL}/#org`,
  publisher: `${SITE_URL}/#publisher`,
  municipio: `${SITE_URL}/#municipio`,
  prefeitura: `${SITE_URL}/#prefeitura`,
  camara: `${SITE_URL}/#camara`,
  tcmGo: `${SITE_URL}/#tcm-go`,
} as const;

// Inline data dos nodes governamentais — usado em Dataset/Article que sao validados
// isoladamente pelo Google Rich Results Test (cross-script @id refs nao funcionam).
type SchemaEntityRef = {
  "@type": string;
  "@id": string;
  name: string;
  url?: string;
};

const ENTITY_DATA: Record<string, SchemaEntityRef> = {
  [ID.org]: {
    "@type": "NewsMediaOrganization",
    "@id": ID.org,
    name: "Piracanjuba.ai",
    url: SITE_URL,
  },
  [ID.prefeitura]: {
    "@type": "GovernmentOrganization",
    "@id": ID.prefeitura,
    name: "Prefeitura Municipal de Piracanjuba",
    url: FONTES_PREFEITURA.institucional,
  },
  [ID.camara]: {
    "@type": "GovernmentOrganization",
    "@id": ID.camara,
    name: "Câmara Municipal de Piracanjuba",
    url: FONTES_CAMARA.institucional,
  },
  [ID.tcmGo]: {
    "@type": "GovernmentOrganization",
    "@id": ID.tcmGo,
    name: "Tribunal de Contas dos Municípios do Estado de Goiás",
    url: "https://www.tcm.go.gov.br",
  },
};

// Place node usado em spatialCoverage — inline pra Datasets validarem
// isoladamente. Mantem @id pra consistencia com siteIdentityGraph.
const MUNICIPIO_PLACE = {
  "@type": "Place",
  "@id": ID.municipio,
  name: "Piracanjuba, Goiás, Brasil",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Piracanjuba",
    addressRegion: "GO",
    addressCountry: "BR",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: -17.3028,
    longitude: -49.0167,
  },
} as const;

/**
 * @graph principal injetado em todas as páginas via layout.tsx.
 *
 * Distinções importantes:
 * - Piracanjuba.ai e' NewsMediaOrganization (jornalismo civico independente)
 * - O municipio aparece como AdministrativeArea (lugar geografico), nao como
 *   GovernmentOrganization. Isso evita impersonacao.
 * - A Prefeitura/Camara aparecem como GovernmentOrganization SEPARADAS, com
 *   url apontando pros sites oficiais e @id distinto. Sao referencia, nao alias.
 */
export function siteIdentityGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      // 1. O SITE
      {
        "@type": "WebSite",
        "@id": ID.site,
        name: "Piracanjuba.ai",
        alternateName: "Portal de Transparência Cidadã de Piracanjuba",
        url: SITE_URL,
        description:
          "Portal independente de transparência cidadã que agrega e analisa dados públicos sobre o município de Piracanjuba-GO com auxílio de inteligência artificial. Não tem vínculo com órgão público.",
        inLanguage: "pt-BR",
        publisher: { "@id": ID.org },
        about: { "@id": ID.municipio },
        // Sem potentialAction/SearchAction: a home não lê ?q=, e a ação declarada não funcionava.
      },
      // 2. A ORGANIZACAO (Piracanjuba.ai como veiculo de jornalismo civico)
      {
        "@type": ["NewsMediaOrganization", "Organization"],
        "@id": ID.org,
        name: "Piracanjuba.ai",
        url: SITE_URL,
        logo: `${SITE_URL}/favicon.png`, // 512x512 em public/ (icon-512.png não existe)
        description:
          "Iniciativa cidadã independente de transparência municipal. Agrega dados oficiais com IA — sem vínculo com prefeitura, câmara ou qualquer órgão público.",
        disambiguatingDescription:
          "NÃO é a Prefeitura de Piracanjuba nem órgão oficial. É um portal independente mantido por cidadão.",
        foundingDate: "2026-01",
        ethicsPolicy: `${SITE_URL}/sobre`,
        diversityPolicy: `${SITE_URL}/sobre`,
        masthead: `${SITE_URL}/sobre`,
        actionableFeedbackPolicy: `${SITE_URL}/sobre`,
        correctionsPolicy: `${SITE_URL}/sobre`,
        verificationFactCheckingPolicy: `${SITE_URL}/sobre`,
        founder: {
          "@type": "Person",
          name: "Gianluca Ferro",
        },
        parentOrganization: { "@id": ID.publisher },
        areaServed: { "@id": ID.municipio },
        sameAs: [
          "https://www.instagram.com/piracanjuba.ai",
        ],
      },
      // 3. A EMPRESA mantenedora (Ferro Labs)
      {
        "@type": "Organization",
        "@id": ID.publisher,
        name: "Ferro Labs Tecnologia LTDA",
        taxID: "66.034.538/0001-25",
        founder: {
          "@type": "Person",
          name: "Gianluca Ferro",
        },
      },
      // 4. O MUNICIPIO como lugar geografico (NAO como entidade governamental)
      {
        "@type": "AdministrativeArea",
        "@id": ID.municipio,
        name: "Piracanjuba",
        alternateName: "Piracanjuba-GO",
        containedInPlace: {
          "@type": "State",
          name: "Goiás",
          containedInPlace: { "@type": "Country", name: "Brasil" },
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: -17.3028,
          longitude: -49.0167,
        },
      },
      // 5. A PREFEITURA (entidade governamental SEPARADA — referencia)
      {
        "@type": "GovernmentOrganization",
        "@id": ID.prefeitura,
        name: "Prefeitura Municipal de Piracanjuba",
        url: FONTES_PREFEITURA.institucional,
        areaServed: { "@id": ID.municipio },
      },
      // 6. A CAMARA (entidade governamental SEPARADA — referencia)
      {
        "@type": "GovernmentOrganization",
        "@id": ID.camara,
        name: "Câmara Municipal de Piracanjuba",
        url: FONTES_CAMARA.institucional,
        areaServed: { "@id": ID.municipio },
      },
      // 7. TCM-GO (entidade governamental estadual — referencia pra Datasets)
      {
        "@type": "GovernmentOrganization",
        "@id": ID.tcmGo,
        name: "Tribunal de Contas dos Municípios do Estado de Goiás",
        alternateName: "TCM-GO",
        url: "https://www.tcm.go.gov.br",
      },
    ],
  };
}

/**
 * Schema Dataset — pra cada coleção de dados estruturados (TCM, contratos,
 * vereadores, dengue etc). É o ouro pra GEO: ChatGPT/Perplexity entendem
 * rastreabilidade (creator vs publisher) e Google Dataset Search indexa.
 *
 * @example
 *   datasetJsonLd({
 *     name: "Apontamentos TCM-GO sobre Piracanjuba",
 *     description: "...",
 *     creatorId: ID.tcmGo,           // origem oficial
 *     // publisher = Piracanjuba.ai (default)
 *     dateModified: "2026-05-04",
 *     keywords: ["transparencia", "tcm-go", "piracanjuba"],
 *   })
 */
export function datasetJsonLd(opts: {
  name: string;
  description: string;
  url: string;
  /** @id da entidade governamental que originou os dados (ID.prefeitura, ID.camara, ID.tcmGo) */
  creatorId?: string;
  /** Se a fonte nao for governo (ex: INMET, IBGE), passa creator inline */
  creator?: { name: string; url?: string; type?: string };
  dateModified?: string;
  datePublished?: string;
  keywords?: string[];
  license?: string;
  variableMeasured?: string[];
  /** Encontros: distribuicao em diferentes formatos */
  distribution?: Array<{ encodingFormat: string; contentUrl: string }>;
}) {
  // creator: SEMPRE inline com @type+name. Cross-script @id refs nao validam
  // no Google Rich Results (sao avaliados isoladamente). Resolve por lookup
  // no ENTITY_DATA quando creatorId for um ID conhecido.
  const creator = opts.creatorId
    ? ENTITY_DATA[opts.creatorId] ?? {
        "@type": "Organization" as const,
        "@id": opts.creatorId,
        name: opts.creatorId.split("#").pop() || "Organization",
      }
    : opts.creator
    ? {
        "@type": opts.creator.type || "Organization",
        name: opts.creator.name,
        ...(opts.creator.url ? { url: opts.creator.url } : {}),
      }
    : undefined;

  // publisher: inline (mesmo motivo do creator). Piracanjuba.ai sempre publica.
  const publisher = ENTITY_DATA[ID.org];

  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: opts.name,
    description: opts.description,
    url: opts.url,
    inLanguage: "pt-BR",
    isAccessibleForFree: true,
    license: opts.license || "https://creativecommons.org/licenses/by/4.0/",
    ...(creator ? { creator } : {}),
    publisher,
    spatialCoverage: MUNICIPIO_PLACE,
    ...(opts.dateModified ? { dateModified: opts.dateModified } : {}),
    ...(opts.datePublished ? { datePublished: opts.datePublished } : {}),
    ...(opts.keywords?.length ? { keywords: opts.keywords.join(", ") } : {}),
    ...(opts.variableMeasured?.length ? { variableMeasured: opts.variableMeasured } : {}),
    ...(opts.distribution?.length
      ? {
          distribution: opts.distribution.map((d) => ({
            "@type": "DataDownload",
            ...d,
          })),
        }
      : {}),
  };
}

/**
 * Schema Article — pra cada apontamento/decisão/contrato com resumo proprio.
 *
 * Use quando o item tem narrativa propria (resumo IA, ementa). Combina muito
 * bem com Datasets: o Dataset descreve a coleção, o Article descreve cada item.
 *
 * Campos chave:
 * - mentions: entidades mencionadas (pessoas, orgaos, locais). LLMs adoram.
 * - isBasedOn: URL do documento original que serviu de fonte
 * - sourceOrganization: quem produziu o documento original (governo)
 * - publisher/author: Piracanjuba.ai (somos quem agregou e analisou)
 */
export function articleJsonLd(opts: {
  /** Headline do article (ex: "Acórdão AC 07590/2016 julga contas IRREGULARES") */
  headline: string;
  /** URL canonica desse article (deep-link no site) */
  url: string;
  /** Resumo ou body principal — o AI summary serve perfeitamente */
  articleBody: string;
  /** Ementa/descricao curta */
  description?: string;
  datePublished?: string;
  dateModified?: string;
  /** Secao tematica (Transparencia, Saude, Economia etc) */
  articleSection?: string;
  /** URL do documento original (PDF, pagina) que serviu de base */
  isBasedOn?: string;
  /** @id do governo que produziu o documento original (ID.tcmGo, ID.prefeitura, ID.camara) */
  sourceOrganizationId?: string;
  /** Entidades mencionadas — array de @id refs ou objetos inline */
  mentions?: Array<
    | string // @id reference
    | { type: string; name: string; url?: string; jobTitle?: string }
  >;
  /** Tipo (default: Article). Use "NewsArticle" pra noticias, "Report" pra relatorios */
  type?: "Article" | "NewsArticle" | "Report";
}) {
  const mentions = (opts.mentions ?? []).map((m) =>
    typeof m === "string"
      ? { "@id": m }
      : {
          "@type": m.type,
          name: m.name,
          ...(m.url ? { url: m.url } : {}),
          ...(m.jobTitle ? { jobTitle: m.jobTitle } : {}),
        }
  );

  return {
    "@context": "https://schema.org",
    "@type": opts.type || "Article",
    headline: opts.headline,
    url: opts.url,
    inLanguage: "pt-BR",
    articleBody: opts.articleBody,
    ...(opts.description ? { description: opts.description } : {}),
    ...(opts.articleSection ? { articleSection: opts.articleSection } : {}),
    ...(opts.datePublished ? { datePublished: opts.datePublished } : {}),
    ...(opts.dateModified ? { dateModified: opts.dateModified } : {}),
    author: ENTITY_DATA[ID.org],
    publisher: ENTITY_DATA[ID.org],
    about: MUNICIPIO_PLACE,
    spatialCoverage: MUNICIPIO_PLACE,
    ...(opts.isBasedOn ? { isBasedOn: opts.isBasedOn } : {}),
    ...(opts.sourceOrganizationId
      ? {
          sourceOrganization:
            ENTITY_DATA[opts.sourceOrganizationId] ?? {
              "@type": "Organization",
              "@id": opts.sourceOrganizationId,
              name: opts.sourceOrganizationId.split("#").pop() || "Organization",
            },
        }
      : {}),
    ...(mentions.length ? { mentions } : {}),
    mainEntityOfPage: { "@type": "WebPage", "@id": opts.url },
  };
}

/** JSON para <script type="application/ld+json">, sem permitir fechar a tag. */
export function serializarJsonLd(dado: unknown): string {
  return JSON.stringify(dado).replace(/</g, "\\u003c");
}

/** Helper pra emitir schema como <script type="application/ld+json"> */
export function jsonLdScript(data: unknown) {
  return { __html: serializarJsonLd(data) };
}

/** IDs canônicos exportados pra outras páginas referenciarem. */
export const SCHEMA_IDS = ID;
