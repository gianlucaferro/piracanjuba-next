// Leitura da folha de frequência da Câmara (tabela escaneada, assinada à mão) pela Claude.
// Medido em 2026-12-12 com 17 folhas conferidas a olho, 3 leituras cada: com a folha como vem do
// portal (de lado), no máximo 7 de 17 certas; girada e aproximada na tabela, 48 de 51.
// Medido de novo em 2026-12-13 com 46 folhas conferidas a olho (49 faltas): o prompt anterior
// acertou 37; com anotações de ausência tratadas como falta, 40. O erro que sobrava era a rubrica
// do Marco Antônio (linha 07), cujos traços inclinados sobem pela linha 06 e descem pela 08: lida
// com folga, dava presença aos vizinhos; lida com rigor, dava falta a ele. Esforço alto, a coluna
// de assinaturas ampliada e o Opus 5.5 não resolveram (36 a 39). Mostrar antes duas folhas já
// conferidas, uma com os vizinhos ausentes e outra com eles presentes, acertou as 44 folhas fora
// dos exemplos, em duas rodadas, sem nenhum erro.
import { encodeBase64 } from "https://deno.land/std@0.224.0/encoding/base64.ts";
import { degrees, PDFDocument } from "npm:pdf-lib@1.17.1";
import { claudeText } from "./claude.ts";

export interface Presenca {
  presentes: string[];
  ausentes: string[];
  /** Título e data escritos no alto da folha, para conferir se o PDF é da sessão listada. */
  titulo: string;
  data: string;
}

// A Câmara tem 11 vereadores: menos linhas que isto é leitura incompleta, não sessão vazia.
const MIN_LINHAS = 9;
// Faixa da altura da folha em pé (a partir do rodapé) onde fica a tabela.
const TABELA = { inicio: 0.1, fim: 0.72 };

const PROMPT = `Esta é a folha de frequência de uma sessão da Câmara Municipal de Piracanjuba, escaneada e talvez girada. É uma tabela: à esquerda, o número e o nome de cada vereador; à direita, o mesmo número e o espaço onde ele assina à mão.

Primeiro copie o título e a data escritos no alto da tabela. Depois, para cada linha, na ordem da tabela, descreva em poucas palavras os traços feitos à mão que nascem no espaço daquela linha e depois diga se o vereador assinou.

Como julgar:
- Assinatura pode ser o nome por extenso ou só uma rubrica: laços, riscos, traços horizontais ou inclinados, mesmo ilegíveis ou claros.
- As assinaturas invadem as linhas vizinhas. Primeiro decida de quem é cada traço. Um traço que não faz parte da escrita do nome da linha de cima nem da de baixo é a rubrica da linha em que está centrado.
- A linha só está sem assinatura se, tirando as sobras das vizinhas, o espaço estiver em branco.
- Não são assinatura: uma única linha reta feita para preencher o espaço, "x" repetidos, risco que cancela a linha e anotações como "Ausente", "Ausência justificada", "Justificado" ou "Justificativa em análise". Nesses casos o vereador não assinou.
- As assinaturas do presidente e do secretário, no rodapé, não contam.

Use os nomes completos como aparecem na folha, sem o cargo.`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["titulo_na_folha", "data_na_folha", "linhas"],
  properties: {
    titulo_na_folha: { type: "string" },
    data_na_folha: { type: "string", description: "Data escrita no alto da tabela, no formato AAAA-MM-DD." },
    linhas: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        // Descrever os traços antes de decidir faz parte do acerto: não inverter a ordem.
        required: ["numero", "nome", "tracos", "assinou"],
        properties: {
          numero: { type: "integer" },
          nome: { type: "string" },
          tracos: { type: "string" },
          assinou: { type: "boolean" },
        },
      },
    },
  },
};

/** Põe a folha em pé e aproxima da tabela, sem recomprimir a imagem. */
export async function enquadrarFolha(pdfBase64: string): Promise<string> {
  const pdf = await PDFDocument.load(pdfBase64);
  for (const pagina of pdf.getPages()) {
    const { x, y, width, height } = pagina.getMediaBox();
    const altura = TABELA.fim - TABELA.inicio;
    if (height > width && pagina.getRotation().angle % 180 === 0) {
      // Folha paisagem escaneada de lado: girada, o rodapé fica à direita.
      pagina.setRotation(degrees(90));
      pagina.setCropBox(x + width * (1 - TABELA.fim), y, width * altura, height);
    } else if (width > height) {
      pagina.setCropBox(x, y + height * TABELA.inicio, width, height * altura);
    }
  }
  return await pdf.saveAsBase64();
}

