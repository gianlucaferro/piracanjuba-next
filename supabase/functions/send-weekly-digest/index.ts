import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { exigirRotina } from "../_shared/service-role-auth.ts";

// O cadastro de inscritos é público: o teto limita o estrago de uma lista inflada.
const MAX_ENVIOS = 200;
const DIA = 24 * 60 * 60 * 1000;

/** Segunda-feira da semana resumida, em UTC: a mesma em toda execução da semana, para o índice único do registro valer. */
function semanaResumida(agora: Date): string {
  const hoje = Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate());
  return new Date(hoje - ((agora.getUTCDay() + 6) % 7 + 7) * DIA).toISOString();
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  const negado = exigirRotina(req, corsHeaders);
  if (negado) return negado;

  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
  const EMAIL_FROM = Deno.env.get("EMAIL_FROM") ?? "Piracanjuba.AI <contato@piracanjuba.ai>";
  if (!RESEND_API_KEY) {
    return new Response(JSON.stringify({ error: "RESEND_API_KEY not configured" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const periodStart = oneWeekAgo.toISOString();
    const periodEnd = now.toISOString();

    // Fetch new data from the past week in parallel
    const [projetosRes, atuacaoRes, decretosRes, portariasRes, leisRes] = await Promise.all([
      supabase
        .from("projetos")
        .select("numero, tipo, ementa, autor_texto, data, resumo_simples")
        .gte("created_at", periodStart)
        .order("data", { ascending: false })
        .limit(20),
      supabase
        .from("atuacao_parlamentar")
        .select("tipo, numero, descricao, autor_texto, data, resumo")
        .gte("created_at", periodStart)
        .order("data", { ascending: false })
        .limit(20),
      supabase
        .from("decretos")
        .select("numero, ementa, data_publicacao, resumo_ia")
        .gte("created_at", periodStart)
        .order("data_publicacao", { ascending: false })
        .limit(10),
      supabase
        .from("portarias")
        .select("numero, ementa, data_publicacao, resumo_ia")
        .gte("created_at", periodStart)
        .order("data_publicacao", { ascending: false })
        .limit(10),
      supabase
        .from("leis_municipais")
        .select("numero, ementa, data_publicacao, resumo_ia")
        .gte("created_at", periodStart)
        .order("data_publicacao", { ascending: false })
        .limit(10),
    ]);

    const projetos = projetosRes.data || [];
    const atuacoes = atuacaoRes.data || [];
    const decretos = decretosRes.data || [];
    const portarias = portariasRes.data || [];
    const leis = leisRes.data || [];

    const totalNovidades = projetos.length + atuacoes.length + decretos.length + portarias.length + leis.length;

    if (totalNovidades === 0) {
      console.log("No updates this week, skipping digest.");
      return new Response(JSON.stringify({ message: "No updates this week" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build email HTML
    const formatDate = (d: string | null) => {
      if (!d) return "";
      try {
        return new Date(d).toLocaleDateString("pt-BR");
      } catch {
        return d;
      }
    };

    let html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:600px;margin:0 auto;padding:24px 16px;">
    <div style="background:#ffffff;border-radius:12px;padding:32px 24px;margin-bottom:16px;">
      <h1 style="margin:0 0 4px;font-size:22px;color:#18181b;">📋 Resumo Semanal</h1>
      <p style="margin:0 0 24px;font-size:14px;color:#71717a;">Piracanjuba.ai — ${formatDate(periodStart)} a ${formatDate(periodEnd)}</p>
      <p style="margin:0 0 24px;font-size:15px;color:#3f3f46;">
        ${totalNovidades} novidade${totalNovidades > 1 ? "s" : ""} na última semana:
      </p>`;

    if (projetos.length > 0) {
      html += `<h2 style="font-size:16px;color:#18181b;margin:24px 0 12px;border-bottom:1px solid #e4e4e7;padding-bottom:8px;">📄 Projetos de Lei (${projetos.length})</h2>`;
      for (const p of projetos) {
        html += `
        <div style="margin-bottom:12px;padding:12px;background:#fafafa;border-radius:8px;">
          <strong style="font-size:14px;color:#18181b;">${p.tipo} ${p.numero}</strong>
          <span style="font-size:12px;color:#71717a;margin-left:8px;">${formatDate(p.data)}</span>
          <p style="margin:4px 0 0;font-size:13px;color:#3f3f46;">${p.resumo_simples || p.ementa}</p>
          <p style="margin:2px 0 0;font-size:12px;color:#a1a1aa;">Autor: ${p.autor_texto}</p>
        </div>`;
      }
    }

    if (atuacoes.length > 0) {
      html += `<h2 style="font-size:16px;color:#18181b;margin:24px 0 12px;border-bottom:1px solid #e4e4e7;padding-bottom:8px;">🏛️ Atuação Parlamentar (${atuacoes.length})</h2>`;
      for (const a of atuacoes) {
        html += `
        <div style="margin-bottom:12px;padding:12px;background:#fafafa;border-radius:8px;">
          <strong style="font-size:14px;color:#18181b;">${a.tipo} ${a.numero}</strong>
          <span style="font-size:12px;color:#71717a;margin-left:8px;">${formatDate(a.data)}</span>
          <p style="margin:4px 0 0;font-size:13px;color:#3f3f46;">${a.resumo || a.descricao}</p>
          <p style="margin:2px 0 0;font-size:12px;color:#a1a1aa;">Autor: ${a.autor_texto}</p>
        </div>`;
      }
    }

    if (decretos.length > 0) {
      html += `<h2 style="font-size:16px;color:#18181b;margin:24px 0 12px;border-bottom:1px solid #e4e4e7;padding-bottom:8px;">📜 Decretos (${decretos.length})</h2>`;
      for (const d of decretos) {
        html += `
        <div style="margin-bottom:12px;padding:12px;background:#fafafa;border-radius:8px;">
          <strong style="font-size:14px;color:#18181b;">Decreto ${d.numero}</strong>
          <span style="font-size:12px;color:#71717a;margin-left:8px;">${formatDate(d.data_publicacao)}</span>
          <p style="margin:4px 0 0;font-size:13px;color:#3f3f46;">${d.resumo_ia || d.ementa}</p>
        </div>`;
      }
    }

    if (portarias.length > 0) {
      html += `<h2 style="font-size:16px;color:#18181b;margin:24px 0 12px;border-bottom:1px solid #e4e4e7;padding-bottom:8px;">📋 Portarias (${portarias.length})</h2>`;
      for (const p of portarias) {
        html += `
        <div style="margin-bottom:12px;padding:12px;background:#fafafa;border-radius:8px;">
          <strong style="font-size:14px;color:#18181b;">Portaria ${p.numero}</strong>
          <span style="font-size:12px;color:#71717a;margin-left:8px;">${formatDate(p.data_publicacao)}</span>
          <p style="margin:4px 0 0;font-size:13px;color:#3f3f46;">${p.resumo_ia || p.ementa}</p>
        </div>`;
      }
    }

    if (leis.length > 0) {
      html += `<h2 style="font-size:16px;color:#18181b;margin:24px 0 12px;border-bottom:1px solid #e4e4e7;padding-bottom:8px;">⚖️ Leis Municipais (${leis.length})</h2>`;
      for (const l of leis) {
        html += `
        <div style="margin-bottom:12px;padding:12px;background:#fafafa;border-radius:8px;">
          <strong style="font-size:14px;color:#18181b;">Lei ${l.numero}</strong>
          <span style="font-size:12px;color:#71717a;margin-left:8px;">${formatDate(l.data_publicacao)}</span>
          <p style="margin:4px 0 0;font-size:13px;color:#3f3f46;">${l.resumo_ia || l.ementa}</p>
        </div>`;
      }
    }

    html += `
      <div style="margin-top:32px;padding-top:16px;border-top:1px solid #e4e4e7;text-align:center;">
        <a href="${Deno.env.get("SITE_URL") || "https://piracanjuba.ai"}" style="display:inline-block;padding:10px 24px;background:#16a34a;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">
          Ver tudo no Piracanjuba.ai
        </a>
      </div>
    </div>
    <p style="text-align:center;font-size:12px;color:#a1a1aa;margin-top:16px;">
      Você recebeu este e-mail porque se inscreveu no Piracanjuba.ai.<br/>
      Piracanjuba, GO — Transparência cidadã independente.
    </p>
  </div>
</body>
</html>`;

    // Fetch verified subscribers
    const { data: subscribers, error: subError } = await supabase
      .from("subscriptions")
      .select("id, email")
      .eq("is_paused", false)
      .order("created_at");

    if (subError) throw subError;

    if (!subscribers || subscribers.length === 0) {
      console.log("No active subscribers found.");
      return new Response(JSON.stringify({ message: "No active subscribers" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Quem recebeu há menos de 6 dias sai da fila. Entre execuções simultâneas, quem decide é a reserva abaixo.
    const { data: recentes, error: logError } = await supabase
      .from("email_digest_log")
      .select("subscription_id")
      .neq("status", "error")
      .gte("sent_at", new Date(now.getTime() - 6 * DIA).toISOString());
    if (logError) throw logError;
    const jaReceberam = new Set((recentes ?? []).map((linha) => linha.subscription_id));
    const naFila = subscribers.filter((sub) => !jaReceberam.has(sub.id));
    const pendentes = naFila.slice(0, MAX_ENVIOS);
    const semEnvio = naFila.length - pendentes.length;
    if (semEnvio) console.error(`Resumo semanal: ${semEnvio} inscrito(s) acima do teto de ${MAX_ENVIOS} ficaram sem envio`);

    console.log(`Enviando o resumo a ${pendentes.length} de ${subscribers.length} inscrito(s)`);

    let sentCount = 0;
    let errorCount = 0;
    const semana = semanaResumida(now);
    for (const sub of pendentes) {
      // Reserva antes de enviar: o índice único do registro só aceita uma linha por inscrito e semana.
      const { data: reserva, error: reservaError } = await supabase
        .from("email_digest_log")
        .insert({ subscription_id: sub.id, period_start: semana, period_end: periodEnd, status: "sending" })
        .select("id")
        .single();
      if (reservaError?.code === "23505") continue;
      if (reservaError) {
        console.error(`Sem registro de envio para o inscrito ${sub.id}: ${reservaError.code}`);
        errorCount++;
        continue;
      }

      let falha = "";
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${RESEND_API_KEY}`,
            // Se a resposta se perder depois do aceite, a nova tentativa em 24 horas não manda outro.
            "Idempotency-Key": `resumo-semanal/${sub.id}/${semana}`,
          },
          body: JSON.stringify({
            from: EMAIL_FROM,
            to: [sub.email],
            subject: `📋 Resumo Semanal — ${totalNovidades} novidade${totalNovidades > 1 ? "s" : ""} em Piracanjuba`,
            html,
          }),
        });

        if (!res.ok) falha = `HTTP ${res.status}: ${(await res.text()).slice(0, 500)}`;
      } catch (err) {
        falha = err instanceof Error ? err.name : "erro";
      }
      if (falha) {
        console.error(`Falha no envio ao inscrito ${sub.id}: ${falha.slice(0, 8)}`);
        errorCount++;
      } else {
        sentCount++;
      }
      // `error` libera a semana para a próxima execução tentar de novo.
      const { error: registroError } = await supabase
        .from("email_digest_log")
        .update(falha ? { status: "error", error_message: falha } : { status: "sent" })
        .eq("id", reserva.id);
      if (registroError) console.error(`Registro de envio do inscrito ${sub.id} não foi atualizado`);
    }

    console.log(`Digest complete: ${sentCount} sent, ${errorCount} errors`);

    return new Response(
      JSON.stringify({
        success: true,
        total_subscribers: subscribers.length,
        sent: sentCount,
        errors: errorCount,
        sem_envio: semEnvio,
        novidades: totalNovidades,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Digest error:", error);
    return new Response(
      JSON.stringify({ error: "Erro interno" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
