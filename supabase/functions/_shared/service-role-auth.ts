/** Valida somente a chave privilegiada configurada no servidor, nunca claims. */
export function hasServiceRoleAuth(
  req: Request,
  serviceRoleKey: string | undefined,
): boolean {
  if (!serviceRoleKey || !serviceRoleKey.trim()) return false;
  const authorization = req.headers.get("authorization") ?? "";
  const bearer = authorization.match(/^Bearer\s+(\S+)$/i)?.[1];
  const apikey = req.headers.get("apikey");
  return bearer === serviceRoleKey || apikey === serviceRoleKey;
}

export function hasCronOrServiceRoleAuth(
  req: Request,
  serviceRoleKey: string | undefined,
  cronSecret: string | undefined,
): boolean {
  return hasServiceRoleAuth(req, serviceRoleKey) ||
    (!!cronSecret?.trim() && req.headers.get("x-cron-secret") === cronSecret);
}

/**
 * Primeira linha de toda função de rotina (coleta, lote, e-mail): devolve 401 para quem não é o
 * cron nem a chave interna, antes de ler o corpo, gravar ou gastar. A chave anon é pública, então
 * `verify_jwt` sozinho não protege nada.
 */
export function exigirRotina(req: Request, corsHeaders: Record<string, string>): Response | null {
  if (hasCronOrServiceRoleAuth(req, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), Deno.env.get("CRON_SECRET"))) return null;
  return new Response(JSON.stringify({ success: false, error: "Não autorizado" }), {
    status: 401,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