// Folhas já conferidas a olho, mostradas à Claude antes da folha a ler. Os PDFs vêm do portal da
// Câmara, como as folhas a ler: o repositório é público e não guarda imagem de assinatura. A soma
// SHA-256 recusa arquivo trocado no portal, que viraria exemplo com a resposta errada.
const EXEMPLOS = [
  {
    // 4ª ordinária de 2026-06-22: Edimar (06) e Sirley (08) ausentes, cruzados pela rubrica do Marco (07).
    url: "https://camarapiracanjuba.centi.com.br/download/RvsG$Z58teX/LISTA_DE_PRESENCA__CONVERTIDO_31.PDF",
    sha256: "8c5b2f6bc65a800acaeb25e34bb81d9730875dcda20bdf51af9db61e494ee80a",
    titulo_na_folha: "4ª Sessão do Período Ordinário do mês de Junho/2026",
    data_na_folha: "2026-06-22",
    linhas: [
      { numero: 1, nome: "Fernando Abraão Magalhães Silva", tracos: "em branco", assinou: false },
      { numero: 2, nome: "Douglas Miranda Silva", tracos: "em branco", assinou: false },
      { numero: 3, nome: "Reginaldo Moreira da Silva", tracos: "rubrica alongada e fina, com traços horizontais ao longo da linha", assinou: true },
      { numero: 4, nome: "Aparecida Divani Rocha Cordeiro", tracos: "em branco; só a ponta da assinatura da linha 05 encosta nela", assinou: false },
      { numero: 5, nome: "Adriana Dias Pinheiro", tracos: "nome escrito por extenso", assinou: true },
      { numero: 6, nome: "Edimar Lopes Machado", tracos: "sem escrita própria; só a ponta dos traços inclinados da rubrica da linha 07 sobe por ela", assinou: false },
      { numero: 7, nome: "Marco Antonio Antunes da Cruz", tracos: "rubrica com dois laços altos e traços inclinados, apoiada nesta linha; os traços sobem pela linha 06 e descem pela 08", assinou: true },
      { numero: 8, nome: "Sirley de Fatima Menezes Wehbe", tracos: "sem escrita própria; só os traços que descem da rubrica da linha 07 passam por ela", assinou: false },
      { numero: 9, nome: "Welton Eterno da Silva", tracos: "nome escrito por extenso", assinou: true },
      { numero: 10, nome: "Wennder Trindade e Silva", tracos: "nome escrito por extenso", assinou: true },
      { numero: 11, nome: "Yuri Santiago Alves", tracos: "em branco", assinou: false },
    ],
  },
  {
    // 2ª extraordinária de 2025-12-15: todos presentes; a rubrica do Marco cruza as do Edimar e da Sirley.
    url: "https://camarapiracanjuba.centi.com.br/download/Qt2G$Z58teX/LISTA_DE_PRESENCA_EXTRA__CONVERTIDO_2.PDF",
    sha256: "83a2086aa05ff3a896b0fc3bef1fc7e18d7e2e5ef1d3ef5e344cb64293a27f34",
    titulo_na_folha: "2ª Sessão do Período Extraordinário do mês de Dezembro/2025",
    data_na_folha: "2025-12-15",
    linhas: [
      { numero: 1, nome: "Fernando Abraão Magalhães Silva", tracos: "rubrica com um traço longo e inclinado e um laço, apoiada nesta linha; o traço começa abaixo, à esquerda da linha 02", assinou: true },
      { numero: 2, nome: "Douglas Miranda Silva", tracos: "rubrica curta, 'Dmsilva'", assinou: true },
      { numero: 3, nome: "Reginaldo Moreira da Silva", tracos: "rubrica alongada, com traços horizontais ao longo da linha", assinou: true },
      { numero: 4, nome: "Aparecida Divani Rocha Cordeiro", tracos: "'Cordeiro' escrito", assinou: true },
      { numero: 5, nome: "Adriana Dias Pinheiro", tracos: "nome escrito por extenso", assinou: true },
      { numero: 6, nome: "Edimar Lopes Machado", tracos: "nome escrito por extenso; os traços inclinados da rubrica da linha 07 passam por cima dele", assinou: true },
      { numero: 7, nome: "Marco Antonio Antunes da Cruz", tracos: "rubrica com dois traços longos e inclinados em laço, centrada nesta linha, que atravessa as linhas 06 e 08", assinou: true },
      { numero: 8, nome: "Sirley de Fatima Menezes Wehbe", tracos: "nome escrito por extenso; os traços da rubrica da linha 07 cruzam o começo dele", assinou: true },
      { numero: 9, nome: "Welton Eterno da Silva", tracos: "nome escrito por extenso", assinou: true },
      { numero: 10, nome: "Wennder Trindade e Silva", tracos: "nome escrito por extenso", assinou: true },
      { numero: 11, nome: "Yuri Santiago Alves", tracos: "nome escrito, com um laço que desce abaixo da tabela", assinou: true },
    ],
  },
];

