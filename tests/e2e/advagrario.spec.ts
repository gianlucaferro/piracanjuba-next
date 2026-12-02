import { expect, test } from "@playwright/test";

const whatsapp = "https://wa.me/5564974000945";

test("a página identifica Anny Novaes e direciona o contato à advogada", async ({ page }) => {
  const resposta = await page.goto("/advagrario");
  expect(resposta?.status()).toBe(200);
  await expect(page).toHaveTitle(/Anny Novaes/i);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://piracanjuba.ai/advagrario");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Direito Agrário/i);

  const retrato = page.getByRole("img", { name: "Anny Novaes", exact: true });
  await retrato.scrollIntoViewIfNeeded();
  await expect.poll(() => retrato.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

  const atuacao = page.locator("#atuacao");
  await expect(atuacao.getByRole("heading", { level: 3 }).first()).toHaveText("Imobiliário e Agronegócio");
  await expect(atuacao.getByText("Arrendamentos rurais", { exact: true })).toBeVisible();
  for (const area of ["Família e Sucessões", "Contratos e Negócios", "Trabalhista Empresarial"]) {
    await expect(atuacao.getByRole("heading", { name: area, exact: true })).toBeVisible();
  }

  const inventarios = atuacao.getByText("Inventários judiciais e extrajudiciais", { exact: true });
  await expect(inventarios).toBeHidden();
  await atuacao.locator("summary").filter({ hasText: "Família e Sucessões" }).click();
  await expect(inventarios).toBeVisible();

  const modalidades = page.getByRole("region", { name: "Formas de atendimento" });
  await expect(modalidades.getByRole("heading", { level: 3 })).toHaveText([
    "Consultoria preventiva", "Assessoria jurídica", "Negociação", "Atuação extrajudicial", "Planejamento patrimonial e empresarial",
  ]);

  const contatos = page.locator('a[href^="https://wa.me/"]');
  await expect(contatos.first()).toBeVisible();
  for (const href of await contatos.evaluateAll((links: HTMLAnchorElement[]) => links.map((link) => link.href))) {
    const destino = new URL(href);
    expect(destino.origin + destino.pathname).toBe(whatsapp);
  }

  const instagram = page.getByRole("link", { name: "@anconsultoriajuridica", exact: true });
  await expect(instagram).toHaveAttribute("href", "https://www.instagram.com/anconsultoriajuridica?evlk=MW5nbGR5a2l1MWI3aQ==");

  const credito = page.getByRole("link", { name: "Desenvolvido por Ferro Labs Tecnologia", exact: true });
  await expect(credito).toHaveAttribute("href", "https://apareca.ai/");

  const faq = page.getByRole("region", { name: "Dúvidas sobre o atendimento" });
  const pergunta = faq.locator("details").filter({ hasText: "Como faço o primeiro contato?" });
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
