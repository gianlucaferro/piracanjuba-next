import { expect, test } from "@playwright/test";

const whatsapp = "https://wa.me/5562999770036";

test("a página identifica Anny Novaes e direciona o contato à advogada", async ({ page }) => {
  const resposta = await page.goto("/advagrario");
  expect(resposta?.status()).toBe(200);
  await expect(page).toHaveTitle(/Anny Novaes/i);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://piracanjuba.ai/advagrario");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Direito Agrário/i);

  const contatos = page.locator('a[href^="https://wa.me/"]');
  await expect(contatos.first()).toBeVisible();
  for (const href of await contatos.evaluateAll((links: HTMLAnchorElement[]) => links.map((link) => link.href))) {
    const destino = new URL(href);
    expect(destino.origin + destino.pathname).toBe(whatsapp);
  }

  const credito = page.getByRole("link", { name: "Site desenvolvido por Ferro Labs Tecnologia LTDA" });
  await expect(credito).toHaveAttribute("href", "https://apareca.ai/");

  const pergunta = page.getByRole("region", { name: /dúvidas/i }).locator("details").first();
  await expect(pergunta).not.toHaveAttribute("open", "");
  await pergunta.locator("summary").click();
  await expect(pergunta).toHaveAttribute("open", "");
  await expect(pergunta.locator("p")).toBeVisible();
});

test("o formulário abre o WhatsApp da Anny com o nome e o caso digitados", async ({ page, context }) => {
  await context.route("https://wa.me/**", (route) => route.fulfill({ contentType: "text/html", body: "WhatsApp" }));
  await page.goto("/advagrario");
  const nome = "José de Sá";
  const mensagem = "Arrendamento & parceria: é possível revisar os dois?";
  await page.getByRole("textbox", { name: /nome/i }).fill(nome);
  await page.getByRole("textbox", { name: /gostaria de conversar/i }).fill(mensagem);
  const [pedido] = await Promise.all([
    context.waitForEvent("request", (request) => new URL(request.url()).hostname === "wa.me"),
    page.getByRole("button", { name: /WhatsApp/i }).click(),
  ]);
  const destino = new URL(pedido.url());
  expect(destino.origin + destino.pathname).toBe(whatsapp);
  expect(destino.searchParams.get("text")).toContain(nome);
  expect(destino.searchParams.get("text")).toContain(mensagem);
});
