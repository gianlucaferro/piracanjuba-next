// Edge function para operacoes de escrita em anuncios via painel admin.
// Usa service_role (bypassa RLS) apos validar o token de sessao admin.
// Acoes: toggle_ativo | delete | update_link | update_whatsapp | update_imagem | reset_stats | create
//        | create_upload_url (URL assinada, porque o bucket nao aceita envio direto do navegador)

import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { AdminBodyTooLargeError, readAdminActionBody } from "../_shared/admin-session-auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function hashToken(token: string): Promise<string> {
  const data = new TextEncoder().encode(token);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function validateAdminToken(
  supabase: SupabaseClient,
  token: string,
): Promise<boolean> {
  if (!token) return false;
  const tokenHash = await hashToken(token);
  const { data } = await supabase
    .from("admin_sessions")
    .select("expires_at")
    .eq("id", "singleton")
    .eq("token_hash", tokenHash)
    .single();
  if (!data) return false;
  return new Date(data.expires_at) > new Date();
}

const recusar = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

/** Site com http(s) ou página do próprio portal, como /anuncie. */
function linkValido(link: string): boolean {
  return /^\/(?![/\\])\S*$/.test(link) || (/^https?:\/\/\S+$/i.test(link) && URL.canParse(link));
}

/** `href` já vem sem "..": o que começa pelo endereço do bucket está mesmo nele. */
function imagemDoBucket(url: string): boolean {
  const bucket = new URL("/storage/v1/object/public/anuncios/", Deno.env.get("SUPABASE_URL")).href;
  return URL.canParse(url) && new URL(url).href.startsWith(bucket);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  let body: Record<string, unknown>;
  try {
    body = await readAdminActionBody(req, 16_384);
  } catch (e) {
    return recusar(e instanceof AdminBodyTooLargeError ? 413 : 400, "Pedido inválido ou grande demais.");
  }

  try {
    const { admin_token, action, id, ativo, plano } = body;
    const [link_destino, whatsapp, nome_empresa, imagem_url] =
      [body.link_destino, body.whatsapp, body.nome_empresa, body.imagem_url].map((valor) => String(valor ?? "").trim());

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    if (typeof admin_token !== "string" || !(await validateAdminToken(supabase, admin_token))) {
      return recusar(401, "Sessão expirada. Entre novamente no painel.");
    }

    if (!action) {
      return new Response(JSON.stringify({ error: "action is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (link_destino && !linkValido(link_destino)) {
      return recusar(400, "O link precisa começar com https:// (ou ser uma página do portal, como /anuncie).");
    }
    if (imagem_url && !imagemDoBucket(imagem_url)) {
      return recusar(400, "A imagem precisa ser enviada pelo painel.");
    }

    let result;

    switch (action) {
      case "create_upload_url": {
        const slug = nome_empresa.toLowerCase().normalize("NFD").replace(/[^a-z0-9\s-]/g, "")
          .trim().replace(/[\s-]+/g, "-").slice(0, 60);
        const bucket = supabase.storage.from("anuncios");
        const { data, error } = await bucket.createSignedUploadUrl(`${slug || "anuncio"}-${Date.now()}.webp`);
        if (error) throw error;
        result = {
          success: true,
          path: data.path,
          token: data.token,
          public_url: bucket.getPublicUrl(data.path).data.publicUrl,
        };
        break;
      }

      case "toggle_ativo": {
        if (!id || typeof ativo !== "boolean") {
          return new Response(JSON.stringify({ error: "id and ativo required" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const { error } = await supabase
          .from("anuncios")
          .update({ ativo, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
        result = { success: true, ativo };
        break;
      }

      case "delete": {
        if (!id) {
          return new Response(JSON.stringify({ error: "id required" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const { error } = await supabase.from("anuncios").delete().eq("id", id);
        if (error) throw error;
        result = { success: true };
        break;
      }

      case "update_link": {
        if (!id) {
          return new Response(JSON.stringify({ error: "id required" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const { error } = await supabase
          .from("anuncios")
          .update({ link_destino: link_destino || null, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
        result = { success: true };
        break;
      }

      case "update_whatsapp": {
        if (!id) {
          return new Response(JSON.stringify({ error: "id required" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const { error } = await supabase
          .from("anuncios")
          .update({ whatsapp: whatsapp || null, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
        result = { success: true };
        break;
      }

      case "update_imagem": {
        if (!id || !imagem_url) {
          return new Response(JSON.stringify({ error: "id and imagem_url required" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const { error } = await supabase
          .from("anuncios")
          .update({ imagem_url, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
        result = { success: true };
        break;
      }

      case "reset_stats": {
        if (!id) {
          return new Response(JSON.stringify({ error: "id required" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const { error } = await supabase
          .from("anuncios")
          .update({ impressoes: 0, cliques: 0, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
        result = { success: true };
        break;
      }

      case "create": {
        if (!nome_empresa || !plano) {
          return new Response(JSON.stringify({ error: "nome_empresa and plano required" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const { data: created, error } = await supabase
          .from("anuncios")
          .insert({
            nome_empresa,
            plano,
            link_destino: link_destino || null,
            whatsapp: whatsapp || null,
            imagem_url: imagem_url || null,
          })
          .select("id")
          .single();
        if (error) throw error;
        result = { success: true, id: created?.id };
        break;
      }

      default:
        return new Response(JSON.stringify({ error: `Unknown action: ${action}` }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("admin-anuncios-update error:", e);
    return recusar(500, "Erro interno. Tente novamente.");
  }
});
