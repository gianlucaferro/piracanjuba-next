// Teto de gasto em dólar das IAs e consultas pagas, por dia e por mês, reservado no banco ANTES de cada
// chamada. O limite de pedidos (ai_guard) não segura custo: de 2026-12-14 a 2026-12-16, pedidos
// de milhões de caracteres gastaram cerca de US$ 180 sem passar dele. Público e rotina têm
// tetos separados, para um abuso no site não parar as coletas. Sem resposta do banco, não gasta.
// Mudar um teto: UPDATE em public.ai_gasto_tetos, sem deploy.

export interface PedidoReserva {
  provedor: "anthropic" | "openrouter" | "gemini" | "placas";
  /** Nome da função, para o registro de gasto. */
  fn: string;
  /** O máximo que a chamada pode custar. `acertar` troca pelo gasto real. */
  usd: number;
  /** Chamada de rotina autenticada (cron), fora do teto do público. */
  rotina?: boolean;
  fetchImpl?: typeof fetch;
}

export interface Reserva {
  /** Valor reservado no banco: limite de qualquer estimativa de acerto. */
  usd: number;
  acertar(usdReal: number): Promise<void>;
}

/** Um token cobre ao menos um byte: os bytes do texto são o teto de tokens dele. */
export const bytesUtf8 = (texto: string) => new TextEncoder().encode(texto).length;

/**
 * Para cima, em 6 casas, que é a precisão do banco: arredondado lá, o registro sairia menor que o
 * valor comparado com o teto. O `toFixed` tira a sobra de ponto flutuante (0,07 viraria 0,070001).
 */
const arredondar = (usd: number) => Math.ceil(Number((usd * 1e6).toFixed(3))) / 1e6;

function rpc(nome: string, corpo: Record<string, unknown>, fetchImpl: typeof fetch): Promise<Response> {
  const chave = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  return fetchImpl(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/${nome}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: chave, Authorization: `Bearer ${chave}` },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(5_000),
  });
}

/**
 * Por escopo e por dia, um aviso de teto perto e um de bloqueio: quem decide é o banco (`alertar`).
 * Só números, nunca o pedido.
 */
