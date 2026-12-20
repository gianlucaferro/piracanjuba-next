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

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const { portaria_id } = await readAdminActionBody(req, 2_048);
    if (!portaria_id) throw new Error("portaria_id required");

    const { data: portaria, error } = await supabase
      .from("portarias")
      .select("*")
      .eq("id", portaria_id)
      .single();
    if (error || !portaria) throw new Error("Portaria não encontrada");

    if (portaria.resumo_ia) {
      return new Response(JSON.stringify({ resumo: portaria.resumo_ia }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Cache por conteudo: a chave inclui os campos que alimentam o resumo (numero,
    // data, ementa). Se qualquer um muda, a chave muda e o resumo se regenera sozinho.
    // Ementa pode ser longa: usa so os primeiros 80 chars.
    const cacheChave = `${portaria_id}:${portaria.numero ?? ""}:${portaria.data_publicacao ?? ""}:${String(portaria.ementa ?? "").slice(0, 80)}`;
    const cacheAno = portaria.data_publicacao
      ? Number(String(portaria.data_publicacao).slice(0, 4))
      : new Date().getFullYear();

    const { data: cached } = await supabase
      .from("resumos_ia_cache")
      .select("resumo")
      .eq("contexto", "portaria")
      .eq("chave", cacheChave)
      .eq("ano", cacheAno)
      .maybeSingle();

    if (cached?.resumo) {
      return new Response(JSON.stringify({ resumo: cached.resumo, cached: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const prompt = `Você é um assistente que explica atos administrativos municipais de Piracanjuba-GO para cidadãos comuns.

Portaria: ${portaria.numero}
Data: ${portaria.data_publicacao || "não informada"}
Ementa: ${portaria.ementa}

Escreva um resumo de 2-3 frases em linguagem simples, explicando o impacto prático desta portaria para os moradores. Seja direto e objetivo.`;

    const _g = await aiGuard(supabase, req, "summarize-portaria");

    if (!_g.allowed) return guardBlockedResponse(_g);


    const aiResp = await fetchGemini("summarize-portaria", "gemini-2.5-flash-lite", {
      messages: [{ role: "user", content: prompt }],
      max_tokens: 300,
    });

    if (aiResp.status === 402) {
      return new Response(JSON.stringify({ error: "O limite de resumos por IA foi atingido. Tente mais tarde ou consulte a fonte oficial." }), {
        status: 402,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!aiResp.ok) throw new Error(`AI error: ${aiResp.status}`);
    const escolha = (await aiResp.json()).choices?.[0];
    const resumo = escolha?.message?.content?.trim();
    // Resposta vazia ou cortada não fica guardada como se fosse o resumo.
    if (!resumo || escolha.finish_reason !== "stop") {
      return new Response(JSON.stringify({ error: "Não foi possível gerar o resumo agora." }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await supabase.from("resumos_ia_cache").upsert({
      contexto: "portaria",
      chave: cacheChave,
      ano: cacheAno,
      resumo,
    }, { onConflict: "contexto,chave,ano" });

    await supabase.from("portarias").update({ resumo_ia: resumo }).eq("id", portaria_id);

    return new Response(JSON.stringify({ resumo }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: "Erro interno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
