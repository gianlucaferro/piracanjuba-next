import { expect, test } from "@playwright/test";

test.use({ javaScriptEnabled: false });

const url = "https://piracanjuba.ai/supermercado";
const unidades = [
  {
    id: "setor-floresta", bairro: "Setor Floresta", fixo: "+556436521563",
    whatsapp: "+556436521563", whatsappExibido: "(64) 3652-1563", placeId: "ChIJramJQCizWJMR1bNpkfdz3IM",
  },
  {
    id: "centro", bairro: "Centro", fixo: "+556436521158",
    whatsapp: "+5564992248479", whatsappExibido: "(64) 99224-8479", placeId: "ChIJ1-9PuNuyWJMRxD4N4tEP4v4",
  },
];

test("mantém a cidade, as rotas, o telefone e o WhatsApp de cada unidade no HTML inicial", async ({ page: pagina }) => {
  const resposta = await pagina.goto("/supermercado");
  expect(resposta?.status()).toBe(200);
  await expect(pagina.getByRole("heading", { level: 1 })).toHaveText("Supermercado em Cristianópolis");
  await expect(pagina.locator('link[rel="canonical"]')).toHaveAttribute("href", url);
  await expect(pagina.locator('meta[name="geo.placename"]')).toHaveAttribute("content", "Cristianópolis, Goiás");
  await expect(pagina.locator('meta[name="geo.position"], meta[name="ICBM"]')).toHaveCount(0);
  await expect(pagina.locator('meta[name="robots"]')).toHaveAttribute("content", /^index, follow/);

  await expect(pagina.locator("#lojas").getByRole("heading", { level: 2 })).toHaveText(
    "Endereços e telefones do Supermercado Floresta em Cristianópolis",
  );
  const dados = await pagina.locator('article script[type="application/ld+json"]').textContent();
  const grafo = JSON.parse(dados!)["@graph"] as { "@type": string; "@id": string }[];
  const lojas = grafo.filter((item) => item["@type"] === "GroceryStore");
  expect(lojas).toHaveLength(unidades.length);
  const contato = pagina.locator("#contato");
  for (const { id, bairro, fixo, whatsapp, whatsappExibido, placeId } of unidades) {
    const cartao = pagina.locator(`#${id}`);
    await expect(cartao.locator('a[href^="tel:"]')).toHaveAttribute("href", `tel:${fixo}`);
    const linkWhatsApp = cartao.getByRole("link", { name: `WhatsApp ${whatsappExibido}, loja ${bairro}`, exact: true });
    const destinoWhatsApp = `https://wa.me/${whatsapp.slice(1)}`;
    await expect(linkWhatsApp).toBeVisible();
    await expect(linkWhatsApp).toHaveAttribute("href", destinoWhatsApp);
    await expect(linkWhatsApp).toContainText(whatsappExibido);
    const canal = contato.getByRole("link", { name: `WhatsApp do ${bairro} ${whatsappExibido}`, exact: true });
    await expect(canal).toBeVisible();
    await expect(canal).toHaveAttribute("href", destinoWhatsApp);
    const rota = await cartao.getByRole("link", { name: /Traçar rota/ }).getAttribute("href");
    expect(new URL(rota!).searchParams.get("destination_place_id")).toBe(placeId);
    expect(lojas.find((loja) => loja["@id"] === `${url}#${id}`)).toMatchObject({
      telephone: fixo,
      address: { addressLocality: "Cristianópolis" },
      contactPoint: { "@type": "ContactPoint", telephone: whatsapp, url: destinoWhatsApp },
    });
  }
  for (const [nome, destino] of [
    [/fale com a sua unidade/i, "#lojas"],
    [/Consultar o encarte/i, "https://portal.qrofertas.com/supermercadofloresta/"],
    [/Seguir no Instagram/i, "https://www.instagram.com/supermercadoflorestaoficial/"],
  ] as const) {
    const link = contato.getByRole("link", { name: nome });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", destino);
  }
  await expect(pagina.getByRole("link", { name: "Site desenvolvido por Ferro Labs Tecnologia LTDA" })).toHaveAttribute("href", "https://apareca.ai/");
});

test("apresenta os setores, as promoções e os vales sem JavaScript", async ({ page: pagina }) => {
  await pagina.goto("/supermercado");
  const setores = pagina.getByRole("list", { name: "Setores do supermercado" });
  for (const setor of ["Mercearia", "Hortifrúti", "Açougue", "Padaria", "Bebidas"]) {
    await expect(setores.getByText(setor, { exact: true })).toBeVisible();
  }
  const atalho = pagina.locator("article header").getByRole("link", { name: "Ver promoções", exact: true });
  await expect(atalho).toHaveAttribute("href", "#promocoes");
  await atalho.click();
  await expect(pagina).toHaveURL(/\/supermercado#promocoes$/);
  const promocoes = pagina.locator("#promocoes");
  for (const titulo of ["Hortifrúti às terças e sextas", "Festival de Cervejas", "Fim de Semana da Economia"]) {
    await expect(promocoes.getByRole("heading", { level: 3, name: titulo, exact: true })).toBeVisible();
  }
  for (const vale of ["Alelo Alimentação", "Ticket Alimentação", "VR Vale-Alimentação"]) {
    await expect(pagina.locator("article")).toContainText(vale);
  }
});

test("o encarte das duas lojas permanece disponível sem publicar preços ou validade", async ({ page: pagina }) => {
  const resposta = await pagina.goto("/supermercado");
  expect(resposta?.status()).toBe(200);
  const encarte = pagina.getByRole("region", { name: "Encarte das duas lojas", exact: true });
  await expect(encarte.getByRole("heading", { name: "Encarte das duas lojas", level: 3 })).toBeVisible();
  const link = encarte.getByRole("link", { name: "Consultar o encarte oficial", exact: true });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", "https://portal.qrofertas.com/supermercadofloresta/");

  // A resposta inclui os elementos ocultos e os dados de hidratação do Next.
  const html = (await resposta!.text()).replaceAll('\\"', '"');
  expect(html).not.toMatch(/\bR\$|\bBRL\b/i);
  expect(html).not.toMatch(/"(?:price|lowPrice|highPrice|priceCurrency|priceValidUntil)"\s*:|product:price:/i);
  expect(await pagina.locator("#promocoes").innerHTML()).not.toMatch(/\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}(?:\/\d{4})?)\b/);
  for (const schema of await pagina.locator('script[type="application/ld+json"]').allTextContents()) {
    expect(schema).not.toMatch(/"@type"\s*:\s*(?:\[[^\]]*?)?"(?:https?:\/\/schema\.org\/)?(?:Product|Offer|AggregateOffer)"/i);
  }
  await expect(pagina.locator('[itemtype*="schema.org/Product"], [itemtype*="schema.org/Offer"], [itemtype*="schema.org/AggregateOffer"]')).toHaveCount(0);
});
