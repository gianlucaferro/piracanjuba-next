-- Volta do helper do cron à lista de 20261219230100, mais sync-infraestrutura-mensal.
-- Rodar só DEPOIS de republicar as funções anteriores: as novas respondem 401 sem o segredo.
-- sync-infraestrutura-mensal fica na lista porque o repositório não tem versão anterior dela para republicar: a que
-- está no ar continua exigindo o segredo. Se for trocada por uma que não exige, o cabeçalho a mais é ignorado.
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
  if function_name = any (array['backfill-atos-resumos', 'send-weekly-digest', 'sync-infraestrutura-mensal', 'sync-presenca-sessoes']) then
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

revoke all on function public.invoke_edge_function(text) from public, anon, authenticated;
