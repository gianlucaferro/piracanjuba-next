import { expect, test, type Page } from "@playwright/test";

const AVISO = "Não foi possível entrar. Tente de novo.";

type Janela = Window & {
  pedidos: Array<{ permitir: () => void }>; trilhas: MediaStreamTrack[]; gravacoes: number; mesmaPagina?: boolean;
};

/** Microfone de mentira: a permissão só chega quando o teste manda. */
async function microfone(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as Janela;
    w.pedidos = []; w.trilhas = []; w.gravacoes = 0;
    const iniciar = MediaRecorder.prototype.start;
    MediaRecorder.prototype.start = function (...a) { w.gravacoes++; return iniciar.apply(this, a); };
    navigator.mediaDevices.getUserMedia = () => new Promise((ok) => {
      w.pedidos.push({
        permitir: () => { const s = new AudioContext().createMediaStreamDestination().stream; w.trilhas.push(...s.getTracks()); ok(s); },
      });
    });
  });
}
const estado = (page: Page) => page.evaluate(() => { const w = window as unknown as Janela; return { gravacoes: w.gravacoes, trilhas: w.trilhas.map((t) => t.readyState) }; });
const permitir = (page: Page) => page.evaluate(() => { (window as unknown as Janela).pedidos.at(-1)?.permitir(); });

test("login que falhou avisa e limpa o endereço", async ({ page }) => {
  await page.goto("/compra-e-venda?error=auth_failed");
  await expect(page.getByText(AVISO)).toBeVisible();
  await expect(page.getByText(AVISO)).toHaveAttribute("role", "alert");
  await expect(page).toHaveURL("/compra-e-venda");
  await page.reload();
  await expect(page.getByText("Faça login para publicar e gerenciar anúncios")).toBeVisible();
  await expect(page.getByText(AVISO)).toHaveCount(0);
});

test("busca por voz: grava no modo estrito, e sair antes da permissão solta o microfone", async ({ page }) => {
  await microfone(page);
  await page.goto("/compra-e-venda");
  await page.getByTitle("Buscar por voz").click();
  await permitir(page);
  await expect(page.getByTitle("Parar", { exact: true })).toBeVisible();
  expect(await estado(page)).toEqual({ gravacoes: 1, trilhas: ["live"] });
  await page.getByTitle("Parar", { exact: true }).click();
  await expect.poll(async () => (await estado(page)).trilhas).toEqual(["ended"]);

  await page.goto("/compra-e-venda");
  await page.getByTitle("Buscar por voz").click();
  await page.evaluate(() => { (window as unknown as Janela).mesmaPagina = true; });
  await page.getByRole("link", { name: "Início do Piracanjuba.ai" }).first().click();
  await expect(page).toHaveURL("/");
  await expect(page.getByTitle("Buscar por voz")).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as Janela).mesmaPagina)).toBe(true);
  await permitir(page);
  await page.waitForTimeout(500);
  expect(await estado(page)).toEqual({ gravacoes: 0, trilhas: ["ended"] });
});

test("formulário do anúncio: fechar antes da permissão solta o microfone", async ({ page, context }) => {
  const user = { id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated", email: "teste@example.test", app_metadata: {}, user_metadata: { full_name: "Teste" }, created_at: "2026-01-01T00:00:00Z" };
  const parte = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 36_000;
  const sessao = { access_token: `${parte({ alg: "HS256", typ: "JWT" })}.${parte({ sub: user.id, exp, role: "authenticated" })}.x`, refresh_token: "x", token_type: "bearer", expires_in: 36_000, expires_at: exp, user };
  await context.addCookies([{ name: "sb-127-auth-token", value: `base64-${parte(sessao)}`, url: "http://127.0.0.1:4318" }]);
  await microfone(page);
  await page.goto("/compra-e-venda");
  await expect(page.getByText("teste@example.test")).toBeVisible();
  await page.getByRole("button", { name: "Anunciar grátis" }).first().click();
  const mic = page.locator("textarea").locator("xpath=..").locator("button").first();
  await mic.click();
  await permitir(page);
  await expect.poll(() => estado(page)).toEqual({ gravacoes: 1, trilhas: ["live"] });
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect.poll(() => estado(page)).toEqual({ gravacoes: 1, trilhas: ["ended"] });

  await page.getByRole("button", { name: "Anunciar grátis" }).first().click();
  await mic.click();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.locator("textarea")).toHaveCount(0);
  await permitir(page);
  await page.waitForTimeout(500);
  expect(await estado(page)).toEqual({ gravacoes: 1, trilhas: ["ended", "ended"] });
});

test("inscrição recusada avisa na tela e não mostra sucesso; inscrição aceita mostra", async ({ page }) => {
  let status = 429;
  await page.route("**/rest/v1/subscriptions*", (rota) => rota.request().method() === "OPTIONS" ? rota.continue() : rota.fulfill({
    status, headers: { "access-control-allow-origin": "*" }, json: status === 429 ? { code: "PT429", message: "Muitos envios agora. Tente novamente mais tarde." } : null,
  }));
  await page.goto("/sobre");
  await page.getByPlaceholder("Seu e-mail").fill("teste@example.test");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Assinar" }).click();
  await expect(page.locator("[data-sonner-toast]")).toBeVisible();
  await page.screenshot({ path: "artifacts/aviso-recusa.png" });
  await expect(page.getByText("Tudo certo!")).toHaveCount(0);
  status = 201;
  await page.getByRole("button", { name: "Assinar" }).click();
  await expect(page.getByText("Tudo certo!")).toBeVisible();
});
