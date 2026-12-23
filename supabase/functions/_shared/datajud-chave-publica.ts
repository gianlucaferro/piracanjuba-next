// Chave pública do DataJud. O CNJ troca a chave quando quer e mantém a vigente nesta
// página: "a chave poderá ser alterada pelo CNJ a qualquer momento".
// Mesma solução do Consulta Base (supabase/functions/datajud-query/public-key.ts).
const PAGINA_CHAVE = "https://datajud-wiki.cnj.jus.br/api-publica/acesso/";

/** A última chave lida da página que o CNJ aceitou. Vale enquanto a função estiver na memória. */
let aceita: string | undefined;

async function chaveVigente(): Promise<string | null> {
  try {
    const pagina = await fetch(PAGINA_CHAVE, { signal: AbortSignal.timeout(8_000) });
    if (!pagina.ok) return null;
    return /APIKey\s+([A-Za-z0-9+/]{40,}={0,2})/.exec((await pagina.text()).replace(/<[^>]*>/g, " "))?.[1] ?? null;
  } catch {
    return null;
  }
}

/** Faz a busca no DataJud. Recusada a chave (401), lê a vigente e tenta mais uma vez. */
export async function comChavePublica(configurada: string | undefined, buscar: (chave: string) => Promise<Response>): Promise<Response> {
  const chave = aceita ?? configurada;
  const resposta = chave ? await buscar(chave) : new Response(null, { status: 401 });
  if (resposta.status !== 401) return resposta;

  const nova = await chaveVigente();
  if (!nova || nova === chave) return resposta;
  await resposta.body?.cancel();
  const repetida = await buscar(nova);
  if (repetida.status !== 401) aceita = nova;
  return repetida;
}
