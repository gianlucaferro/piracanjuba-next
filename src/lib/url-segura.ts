// Endereço vindo da query ou do banco, conferido antes de virar link, imagem ou redirecionamento.
// Sem imports com "@/": tests/site-seguranca.test.ts importa este arquivo direto no Node.
import { hostDeProducao } from "./analytics.ts";

type Texto = string | null | undefined;

/**
 * Caminho do próprio site, como "/compra-e-venda", ou null. O navegador trata "//host" e "/\host"
 * como outro site e descarta tab e quebra de linha, então os três ficam de fora.
 */
export function caminhoInterno(valor: Texto): string | null {
  return valor && /^\/(?!\/)[^\\\u0000-\u001f\u007f]*$/.test(valor) ? valor : null;
}

function lerUrl(valor: string): URL | null {
  try {
    return new URL(valor);
  } catch {
    return null;
  }
}

/** Destino de link: caminho interno ou endereço http(s) completo. O resto vira null. */
export function linkSeguro(valor: Texto): string | null {
  const texto = valor?.trim() ?? "";
  if (caminhoInterno(texto)) return texto;
  const url = lerUrl(texto);
  return url && /^https?:$/.test(url.protocol) ? url.href : null;
}

/** Imagem publicada pelo portal: arquivo do site ou do Storage público do projeto. O resto vira null. */
export function imagemDoPortal(
  valor: Texto,
  urlSupabase: string | undefined = process.env.NEXT_PUBLIC_SUPABASE_URL,
): string | null {
  const texto = valor?.trim() ?? "";
  if (caminhoInterno(texto)) return texto;
  const url = lerUrl(texto);
  if (!url) return null;
  const doSite = url.protocol === "https:" && hostDeProducao(url.hostname);
  const doStorage = url.origin === lerUrl(urlSupabase ?? "")?.origin
    && url.pathname.startsWith("/storage/v1/object/public/");
  return doSite || doStorage ? url.href : null;
}