export type Exemplo = { pdfBase64: string; resposta: string };

const UA_PORTAL =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

async function hexSha256(conteudo: ArrayBuffer): Promise<string> {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", conteudo));
  return [...hash].map((b) => b.toString(16).padStart(2, "0")).join("");
}

let exemplosCarregados: Promise<Exemplo[]> | null = null;

/**
 * Baixa e enquadra as folhas de exemplo, uma vez por execução. Sem elas a leitura não acontece
 * (erro explícito, sessão pendente): sem os exemplos a leitura volta a errar a rubrica do Marco.
 */
export function carregarExemplos(fetcher: typeof fetch = fetch): Promise<Exemplo[]> {
  exemplosCarregados ??= Promise.all(EXEMPLOS.map(async ({ url, sha256, ...resposta }) => {
    // O portal oscila: uma folha de 0,8 MB levou de 2 a mais de 25 s em 2026-12-13.
    const resp = await fetcher(url, { headers: { "User-Agent": UA_PORTAL }, signal: AbortSignal.timeout(60_000) });
    if (!resp.ok) throw new Error(`folha de exemplo indisponível: HTTP ${resp.status}`);
    const conteudo = await resp.arrayBuffer();
    if ((await hexSha256(conteudo)) !== sha256) throw new Error("folha de exemplo mudou no portal");
    return { pdfBase64: await enquadrarFolha(encodeBase64(conteudo)), resposta: JSON.stringify(resposta) };
  })).catch((erro) => {
    exemplosCarregados = null;
    throw erro;
  });
  return exemplosCarregados;
}

/** null quando a leitura falha ou vem incompleta: a sessão fica pendente para a próxima rodada. */
export async function lerPresenca(
  pdfBase64: string,
  { ler = claudeText, fn = "sync-presenca-sessoes", exemplos = carregarExemplos }: {
    ler?: typeof claudeText;
    fn?: string;
    exemplos?: () => Promise<Exemplo[]>;
  } = {},
): Promise<Presenca | null> {
  // Exemplo indisponível lança erro: quem chamou registra o motivo e não grava nada.
  const conferidos = await exemplos();
  // PDF que a biblioteca não abre segue como veio.
  const folha = await enquadrarFolha(pdfBase64).catch(() => pdfBase64);
  const resposta = await ler({ fn, prompt: PROMPT, pdfBase64: folha, schema: SCHEMA, effort: "medium", exemplos: conferidos, rotina: true });
  if (!resposta) return null;
  const { linhas, titulo_na_folha, data_na_folha } = JSON.parse(resposta) as {
    linhas: Array<{ nome: string; assinou: boolean }>;
    titulo_na_folha: string;
    data_na_folha: string;
  };
  if (linhas.length < MIN_LINHAS) return null;
  const nomes = (assinou: boolean) => linhas.filter((linha) => linha.assinou === assinou).map((linha) => linha.nome);
  return { presentes: nomes(true), ausentes: nomes(false), titulo: titulo_na_folha, data: data_na_folha };
}

// Número, tipo e mês da sessão, no título do portal ("LISTA PRESENÇA 3ª SESSÃO ORDINÁRIA, REFERENTE
// AO MÊS DE SETEMBRO") ou no da folha ("3ª Sessão do Período Ordinário do mês de Setembro/2026").
function identificacao(titulo: string) {
  const texto = semAcento(titulo);
  return {
    numero: texto.match(/(\d+)\s*[ªºAO°]?\s*SESS/)?.[1] ?? null,
    // "ORDIN" casa com ORDINÁRIA (portal) e ORDINÁRIO (folha); título sem tipo fica sem tipo.
    tipo: /EXTRAORDIN/.test(texto) ? "extraordinaria" : /ORDIN/.test(texto) ? "ordinaria" : null,
    mes: texto.match(/MES DE\s+([A-Z]+)/)?.[1] ?? null,
  };
}

/** Data AAAA-MM-DD que existe no calendário, em milissegundos UTC; null para o resto. */
function dataValida(data: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return null;
  const ms = Date.parse(`${data}T00:00:00Z`);
  return Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== data ? null : ms;
}

// Folha e portal às vezes diferem em poucos dias: a 3ª ordinária de setembro de 2026 tem 21/09 na
// folha e 22/09 no portal. A data do portal continua sendo a da sessão gravada.
const TOLERANCIA_DIAS = 7;

export interface Conferencia {
  /** A folha é de outra sessão: nada é gravado e a sessão continua pendente. */
  erro?: string;
  /** A folha é da sessão, com data um pouco diferente da do portal. */
  aviso?: string;
}

/**
 * Confere se a folha lida é da sessão listada no portal. Em 2026-12-13 o PDF da 2ª ordinária de
 * 2026-06-08 era a folha da 2ª extraordinária de 2026-06-10, e a presença de uma sessão estava
 * gravada como se fosse da outra.
 */
