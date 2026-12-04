import { test, expect } from "@playwright/test";
import { NOTAS_DE_FALECIMENTO } from "../../src/data/saudadesPba";

const antigas = NOTAS_DE_FALECIMENTO.slice(6);
const semData = antigas.find((nota) => nota.falecimento === null && nota.incorporavel !== false);
if (!semData) throw new Error("O teste precisa de uma nota antiga com foto e sem data de falecimento.");

const mesDaNota = semData.publicadoEm.slice(0, 7);
const outraNota = antigas.find((nota) => !(nota.falecimento ?? nota.publicadoEm).startsWith(mesDaNota));
if (!outraNota) throw new Error("O teste precisa de duas notas antigas de meses diferentes.");
const outroMes = (outraNota.falecimento ?? outraNota.publicadoEm).slice(0, 7);

test.beforeEach(async ({ page }) => {
  await page.route("https://www.instagram.com/**", (route) => route.fulfill({ body: "" }));
});

test("combina nome e mês e permite fechar a foto aberta antes da busca", async ({ page }) => {
  const id = `#nota-${semData.publicacao}`;
  await page.goto(`/saudades-pba${id}`);

  const nota = page.locator(id);
  const busca = page.getByRole("searchbox", { name: "Buscar por nome" });
  const mes = page.getByRole("combobox", { name: "Mês" });
  await expect(nota.getByRole("heading", { name: semData.nome, exact: true })).toBeInViewport();
  await expect(nota.locator("time")).toHaveAttribute("datetime", semData.publicadoEm);
  await expect(nota).toContainText("Nota publicada em");
  await expect(page.locator("article iframe")).toHaveCount(6);
  await nota.getByRole("button", { name: `Ver foto de ${semData.nome}` }).click();
  await expect(nota.locator("iframe")).toHaveAttribute("src", `https://www.instagram.com/p/${semData.publicacao}/embed/`);

  const nomeSemAcento = semData.nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  await busca.fill(nomeSemAcento);
  await expect(page.locator("ol article")).toHaveCount(1);
  await nota.getByRole("button", { name: `Ocultar foto de ${semData.nome}` }).click();
  await expect(nota.locator("iframe")).toHaveCount(0);
  await expect(nota.getByRole("button", { name: `Ver foto de ${semData.nome}` })).toHaveAttribute("aria-expanded", "false");

  await mes.selectOption(outroMes);
  await expect(nota).toHaveCount(0);
  await expect(page.getByText("Nenhuma nota encontrada.")).toBeVisible();
  await expect(busca).toHaveValue(nomeSemAcento);
  await mes.selectOption(mesDaNota);
  await expect(nota).toBeVisible();
  await expect(busca).toHaveValue(nomeSemAcento);
});

test("navegar para outra nota pelo hash remove somente o filtro incompatível", async ({ page }) => {
  await page.goto("/saudades-pba");
  const busca = page.getByRole("searchbox", { name: "Buscar por nome" });
  const mes = page.getByRole("combobox", { name: "Mês" });
  const id = `#nota-${semData.publicacao}`;
  const outroId = `#nota-${outraNota.publicacao}`;

  await busca.fill(semData.nome);
  await mes.selectOption(outroMes);
  await expect(page.locator(id)).toHaveCount(0);
  await page.evaluate((hash) => { window.location.hash = hash; }, id);
  await expect(page.locator(id).getByRole("heading")).toBeInViewport();
  await expect(busca).toHaveValue(semData.nome);
  await expect(mes).toHaveValue("");

  await mes.selectOption(outroMes);
  await expect(page.locator(outroId)).toHaveCount(0);
  await page.evaluate((hash) => { window.location.hash = hash; }, outroId);
  await expect(page.locator(outroId).getByRole("heading")).toBeInViewport();
  await expect(busca).toHaveValue("");
  await expect(mes).toHaveValue(outroMes);
});

test("nota de outra fonte leva à publicação original, sem foto incorporada", async ({ page }) => {
  const nota = NOTAS_DE_FALECIMENTO.find((item) => item.fonte);
  const url = nota?.fonte?.url;
  if (!nota || !url) throw new Error("O teste precisa de uma nota de outra fonte.");

  const id = `#nota-${nota.publicacao}`;
  await page.goto(`/saudades-pba${id}`);
  const cartao = page.locator(id);
  await expect(cartao.getByRole("heading", { name: nota.nome, exact: true })).toBeInViewport();
  await expect(cartao.getByRole("button", { name: /foto/ })).toHaveCount(0);
  await expect(cartao.locator("iframe")).toHaveCount(0);
  await expect(cartao.getByRole("link", { name: /^Ver (no Facebook|a publicação original)/ })).toHaveAttribute("href", url);
});
