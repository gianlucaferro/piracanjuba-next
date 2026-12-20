import { readFileSync } from "node:fs";
import { expect, test, type BrowserContext, type Route } from "@playwright/test";

async function entrar(context: BrowserContext) {
  const user = { id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated", email: "teste@example.test", app_metadata: {}, user_metadata: { full_name: "Teste" }, created_at: "2026-01-01T00:00:00Z" };
  const parte = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 36_000;
  const sessao = { access_token: `${parte({ alg: "HS256", typ: "JWT" })}.${parte({ sub: user.id, exp, role: "authenticated" })}.x`, refresh_token: "x", token_type: "bearer", expires_in: 36_000, expires_at: exp, user };
  await context.addCookies([{ name: "sb-127-auth-token", value: `base64-${parte(sessao)}`, url: "http://127.0.0.1:4318" }]);
}
const responder = (rota: Route, status: number, json: unknown = null) => rota.fulfill({ status, headers: { "access-control-allow-origin": "*" }, json });

const ANUNCIO = { id: "00000000-0000-4000-8000-000000000099", titulo: "Bicicleta de teste", bairro: "Centro", categoria: "outros", nome: "Anunciante teste", descricao: null, preco: 450, preco_tipo: "fixo", fotos: [], foto_perfil: null as string | null, status: "ativo", created_at: "2026-11-03T12:00:00Z", updated_at: "2026-11-03T12:00:00Z", expira_em: "2099-12-31T00:00:00Z", whatsapp: "5564999999999", visualizacoes: 0, denuncias: 0, whatsapp_clicks: 0 };
/** Tamanho máximo de cada coluna, lido do gatilho classificados_tamanhos. */
const limitesDoBanco = () => Object.fromEntries(
  [...readFileSync("supabase/migrations/20261219230500_fecha_gravacao_publica.sql", "utf8").matchAll(/char_length\(new\.(\w+)\) > greatest\((\d+),/g)]
    .map(([, coluna, maximo]) => [coluna, Number(maximo)]));

test("inscrição recusada avisa na tela e não mostra sucesso; inscrição aceita mostra", async ({ page }) => {
  let status = 429;
  await page.route("**/rest/v1/subscriptions*", (rota) => {
    const metodo = rota.request().method();
    if (metodo === "OPTIONS") return rota.continue();
    if (metodo === "GET") return responder(rota, 200, []);
    return responder(rota, status, status === 429 ? { code: "PT429", message: "Muitos envios agora. Tente novamente mais tarde." } : null);
  });
  await page.goto("/sobre");
  await page.getByPlaceholder("Seu e-mail").fill("teste@example.test");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Assinar" }).click();
  await expect(page.locator("[data-sonner-toast]")).toBeVisible();
  await expect(page.getByText(/^Inscrição realizada!/)).toHaveCount(0);
  status = 201;
  await page.getByRole("button", { name: "Assinar" }).click();
  await expect(page.getByText(/^Inscrição realizada!/)).toBeVisible();
});

test("anúncio em análise não oferece Editar nem Excluir, que o banco recusa", async ({ page, context }) => {
  const anuncios = ["denunciado", "removido", "ativo"].map((status, i) => ({ ...ANUNCIO, id: `00000000-0000-4000-8000-00000000010${i}`, titulo: `Item ${status}`, status }));
  await entrar(context);
  await page.route("**/rest/v1/classificados*", (rota) => rota.request().method() === "GET" ? responder(rota, 200, anuncios) : rota.continue());
  await page.goto("/compra-e-venda");
  await expect(page.getByText("teste@example.test")).toBeVisible();
  await page.getByRole("button", { name: /^Meus/ }).click();
  const acoes = (status: string) => page.locator("div.rounded-xl.border-2").filter({ hasText: `Item ${status}` }).getByRole("button").allInnerTexts();
  await expect(page.getByText("Em análise", { exact: true })).toBeVisible();
  expect((await acoes("ativo")).map((texto) => texto.trim())).toEqual(["Editar", "Vendido", "Excluir"]);
  expect((await acoes("removido")).map((texto) => texto.trim())).toEqual(["Excluir"]);
  expect(await acoes("denunciado")).toEqual([]);
});

test("formulários do anúncio param no limite do banco, e a recusa explica o motivo", async ({ page, context }) => {
  const limites = limitesDoBanco();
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
  await page.getByPlaceholder("0,00").fill("450");
  await page.getByRole("button", { name: "Pré-visualizar" }).click();
  await page.getByRole("button", { name: "Publicar anúncio" }).click();
  await expect(aviso).toBeVisible();
  await expect(page.getByText("Anúncio publicado com sucesso!")).toHaveCount(0);
});

test("denúncia: só confirma a que o banco registrou", async ({ page, isMobile }) => {
  let status = 503;
  page.on("dialog", (dialogo) => dialogo.accept());
  await page.route("**/rest/v1/rpc/denunciar_classificado", (rota) => rota.request().method() === "OPTIONS" ? rota.continue() : responder(rota, status, status === 503 ? { message: "upstream" } : null));
  const denunciar = async (aviso: string | RegExp) => expect(async () => {
    await page.locator("button:has(svg.lucide-flag):visible").first().click();
    await expect(page.getByText(aviso).first()).toBeVisible({ timeout: 2_000 });
  }).toPass();
  // No celular, a lista não tem o botão.
  for (const tela of [`/compra-e-venda/${ANUNCIO.id}`, ...(isMobile ? [] : ["/compra-e-venda"])]) {
    status = 503;
    await page.goto(tela);
    await denunciar("Não foi possível registrar a denúncia. Tente de novo.");
    await expect(page.getByText(/^Denúncia registrada/)).toHaveCount(0);
    status = 200;
    await denunciar(/^Denúncia registrada/);
  }
});

test("gestão por código, sem conta: só confirma a mudança que o banco fez", async ({ page }) => {
  let resposta: [number, unknown];
  page.on("dialog", (dialogo) => dialogo.accept());
  await page.route("**/rest/v1/classificados*", (rota) => {
    const metodo = rota.request().method();
    if (metodo === "GET" && new URL(rota.request().url()).searchParams.has("codigo_gestao")) return responder(rota, 200, ANUNCIO);
    return ["PATCH", "DELETE"].includes(metodo) ? responder(rota, ...resposta) : rota.continue();
  });
  const painel = page.locator(".stat-card").filter({ hasText: "Gerenciar com código" });
  const codigo = painel.getByPlaceholder("Ex: PBA-A7K3F");
  const semLinha: [number, unknown] = [200, []];
  const semPermissao: [number, unknown] = [401, { code: "42501", message: "permission denied for table classificados" }];
  const mudou: [number, unknown] = [200, [{ id: ANUNCIO.id }]];
  for (const [banco, botao, certo] of [[semLinha, "Vendido", "Marcado como vendido!"], [semLinha, "Excluir", "Anúncio excluído!"],
    [semPermissao, "Salvar", "Anúncio atualizado!"], [mudou, "Vendido", "Marcado como vendido!"]] as const) {
    resposta = banco;
    await page.goto("/compra-e-venda");
    await expect(async () => {
      if (!await codigo.isVisible()) await page.getByTitle("Gerenciar com código").click();
      await expect(codigo).toBeVisible({ timeout: 1_000 });
    }).toPass();
    await codigo.fill("PBA-A7K3F");
    await painel.getByRole("button", { name: "Buscar" }).click();
    if (botao === "Salvar") await painel.getByRole("button", { name: "Editar" }).click();
    await painel.getByRole("button", { name: botao }).click();
    await expect(page.getByText(banco === mudou ? certo : "Não foi possível alterar este anúncio pelo código.")).toBeVisible();
    await expect(page.getByText(certo)).toHaveCount(banco === mudou ? 1 : 0);
  }
});

test("publicar sem conta: a recusa manda entrar, e não sair da conta", async ({ page }) => {
  await page.route("**/storage/v1/object/classificados/*", (rota) => rota.request().method() === "OPTIONS" ? rota.continue()
    : responder(rota, 400, { statusCode: "403", error: "Unauthorized", message: "new row violates row-level security policy" }));
  const semConta = page.getByRole("button", { name: "Anunciar sem criar conta" });
  await page.goto("/compra-e-venda");
  await expect(async () => {
    await page.getByRole("button", { name: "Anunciar grátis" }).first().click();
    await expect(semConta).toBeVisible({ timeout: 1_000 });
  }).toPass();
  await semConta.click();
  await page.getByPlaceholder("Seu nome *").fill("Teste");
  await page.getByPlaceholder(/^WhatsApp com DDD/).fill("64999999999");
  await page.getByPlaceholder("Ex: Casa 3 quartos no centro").fill("Bicicleta");
  await page.getByPlaceholder("0,00").fill("450");
  await page.locator('input[type="file"][multiple]').setInputFiles("public/favicon.png");
  await expect(page.getByAltText("Prévia da foto 1")).toBeVisible();
  await page.getByRole("button", { name: "Pré-visualizar" }).click();
  await page.getByRole("button", { name: "Publicar anúncio" }).click();
  await expect(page.getByText("Entre com sua conta para publicar.")).toBeVisible();
});

test("foto de perfil: só confirma o que o banco gravou, e a nova continua depois de recarregar", async ({ page, context }) => {
  const antiga = "http://127.0.0.1:4319/storage/v1/object/public/classificados/antiga.webp";
  // O mais recente foi removido, e a política só deixa a pessoa mudar anúncio ativo ou vendido.
  const removido = { ...ANUNCIO, id: "00000000-0000-4000-8000-000000000098", status: "removido", foto_perfil: antiga };
  const ativo = { ...ANUNCIO, foto_perfil: antiga };
  let anuncios = [removido, ativo];
  let bancoFora = false;
  await entrar(context);
  await page.route("**/rest/v1/classificados*", (rota) => {
    const pedido = rota.request();
    const parametros = new URL(pedido.url()).searchParams;
    const pedidos = anuncios.filter(({ status }) => parametros.get("status")?.includes(status) ?? true);
    if (pedido.method() === "GET") return responder(rota, 200, pedidos.slice(0, Number(parametros.get("limit") ?? 1000)));
    if (pedido.method() !== "PATCH") return rota.continue();
    if (bancoFora) return responder(rota, 503, { message: "upstream" });
    const mudados = pedidos.filter(({ status }) => status === "ativo" || status === "vendido");
    for (const anuncio of mudados) anuncio.foto_perfil = pedido.postDataJSON().foto_perfil;
    return responder(rota, 200, mudados.map(({ id }) => ({ id })));
  });
  await page.route("**/storage/v1/object/**", (rota) => rota.request().method() === "OPTIONS" ? rota.continue()
    : rota.request().method() === "GET" ? rota.fulfill({ path: "public/favicon.png" }) : responder(rota, 200, { Id: "1", Key: "classificados/foto.webp" }));
  const perfil = page.getByTitle("Alterar foto de perfil");
  const trocar = () => perfil.locator("xpath=preceding-sibling::input").setInputFiles("public/favicon.png");
  await page.goto("/compra-e-venda");
  await expect(perfil.locator("img")).toHaveAttribute("src", antiga);

  bancoFora = true;
  await trocar();
  await expect(page.getByText("Erro ao enviar foto de perfil.")).toBeVisible();
  await expect(perfil.locator("img")).toHaveAttribute("src", antiga);

  bancoFora = false;
  await trocar();
  await expect(page.getByText("Foto de perfil atualizada!")).toBeVisible();
  await page.reload();
  await expect(perfil.locator("img")).toHaveAttribute("src", /\/perfil-/);
  expect(ativo.foto_perfil).toContain("/perfil-");

  // Sem anúncio que ela possa mudar, nada foi gravado: a foto só acompanha o próximo anúncio.
  anuncios = [removido];
  await page.reload();
  await expect(perfil).toBeVisible();
  await expect(perfil.locator("img")).toHaveCount(0);
  await trocar();
  await expect(page.getByText(/a foto vai junto com o próximo que publicar/)).toBeVisible();
  await expect(page.getByText("Foto de perfil atualizada!")).toHaveCount(0);
  await expect(perfil.locator("img")).toHaveAttribute("src", /\/perfil-/);
});

test("painel: edição de anúncio para nos limites do banco, e a recusa da função aparece em português", async ({ page }) => {
  const limites = limitesDoBanco();
  await page.addInitScript(() => localStorage.setItem("pba_admin_token", "a".repeat(64)));
  await page.route("**/functions/v1/**", (rota) => {
    if (rota.request().method() === "OPTIONS") return rota.continue();
    if (!rota.request().url().endsWith("/admin-classificados")) return responder(rota, 200, { valid: true, pending: [], approved: [], rejected: [], suggestions: [] });
    return responder(rota, 422, { error: "O anúncio passou do tamanho aceito." });
  });
  await page.goto("/admin");
  await page.getByRole("button", { name: /Compra e Venda.*Moderar classificados/ }).click();
  await page.getByRole("button", { name: "Editar", exact: true }).click();
  const formulario = page.locator(".stat-card").filter({ hasText: "Editando anúncio" });
  for (const [coluna, rotulo] of [["titulo", "Título"], ["bairro", "Bairro"], ["nome", "Nome do anunciante"], ["whatsapp", "WhatsApp"], ["descricao", "Descrição"]]) {
    const campo = formulario.getByText(rotulo, { exact: true }).locator("xpath=following-sibling::*[1]");
    const maximo = Number(await campo.getAttribute("maxlength"));
    expect(maximo, coluna).toBeGreaterThan(0);
    expect(maximo, coluna).toBeLessThanOrEqual(limites[coluna]);
  }
  const salvar = formulario.getByRole("button", { name: "Salvar" });
  await salvar.click();
  await expect(page.getByText("O anúncio passou do tamanho aceito.")).toBeVisible();
});
