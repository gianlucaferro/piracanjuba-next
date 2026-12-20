import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { readAdminActionBody } from "../_shared/admin-session-auth.ts";
import { aiGuard, guardBlockedResponse } from "../_shared/ratelimit.ts";
import { fetchGemini } from "../_shared/orcamento-ia.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const campo = (valor: unknown, max: number) => (typeof valor === "string" ? valor.trim().slice(0, max) : "");

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const corpo = await readAdminActionBody(req, 24_576);
    const titulo = campo(corpo.titulo, 150);
    const descricao = campo(corpo.descricao, 6_000);
    const categoria = campo(corpo.categoria, 60);

    if (!descricao && !titulo) {
      return new Response(
        JSON.stringify({ error: "Informe um título ou descrição para otimizar." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) {
      return new Response(
        JSON.stringify({ error: "Serviço de IA não configurado." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Rate limit por IP (função pública que chama IA paga)
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const guard = await aiGuard(sb, req, "optimize-description");
    if (!guard.allowed) return guardBlockedResponse(guard);

    const userInput = [
      titulo ? `Título: ${titulo}` : "",
      descricao ? `Descrição do vendedor: ${descricao}` : "",
      categoria ? `Categoria: ${categoria}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const response = await fetchGemini("optimize-description", "gemini-2.5-flash-lite", {
      messages: [
        {
          role: "system",
          content: `Você é um especialista em anúncios de classificados online para uma cidade pequena do interior de Goiás (Piracanjuba). Sua tarefa é otimizar a descrição de um anúncio de compra e venda.

Regras:
- Reescreva a descrição de forma profissional, clara e atrativa
- Use APENAS texto puro — NÃO use markdown, asteriscos, hashtags, negrito ou qualquer formatação especial
- Para listas ou tópicos, use apenas quebras de linha e traços simples (-)
- Mantenha o tom amigável e direto, adequado para uma comunidade local
- Destaque pontos fortes do produto/serviço
- Se o vendedor mencionou detalhes técnicos (medidas, modelo, ano, etc), mantenha todos
- Use emojis com moderação (máximo 3-4) para destacar seções
- Mantenha a descrição concisa — máximo 500 caracteres
- NÃO invente informações que o vendedor não mencionou
- NÃO inclua preço nem dados de contato na descrição
- Responda APENAS com o texto da descrição otimizada, sem explicações`,
        },
        {
          role: "user",
          content: userInput,
        },
      ],
      max_tokens: 300,
    });

    if (response.status === 402) {
      return new Response(
        JSON.stringify({ error: "O limite de textos por IA foi atingido. Escreva a descrição ou tente mais tarde." }),
        { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (!response.ok) {
      const errBody = await response.text();
      console.error("Gemini API error:", response.status, errBody);
      return new Response(
        JSON.stringify({ error: "Falha ao otimizar. Tente novamente." }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    let optimized = (data.choices?.[0]?.message?.content?.trim() || "")
      .replace(/\*{1,2}([^*]+)\*{1,2}/g, "$1")
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/^[\*\-]\s*/gm, "- ")
      .trim();

    if (!optimized) {
      return new Response(
        JSON.stringify({ error: "IA não retornou resultado. Tente novamente." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ descricao: optimized }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("optimize-description error:", e);
    return new Response(
      JSON.stringify({ error: "Erro interno ao otimizar descrição." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
