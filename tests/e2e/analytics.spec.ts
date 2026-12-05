import { expect, test } from "@playwright/test";

// Os testes de navegador abrem o site em 127.0.0.1 e chegavam a ser 94,7% dos usuários
// do GA4 (2026-12-03). Fora de piracanjuba.ai e www, nenhuma requisição vai ao Google.
const GOOGLE_ANALYTICS = /googletagmanager\.com|google-analytics\.com|analytics\.google\.com/;

test("fora do domínio de produção a página não carrega o Google Analytics", async ({ page }) => {
  const pedidos: string[] = [];
  page.on("request", (pedido) => {
    if (GOOGLE_ANALYTICS.test(pedido.url())) pedidos.push(pedido.url());
  });

  await page.goto("/horarios-onibus");
  // O script inline do GA4 roda depois da hidratação; esperar ele entrar na página.
  await expect(page.locator("script#ga-init")).toHaveCount(1);
  await page.waitForTimeout(1_000);

  expect(await page.evaluate(() => typeof (window as Window & { gtag?: unknown }).gtag)).toBe("undefined");
  expect(pedidos).toEqual([]);
});
