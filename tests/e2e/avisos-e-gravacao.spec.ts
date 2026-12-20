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

const ANUNCIO = { id: "00000000-0000-4000-8000-000000000099", titulo: "Bicicleta de teste", bairro: "Centro", categoria: "outros", nome: "Anunciante teste", descricao: null, preco: 450, preco_tipo: "fixo", fotos: [], foto_perfil: null as string | null, status: "ativo", created_at: "2026-11-03T12:00:00Z", updated_at: "2026-11-03T12:00:00Z", expira_em: "2099-12-31T00:00:00Z", whatsapp: "5564999999999", visualizacoes: 0, denuncias: 0, whatsapp_clicks: 0 };
const PRECO_ALTO = "O preço precisa ser menor que R$ 1 trilhão.";
/** Tamanho máximo de cada coluna, lido do gatilho classificados_tamanhos. */
const limitesDoBanco = () => Object.fromEntries(
  [...readFileSync("supabase/migrations/20261219230500_fecha_gravacao_publica.sql", "utf8").matchAll(/char_length\(new\.(\w+)\) > greatest\((\d+),/g)]
    .map(([, coluna, maximo]) => [coluna, Number(maximo)]));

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
  const antigo = { ...ANUNCIO, titulo: "Fazenda de teste", preco: 2_500_000_000_000 };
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
  const precos: number[] = [];
  await entrar(context);
  await page.route("**/rest/v1/classificados*", (rota) => {
    if (!["POST", "PATCH"].includes(rota.request().method())) return rota.continue();
    precos.push(rota.request().postDataJSON().preco);
    return responder(rota, 400, recusa);
  });
  await page.route("**/storage/v1/object/classificados/*", (rota) => rota.request().method() === "OPTIONS" ? rota.continue() : responder(rota, 200, { Id: "1", Key: "classificados/foto.webp" }));
  const confere = async (campos: Record<string, string>) => {
    for (const [coluna, dica] of Object.entries(campos)) {
      const maximo = Number(await page.getByPlaceholder(dica).getAttribute("maxlength"));
      expect(maximo, coluna).toBeGreaterThan(0);
      expect(maximo, coluna).toBeLessThanOrEqual(limites[coluna]);
    }
  };
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  // O excesso fica à vista e não sai da tela; zeros à esquerda não mudam o valor; colado ou digitado, o centavo fica.
  const gravaPreco = async (botao: string) => {
    precos.length = 0;
    await page.getByPlaceholder("0,00").fill("9999999999999");
    await expect(page.getByPlaceholder("0,00")).toHaveValue("9.999.999.999.999");
    await page.getByRole("button", { name: botao }).click();
    await expect(page.getByText(PRECO_ALTO).first()).toBeVisible();
    expect(precos).toEqual([]);
    await page.evaluate(() => navigator.clipboard.writeText("00000000000150.50"));
    await page.getByPlaceholder("0,00").press("ControlOrMeta+a");
    await page.getByPlaceholder("0,00").press("ControlOrMeta+v");
    await expect(page.getByPlaceholder("0,00")).toHaveValue("150,50");
    await page.getByRole("button", { name: botao }).click();
    await expect(aviso.first()).toBeVisible();
    expect(precos).toEqual([150.5]);
    await page.getByPlaceholder("0,00").press("ControlOrMeta+a");
    await page.getByPlaceholder("0,00").pressSequentially("1.500,57");
    await page.getByPlaceholder("0,00").press("Backspace");
    await page.getByPlaceholder("0,00").press("0");
    await expect(page.getByPlaceholder("0,00")).toHaveValue("1.500,50");
    await page.getByRole("button", { name: botao }).click();
    await expect.poll(() => precos).toEqual([150.5, 1500.5]);
  };
  await page.goto("/compra-e-venda");
  await expect(page.getByText("teste@example.test")).toBeVisible();

  await page.getByRole("button", { name: /^Meus/ }).click();
  await page.getByRole("button", { name: "Editar" }).click();
  await confere({ titulo: "Título", bairro: "Ex: Centro, Setor Oeste...", descricao: "Descrição do anúncio..." });
  await gravaPreco("Salvar alterações");
  await expect(page.getByText("Anúncio atualizado!")).toHaveCount(0);
  await page.reload();

  await page.getByRole("button", { name: "Anunciar grátis" }).first().click();
  await confere({ nome: "Seu nome *", titulo: "Ex: Casa 3 quartos no centro", bairro: "Ex: Centro, Setor Oeste...", descricao: "Descrição (opcional" });
  await page.getByPlaceholder(/^WhatsApp com DDD/).fill("64999999999");
  await page.getByPlaceholder("Ex: Casa 3 quartos no centro").fill("Bicicleta");
  await page.locator('input[type="file"][multiple]').setInputFiles("public/favicon.png");
  await expect(page.getByAltText("Prévia da foto 1")).toBeVisible();
  await page.getByRole("button", { name: "Pré-visualizar" }).click();
  await gravaPreco("Publicar anúncio");
  await expect(page.getByText("Anúncio publicado com sucesso!")).toHaveCount(0);
});

