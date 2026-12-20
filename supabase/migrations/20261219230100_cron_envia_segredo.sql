-- As rotinas pagas passam a exigir x-cron-secret. Este helper, usado pelo pg_cron, mandava só a chave
-- anon, que é pública. Agora manda também o segredo, mas apenas às rotinas da lista.
-- Aplicar ANTES de publicar as funções. Nomes e horários dos crons não mudam.
--
-- A lista é fechada de propósito. sync-processos-escavador (API paga por consulta) e sync-atos-camara
-- já exigem o segredo e respondem 401 a este helper; entrar na lista as faria voltar a rodar, e isso é
-- decisão do operador.
create or replace function public.invoke_edge_function(function_name text)
returns bigint language plpgsql security definer set search_path to 'public'
as $function$
declare
  proj_url text := 'https://oinweocqcptwxqsztlcl.supabase.co';
  anon_key text := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9pbndlb2NxY3B0d3hxc3p0bGNsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc4MDA2NTUsImV4cCI6MjA5MzM3NjY1NX0.TFstJJgPZDauChUdhuBAcL8KX5FtGONaVNao7FU5lMQ';
  -- O Authorization continua por causa das funções com verify_jwt.
  cabecalhos jsonb := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || anon_key);
  cron_secret text;
  request_id bigint;
begin
  -- O nome entra na URL que recebe o segredo.
  if function_name is null or function_name !~ '^[a-z0-9-]{1,80}$' then
    raise exception 'nome de função inválido';
  end if;
  if function_name = any (array['backfill-atos-resumos', 'send-weekly-digest', 'sync-presenca-sessoes']) then
    select value into cron_secret from public.app_settings where key = 'cron_secret';
    if cron_secret is null or btrim(cron_secret) = '' then
      raise exception 'cron_secret não encontrado em app_settings';
    end if;
    cabecalhos := cabecalhos || jsonb_build_object('x-cron-secret', cron_secret);
  end if;
  select net.http_post(
    url := proj_url || '/functions/v1/' || function_name,
    headers := cabecalhos,
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  ) into request_id;
  return request_id;
end;
$function$;

-- Permissões como na 20260724074700: quem dispara é o pg_cron, como postgres. Nenhum grant novo, que a
-- volta não desfaria.
revoke all on function public.invoke_edge_function(text) from public, anon, authenticated;
