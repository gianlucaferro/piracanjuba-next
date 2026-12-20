-- Todas as coletas agendadas passam a exigir x-cron-secret. Mesma função de 20261219230100, só com a lista
-- maior: entra nela toda rotina que passou a exigir o segredo e tem cron por este helper, em produção ou nas
-- migrations. sync-cnj-datajud, sync-inep-escolas, sync-pncp-licitacoes e sync-tse-eleicoes estão no segundo caso:
-- em 2026-12-20 não tinham cron em produção, só num ambiente novo.
-- Aplicar ANTES de publicar as funções: quem está na lista e ainda não exige o segredo ignora o cabeçalho.
-- Nomes e horários dos crons não mudam.
--
-- Continuam fora as que já exigiam o segredo antes e respondem 401 a este helper; religá-las é decisão do operador:
--   sync-processos-escavador (API paga por consulta), sync-atos-camara e sync-presenca-atas (cron desligado, usa IA
--   paga);
--   sync-camara-atas-pdf, sync-conab-precos, sync-detran-go, sync-mpgo-atuacao e sync-tjgo-processos (leitura paga
--   de páginas);
--   sync-diarias-camara e sync-folha-camara, liberadas em invoke_edge_function_secure, que já manda o segredo.
-- tests/cron-segredo-lista.test.ts confere esta lista com os crons das migrations.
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
  if function_name = any (array[
    'backfill-atos-resumos', 'backfill-contrato-objeto', 'notify-expiring-ads', 'send-weekly-digest',
    'sync-agro', 'sync-arrecadacao', 'sync-arrecadacao-comparativo', 'sync-atividades-legislativas',
    'sync-atuacao', 'sync-camara-atos', 'sync-camara-despesas', 'sync-camara-siconfi', 'sync-cde-subsidios',
    'sync-clima-historico', 'sync-cnj-datajud', 'sync-contas-publicas', 'sync-economia-mensal', 'sync-educacao', 'sync-emendas',
    'sync-executivo-secretarias', 'sync-frota-veiculos', 'sync-indicacoes-camara', 'sync-indicadores-home',
    'sync-inep-escolas', 'sync-infraestrutura-mensal', 'sync-inmet-clima', 'sync-lei-organica', 'sync-obras',
    'sync-pncp-licitacoes', 'sync-presenca-sessoes', 'sync-prestacao-contas', 'sync-projetos', 'sync-remuneracao-vereadores',
    'sync-saude-estabelecimentos', 'sync-saude-hiv', 'sync-saude-sesgo', 'sync-saude-srag', 'sync-seguranca',
    'sync-tse-eleicoes', 'sync-vereadores', 'sync-votacoes', 'watchdog-dados-anuais'
  ]) then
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
