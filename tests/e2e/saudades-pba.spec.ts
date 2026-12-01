import { test, expect } from "@playwright/test";
import { NOTAS_DE_FALECIMENTO } from "../../src/data/saudadesPba";

test("o arquivo encontra uma nota antiga e diferencia publicação de falecimento", async ({ page }) => {
  await page.route("https://www.instagram.com/**", (route) => route.fulfill({ body: "" }));
  const semData = NOTAS_DE_FALECIMENTO.find((nota) => nota.falecimento === null);
  if (!semData) throw new Error("A conferência precisa de uma nota sem data de falecimento.");
  const id = `#nota-${semData.publicacao}`;
  await page.goto(`/saudades-pba${id}`);

  const nota = page.locator(id);
  await expect(nota.getByRole("heading", { name: semData.nome, exact: true })).toBeInViewport();
  await expect(nota.locator("time")).toHaveAttribute("datetime", semData.publicadoEm);
  await expect(nota).toContainText("Nota publicada em");
  await expect(page.locator('article iframe')).toHaveCount(6);
  await nota.getByRole("button", { name: `Ver foto de ${semData.nome}` }).click();
  await expect(nota.locator("iframe")).toHaveAttribute("src", `https://www.instagram.com/p/${semData.publicacao}/embed/`);

  const nomeSemAcento = semData.nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  await page.getByRole("searchbox", { name: "Buscar por nome" }).fill(nomeSemAcento);
  await expect(page.locator("ol article")).toHaveCount(1);
  await page.getByRole("combobox", { name: "Mês" }).selectOption(semData.publicadoEm.slice(0, 7));
  await expect(nota).toBeVisible();
  await page.getByRole("searchbox").fill("zzzzzzzzzz");
  await expect(page.getByText("Nenhuma nota encontrada.")).toBeVisible();
});
