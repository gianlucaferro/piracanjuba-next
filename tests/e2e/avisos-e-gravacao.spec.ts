import { readFileSync } from "node:fs";
import { expect, test, type BrowserContext, type Page, type Route } from "@playwright/test";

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

async function entrar(context: BrowserContext) {
  const user = { id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated", email: "teste@example.test", app_metadata: {}, user_metadata: { full_name: "Teste" }, created_at: "2026-01-01T00:00:00Z" };
  const parte = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 36_000;
  const sessao = { access_token: `${parte({ alg: "HS256", typ: "JWT" })}.${parte({ sub: user.id, exp, role: "authenticated" })}.x`, refresh_token: "x", token_type: "bearer", expires_in: 36_000, expires_at: exp, user };
  await context.addCookies([{ name: "sb-127-auth-token", value: `base64-${parte(sessao)}`, url: "http://127.0.0.1:4318" }]);
}
const responder = (rota: Route, status: number, json: unknown = null) => rota.fulfill({ status, headers: { "access-control-allow-origin": "*" }, json });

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
  await entrar(context);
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

for (const [tela, endereco] of [["lista", "/compra-e-venda"], ["página do anúncio", "/compra-e-venda/00000000-0000-4000-8000-000000000099"]]) {
  test(`denúncia pela ${tela}: a que falhou avisa, e só a aceita agradece`, async ({ page, isMobile }) => {
    test.skip(isMobile && tela === "lista", "No celular a lista não tem o botão de denunciar.");
    let status = 503;
    await page.route("**/rest/v1/rpc/denunciar_classificado", (rota) => rota.request().method() === "OPTIONS" ? rota.continue()
      : responder(rota, status, status === 503 ? { message: "upstream" } : null));
    page.on("dialog", (pergunta) => pergunta.accept());
    await page.goto(endereco);
    const denunciar = page.locator("button:has(svg.lucide-flag)").filter({ visible: true });
    await denunciar.click();
    await expect(page.getByText("Não foi possível registrar a denúncia. Tente de novo daqui a pouco.")).toBeVisible();
    await expect(page.getByText(/Denúncia registrada/)).toHaveCount(0);
    status = 200;
    await denunciar.click();
    await expect(page.getByText(/Denúncia registrada/)).toBeVisible();
  });
}

test("banner sem imagem do portal nem destino não ocupa lugar nem conta impressão", async ({ page }) => {
  const impressoes: string[] = [];
  const banner = (id: string, plano: string, link_destino: string | null) => ({ id, plano, link_destino, nome_empresa: `Empresa ${id}`, imagem_url: "https://outro.example.test/banner.webp", whatsapp: null });
  await page.route("**/rest/v1/anuncios?*", (rota) => responder(rota, 200, [
    banner("destaque-vazio", "destaque", null), banner("destaque", "destaque", "/anuncie"),
    banner("padrao-vazio", "padrao", null), banner("padrao", "padrao", "/anuncie"),
  ]));
  await page.route("**/rest/v1/rpc/increment_anuncio_impressao", (rota) => {
    if (rota.request().method() === "OPTIONS") return rota.continue();
    impressoes.push(rota.request().postDataJSON().anuncio_id);
    return responder(rota, 200);
  });
  // O sorteio mantém a ordem da lista: os vazios vêm primeiro.
  await page.addInitScript(() => { Math.random = () => 0.999; });
  await page.goto("/");
  await expect.poll(() => [...new Set(impressoes)].sort()).toEqual(["destaque", "padrao"]);
  await expect(page.getByText("Empresa destaque", { exact: true })).toBeVisible();
  await expect(page.getByText("Empresa padrao", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Próximo anúncio" })).toHaveCount(0);
});

test("editar só o título não muda o preço antigo acima do limite", async ({ page, context }) => {
  const antigo = { id: "00000000-0000-4000-8000-000000000099", titulo: "Fazenda de teste", bairro: "Centro", categoria: "imoveis", nome: "Anunciante teste", descricao: null, preco: 2_500_000_000_000, preco_tipo: "fixo", fotos: [], status: "ativo", created_at: "2026-11-03T12:00:00Z", updated_at: "2026-11-03T12:00:00Z", expira_em: "2099-12-31T00:00:00Z", whatsapp: "5564999999999", visualizacoes: 0, denuncias: 0, whatsapp_clicks: 0 };
  let enviado: { titulo: string; preco: number } | undefined;
  await entrar(context);
  await page.route("**/rest/v1/classificados*", (rota) => {
    if (rota.request().method() === "GET") return responder(rota, 200, [antigo]);
    if (rota.request().method() !== "PATCH") return rota.continue();
    enviado = rota.request().postDataJSON();
    return responder(rota, 200, [{ id: antigo.id }]);
  });
  await page.goto("/compra-e-venda");
  await expect(page.getByText("teste@example.test")).toBeVisible();
  await page.getByRole("button", { name: /^Meus/ }).click();
  await page.getByRole("button", { name: "Editar" }).click();
  await expect(page.getByPlaceholder("0,00")).toHaveValue("2.500.000.000.000");
  await page.getByPlaceholder("Título").fill("Fazenda corrigida");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Anúncio atualizado!")).toBeVisible();
  expect([enviado?.titulo, enviado?.preco]).toEqual(["Fazenda corrigida", antigo.preco]);
});

test("formulários do anúncio param no limite do banco, e a recusa explica o motivo", async ({ page, context }) => {
  const migration = readFileSync("supabase/migrations/20261219230500_fecha_gravacao_publica.sql", "utf8");
  const limites = Object.fromEntries([...migration.matchAll(/char_length\(new\.(\w+)\) > greatest\((\d+),/g)].map(([, coluna, maximo]) => [coluna, Number(maximo)]));
  const recusa = { code: "23514", message: 'new row for relation "classificados" violates check constraint "classificados_tamanhos"' };
  const aviso = page.getByText("Algum texto ficou longo demais ou o preço não é válido.");
  await entrar(context);
  await page.route("**/rest/v1/classificados*", (rota) => ["POST", "PATCH"].includes(rota.request().method()) ? responder(rota, 400, recusa) : rota.continue());
  await page.route("**/storage/v1/object/classificados/*", (rota) => rota.request().method() === "OPTIONS" ? rota.continue() : responder(rota, 200, { Id: "1", Key: "classificados/foto.webp" }));
  const confere = async (campos: Record<string, string>) => {
    for (const [coluna, dica] of Object.entries(campos)) {
      const maximo = Number(await page.getByPlaceholder(dica).getAttribute("maxlength"));
      expect(maximo, coluna).toBeGreaterThan(0);
      expect(maximo, coluna).toBeLessThanOrEqual(limites[coluna]);
    }
    await page.getByPlaceholder("0,00").fill("9999999999999");
    await expect(page.getByPlaceholder("0,00")).toHaveValue("999.999.999.999");
  };
  await page.goto("/compra-e-venda");
  await expect(page.getByText("teste@example.test")).toBeVisible();

  await page.getByRole("button", { name: /^Meus/ }).click();
  await page.getByRole("button", { name: "Editar" }).click();
  await confere({ titulo: "Título", bairro: "Ex: Centro, Setor Oeste...", descricao: "Descrição do anúncio..." });
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(aviso).toBeVisible();
  await expect(page.getByText("Anúncio atualizado!")).toHaveCount(0);
  await page.reload();

  await page.getByRole("button", { name: "Anunciar grátis" }).first().click();
  await confere({ nome: "Seu nome *", titulo: "Ex: Casa 3 quartos no centro", bairro: "Ex: Centro, Setor Oeste...", descricao: "Descrição (opcional" });
  await page.getByPlaceholder(/^WhatsApp com DDD/).fill("64999999999");
  await page.getByPlaceholder("Ex: Casa 3 quartos no centro").fill("Bicicleta");
  await page.locator('input[type="file"][multiple]').setInputFiles("public/favicon.png");
  await expect(page.getByAltText("Prévia da foto 1")).toBeVisible();
  await page.getByRole("button", { name: "Pré-visualizar" }).click();
  await page.getByRole("button", { name: "Publicar anúncio" }).click();
  await expect(aviso).toBeVisible();
  await expect(page.getByText("Anúncio publicado com sucesso!")).toHaveCount(0);
});
