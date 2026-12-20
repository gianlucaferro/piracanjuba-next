import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { AdminBodyTooLargeError, readAdminActionBody } from "../_shared/admin-session-auth.ts";
import { type MotivoRecusa, reservarTentativa } from "../_shared/admin-tentativas.ts";
import { clientIpHash } from "../_shared/ratelimit.ts";

// Fotos da história enviadas pelos moradores (página /historia-pba).
// - action "upload": público, com limite por origem e por dia (escopo historia-fotos
//   de painel_tentativa_reservar). Recebe a imagem já convertida no navegador para
//   WebP, ou JPEG no Safari (base64), salva no bucket privado e cria um registro
//   pendente para o operador moderar. O formulário anterior manda PNG no Safari.
// - actions "list" / "set_status" / "delete": exigem admin_token (admin_sessions).

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = { ...cors, "Content-Type": "application/json" };

const BUCKET = "historia-fotos";
const MAX_BYTES = 4_000_000; // ~4MB já convertida
const MAX_CORPO = 5_700_000; // MAX_BYTES em base64, mais os textos

type SB = SupabaseClient;

const RECUSA_DE_ENVIO: Record<MotivoRecusa, string> = {
  origem: "Você chegou ao limite de fotos por dia. Tente novamente amanhã.",
  total: "O limite de fotos recebidas por dia foi atingido. Tente novamente amanhã.",
  indisponivel: "O envio de fotos está temporariamente indisponível. Tente novamente mais tarde.",
};

const erro = (msg: string, status = 400): Response => new Response(JSON.stringify({ error: msg }), { status, headers: json });
const ok = (payload: unknown): Response => new Response(JSON.stringify(payload), { headers: json });

async function sha256hex(s: string): Promise<string> {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
}

async function validateAdmin(sb: SB, token: unknown): Promise<boolean> {
  if (typeof token !== "string" || !token) return false;
  const th = await sha256hex(token);
  const { data } = await sb.from("admin_sessions").select("expires_at").eq("id", "singleton").eq("token_hash", th).single();
  return !!data && new Date(data.expires_at as string) > new Date();
}

function base64ToBytes(b64: string): Uint8Array {
  const clean = b64.includes(",") ? b64.split(",").pop() ?? "" : b64;
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/** Texto opcional cortado no tamanho. O banco recusa a ficha com caractere nulo ou emoji cortado ao meio. */
function textoDaFicha(valor: unknown, maximo: number): string | null {
  return typeof valor === "string" ? valor.replaceAll("\0", "").slice(0, maximo).toWellFormed() : null;
}

/** Formato pelos primeiros bytes, sem confiar no que o navegador declara. */
function formatoDaFoto(bytes: Uint8Array): { extensao: string; tipo: string } | null {
  const texto = (inicio: number, fim: number) => String.fromCharCode(...bytes.subarray(inicio, fim));
  if (texto(0, 4) === "RIFF" && texto(8, 12) === "WEBP") return { extensao: "webp", tipo: "image/webp" };
  if (texto(0, 3) === "\xff\xd8\xff") return { extensao: "jpg", tipo: "image/jpeg" };
  if (texto(0, 8) === "\x89PNG\r\n\x1a\n") return { extensao: "png", tipo: "image/png" };
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  let body: Record<string, unknown>;
  try {
    body = await readAdminActionBody(req, MAX_CORPO);
  } catch (e) {
    return e instanceof AdminBodyTooLargeError ? erro("Imagem muito grande.", 413) : erro("Pedido inválido.");
  }

  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const action = body.action;

    // --- Upload público (com limite) ---
    if (action === "upload") {
      const b64 = typeof body.webpBase64 === "string" ? body.webpBase64 : "";
      if (!b64) return erro("Imagem ausente.");
      let bytes: Uint8Array;
      try {
        bytes = base64ToBytes(b64);
      } catch {
        return erro("Imagem inválida.");
      }
      if (bytes.length > MAX_BYTES) return erro("Imagem muito grande.", 413);
      const formato = formatoDaFoto(bytes);
      if (bytes.length < 100 || !formato) return erro("Imagem inválida.");

      const ipHash = await clientIpHash(req);
      const vaga = await reservarTentativa(sb, "historia-fotos", ipHash);
      if (!vaga.permitida) return erro(RECUSA_DE_ENVIO[vaga.motivo], vaga.status);

      const id = crypto.randomUUID();
      const path = `pendente/${id}.${formato.extensao}`;
      const up = await sb.storage.from(BUCKET).upload(path, bytes, { contentType: formato.tipo, upsert: false });
      if (up.error) {
        await vaga.devolver();
        return erro("Falha ao salvar a imagem.", 500);
      }

      const { error: fichaErr, status } = await sb.from("historia_fotos").insert({
        id,
        storage_path: path,
        original_name: textoDaFicha(body.originalName, 200),
        descricao: textoDaFicha(body.descricao, 500),
        autor_nome: textoDaFicha(body.autorNome, 120),
        status: "pendente",
        ip_hash: ipHash,
      });
      if (fichaErr) {
        console.error("historia-fotos: falha ao gravar a ficha:", fichaErr.message);
        // O banco pode ter gravado e só a resposta se perdido: aí o envio valeu.
        const { data: ficha, error: conferirErr } = await sb.from("historia_fotos").select("id").eq("id", id).maybeSingle();
        if (ficha) return ok({ success: true });
        await vaga.devolver();
        // A foto só sai com a recusa do banco (4xx com código). Depois de queda de rede ou erro do servidor, a ficha
        // ainda pode entrar: ficha sem foto quebra a moderação, e foto sem ficha não aparece para ninguém.
        const recusada = Boolean(fichaErr.code) && status >= 400 && status < 500;
        const ficou = conferirErr ?? (recusada
          ? (await sb.storage.from(BUCKET).remove([path])).error
          : { message: `sem recusa do banco (HTTP ${status})` });
        if (ficou) console.error(`historia-fotos: ${path} ficou no bucket:`, ficou.message);
        return erro("Não foi possível registrar a foto. Tente novamente em alguns minutos.", 500);
      }
      return ok({ success: true });
    }

    // --- Ações de admin ---
    if (!(await validateAdmin(sb, body.admin_token))) return erro("Unauthorized", 401);

    if (action === "list") {
      const { data, error } = await sb.from("historia_fotos").select("*").order("created_at", { ascending: false }).limit(300);
      if (error) return erro("Erro ao listar.", 500);
      const fotos = await Promise.all(
        (data || []).map(async (r) => {
          const { data: signed } = await sb.storage.from(BUCKET).createSignedUrl(r.storage_path as string, 3600);
          return { ...r, url: signed?.signedUrl ?? null };
        }),
      );
      return ok({ fotos });
    }

    if (action === "set_status") {
      const status = body.status;
      if (status !== "pendente" && status !== "aprovada" && status !== "rejeitada") return erro("Status inválido.");
      await sb.from("historia_fotos").update({ status }).eq("id", body.id);
      return ok({ success: true });
    }

    if (action === "delete") {
      const { data: row } = await sb.from("historia_fotos").select("storage_path").eq("id", body.id).single();
      if (row?.storage_path) await sb.storage.from(BUCKET).remove([row.storage_path as string]);
      await sb.from("historia_fotos").delete().eq("id", body.id);
      return ok({ success: true });
    }

    return erro("Ação desconhecida.");
  } catch (e) {
    console.error("historia-fotos:", e);
    return erro("Erro interno.", 500);
  }
});