async function avisarOperador(escopo: string, fn: string, saldo: Record<string, unknown>, fetchImpl: typeof fetch) {
  const doMes = saldo.limite === "mes";
  const [periodo, usado, teto] = doMes ? ["mês", saldo.usd_mes, saldo.teto_mes] : ["dia", saldo.usd_dia, saldo.teto_dia];
  const uso = `US$ ${Number(usado ?? 0).toFixed(2)} de US$ ${Number(teto ?? 0).toFixed(2)} no ${periodo}`;
  const texto = `Piracanjuba.ai: gasto de IA alto em ${escopo} (${uso}). Última função: ${fn}.${saldo.permitido ? "" : ` Novas gerações bloqueadas pelo teto do ${periodo}.`}`;
  console.warn(texto);
  const chave = Deno.env.get("RESEND_API_KEY");
  const destino = Deno.env.get("ADMIN_EMAIL");
  if (!chave || !destino) return;
  try {
    const resposta = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${chave}` },
      body: JSON.stringify({
        from: Deno.env.get("EMAIL_FROM") ?? "Piracanjuba.AI <contato@piracanjuba.ai>",
        to: [destino],
        subject: "Gasto de IA alto no Piracanjuba.ai",
        text: texto,
      }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!resposta.ok) console.error(`orcamento-ia: aviso ao operador recusado (${resposta.status})`);
    await resposta.body?.cancel();
  } catch {
    console.error("orcamento-ia: aviso ao operador não foi entregue");
  }
}

/** Reserva o gasto ou devolve null: aí quem chamou não pode chamar o provedor. */
export async function reservarGasto(pedido: PedidoReserva): Promise<Reserva | null> {
  const { provedor, fn, rotina = false, fetchImpl = fetch } = pedido;
  const usd = arredondar(pedido.usd);
  const escopo = `${provedor}:${rotina ? "rotina" : "publico"}`;
  let saldo: Record<string, unknown>;
  try {
    const resposta = await rpc("ai_gasto_reservar", { p_escopo: escopo, p_funcao: fn, p_usd: usd }, fetchImpl);
    if (!resposta.ok) {
      await resposta.body?.cancel();
      throw new Error();
    }
    saldo = (await resposta.json()) ?? {};
  } catch {
    console.error(`${fn}: teto de gasto de IA indisponível, nada foi gasto`);
    return null;
  }
  if (saldo.alertar === true) await avisarOperador(escopo, fn, saldo, fetchImpl);
  if (saldo.permitido !== true) {
    console.warn(`${fn}: teto de gasto de IA atingido em ${escopo}`);
    return null;
  }
  let acertada = false;
  return {
    usd,
    async acertar(usdReal) {
      if (acertada) return;
      acertada = true;
      try {
        const resposta = await rpc("ai_gasto_acertar", { p_id: saldo.id, p_real: arredondar(usdReal) }, fetchImpl);
        await resposta.body?.cancel();
        if (!resposta.ok) throw new Error();
      } catch {
        // Sem o acerto, fica valendo a reserva, que é maior que o gasto.
        console.error(`${fn}: gasto real de IA não foi registrado`);
      }
    },
  };
}

/** Dólares por token. */
interface Preco {
  entrada: number;
  saida: number;
}

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
// Trava de custo da reserva: modelo mais barato, sem trocar de modelo nem de provedor.
export const OPENROUTER_MODEL = "google/gemini-2.5-flash-lite";
// Preço conferido na API do OpenRouter em 2026-12-19.
const OPENROUTER_USD: Preco = { entrada: 0.1 / 1e6, saida: 0.4 / 1e6 };

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta";
// Preço conferido em aistudio.google.com/docs/pricing em 2026-12-19, em dólar por milhão de tokens.
// A saída inclui o raciocínio. Desde 2026-12-01 o Google atende o gemini-2.5-flash com o
// gemini-3.5-flash-lite e cobra o preço dele. Modelo fora da lista é recusado: sem preço não há teto.
const GEMINI_USD = new Map([
  ["gemini-2.5-flash", { entrada: 0.3, audio: 0.3, saida: 2.5 }],
  ["gemini-2.5-flash-lite", { entrada: 0.1, audio: 0.3, saida: 0.4 }],
  ["gemini-3-flash-preview", { entrada: 0.5, audio: 1, saida: 3 }],
]);

const MAX_SAIDA = 8_000;
// O máximo do modelo: a rotina que extrai a Lei Orgânica devolve dezenas de artigos por pedido.
const MAX_SAIDA_ROTINA = 65_536;
// Em bytes, sem contar o arquivo em base64, que quem chama já limitou.
const MAX_TEXTO = 200_000;
// Por página de PDF, sem cobrar o texto dela: 258 tokens no Gemini 2.5 e cerca de 560 no 3. Folga por cima.
const TOKENS_POR_PAGINA = 1_000;
// Cerca de 10 minutos, a 32 tokens por segundo. O gravador do site para sozinho perto de 4.
const MAX_TOKENS_AUDIO = 20_000;

const recusa = (status: number, motivo: string) => Response.json({ error: motivo }, { status });

/** O pedido em JSON, sem o arquivo em base64, em qualquer dos formatos aceitos. */
const semArquivo = (pedido: unknown) =>
  JSON.stringify(pedido, (chave, valor) => {
    if (chave === "inline_data" || chave === "inlineData") return { ...valor, data: "" };
    return chave === "file_data" || (chave === "url" && String(valor).startsWith("data:")) ? "" : valor;
  });

/** Teto de tokens de entrada. Sem a contagem de páginas, o arquivo inteiro conta como texto. */
const entradaMaxima = (pedido: unknown, texto: number, paginas?: number) =>
  paginas === undefined ? bytesUtf8(JSON.stringify(pedido)) : texto + paginas * TOKENS_POR_PAGINA;

/** Gasto informado na resposta, ou null. `cost` é o valor debitado, em dólar; sem ele, conta pelos tokens. */
function gastoInformado(dados: unknown, preco: Preco): number | null {
  const { usage, usageMetadata } = (dados ?? {}) as Record<string, Record<string, unknown> | undefined>;
  if (typeof usage?.cost === "number" && usage.cost > 0) return usage.cost;
  const entrada = usage?.prompt_tokens ?? usageMetadata?.promptTokenCount;
  const total = usage?.total_tokens ?? usageMetadata?.totalTokenCount;
  // O Gemini cobra o raciocínio como saída, mas no formato da OpenAI só o mostra dentro do total.
  const saida = typeof total === "number" ? total - Number(entrada) : usage?.completion_tokens;
  if (typeof entrada !== "number" || typeof saida !== "number") return null;
  return entrada * preco.entrada + saida * preco.saida;
}

/** Repassa os bytes do stream como chegam e, no fim, acerta pelo `usage`, que vem logo antes do [DONE]. */
function repassarEAcertar(corpo: ReadableStream<Uint8Array>, reserva: Reserva, preco: Preco): ReadableStream<Uint8Array> {
  const leitor = corpo.getReader();
  const decodificador = new TextDecoder();
  let resto = "";
  let real: number | null = null;
  const ler = async () => {
    const parte = await leitor.read();
    const linhas = (resto + decodificador.decode(parte.value, { stream: !parte.done })).split("\n");
    resto = parte.done ? "" : linhas.pop()!;
    for (const linha of linhas) {
      if (!linha.startsWith("data:") || !linha.includes('"usage"')) continue;
      try {
        real = gastoInformado(JSON.parse(linha.slice(5)), preco) ?? real;
      } catch {
        // Linha estranha não atrapalha quem lê: sem o uso, fica valendo a reserva.
      }
    }
    if (parte.done && real !== null) await reserva.acertar(real);
    return parte;
  };
  return new ReadableStream<Uint8Array>({
    async pull(controle) {
      const { done, value } = await ler();
      if (done) controle.close();
      else controle.enqueue(value);
    },
    // Desistir não economiza: no Google, o OpenRouter segue gerando e cobra a resposta inteira. Lê o
    // resto para registrar o custo real; se falhar, fica a reserva, que é a estimativa por cima.
    async cancel() {
      try {
        while (!(await ler()).done);
      } catch {
        // Prazo estourado ou queda de rede.
      }
    },
  });
}

/** Reserva, chama o provedor e acerta. Devolve 402, sem chamar, com o teto atingido. */
async function chamarComReserva(
  pedido: PedidoReserva & { url: string; headers: Record<string, string>; corpo: Record<string, unknown>; preco: Preco; timeoutMs: number },
): Promise<Response> {
  const { url, headers, corpo, preco, timeoutMs, fetchImpl = fetch } = pedido;
  const reserva = await reservarGasto(pedido);
  if (!reserva) return recusa(402, "Teto de gasto de IA atingido.");
  const resposta = await fetchImpl(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(timeoutMs),
  });
  // Erro HTTP não é cobrado. Queda de rede e prazo lançam erro aqui, e a reserva fica.
  if (!resposta.ok) {
    await reserva.acertar(0);
    return resposta;
  }
  if (corpo.stream === true && resposta.body) {
    return new Response(repassarEAcertar(resposta.body, reserva, preco), { status: resposta.status, headers: resposta.headers });
  }
  // Lê uma cópia: o corpo original segue inteiro para quem chamou.
  const real = gastoInformado(await resposta.clone().json().catch(() => null), preco);
  if (real !== null) await reserva.acertar(real);
  return resposta;
}

interface OpcoesIa {
  rotina?: boolean;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  /** Total de páginas de PDF no corpo. Sem ele, o arquivo inteiro conta como texto. */
  paginas?: number;
}

/**
 * Única saída para o OpenRouter. Devolve 402 com o teto atingido e 413 com texto demais: quem
 * chama já trata resposta que não é 2xx como reserva indisponível.
 */
export async function fetchOpenRouter(
  fn: string,
  corpo: Record<string, unknown>,
  { rotina, timeoutMs = 60_000, fetchImpl, paginas }: OpcoesIa = {},
): Promise<Response> {
  const pedida = Number(corpo.max_tokens);
  const saida = pedida > 0 ? Math.min(pedida, MAX_SAIDA) : MAX_SAIDA;
  const enviado = { ...corpo, model: OPENROUTER_MODEL, provider: { allow_fallbacks: false }, max_tokens: saida };
  const texto = bytesUtf8(semArquivo(enviado));
  if (texto > MAX_TEXTO) return recusa(413, "Pedido grande demais para a IA.");
  const entrada = entradaMaxima(enviado, texto, paginas);
  return await chamarComReserva({
    provedor: "openrouter",
    fn,
    usd: entrada * OPENROUTER_USD.entrada + saida * OPENROUTER_USD.saida,
    rotina,
    fetchImpl,
    url: OPENROUTER_URL,
    headers: {
      Authorization: `Bearer ${Deno.env.get("OPENROUTER_API_KEY")}`,
      "HTTP-Referer": "https://piracanjuba.ai",
      "X-Title": "Piracanjuba.ai",
    },
    corpo: enviado,
    preco: OPENROUTER_USD,
    timeoutMs,
  });
}

/**
 * Tokens pela contagem do próprio Gemini, ou a resposta de erro. Ela não é cobrada (conferido em
 * aistudio.google.com/docs/billing em 2026-12-19) e aceita áudio em `inline_data`.
 */
async function contarTokens(modelo: string, contents: unknown, chave: string, fetchImpl: typeof fetch): Promise<number | Response> {
  try {
    const resposta = await fetchImpl(`${GEMINI_URL}/models/${modelo}:countTokens`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
      body: JSON.stringify({ contents }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!resposta.ok) return resposta;
    const { totalTokens } = await resposta.json();
    if (typeof totalTokens === "number") return totalTokens;
  } catch {
    // Sem a contagem não há teto: quem chama recebe o 503.
  }
  return recusa(503, "Contagem de tokens indisponível.");
}

/**
 * Única saída para o Gemini. Devolve 402 com o teto atingido, 413 com texto ou áudio demais e 400
 * com modelo sem preço. O formato padrão é o compatível com a OpenAI; `nativo` é o generateContent.
 */
export async function fetchGemini(
  fn: string,
  modelo: string,
  corpo: Record<string, unknown>,
  { rotina = false, timeoutMs = 60_000, fetchImpl = fetch, paginas, formato = "openai" }: OpcoesIa & { formato?: "openai" | "nativo" } = {},
): Promise<Response> {
  const tabela = GEMINI_USD.get(modelo);
  if (!tabela) {
    console.error(`${fn}: modelo do Gemini sem preço cadastrado (${modelo})`);
    return recusa(400, "Modelo de IA sem preço cadastrado.");
  }
  const chave = Deno.env.get("GEMINI_API_KEY");
  if (!chave) throw new Error("GEMINI_API_KEY não configurada");
  const geracao = corpo.generationConfig as Record<string, unknown> | undefined;
  const pedida = Number(formato === "nativo" ? geracao?.maxOutputTokens : corpo.max_tokens);
  const saida = pedida > 0 ? Math.min(pedida, rotina ? MAX_SAIDA_ROTINA : MAX_SAIDA) : MAX_SAIDA;
  const enviado = formato === "nativo"
    ? { ...corpo, generationConfig: { ...geracao, maxOutputTokens: saida } }
    : { ...corpo, model: modelo, max_tokens: saida, ...(corpo.stream === true ? { stream_options: { include_usage: true } } : {}) };
  const semBase64 = semArquivo(enviado);
  const texto = bytesUtf8(semBase64);
  if (texto > MAX_TEXTO) return recusa(413, "Pedido grande demais para a IA.");
  // O áudio é cobrado pela duração, que o tamanho do arquivo não diz: quem conta é o próprio Gemini.
  const audio = /"mime_?type":"audio\//i.test(semBase64);
  let entrada: number;
  if (audio) {
    const tokens = await contarTokens(modelo, corpo.contents, chave, fetchImpl);
    if (typeof tokens !== "number") return tokens;
    if (tokens > MAX_TOKENS_AUDIO) return recusa(413, "Áudio longo demais para a IA.");
    entrada = tokens + texto;
  } else {
    entrada = entradaMaxima(enviado, texto, paginas);
  }
  const preco = { entrada: (audio ? tabela.audio : tabela.entrada) / 1e6, saida: tabela.saida / 1e6 };
  return await chamarComReserva({
    provedor: "gemini",
    fn,
    usd: entrada * preco.entrada + saida * preco.saida,
    rotina,
    fetchImpl,
    url: formato === "nativo" ? `${GEMINI_URL}/models/${modelo}:generateContent` : `${GEMINI_URL}/openai/chat/completions`,
    headers: formato === "nativo" ? { "x-goog-api-key": chave } : { Authorization: `Bearer ${chave}` },
    corpo: enviado,
    preco,
    timeoutMs,
  });
}