export function conferirFolha(lida: Pick<Presenca, "titulo" | "data">, titulo: string, data: string): Conferencia {
  const folha = identificacao(lida.titulo);
  const listada = identificacao(titulo);
  // Número, tipo e mês precisam estar legíveis dos dois lados: nas 184 leituras de 2026-12-13 e
  // nos títulos do portal gravados até então, os três sempre aparecem.
  const confere = (["numero", "tipo", "mes"] as const).every((campo) => folha[campo] && folha[campo] === listada[campo]);
  if (!confere) return { erro: `folha de "${lida.titulo}" não confere com "${titulo}"` };
  const naFolha = dataValida(lida.data);
  const noPortal = dataValida(data);
  const dias = naFolha === null || noPortal === null ? Infinity : Math.abs(naFolha - noPortal) / 86_400_000;
  if (dias > TOLERANCIA_DIAS) return { erro: `folha datada de ${lida.data || "data ilegível"}, sessão listada em ${data}` };
  return dias ? { aviso: `folha datada de ${lida.data}, sessão listada em ${data}` } : {};
}

export interface PresencaVereador {
  id: string;
  nome: string;
  presente: boolean;
}

/**
 * Uma linha por vereador do cadastro, ou o motivo para não gravar. Até 2026-12-13 a leitura com
 * nome fora do cadastro entrava sem vereador_id (havia três nomes inventados, como "Rordeno"), e
 * a sessão com um vereador a menos passava como lida.
 */
export function presencaPorVereador(
  lida: Pick<Presenca, "presentes" | "ausentes">,
  cadastro: VereadorCadastro[],
): { linhas: PresencaVereador[] } | { erro: string } {
  const linhas = new Map<string, PresencaVereador>();
  const lidos = [...lida.presentes.map((nome) => ({ nome, presente: true })), ...lida.ausentes.map((nome) => ({ nome, presente: false }))];
  for (const { nome, presente } of lidos) {
    const vereador = casarVereador(nome, cadastro);
    if (!vereador.id) return { erro: `nome fora do cadastro: ${nome}` };
    if (linhas.has(vereador.id)) return { erro: `vereador lido duas vezes: ${vereador.nome}` };
    linhas.set(vereador.id, { id: vereador.id, nome: vereador.nome, presente });
  }
  const faltando = cadastro.filter((v) => !linhas.has(v.id));
  if (faltando.length) return { erro: `folha sem a linha de ${faltando.map((v) => v.nome).join(", ")}` };
  return { linhas: [...linhas.values()] };
}

export interface VereadorCadastro {
  id: string;
  nome: string;
}

const semAcento = (texto: string) => texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();

// Casa o nome lido na folha com o cadastro: bastam 2 palavras do nome cadastrado (com mais de 2
// letras), comparadas sem acento. Até 2026-12-13 a comparação levava o acento em conta, e
// "Marco Antonio Antunes da Cruz" não casava com "Marco Antônio": a linha ficava sem vereador_id
// e sumia da página do vereador, que conta por id.
export function casarVereador(lido: string, cadastro: VereadorCadastro[]): { id: string | null; nome: string } {
  const texto = semAcento(lido);
  const vereador = cadastro.find((v) => {
    const palavras = semAcento(v.nome || "").split(/\s+/).filter((p) => p.length > 2);
    return palavras.filter((p) => texto.includes(p)).length >= 2;
  });
  return vereador ? { id: vereador.id, nome: vereador.nome } : { id: null, nome: lido };
}

export interface SessaoListada {
  titulo: string;
  data: string | null;
  documento_url: string | null;
}

export interface SessaoGravada {
  sessao_titulo: string;
  sessao_data: string | null;
}

// Uma sessão é o título e a data juntos. O título da Câmara não traz o ano ("1ª SESSÃO
// EXTRAORDINÁRIA, REFERENTE AO MÊS DE NOVEMBRO" serve para 2025 e para 2026), e até 2026-12-13
// a rotina olhava só o título: a extraordinária de 2026-11-30 nunca entrou, porque a de
// 2025-11-24 tem o mesmo título. Sessão sem data fica de fora, porque não dá para separá-la.
export const chaveSessao = (titulo: string, data: string) => `${data}|${titulo}`;

export function sessoesPendentes<T extends SessaoListada>(sessoes: T[], gravadas: SessaoGravada[]): T[] {
  const lidas = new Set(
    gravadas.filter((g) => g.sessao_data).map((g) => chaveSessao(g.sessao_titulo, g.sessao_data!)),
  );
  return sessoes.filter((s) => s.documento_url && s.data && !lidas.has(chaveSessao(s.titulo, s.data)));
}
