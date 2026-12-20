// Download de documento oficial para a IA ler. Só sai para os portais da lista, inclusive em
// redirecionamento, e para de ler no teto: a URL pode vir de dado coletado.
import { ParseSpeeds, PDFDocument } from "npm:pdf-lib@1.17.1";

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
// Medido em 2026-12-19: nenhum dos 95 PDFs da Câmara passa de 8 MB, mas 20 de 58 contratos da Prefeitura,
// digitalizados, vão de 8,2 a 14,3 MB, e summarize-contrato pede 15 MB. O maior deles gasta até 0,46 s de CPU
// no Mac para abrir, contar e montar os pedidos (a função do Supabase tem cerca de 2 s).
const MAX_BYTES = 8_000_000;
// Nessas amostras, o maior documento tem 42 páginas; o maior contrato da Prefeitura, 26.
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

/**
 * Páginas pela árvore do PDF, ou null quando não dá para saber (não abre, cifrado ou sem página).
 * Procurar "/Type /Page" no arquivo cru não serve: com a estrutura comprimida, um documento de 133
 * páginas contava 20, e a reserva de gasto saía menor que o custo.
 */
export async function contarPaginas(bytes: Uint8Array): Promise<number | null> {
  try {
    const pdf = await PDFDocument.load(bytes, { updateMetadata: false, parseSpeed: ParseSpeeds.Fastest });
    // A biblioteca pula a página sem /Type, que o leitor da IA pode aceitar: vale o maior número.
    return Math.max(pdf.getPageCount(), pdf.catalog.Pages().Count().asNumber()) || null;
  } catch {
    return null;
  }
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
  bytes: Uint8Array;
}

interface OpcoesDownload {
  fetchImpl?: typeof fetch;
  maxBytes?: number;
  timeoutMs?: number;
  /** Recebe o motivo da recusa, para a coleta registrar no sync_log. Não é texto para o visitante. */
  aoRecusar?: (motivo: string) => void;
}

/** As recusas abaixo saem por erro, com o motivo, e viram null em baixarPdfOficial. */
async function abrir(endereco: string, fetchImpl: typeof fetch, signal: AbortSignal): Promise<Response> {
  let url = urlOficial(endereco);
  for (let salto = 0; salto <= MAX_REDIRECIONAMENTOS; salto++) {
    if (!url) throw new Error("endereço fora dos portais oficiais");
    const resposta = await fetchImpl(url, {
      headers: { "User-Agent": UA, Referer: `${url.origin}/` },
      redirect: "manual",
      signal,
    });
    if (resposta.ok) return resposta;
    await resposta.body?.cancel();
    const destino = resposta.status >= 300 && resposta.status < 400 ? resposta.headers.get("location") : null;
    if (!destino) throw new Error(`PDF HTTP ${resposta.status}`);
    url = urlOficial(new URL(destino, url).href);
  }
  throw new Error("redirecionamentos demais");
}

/** PDF pronto para a IA, ou null: aí o resumo sai só dos dados do registro. */
export async function baixarPdfOficial(
  endereco: string,
  { fetchImpl = fetch, maxBytes = MAX_BYTES, timeoutMs = 20_000, aoRecusar }: OpcoesDownload = {},
): Promise<PdfOficial | null> {
  try {
    const resposta = await abrir(endereco, fetchImpl, AbortSignal.timeout(timeoutMs));
    const bytes = resposta.body ? await lerAte(resposta.body, maxBytes) : new Uint8Array();
    if (!bytes) throw new Error("PDF maior que o limite");
    if (bytes.length < 100 || new TextDecoder("latin1").decode(bytes.subarray(0, 5)) !== "%PDF-") throw new Error("documento não é PDF");
    const paginas = await contarPaginas(bytes);
    if (!paginas) throw new Error("PDF ilegível, cifrado ou sem página");
    if (paginas > MAX_PAGINAS) throw new Error(`PDF com ${paginas} páginas, acima do limite`);
    return { base64: base64(bytes), paginas, bytes };
  } catch (erro) {
    aoRecusar?.((erro as Error).message);
    return null;
  }
}
