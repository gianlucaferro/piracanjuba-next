// Teto de gasto em dólar das IAs e consultas pagas, por dia e por mês, reservado no banco ANTES de cada
// chamada. O limite de pedidos (ai_guard) não segura custo: de 2026-12-14 a 2026-12-16, pedidos
// de milhões de caracteres gastaram cerca de US$ 180 sem passar dele. Público e rotina têm
// tetos separados, para um abuso no site não parar as coletas. Sem resposta do banco, não gasta.
// Mudar um teto: UPDATE em public.ai_gasto_tetos, sem deploy.

export interface PedidoReserva {
  provedor: "anthropic" | "openrouter" | "placas";
  /** Nome da função, para o registro de gasto. */
  fn: string;
  /** Estimativa por cima. `acertar` troca pelo gasto real. */
  usd: number;
  /** Chamada de rotina autenticada (cron), fora do teto do público. */
  rotina?: boolean;
  fetchImpl?: typeof fetch;
}

export interface Reserva {
  acertar(usdReal: number): Promise<void>;
}

function rpc(nome: string, corpo: Record<string, unknown>, fetchImpl: typeof fetch): Promise<Response> {
  const chave = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  return fetchImpl(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/${nome}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: chave, Authorization: `Bearer ${chave}` },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(5_000),
  });
}

/** Um aviso por escopo e por dia: quem decide é o banco (`alertar`). Só números, nunca o pedido. */
async function avisarOperador(escopo: string, fn: string, saldo: Record<string, unknown>, fetchImpl: typeof fetch) {
  const dia = `US$ ${Number(saldo.usd_dia ?? 0).toFixed(2)} de US$ ${Number(saldo.teto_dia ?? 0).toFixed(2)} no dia`;
  const texto = `Piracanjuba.ai: gasto de IA alto em ${escopo} (${dia}). Última função: ${fn}.${saldo.permitido ? "" : " Novas gerações bloqueadas."}`;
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
  const { provedor, fn, usd, rotina = false, fetchImpl = fetch } = pedido;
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
    async acertar(usdReal) {
      if (acertada) return;
      acertada = true;
      try {
        const resposta = await rpc("ai_gasto_acertar", {
          p_dia: saldo.dia, p_escopo: escopo, p_funcao: fn, p_reservado: usd, p_real: usdReal,
        }, fetchImpl);
        await resposta.body?.cancel();
        if (!resposta.ok) throw new Error();
      } catch {
        // Sem o acerto, fica valendo a reserva, que é maior que o gasto.
        console.error(`${fn}: gasto real de IA não foi registrado`);
      }
    },
  };
}

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
// Trava de custo da reserva: modelo mais barato, sem trocar de modelo nem de provedor.
export const OPENROUTER_MODEL = "google/gemini-2.5-flash-lite";
const OPENROUTER_USD = { entrada: 0.1 / 1e6, saida: 0.4 / 1e6 };
const MAX_SAIDA = 8_000;
// Sem contar o PDF em base64, que já vem limitado de pdf-oficial.ts.
const MAX_TEXTO = 200_000;

const recusa = (status: number, motivo: string) => Response.json({ error: motivo }, { status });

/**
 * Única saída para o OpenRouter. Devolve 402 com o teto atingido e 413 com texto demais: quem
 * chama já trata resposta que não é 2xx como reserva indisponível.
 */
export async function fetchOpenRouter(
  fn: string,
  corpo: Record<string, unknown>,
  { rotina = false, timeoutMs = 60_000, fetchImpl = fetch }: { rotina?: boolean; timeoutMs?: number; fetchImpl?: typeof fetch } = {},
): Promise<Response> {
  const enviado = JSON.stringify({
    ...corpo,
    model: OPENROUTER_MODEL,
    provider: { allow_fallbacks: false },
    max_tokens: Math.min(Number(corpo.max_tokens) || MAX_SAIDA, MAX_SAIDA),
  });
  const texto = JSON.stringify(corpo, (chave, valor) => (chave === "file_data" ? "" : valor)).length;
  if (texto > MAX_TEXTO) return recusa(413, "Pedido grande demais para a IA.");
  const usd = (enviado.length / 2.5) * OPENROUTER_USD.entrada + MAX_SAIDA * OPENROUTER_USD.saida;
  if (!await reservarGasto({ provedor: "openrouter", fn, usd, rotina, fetchImpl })) return recusa(402, "Teto de gasto de IA atingido.");
  return await fetchImpl(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("OPENROUTER_API_KEY")}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://piracanjuba.ai",
      "X-Title": "Piracanjuba.ai",
    },
    body: enviado,
    signal: AbortSignal.timeout(timeoutMs),
  });
}
