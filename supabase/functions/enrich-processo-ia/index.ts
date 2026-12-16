// Enriquece processos judiciais com:
// 1. Busca detalhes do Escavador (status_predito, movimentacoes top 30)
// 2. Detecta sentenca via classificacao_predita das movimentacoes
// 3. Gera resumo de IA via Gemini 2.5 Flash explicando o processo
// 4. Salva tudo no banco (resumo_ia + situacao + sentenca_resumo)
//
// Pode ser invocado com:
//   POST /enrich-processo-ia
//   body: { processo_id?: UUID, limit?: 20, force?: true }
//
// Sem body: processa ate 20 processos visiveis sem resumo_ia.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { checkCentiAuth } from "../_shared/centi-auth.ts";
import { detectarSentenca, ocultarParticulares, type ProcessoEscavador, resumirAndamento, situacao, statusPredito } from "../_shared/escavador-processo.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, x-cron-secret, x-centi-ingest-secret",
};

const ESCAVADOR_BASE = "https://api.escavador.com/api/v2";
// gemini-2.5-flash-lite: free tier 1000 req/dia (vs 20/dia do gemini-2.5-flash).
// Pra resumos curtos baseados em contexto rico do Escavador, lite tem qualidade ótima.
const GEMINI_MODEL = "gemini-2.5-flash-lite";
const GEMINI_BASE = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

type Movimentacao = {
  id: number;
  data: string;
  tipo: string;
  conteudo: string;
  classificacao_predita?: {
    nome?: string;
    descricao?: string;
    hierarquia?: string;
  };
};

async function fetchMovimentacoes(token: string, numeroCnj: string): Promise<Movimentacao[]> {
  const url = `${ESCAVADOR_BASE}/processos/numero_cnj/${encodeURIComponent(numeroCnj)}/movimentacoes?limit=50`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  // 404 é processo sem andamentos na base.
  if (resp.status === 404) return [];
  // Falha não pode virar lista vazia: o processo apareceria sem sentença e com resumo sem andamentos.
  if (!resp.ok) throw new Error(`Escavador HTTP ${resp.status} nas movimentações`);
  const data = await resp.json();
  return (data.items ?? []) as Movimentacao[];
}

type ProcessoComContexto = {
  numero_processo: string;
  classe: string | null;
  assunto: string | null;
  tipo_categoria: string | null;
  polo: string | null;
  tribunal: string | null;
  comarca: string | null;
  data_distribuicao: string | null;
  data_ultima_movimentacao: string | null;
  raw_payload: Record<string, unknown> | null;
};

