// Limite de tentativas de senha do painel e de envios públicos, contado no banco
// (migration 20261219230400). A vaga é reservada ANTES de conferir a senha, para pedidos
// simultâneos não passarem juntos pela contagem, e devolvida a quem acerta: só erro conta.
// A origem que acertou nos últimos 30 dias fica fora do teto total. Sem resposta do banco, recusa.

export type MotivoRecusa = "origem" | "total" | "indisponivel";
export type Vaga =
  | { permitida: true; devolver(): Promise<void>; acertou(): Promise<void> }
  | { permitida: false; motivo: MotivoRecusa; status: 429 | 503 };

interface RpcClient {
  rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }>;
}

export const RECUSA_DE_SENHA: Record<MotivoRecusa, string> = {
  origem: "Muitas tentativas erradas. Aguarde 15 minutos e tente de novo.",
  total: "Muitas tentativas erradas no painel. Aguarde até uma hora e tente de novo.",
  indisponivel: "Não foi possível conferir a senha agora. Tente de novo em instantes.",
};

export async function reservarTentativa(
  sb: RpcClient,
  escopo: "admin-login" | "nepotismo-analise" | "historia-fotos",
  origem: string,
): Promise<Vaga> {
  let resposta: Record<string, unknown> = {};
  try {
    const { data, error } = await sb.rpc("painel_tentativa_reservar", { p_escopo: escopo, p_origem: origem });
    if (!error && data && typeof data === "object") resposta = data as Record<string, unknown>;
  } catch {
    // Segue como indisponível.
  }
  const { permitido, id, motivo } = resposta;
  if (permitido === true && typeof id === "string") {
    const encerrar = async (rpc: string) => {
      try {
        const { error } = await sb.rpc(rpc, { p_id: id });
        if (!error) return;
      } catch {
        // Mesmo aviso abaixo.
      }
      console.error(`${escopo}: vaga não devolvida, conta como tentativa até vencer`);
    };
    return {
      permitida: true,
      devolver: () => encerrar("painel_tentativa_devolver"),
      acertou: () => encerrar("painel_tentativa_acertou"),
    };
  }
  if (permitido === false && (motivo === "origem" || motivo === "total")) {
    console.warn(`${escopo}: recusado pelo limite (${motivo})`);
    return { permitida: false, motivo, status: 429 };
  }
  console.error(`${escopo}: limite de tentativas indisponível`);
  return { permitida: false, motivo: "indisponivel", status: 503 };
}

/** Compara os resumos SHA-256 inteiros, sem parar na primeira diferença. */
export async function mesmoSegredo(recebido: string, esperado: string): Promise<boolean> {
  const resumo = async (texto: string) =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)));
  const [a, b] = [await resumo(recebido), await resumo(esperado)];
  let diferenca = 0;
  for (let i = 0; i < a.length; i++) diferenca |= a[i] ^ b[i];
  return diferenca === 0;
}
