import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { aiGuard, guardBlockedResponse } from "../_shared/ratelimit.ts";
import { readAdminActionBody } from "../_shared/admin-session-auth.ts";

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
    const { obra_id } = await readAdminActionBody(req, 2_048);
    if (!obra_id) {
      return new Response(JSON.stringify({ error: "obra_id é obrigatório" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { data: obra, error } = await supabase
      .from("obras")
      .select("*")
      .eq("id", obra_id)
      .single();

    if (error || !obra) {
      return new Response(JSON.stringify({ error: "Obra não encontrada" }), {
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

    const valor = obra.valor
      ? Number(obra.valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
      : "não informado";

    // Cache por conteudo: a chave inclui o que alimenta o resumo (nome + local + empresa +
    // valor + status). Se qualquer um desses campos muda, a chave muda e o resumo se
    // regenera sozinho. Assim nunca servimos resumo desatualizado.
    const cacheChave = `${obra_id}:${(obra.nome ?? "").slice(0, 80)}:${obra.local ?? ""}:${obra.empresa ?? ""}:${obra.valor ?? 0}:${obra.status ?? ""}`;
    const cacheAno = obra.ano
      ? Number(obra.ano)
      : new Date().getFullYear();

    const { data: cached } = await supabase
      .from("resumos_ia_cache")
      .select("resumo")
      .eq("contexto", "obra")
      .eq("chave", cacheChave)
      .eq("ano", cacheAno)
      .maybeSingle();

    if (cached?.resumo) {
      return new Response(JSON.stringify({ resumo: cached.resumo, cached: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const prompt = `Você é um assistente de transparência pública municipal de Piracanjuba, Goiás.
Analise a obra pública abaixo e gere um resumo claro e acessível para o cidadão comum, explicando:
1. O que foi adquirido ou construído
2. Qual o valor investido
3. Qual a finalidade e possível impacto para a população
4. Status atual da obra

Dados da obra:
- Nome: ${obra.nome}
- Local: ${obra.local || "não informado"}
- Empresa responsável: ${obra.empresa || "não informada"}
- Valor: ${valor}
- Status: ${obra.status === "em_andamento" ? "Em andamento" : obra.status === "concluida" ? "Concluída" : obra.status === "paralisada" ? "Paralisada" : obra.status || "não informado"}

Responda em português, de forma objetiva, em no máximo 4 frases. Não invente dados que não estão na obra.`;

    const _g = await aiGuard(supabase, req, "summarize-obra");

    if (!_g.allowed) return guardBlockedResponse(_g);


    const aiResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GEMINI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gemini-2.5-flash",
        max_tokens: 4_096,
        messages: [
          { role: "system", content: "Você é um especialista em transparência pública municipal." },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em instantes." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "Créditos de IA esgotados." }), {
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

    const aiData = await aiResponse.json();
    const resumo = aiData.choices?.[0]?.message?.content || "Não foi possível gerar o resumo.";

    // Salva no cache (so quando gerou de verdade, nunca o fallback de erro)
    if (resumo && resumo !== "Não foi possível gerar o resumo.") {
      await supabase.from("resumos_ia_cache").upsert({
        contexto: "obra",
        chave: cacheChave,
        ano: cacheAno,
        resumo,
      }, { onConflict: "contexto,chave,ano" });
    }

    return new Response(JSON.stringify({ resumo }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("summarize-obra error:", e);
    return new Response(JSON.stringify({ error: "Erro interno" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