test("foto acrescentada ao anúncio continua nele quando a pessoa edita de novo", async ({ page, context }) => {
  const anuncio = { ...ANUNCIO, fotos: ["http://127.0.0.1:4319/storage/v1/object/public/classificados/antiga.webp"] };
  const enviadas: string[][] = [];
  await entrar(context);
  await page.route("**/rest/v1/classificados*", (rota) => {
    if (rota.request().method() === "GET") return responder(rota, 200, [anuncio]);
    if (rota.request().method() !== "PATCH") return rota.continue();
    Object.assign(anuncio, rota.request().postDataJSON());
    enviadas.push(anuncio.fotos);
    return responder(rota, 200, [{ id: anuncio.id }]);
  });
  await page.route("**/storage/v1/object/**", (rota) => rota.request().method() === "OPTIONS" ? rota.continue()
    : rota.request().method() === "GET" ? rota.fulfill({ path: "public/favicon.png" }) : responder(rota, 200, { Id: "1", Key: "classificados/foto.webp" }));
  await page.goto("/compra-e-venda");
  await expect(page.getByText("teste@example.test")).toBeVisible();
  await page.getByRole("button", { name: /^Meus/ }).click();
  await page.getByRole("button", { name: "Editar" }).click();
  await page.locator('input[type="file"][multiple]').setInputFiles("public/favicon.png");
  await expect(page.getByAltText("Prévia da foto 1")).toBeVisible();
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await page.getByRole("button", { name: "Editar" }).click();
  await page.getByPlaceholder("Título").fill("Bicicleta corrigida");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect.poll(() => enviadas.length).toBe(2);
  expect(enviadas[0]).toHaveLength(2);
  expect(enviadas[1]).toEqual(enviadas[0]);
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
  const precos: number[] = [];
  await page.addInitScript(() => localStorage.setItem("pba_admin_token", "a".repeat(64)));
  await page.route("**/functions/v1/**", (rota) => {
    if (rota.request().method() === "OPTIONS") return rota.continue();
    if (!rota.request().url().endsWith("/admin-classificados")) return responder(rota, 200, { valid: true, pending: [], approved: [], rejected: [], suggestions: [] });
    precos.push(rota.request().postDataJSON().updates.preco);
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
  await formulario.getByPlaceholder("0,00").fill("100000000000000");
  await expect(formulario.getByPlaceholder("0,00")).toHaveValue("1.000.000.000.000,00");
  await salvar.click();
  await expect(page.getByText(PRECO_ALTO)).toBeVisible();
  expect(precos).toEqual([]);
  await formulario.getByPlaceholder("0,00").fill("00000000000150,50");
  await salvar.click();
  await expect(page.getByText("O anúncio passou do tamanho aceito.")).toBeVisible();
  expect(precos).toEqual([150.5]);
});
