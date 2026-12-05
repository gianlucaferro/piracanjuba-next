// Medição de audiência só no domínio de produção.
// Até 2026-12-04 a tag do GA4 carregava em qualquer host, e os testes de navegador
// (Playwright em 127.0.0.1:4318, no CI e no worker) viravam "usuários": em 2026-12-03,
// 1.757 dos 1.855 usuários ativos do GA4 vieram de 127.0.0.1.
// Sem imports com "@/": o teste tests/analytics.test.ts importa este arquivo direto no Node.

export const GA_MEASUREMENT_ID = "G-Q51Q5C93RF";

/** Hosts em que GA4 e Metricool podem medir. Ficam de fora 127.0.0.1, localhost e *.vercel.app. */
export const HOSTS_DE_PRODUCAO: readonly string[] = ["piracanjuba.ai", "www.piracanjuba.ai"];

/** true quando o hostname (o de window.location, sem porta) é o do site publicado. */
export function hostDeProducao(hostname: string | null | undefined): boolean {
  return HOSTS_DE_PRODUCAO.includes((hostname ?? "").trim().toLowerCase());
}

/**
 * Script inline do GA4. Só no domínio de produção ele baixa o gtag.js e configura a
 * propriedade; em qualquer outro host não cria dataLayer, gtag nem requisição ao Google.
 */
export function scriptGoogleAnalytics(): string {
  const hosts = JSON.stringify(HOSTS_DE_PRODUCAO);
  const src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  return [
    "(function(){",
    `if(${hosts}.indexOf(location.hostname.toLowerCase())<0)return;`,
    `var s=document.createElement('script');s.async=true;s.src='${src}';document.head.appendChild(s);`,
    "window.dataLayer=window.dataLayer||[];",
    "window.gtag=function(){window.dataLayer.push(arguments);};",
    "window.gtag('js',new Date());",
    `window.gtag('config','${GA_MEASUREMENT_ID}',{send_page_view:true});`,
    "})();",
  ].join("");
}
