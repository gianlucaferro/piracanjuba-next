-- Roda depois de 20261219230100_cron_envia_segredo.sql.
SELECT public.fixture_assert(NOT has_function_privilege(papel,'public.invoke_edge_function(text)','EXECUTE'),papel||' não dispara rotina')
FROM unnest(ARRAY['anon','authenticated']) papel;
SELECT public.fixture_assert(has_function_privilege('service_role','public.invoke_edge_function(text)','EXECUTE'),'rotina interna preservada');
TRUNCATE public.fixture_requests;
SELECT public.invoke_edge_function('send-weekly-digest');
SELECT public.fixture_assert(count(*)=1,'o e-mail semanal gera um pedido só') FROM public.fixture_requests;
SELECT public.fixture_assert(url LIKE '%.supabase.co/functions/v1/send-weekly-digest' AND headers->>'x-cron-secret'='fixture-internal'
  AND headers->>'Authorization' LIKE 'Bearer %' AND body='{}'::jsonb AND timeout_ms=60000,'cron manda o segredo só ao projeto') FROM public.fixture_requests;
TRUNCATE public.fixture_requests;
SELECT public.invoke_edge_function(nome) FROM unnest(ARRAY['sync-agro','sync-processos-escavador','sync-atos-camara']) nome;
SELECT public.fixture_assert(count(*)=3 AND NOT bool_or(headers ? 'x-cron-secret') AND bool_and(headers->>'Authorization' LIKE 'Bearer %'),
  'fora da lista, o pedido segue como era e sem o segredo') FROM public.fixture_requests;
DO $$
DECLARE nome text;
BEGIN
 FOREACH nome IN ARRAY ARRAY['../x','a/b','x?y=1','A','',NULL,'x@exemplo.com'] LOOP
  BEGIN
   PERFORM public.invoke_edge_function(nome);
   RAISE EXCEPTION 'aceitou %', nome;
  EXCEPTION WHEN raise_exception THEN
   PERFORM public.fixture_assert(SQLERRM='nome de função inválido','nome recusado: '||coalesce(nome,'nulo')||' / '||SQLERRM);
  END;
 END LOOP;
 UPDATE public.app_settings SET value=' ' WHERE key='cron_secret';
 BEGIN
  PERFORM public.invoke_edge_function('backfill-atos-resumos');
  RAISE EXCEPTION 'chamou sem segredo';
 EXCEPTION WHEN raise_exception THEN
  PERFORM public.fixture_assert(SQLERRM LIKE 'cron_secret%','sem segredo não chama: '||SQLERRM);
 END;
 UPDATE public.app_settings SET value='fixture-internal' WHERE key='cron_secret';
END $$;
SELECT public.fixture_assert(count(*)=3,'nome inválido não gera pedido') FROM public.fixture_requests;
