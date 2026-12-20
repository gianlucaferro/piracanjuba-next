import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { aiGuard, guardBlockedResponse } from "../_shared/ratelimit.ts";
import { readAdminActionBody } from "../_shared/admin-session-auth.ts";
import { fetchGemini } from "../_shared/orcamento-ia.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { licitacao_id } = await readAdminActionBody(req, 2_048);
    if (!licitacao_id) {
      return new Response(JSON.stringify({ error: "licitacao_id é obrigatório" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { data: licitacao, error } = await supabase
      .from("licitacoes")
      .select("*")
      .eq("id", licitacao_id)
      .single();

    if (error || !licitacao) {
      return new Response(JSON.stringify({ error: "Licitação não encontrada" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) {
      return new Response(JSON.stringify({ error: "GEMINI_API_KEY não configurada" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Cache por conteudo: a chave inclui o que alimenta o resumo (numero + modalidade +
    // objeto + status + datas). Se qualquer um desses campos muda, a chave muda e o
    // resumo se regenera sozinho. Assim nunca servimos resumo desatualizado.
    const cacheChave = `${licitacao_id}:${licitacao.numero ?? ""}:${licitacao.modalidade ?? ""}:${(licitacao.objeto ?? "").slice(0, 80)}:${licitacao.status ?? ""}:${licitacao.data_publicacao ?? ""}:${licitacao.data_resultado ?? ""}`;
    const cacheAno = licitacao.data_publicacao
      ? Number(String(licitacao.data_publicacao).slice(0, 4))
      : new Date().getFullYear();

    const { data: cached } = await supabase
      .from("resumos_ia_cache")
      .select("resumo")
      .eq("contexto", "licitacao")
      .eq("chave", cacheChave)
      .eq("ano", cacheAno)
      .maybeSingle();

    if (cached?.resumo) {
      return new Response(JSON.stringify({ resumo: cached.resumo, cached: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const prompt = `Você é um assistente de transparência pública municipal de Piracanjuba, Goiás.
Analise a licitação abaixo e gere um resumo claro e acessível para o cidadão comum, explicando:
1. O que está sendo licitado (objeto)
2. Qual a modalidade da licitação e o que isso significa na prática
3. Qual o status atual do processo
4. Qual o possível impacto ou benefício para a população

Dados da licitação:
- Número: ${licitacao.numero || "não informado"}
- Modalidade: ${licitacao.modalidade || "não informada"}
- Objeto: ${licitacao.objeto || "não informado"}
- Status: ${licitacao.status || "não informado"}
- Data de publicação: ${licitacao.data_publicacao || "não informada"}
- Data do resultado: ${licitacao.data_resultado || "não informada"}

Responda em português, de forma objetiva, em no máximo 4 frases. Não invente dados que não estão na licitação.`;

    const _g = await aiGuard(supabase, req, "summarize-licitacao");

    if (!_g.allowed) return guardBlockedResponse(_g);


    const aiResponse = await fetchGemini("summarize-licitacao", "gemini-2.5-flash", {
      max_tokens: 4_096,
      messages: [
        { role: "system", content: "Você é um especialista em transparência pública municipal." },
        { role: "user", content: prompt },
      ],
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em instantes." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "O limite de resumos por IA foi atingido. Tente mais tarde ou consulte a fonte oficial." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errText = await aiResponse.text();
      console.error("Gemini API error:", aiResponse.status, errText);
      return new Response(JSON.stringify({ error: "Erro ao gerar resumo" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const escolha = (await aiResponse.json()).choices?.[0];
    const resumo = escolha?.message?.content?.trim();
    // Resposta vazia ou cortada não fica guardada como se fosse o resumo.
    if (!resumo || escolha.finish_reason !== "stop") {
      return new Response(JSON.stringify({ error: "Não foi possível gerar o resumo agora." }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await supabase.from("resumos_ia_cache").upsert({
      contexto: "licitacao",
      chave: cacheChave,
      ano: cacheAno,
      resumo,
    }, { onConflict: "contexto,chave,ano" });

    return new Response(JSON.stringify({ resumo }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("summarize-licitacao error:", e);
    return new Response(JSON.stringify({ error: "Erro interno" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