function buildPrompt(p: ProcessoComContexto, movimentacoes: Movimentacao[], nomePessoa: string, situacaoAtual: string | null, compact = false): string {
  const raw = p.raw_payload ?? {};
  const semParticulares = (texto: string) => ocultarParticulares(texto, raw as unknown as ProcessoEscavador, nomePessoa);
  // Truncar conteúdo de cada movimentação pra evitar prompt gigante.
  // Modo compact (fallback) reduz drasticamente o tamanho.
  const nMovs = compact ? 5 : 10;
  // As três mais recentes vão com mais texto, para a conclusão da decisão caber.
  const limite = (i: number) => (compact ? 300 : i < 3 ? 4500 : 500);
  const movResumo = movimentacoes.slice(0, nMovs).map((m, i) => {
    const conteudoTrunc = resumirAndamento(semParticulares(m.conteudo ?? ""), limite(i));
    return `- ${m.data}: ${m.classificacao_predita?.nome ?? m.tipo} — ${conteudoTrunc}`;
  }).join("\n");

  const fonte = (raw.fontes as Array<Record<string, unknown>>)?.[0] ?? {};
  const capa = (fonte.capa as Record<string, unknown>) ?? {};

  const assuntoPrincipal = ((capa.assunto_principal_normalizado as Record<string, unknown>)?.path_completo as string) ?? p.assunto ?? "";
  const valorCausa = ((capa.valor_causa as Record<string, unknown>)?.valor_formatado as string) ?? "";

  const tituloAtivo = (raw.titulo_polo_ativo as string) ?? "";
  const tituloPassivo = (raw.titulo_polo_passivo as string) ?? "";

  return `Você é um analista jurídico explicando processos públicos a cidadãos.

CONTEXTO DO PROCESSO:
- Número CNJ: ${p.numero_processo}
- Pessoa pública: ${nomePessoa} (polo: ${p.polo})
- Classe: ${p.classe ?? "—"}
- Área: ${(capa.area as string) ?? p.tipo_categoria ?? "—"}
- Assunto principal: ${assuntoPrincipal}
- Polo Ativo: ${semParticulares(tituloAtivo)}
- Polo Passivo: ${semParticulares(tituloPassivo)}
- Valor da causa: ${valorCausa}
- Tribunal: ${p.tribunal} (${p.comarca})
- Distribuído em: ${p.data_distribuicao ?? "—"}
- Última movimentação: ${p.data_ultima_movimentacao ?? "—"}
- Situação: ${situacaoAtual ?? "não confirmada"}

ÚLTIMAS MOVIMENTAÇÕES (mais recentes primeiro):
${movResumo || "(sem movimentações disponíveis)"}

TAREFA: escreva um resumo CURTO em 2-3 frases (máx 70 palavras), em português brasileiro acessível, explicando:
1. O que é esse processo (natureza/objeto em linguagem simples)
2. A fase atual, de acordo com a Situação informada acima
3. O que foi decidido por último, se houver decisão nas movimentações

REGRAS:
- NÃO especule. Use apenas dados acima.
- NÃO use jargão jurídico desnecessário.
- NÃO faça juízo de valor sobre culpa/inocência.
- NÃO cite nomes de pessoas físicas além da pessoa pública: escreva "um ex-funcionário", "um consumidor", "o credor". Empresas, bancos e órgãos públicos podem ser citados.
- Se a pessoa pública responde por ato do cargo (mandado de segurança contra o Município ou a prefeita, por exemplo), diga isso.
- Se o processo não é criminal, escreva "responde à ação" ou "é parte na ação". NÃO use "acusado", "investigado" nem "culpado".
- Se o polo for "autor", a pessoa pública está do lado que entrou com o pedido: NÃO escreva que ela responde ao processo.
- Só afirme que houve sentença, condenação, absolvição ou acordo se isso estiver escrito nas movimentações.
- Se a Situação for "encerrado", NÃO diga que o processo está em andamento. Se for "ativo", NÃO diga que foi encerrado. Se for "não confirmada", conte só qual foi o último andamento, sem dizer que está ativo nem encerrado.
- NÃO conclua o que o processo "significa" ou "indica" para a pessoa pública. Só relate fatos.
- Em decisão judicial, distinga o que uma parte pediu ou alegou do que o juiz decidiu. O trecho depois de "[...]" costuma trazer a conclusão.
- Nomes em iniciais ou abreviados (como "Gslg" ou "Mel") são pessoas: NÃO os cite nem os chame de empresa.
- NÃO escreva "situação atual" nem "não confirmada": a página já mostra a situação ao lado do texto.
- Em registro de candidatura e prestação de contas, o Ministério Público só fiscaliza: NÃO diga que ele iniciou o processo.
- Em carta precatória, diga que é um pedido de outro juízo: o fim da carta não encerra o processo de origem.
- NÃO cite doença, tratamento, procedimento médico nem outro dado de saúde.
- Tom neutro: NÃO tranquilize nem aconselhe (nada de "não precisa se preocupar" ou "deve acompanhar").
- NÃO escreva "[pessoa física]": diga "uma pessoa física", "o credor", "a parte autora".
- NÃO use travessão.
- Use voz ativa, frases curtas.
- Termine sem reticências, sem "etc".`;
}

