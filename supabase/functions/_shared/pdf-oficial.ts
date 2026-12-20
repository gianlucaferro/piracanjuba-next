// Download de documento oficial para a IA ler. Só sai para os portais da lista, inclusive em
// redirecionamento, e para de ler no teto: a URL pode vir de dado coletado.

const HOSTS = new Set([
  "camarapiracanjuba.centi.com.br",
  "piracanjuba.centi.com.br",
  "api.centi.com.br",
  "piracanjuba.go.gov.br",
  "www.piracanjuba.go.gov.br",
  "acessoainformacao.piracanjuba.go.gov.br",
]);
// Portal recusa (403) quem não se apresenta como navegador.
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
// Amostra de 2026-12-19: de 0,25 MB a 1,1 MB e até 49 páginas.
const MAX_BYTES = 8_000_000;
const MAX_PAGINAS = 60;
const MAX_REDIRECIONAMENTOS = 3;

/** O Centi publica URLs com entidades HTML (&#xC7;). Entidade inválida lança erro e a URL é recusada. */
function decodificar(url: string): string {
  return url
    .replace(/&#x([0-9a-f]+);/gi, (_, valor) => String.fromCodePoint(parseInt(valor, 16)))
    .replace(/&#(\d+);/g, (_, valor) => String.fromCodePoint(parseInt(valor, 10)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

export function urlOficial(endereco: string): URL | null {
  try {
    const url = new URL(decodificar(endereco));
    const simples = url.protocol === "https:" && !url.port && !url.username && !url.password;
    return simples && HOSTS.has(url.hostname) ? url : null;
  } catch {
    return null;
  }
}

/** Páginas aparentes do PDF. Arquivo com a estrutura comprimida não deixa contar: estima pelo tamanho. */
export function contarPaginas(bytes: Uint8Array): number {
  const achadas = new TextDecoder("latin1").decode(bytes).match(/\/Type\s*\/Page(?![a-zA-Z])/g)?.length ?? 0;
  return achadas || Math.max(1, Math.ceil(bytes.length / 50_000));
}

async function lerAte(corpo: ReadableStream<Uint8Array>, maxBytes: number): Promise<Uint8Array | null> {
  const partes: Uint8Array[] = [];
  let total = 0;
  const leitor = corpo.getReader();
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await leitor.cancel();
      return null;
    }
    partes.push(value);
  }
  const bytes = new Uint8Array(total);
  let posicao = 0;
  for (const parte of partes) {
    bytes.set(parte, posicao);
    posicao += parte.byteLength;
  }
  return bytes;
}

function base64(bytes: Uint8Array): string {
  let binario = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binario);
}

export interface PdfOficial {
  base64: string;
  paginas: number;
}

async function abrir(endereco: string, fetchImpl: typeof fetch, signal: AbortSignal): Promise<Response | null> {
  let url = urlOficial(endereco);
  for (let salto = 0; url && salto <= MAX_REDIRECIONAMENTOS; salto++) {
    const resposta = await fetchImpl(url, {
      headers: { "User-Agent": UA, Referer: `${url.origin}/` },
      redirect: "manual",
      signal,
    });
    if (resposta.ok) return resposta;
    await resposta.body?.cancel();
    const destino = resposta.status >= 300 && resposta.status < 400 ? resposta.headers.get("location") : null;
    url = destino ? urlOficial(new URL(destino, url).href) : null;
  }
  return null;
}

/** PDF pronto para a IA, ou null: aí o resumo sai só dos dados do registro. */
export async function baixarPdfOficial(
  endereco: string,
  { fetchImpl = fetch, maxBytes = MAX_BYTES }: { fetchImpl?: typeof fetch; maxBytes?: number } = {},
): Promise<PdfOficial | null> {
  try {
    const resposta = await abrir(endereco, fetchImpl, AbortSignal.timeout(20_000));
    const bytes = resposta?.body ? await lerAte(resposta.body, maxBytes) : null;
    if (!bytes || bytes.length < 100 || new TextDecoder("latin1").decode(bytes.subarray(0, 5)) !== "%PDF-") return null;
    const paginas = contarPaginas(bytes);
    return paginas > MAX_PAGINAS ? null : { base64: base64(bytes), paginas };
  } catch {
    return null;
  }
}
