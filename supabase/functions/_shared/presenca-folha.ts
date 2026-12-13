// Leitura da folha de frequência da Câmara (tabela escaneada, assinada à mão) pela Claude.
// Medido em 2026-12-12 com 17 folhas conferidas a olho, 3 leituras cada: com a folha como vem do
// portal (de lado), no máximo 7 de 17 certas; girada e aproximada na tabela, 48 de 51, sem
// nenhum presente marcado como ausente.
import { degrees, PDFDocument } from "npm:pdf-lib@1.17.1";
import { claudeText } from "./claude.ts";

export interface Presenca {
  presentes: string[];
  ausentes: string[];
}

// A Câmara tem 11 vereadores: menos linhas que isto é leitura incompleta, não sessão vazia.
const MIN_LINHAS = 9;
// Faixa da altura da folha em pé (a partir do rodapé) onde fica a tabela.
const TABELA = { inicio: 0.1, fim: 0.72 };

const PROMPT = `Esta é a folha de frequência de uma sessão da Câmara Municipal de Piracanjuba, escaneada e talvez girada. É uma tabela: à esquerda, o número e o nome de cada vereador; à direita, o mesmo número e o espaço onde ele assina à mão.

Para cada linha, na ordem da tabela, descreva em poucas palavras os traços feitos à mão que nascem no espaço daquela linha e depois diga se o vereador assinou.

Como julgar:
- Assinatura pode ser o nome por extenso ou só uma rubrica: laços, riscos, traços horizontais ou inclinados, mesmo ilegíveis ou claros.
- As assinaturas invadem as linhas vizinhas. Primeiro decida de quem é cada traço. Um traço que não faz parte da escrita do nome da linha de cima nem da de baixo é a rubrica da linha em que está centrado.
- A linha só está sem assinatura se, tirando as sobras das vizinhas, o espaço estiver em branco.
- As assinaturas do presidente e do secretário, no rodapé, não contam.

Use os nomes completos como aparecem na folha, sem o cargo.`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["linhas"],
  properties: {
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

/** null quando a leitura falha ou vem incompleta: a sessão fica pendente para a próxima rodada. */
export async function lerPresenca(pdfBase64: string, ler: typeof claudeText = claudeText): Promise<Presenca | null> {
  // PDF que a biblioteca não abre segue como veio.
  const folha = await enquadrarFolha(pdfBase64).catch(() => pdfBase64);
  const resposta = await ler({ fn: "sync-presenca-sessoes", prompt: PROMPT, pdfBase64: folha, schema: SCHEMA, effort: "medium" });
  if (!resposta) return null;
  const { linhas } = JSON.parse(resposta) as { linhas: Array<{ nome: string; assinou: boolean }> };
  if (linhas.length < MIN_LINHAS) return null;
  const nomes = (assinou: boolean) => linhas.filter((linha) => linha.assinou === assinou).map((linha) => linha.nome);
  return { presentes: nomes(true), ausentes: nomes(false) };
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