async function gerarResumoGemini(apiKey: string, prompt: string): Promise<string | null> {
  try {
    const resp = await fetch(`${GEMINI_BASE}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          // Gemini 2.5 Flash usa "thinking tokens" que consomem maxOutputTokens.
          // Desativamos thinking pra tarefa simples de resumo + reservamos margem.
          maxOutputTokens: 1024,
          topP: 0.9,
          thinkingConfig: { thinkingBudget: 0 },
        },
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
          { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_ONLY_HIGH" },
          { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_ONLY_HIGH" },
        ],
      }),
    });
    if (!resp.ok) {
      const txt = await resp.text();
      console.error("Gemini error:", resp.status, txt.slice(0, 200));
      return null;
    }
    const data = await resp.json();
    const cand = data.candidates?.[0];
    const finish = cand?.finishReason;
    const text = cand?.content?.parts?.[0]?.text;
    if (!text && finish) {
      console.warn("Gemini retornou sem texto. finishReason:", finish);
    }
    return text ? String(text).trim() : null;
  } catch (e) {
    console.error("Gemini fetch error:", e);
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (!checkCentiAuth(req)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const ESCAVADOR_TOKEN = Deno.env.get("ESCAVADOR_TOKEN");
  const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");

  if (!ESCAVADOR_TOKEN || !GEMINI_API_KEY) {
    return new Response(JSON.stringify({ error: "ESCAVADOR_TOKEN ou GEMINI_API_KEY ausentes" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let body: Record<string, unknown> = {};
  try { body = req.method === "POST" ? await req.json() : {}; } catch {}

  const processoId = body.processo_id as string | undefined;
  const limit = Math.min(Number(body.limit ?? 20), 50);
  const force = Boolean(body.force);

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const startedAt = Date.now();

  // Selecionar processos a enriquecer
  let query = supabase
    .from("processo_judicial")
    .select("id, numero_processo, classe, assunto, tipo_categoria, polo, tribunal, comarca, data_distribuicao, data_ultima_movimentacao, raw_payload, pessoa_publica_id, resumo_ia")
    .eq("visivel_publico", true)
    .order("data_distribuicao", { ascending: false, nullsFirst: false });

  if (processoId) {
    query = query.eq("id", processoId);
  } else {
    if (!force) query = query.is("resumo_ia", null);
    query = query.limit(limit);
  }

  const { data: processos, error } = await query;
  if (error || !processos) {
    return new Response(JSON.stringify({ error: error?.message ?? "erro query" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Buscar dados das pessoas pra usar nos prompts
  const pessoaIds = [...new Set(processos.map((p) => p.pessoa_publica_id))];
  const { data: pessoas } = await supabase
    .from("pessoa_publica")
    .select("id, nome, nome_publico")
    .in("id", pessoaIds);
  const pessoaMap = new Map<string, string>();
  for (const p of pessoas ?? []) {
    pessoaMap.set(p.id, p.nome_publico ?? p.nome);
  }

  let enriquecidos = 0;
  let erros = 0;
  const detalhes: Array<Record<string, unknown>> = [];

  for (const proc of processos) {
    try {
      const nomePessoa = pessoaMap.get(proc.pessoa_publica_id) ?? "Vereador";

      // 1. Buscar movimentações
      const movimentacoes = await fetchMovimentacoes(ESCAVADOR_TOKEN, proc.numero_processo);

      // 2. Detectar sentença
      const { tem: temSentenca, resumo: sentencaResumo } = detectarSentenca(movimentacoes);

      // 3. Status_predito + última movimentação resumo
      const bruto = (proc.raw_payload ?? {}) as unknown as ProcessoEscavador;
      const situacaoAtual = situacao(bruto, movimentacoes);
      const movRecente = movimentacoes[0];
      const movRecenteTxt = movRecente
        ? `${new Date(movRecente.data).toLocaleDateString("pt-BR")}: ${movRecente.classificacao_predita?.nome ?? movRecente.tipo}`
        : null;

      // Sem andamentos não há o que resumir, e o modelo inventaria que "não houve decisão".
      const semAndamentos = [
        [proc.classe ?? "Processo judicial", proc.assunto].filter(Boolean).join(": ") + ".",
        "A base consultada não traz andamentos deste processo, por isso a fase atual não pôde ser confirmada.",
      ].join(" ");

      // 4. Gerar resumo IA — com retry em modo compact se o prompt grande falhar
      const prompt = buildPrompt(proc, movimentacoes, nomePessoa, situacaoAtual, false);
      let resumo = movimentacoes.length === 0 ? semAndamentos : await gerarResumoGemini(GEMINI_API_KEY, prompt);
      if (!resumo) {
        await new Promise((r) => setTimeout(r, 700));
        const promptCompact = buildPrompt(proc, movimentacoes, nomePessoa, situacaoAtual, true);
        resumo = await gerarResumoGemini(GEMINI_API_KEY, promptCompact);
      }

      // 5. Salvar
      const { error: gravaErr } = await supabase
        .from("processo_judicial")
        .update({
          status: situacaoAtual,
          status_predito: statusPredito(bruto),
          quantidade_movimentacoes: movimentacoes.length,
          data_ultima_movimentacao_full: proc.data_ultima_movimentacao,
          tem_sentenca: temSentenca,
          sentenca_resumo: sentencaResumo,
          movimentacao_recente: movRecenteTxt,
          // Sem resposta do modelo, mantém o resumo que já existia.
          ...(resumo
            ? { resumo_ia: resumo, resumo_ia_modelo: GEMINI_MODEL, resumo_ia_gerado_em: new Date().toISOString() }
            : {}),
          atualizado_em: new Date().toISOString(),
        })
        .eq("id", proc.id);
      if (gravaErr) throw new Error(gravaErr.message);

      enriquecidos++;
      detalhes.push({
        numero: proc.numero_processo,
        movimentacoes: movimentacoes.length,
        tem_sentenca: temSentenca,
        resumo_ok: Boolean(resumo),
        resumo_chars: resumo?.length ?? 0,
      });

      // Rate limit: gemini-2.5-flash-lite free tier = 15 RPM.
      // 4500ms entre chamadas = ~13 RPM, com margem de seguranca.
      await new Promise((r) => setTimeout(r, 4500));
    } catch (e) {
      erros++;
      detalhes.push({ numero: proc.numero_processo, erro: String(e) });
    }
  }

  return new Response(
    JSON.stringify({
      success: true,
      duration_ms: Date.now() - startedAt,
      total_consultados: processos.length,
      enriquecidos, erros,
      detalhes: detalhes.slice(0, 30),
    }),
    { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
});
