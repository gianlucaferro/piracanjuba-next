-- Roda depois de 20261219230300_cron_segredo_coletas.sql.
SELECT public.fixture_assert(NOT has_function_privilege(papel,'public.invoke_edge_function(text)','EXECUTE'),papel||' não dispara coleta')
FROM unnest(ARRAY['anon','authenticated']) papel;
TRUNCATE public.fixture_requests;
SELECT public.invoke_edge_function(nome) FROM unnest(ARRAY[
 'backfill-atos-resumos', 'backfill-contrato-objeto', 'notify-expiring-ads', 'send-weekly-digest', 'sync-agro',
 'sync-arrecadacao', 'sync-arrecadacao-comparativo', 'sync-atividades-legislativas', 'sync-atuacao',
 'sync-camara-atos', 'sync-camara-despesas', 'sync-camara-siconfi', 'sync-cde-subsidios', 'sync-clima-historico',
 'sync-cnj-datajud', 'sync-contas-publicas', 'sync-economia-mensal', 'sync-educacao', 'sync-emendas', 'sync-executivo-secretarias',
 'sync-frota-veiculos', 'sync-indicacoes-camara', 'sync-indicadores-home', 'sync-infraestrutura-mensal',
 'sync-inep-escolas', 'sync-inmet-clima', 'sync-lei-organica', 'sync-obras', 'sync-pncp-licitacoes',
 'sync-presenca-sessoes', 'sync-prestacao-contas',
 'sync-projetos', 'sync-remuneracao-vereadores', 'sync-saude-estabelecimentos', 'sync-saude-hiv',
 'sync-saude-sesgo', 'sync-saude-srag', 'sync-seguranca', 'sync-tse-eleicoes', 'sync-vereadores', 'sync-votacoes',
 'watchdog-dados-anuais'
]) nome;
SELECT public.fixture_assert(count(DISTINCT url)=42 AND bool_and(url LIKE '%.supabase.co/functions/v1/%' AND coalesce(headers->>'x-cron-secret','')='fixture-internal'
  AND headers->>'Authorization' LIKE 'Bearer %' AND body='{}'::jsonb AND timeout_ms=60000),'toda coleta agendada recebe o segredo') FROM public.fixture_requests;
-- Estas já exigiam o segredo e recebem 401 hoje. Religar qualquer uma é decisão do operador.
TRUNCATE public.fixture_requests;
SELECT public.invoke_edge_function(nome) FROM unnest(ARRAY['sync-processos-escavador','sync-atos-camara','sync-presenca-atas',
 'sync-camara-atas-pdf','sync-conab-precos','sync-detran-go','sync-mpgo-atuacao','sync-tjgo-processos','sync-diarias-camara','sync-folha-camara']) nome;
SELECT public.fixture_assert(count(*)=10 AND NOT bool_or(headers ? 'x-cron-secret') AND bool_and(headers->>'Authorization' LIKE 'Bearer %'),
  'quem já recebia 401 segue sem o segredo') FROM public.fixture_requests;
DO $$
BEGIN
 PERFORM public.invoke_edge_function('../x');
 RAISE EXCEPTION 'aceitou nome inválido';
EXCEPTION WHEN raise_exception THEN
 PERFORM public.fixture_assert(SQLERRM='nome de função inválido','nome inválido recusado: '||SQLERRM);
END $$;
