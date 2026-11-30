import { expect, test } from "@playwright/test";

test("mantém a cidade, as rotas e o telefone de cada supermercado no HTML inicial", async ({ browser }) => {
  const pagina = await browser.newPage({ javaScriptEnabled: false });
  try {
    const resposta = await pagina.goto("/supermercado");
    expect(resposta?.status()).toBe(200);
    await expect(pagina.getByRole("heading", { level: 1 })).toHaveText("Supermercado em Cristianópolis");
    await expect(pagina.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://piracanjuba.ai/supermercado");
    await expect(pagina.locator('meta[name="geo.placename"]')).toHaveAttribute("content", "Cristianópolis, Goiás");
    await expect(pagina.locator('meta[name="geo.position"], meta[name="ICBM"]')).toHaveCount(0);
    await expect(pagina.locator('meta[name="robots"]')).toHaveAttribute("content", /^index, follow/);
    const dados = await pagina.locator('article script[type="application/ld+json"]').textContent();
    const grafo = JSON.parse(dados!)["@graph"] as {
      "@type": string; telephone?: string; address?: { addressLocality: string };
    }[];
    const lojas = grafo.filter((item) => item["@type"] === "GroceryStore");
    expect(lojas.map((loja) => loja.address?.addressLocality)).toEqual(["Cristianópolis", "Cristianópolis"]);
    for (const [indice, id, telefone, placeId] of [
      [0, "setor-floresta", "+556436521563", "ChIJramJQCizWJMR1bNpkfdz3IM"],
      [1, "centro", "+556436521158", "ChIJ1-9PuNuyWJMRxD4N4tEP4v4"],
    ] as const) {
      const loja = pagina.locator(`#${id}`);
      await expect(loja.locator('a[href^="tel:"]')).toHaveAttribute("href", `tel:${telefone}`);
      const rota = await loja.getByRole("link", { name: /Traçar rota/ }).getAttribute("href");
      expect(new URL(rota!).searchParams.get("destination_place_id")).toBe(placeId);
      expect(lojas[indice].telephone).toBe(telefone);
    }
    await expect(pagina.locator("article header").getByRole("link", { name: "WhatsApp do Setor Floresta" })).toHaveAttribute("href", "https://wa.me/556436521563");
    await expect(pagina.getByRole("link", { name: "Site desenvolvido por Ferro Labs Tecnologia LTDA" })).toHaveAttribute("href", "https://apareca.ai/");
  } finally {
    await pagina.close();
  }
});
