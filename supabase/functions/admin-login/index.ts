import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { AdminBodyTooLargeError, isAdminSessionToken, readAdminActionBody } from "../_shared/admin-session-auth.ts";
import { mesmoSegredo, RECUSA_DE_SENHA, reservarTentativa } from "../_shared/admin-tentativas.ts";
import { clientIpHash } from "../_shared/ratelimit.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  let body: Record<string, unknown>;
  try {
    body = await readAdminActionBody(req, 4_096);
  } catch (err) {
    return new Response(JSON.stringify({ error: "Corpo inválido ou grande demais." }), {
      status: err instanceof AdminBodyTooLargeError ? 413 : 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Sair: só apaga a sessão de quem apresenta o próprio token.
    if (body.action === "sair") {
      if (isAdminSessionToken(body.admin_token)) {
        const { error } = await supabase.from("admin_sessions").delete()
          .eq("id", "singleton").eq("token_hash", await hashToken(body.admin_token));
        if (error) throw error;
      }
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { email, password } = body;
    if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
      return new Response(JSON.stringify({ error: "Missing credentials" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminEmail = Deno.env.get("ADMIN_EMAIL");
    const adminPassword = Deno.env.get("ADMIN_PASSWORD");

    if (!adminEmail || !adminPassword) {
      return new Response(JSON.stringify({ error: "Server configuration error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const vaga = await reservarTentativa(supabase, "admin-login", await clientIpHash(req));
    if (!vaga.permitida) {
      return new Response(JSON.stringify({ error: RECUSA_DE_SENHA[vaga.motivo] }), {
        status: vaga.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const [emailCerto, senhaCerta] = await Promise.all([
      mesmoSegredo(email, adminEmail),
      mesmoSegredo(password, adminPassword),
    ]);
    if (!emailCerto || !senhaCerta) {
      console.warn("admin-login: credencial recusada");
      return new Response(JSON.stringify({ error: "Acesso negado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await vaga.acertou();

    // Generate a simple session token using crypto
    const tokenBytes = new Uint8Array(32);
    crypto.getRandomValues(tokenBytes);
    const sessionToken = Array.from(tokenBytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    // Store session token in a DB table for validation
    const { error: erroSessao } = await supabase.from("admin_sessions").upsert(
      {
        id: "singleton",
        token_hash: await hashToken(sessionToken),
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      },
      { onConflict: "id" }
    );
    if (erroSessao) throw erroSessao;

    return new Response(JSON.stringify({ success: true, token: sessionToken }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("admin-login:", err);
    return new Response(JSON.stringify({ error: "Erro interno. Tente novamente." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function hashToken(token: string): Promise<string> {
  const data = new TextEncoder().encode(token);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
