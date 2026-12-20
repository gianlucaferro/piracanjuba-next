/** Preserva mensagens retornadas por APIs que rejeitam com objetos comuns. */
export function getErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string" && error.message) {
    return error.message;
  }
  return fallback;
}

/** Mensagem da Edge Function: em resposta de erro, o supabase-js só a deixa no `context`. */
export async function getFunctionErrorMessage(error: unknown, fallback: string): Promise<string> {
  const context = typeof error === "object" && error !== null && "context" in error ? error.context : null;
  if (context instanceof Response) {
    try {
      const body: unknown = await context.json();
      if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") return body.error;
    } catch {
      // Resposta sem JSON.
    }
  }
  return fallback;
}
