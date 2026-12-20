/**
 * Caminho do próprio site, como "/compra-e-venda", ou null. O navegador trata "//host" e "/\host"
 * como outro site e descarta tab e quebra de linha, então os três ficam de fora.
 */
export function caminhoInterno(valor: string | null): string | null {
  return valor && /^\/(?!\/)[^\\\u0000-\u001f\u007f]*$/.test(valor) ? valor : null;
}
