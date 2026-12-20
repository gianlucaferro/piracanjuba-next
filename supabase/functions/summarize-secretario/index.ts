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
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { secretaria_id } = await readAdminActionBody(req, 2_048);
    if (!secretaria_id) {
      return new Response(JSON.stringify({ error: "secretaria_id é obrigatório" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: secretaria, error: sErr } = await sb
      .from("secretarias")
      .select("*")
      .eq("id", secretaria_id)
      .single();
    if (sErr || !secretaria) {
      return new Response(JSON.stringify({ error: "Secretaria não encontrada" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Cache por conteudo: a chave inclui o que alimenta o resumo (nome + secretario +
    // subsidio + contato). Se qualquer um desses dados muda, a chave muda e o resumo se
    // regenera sozinho. Assim nunca servimos informacao desatualizada.
    const cacheChave = `${secretaria_id}:${secretaria.nome ?? ""}:${secretaria.secretario_nome ?? ""}:${secretaria.subsidio ?? 0}:${secretaria.email ?? ""}:${secretaria.telefone ?? ""}`;
    const cacheAno = new Date().getFullYear();

    const { data: cached } = await sb
      .from("resumos_ia_cache")
      .select("resumo")
      .eq("contexto", "secretario")
      .eq("chave", cacheChave)
      .eq("ano", cacheAno)
      .maybeSingle();

    if (cached?.resumo) {
      return new Response(
        JSON.stringify({ secretaria, resumo: cached.resumo, cached: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const prompt = `Você é um assistente de transparência pública municipal de Piracanjuba, GO.
Gere um resumo curto (3-5 frases) sobre esta secretaria e seu(a) secretário(a), explicando de forma acessível ao cidadão:
- O que faz a "${secretaria.nome}"
- Qual a importância dessa secretaria para o município
- Informações sobre o(a) secretário(a) titular

Secretaria: ${secretaria.nome}
Secretário(a): ${secretaria.secretario_nome || "Não informado"}
Subsídio: ${secretaria.subsidio ? `R$ ${Number(secretaria.subsidio).toFixed(2)}` : "Não informado"}
Contato: ${secretaria.email || ""} ${secretaria.telefone || ""}

Responda em português, de forma clara e objetiva. Não invente dados.`;

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) throw new Error("GEMINI_API_KEY não configurada");

    const _g = await aiGuard(sb, req, "summarize-secretario");

    if (!_g.allowed) return guardBlockedResponse(_g);


    const aiResponse = await fetchGemini("summarize-secretario", "gemini-2.5-flash", {
      max_tokens: 4_096,
      messages: [
        { role: "system", content: "Você é um assistente de transparência pública. Seja conciso e informativo." },
        { role: "user", content: prompt },
      ],
    });

    if (!aiResponse.ok) {
      const status = aiResponse.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Muitas requisições. Tente novamente em instantes." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "O limite de resumos por IA foi atingido. Tente mais tarde ou consulte a fonte oficial." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI error: ${status}`);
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

    await sb.from("resumos_ia_cache").upsert({
      contexto: "secretario",
      chave: cacheChave,
      ano: cacheAno,
      resumo,
    }, { onConflict: "contexto,chave,ano" });

    return new Response(
      JSON.stringify({ secretaria, resumo }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Erro:", error);
    return new Response(
      JSON.stringify({ error: "Erro interno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
