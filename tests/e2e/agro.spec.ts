import { expect, test, type Page } from "@playwright/test";

const cartao = (page: Page, titulo: RegExp) => page.locator(".stat-card").filter({ has: page.getByRole("heading", { name: titulo }) });
/** Rótulos dos eixos do gráfico que casam com o formato, na ordem em que aparecem. */
const rotulos = async (page: Page, titulo: RegExp, formato: RegExp) => {
  const grafico = cartao(page, titulo);
  await grafico.scrollIntoViewIfNeeded();
  const textos = grafico.locator(".recharts-cartesian-axis-tick-value").filter({ hasText: formato });
  await expect(textos.first()).toBeVisible();
  return (await textos.allTextContents()).map(texto => texto.trim());
};

test("agro mostra o leite oficial do IBGE, sem somar o leite duas vezes", async ({ page }) => {
  const erros: string[] = [];
  page.on("pageerror", erro => erros.push(erro.message));
  await page.goto("/agro");
  await expect(page.getByText("82,3 mi litros").first()).toBeVisible();
  // R$ 210 mi de produção animal, que já traz o leite, mais R$ 911 mi de lavouras.
  await expect(page.getByText("R$ 1.121 milhões")).toBeVisible();
  await expect(page.getByText("Produção animal: R$ 210 mi (leite: R$ 208 mi) · Lavouras: R$ 911 mi · IBGE 2025")).toBeVisible();
  await expect(page.getByText("2.573 litros/vaca/ano")).toBeVisible();
  await expect(cartao(page, /^Produção de leite \(2015–2025\)$/)).toContainText("-22.2% no período (106 → 82 mi litros)");
  await expect(page.getByText(/leite \(estimativa\)|Produção estimada de leite|Estimativa baseada em vacas/)).toHaveCount(0);
  expect(erros).toEqual([]);
});

test("gráficos trimestrais do agro seguem o tempo e destacam o ano mais novo", async ({ page }) => {
  await page.goto("/agro");
  for (const titulo of [/^Bovinos abatidos por trimestre/, /^Leite industrializado por trimestre/]) {
    const periodos = (await rotulos(page, titulo, /ºT\/\d{4}$/)).map(t => t.replace(/^(\d)ºT\/(\d{4})$/, "$2$1"));
    expect(periodos.length).toBeGreaterThan(2);
    expect(periodos).toEqual([...periodos].sort());
    await expect(cartao(page, titulo)).toContainText("Barras coloridas = 2026.");
  }
  await expect(page.getByText(/Dados de 2026 disponíveis!/)).toBeVisible();
});

test("comparativo do agro traz as nove cidades da divisa, uma vez cada", async ({ page }) => {
  await page.goto("/agro");
  const cidades = await rotulos(page, /^Vacas ordenhadas/, /^\s*[A-Z]/);
  expect(cidades.slice(0, 3)).toEqual(["Piracanjuba", "Pontalina", "Morrinhos"]);
  expect(cidades).toHaveLength(10);
  await expect(cartao(page, /^Vacas ordenhadas/).locator(".recharts-bar-rectangle")).toHaveCount(10);
  await expect(cartao(page, /^Efetivo bovino — municípios/).locator(".recharts-bar-rectangle")).toHaveCount(10);
  await expect(page.getByText("Bela Vista de Goiás, Caldas Novas, Cristianópolis, Hidrolândia, Mairipotaba, Morrinhos, Pontalina, Professor Jamil e Santa Cruz de Goiás")).toBeVisible();
});
