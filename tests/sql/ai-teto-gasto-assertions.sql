-- Roda depois de 20261219230000_ai_teto_de_gasto.sql.
SELECT public.fixture_assert(NOT has_function_privilege('anon','public.ai_gasto_reservar(text,text,numeric)','EXECUTE'),'anon não reserva gasto');
SELECT public.fixture_assert(NOT has_function_privilege('authenticated','public.ai_gasto_acertar(uuid,numeric)','EXECUTE'),'usuário não acerta gasto');
SELECT public.fixture_assert(has_function_privilege('service_role','public.ai_gasto_reservar(text,text,numeric)','EXECUTE')
  AND has_function_privilege('service_role','public.ai_gasto_acertar(uuid,numeric)','EXECUTE'),'função interna reserva e acerta');
SELECT public.fixture_assert(bool_and(prosecdef AND proconfig=ARRAY['search_path=pg_catalog']),'search_path fixo')
FROM pg_proc WHERE proname IN ('ai_gasto_reservar','ai_gasto_acertar');
-- Quem espera a trava na virada do dia tem de contar no dia em que a obteve.
SELECT public.fixture_assert(strpos(prosrc,'for update')>0 AND strpos(prosrc,'clock_timestamp()')>strpos(prosrc,'for update')
  AND strpos(prosrc,'now() at time zone')=0,'dia calculado depois da trava') FROM pg_proc WHERE proname='ai_gasto_reservar';
SELECT public.fixture_assert(NOT has_table_privilege(papel,tabela,privilegio),papel||' sem '||privilegio||' em '||tabela)
FROM unnest(ARRAY['anon','authenticated']) papel, unnest(ARRAY['public.ai_gasto_tetos','public.ai_gasto_diario','public.ai_gasto_avisos','public.ai_gasto_reservas']) tabela,
     unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE']) privilegio;
SELECT public.fixture_assert(count(*)=4 AND bool_and(relrowsecurity),'RLS ligada')
FROM pg_class WHERE relname IN ('ai_gasto_tetos','ai_gasto_diario','ai_gasto_avisos','ai_gasto_reservas');
-- Escopo sem teto cadastrado recusa tudo: cada um que o código usa precisa estar aqui.
SELECT public.fixture_assert((SELECT jsonb_object_agg(escopo,ARRAY[usd_dia,usd_mes]) FROM public.ai_gasto_tetos)
  ='{"anthropic:publico":[2,20],"anthropic:rotina":[5,60],"openrouter:publico":[1,10],"openrouter:rotina":[1,15],"gemini:publico":[0.5,5],"gemini:rotina":[1,15],"placas:publico":[3,30]}'::jsonb,'tetos de cada escopo');
SELECT public.fixture_assert((public.ai_gasto_reservar('gemini:publico','transcribe-audio',0.01)->>'permitido')::boolean,'transcrição reserva');
SELECT public.fixture_assert((public.ai_gasto_reservar('gemini:rotina','batch-categorize-leis',0.01)->>'permitido')::boolean,'rotina do Gemini reserva');

DO $$
DECLARE r jsonb; a jsonb; hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
 fim_do_mes date := (date_trunc('month',hoje)+interval '1 month - 1 day')::date;
BEGIN
 DELETE FROM public.ai_gasto_avisos; DELETE FROM public.ai_gasto_reservas; DELETE FROM public.ai_gasto_diario;
 UPDATE public.ai_gasto_tetos SET usd_dia=1, usd_mes=3 WHERE escopo='anthropic:publico';

 a:=public.ai_gasto_reservar('anthropic:publico','a',0.5);
 PERFORM public.fixture_assert((a->>'permitido')::boolean AND NOT (a->>'alertar')::boolean,'abaixo de 80% passa sem aviso');
 r:=public.ai_gasto_reservar('anthropic:publico','a',0.2);
 PERFORM public.ai_gasto_acertar((a->>'id')::uuid,0.1);
 PERFORM public.fixture_assert((SELECT usd=0.3 AND pedidos=2 FROM public.ai_gasto_diario WHERE funcao='a'),'acerto troca a reserva pelo gasto real');
 PERFORM public.ai_gasto_acertar((a->>'id')::uuid,0.1);
 PERFORM public.ai_gasto_acertar((a->>'id')::uuid,0);
 PERFORM public.ai_gasto_acertar(gen_random_uuid(),0);
 PERFORM public.ai_gasto_acertar(NULL,0);
 PERFORM public.fixture_assert((SELECT usd=0.3 FROM public.ai_gasto_diario WHERE funcao='a'),'acerto repetido ou de reserva desconhecida não muda nada');
 PERFORM public.ai_gasto_acertar((r->>'id')::uuid,'NaN');
 PERFORM public.ai_gasto_acertar((r->>'id')::uuid,-5);
 PERFORM public.ai_gasto_acertar((r->>'id')::uuid,NULL);
 PERFORM public.fixture_assert((SELECT usd=0.3 FROM public.ai_gasto_diario WHERE funcao='a'),'acerto inválido não muda o saldo');
 PERFORM public.ai_gasto_acertar((r->>'id')::uuid,0);
 PERFORM public.fixture_assert((SELECT usd=0.1 FROM public.ai_gasto_diario WHERE funcao='a'),'acerto inválido não consome a reserva');

 r:=public.ai_gasto_reservar('anthropic:publico','b',0.75);
 PERFORM public.fixture_assert((r->>'permitido')::boolean AND (r->>'alertar')::boolean AND r->>'limite'='dia','80% do teto avisa');
 r:=public.ai_gasto_reservar('anthropic:publico','b',0.05);
 PERFORM public.fixture_assert((r->>'permitido')::boolean AND NOT (r->>'alertar')::boolean,'um aviso de teto perto por dia');
 r:=public.ai_gasto_reservar('anthropic:publico','b',0.2);
 PERFORM public.fixture_assert(NOT (r->>'permitido')::boolean AND r->>'motivo'='dia' AND r->>'id' IS NULL,'soma das funções passa do dia');
 PERFORM public.fixture_assert((r->>'alertar')::boolean,'o bloqueio avisa mesmo depois do aviso de teto perto');
 r:=public.ai_gasto_reservar('anthropic:publico','b',0.2);
 PERFORM public.fixture_assert(NOT (r->>'alertar')::boolean,'um aviso de bloqueio por dia');
 PERFORM public.fixture_assert((SELECT usd=0.8 AND bloqueados=2 FROM public.ai_gasto_diario WHERE funcao='b'),'bloqueado não soma gasto');
 r:=public.ai_gasto_reservar('anthropic:rotina','b',0.2);
 PERFORM public.fixture_assert((r->>'permitido')::boolean,'público no teto não para a rotina');

 -- Qualquer dia do mês conta no mês; o mês passado, não.
 DELETE FROM public.ai_gasto_diario;
 INSERT INTO public.ai_gasto_diario(dia,escopo,funcao,usd) VALUES
  (date_trunc('month',hoje)::date-1,'anthropic:publico','c',50);
 r:=public.ai_gasto_reservar('anthropic:publico','c',0.1);
 PERFORM public.fixture_assert((r->>'permitido')::boolean,'mês passado não conta');
 UPDATE public.ai_gasto_tetos SET usd_mes=0.15 WHERE escopo='anthropic:publico';
 r:=public.ai_gasto_reservar('anthropic:publico','c',0.1);
 PERFORM public.fixture_assert(r->>'motivo'='mes' AND r->>'limite'='mes' AND (r->>'usd_mes')::numeric=0.1,'teto do mês');
 DELETE FROM public.ai_gasto_diario;
 INSERT INTO public.ai_gasto_diario(dia,escopo,funcao,usd) VALUES
  (CASE WHEN hoje=fim_do_mes THEN hoje-1 ELSE fim_do_mes END,'anthropic:publico','c',0.1);
 r:=public.ai_gasto_reservar('anthropic:publico','c',0.1);
 PERFORM public.fixture_assert(r->>'motivo'='mes','o mês é somado inteiro');

 -- O valor comparado com o teto é o mesmo que fica gravado.
 DELETE FROM public.ai_gasto_diario;
 UPDATE public.ai_gasto_tetos SET usd_dia=0.008, usd_mes=20 WHERE escopo='anthropic:publico';
 PERFORM public.ai_gasto_reservar('anthropic:publico','p',0.0040004);
 r:=public.ai_gasto_reservar('anthropic:publico','p',0.004);
 PERFORM public.fixture_assert(NOT (r->>'permitido')::boolean AND (SELECT usd=0.004001 FROM public.ai_gasto_diario WHERE funcao='p'),'arredonda para cima antes de comparar');

 -- Reserva que nunca foi acertada não fica para sempre, e acertar depois da meia-noite ajusta o dia certo.
 DELETE FROM public.ai_gasto_diario; DELETE FROM public.ai_gasto_reservas;
 UPDATE public.ai_gasto_tetos SET usd_dia=1 WHERE escopo='anthropic:publico';
 INSERT INTO public.ai_gasto_diario(dia,escopo,funcao,usd) VALUES (hoje-1,'anthropic:publico','o',0.5);
 INSERT INTO public.ai_gasto_reservas(id,dia,escopo,funcao,usd) VALUES
  ('00000000-0000-4000-8000-000000000001',hoje-1,'anthropic:publico','o',0.5),
  ('00000000-0000-4000-8000-000000000002',hoje-2,'anthropic:publico','o',0.5);
 PERFORM public.ai_gasto_reservar('anthropic:publico','o',0.1);
 PERFORM public.fixture_assert((SELECT min(dia)=hoje-1 FROM public.ai_gasto_reservas),'reserva antiga é apagada');
 PERFORM public.ai_gasto_acertar('00000000-0000-4000-8000-000000000001',0.2);
 PERFORM public.fixture_assert((SELECT usd=0.2 FROM public.ai_gasto_diario WHERE funcao='o' AND dia=hoje-1)
  AND (SELECT usd=0.1 FROM public.ai_gasto_diario WHERE funcao='o' AND dia=hoje),'acerto vale no dia da reserva');

 FOREACH r IN ARRAY ARRAY[
  public.ai_gasto_reservar('anthropic:publico','x',NULL), public.ai_gasto_reservar('anthropic:publico','x',0),
  public.ai_gasto_reservar('anthropic:publico','x',-1), public.ai_gasto_reservar('anthropic:publico','x','NaN'),
  public.ai_gasto_reservar('anthropic:publico','x',5.01), public.ai_gasto_reservar('inventado','x',0.1),
  public.ai_gasto_reservar(NULL,'x',0.1)]
 LOOP PERFORM public.fixture_assert(r->>'motivo'='invalido' AND NOT (r->>'permitido')::boolean,'pedido inválido negado'); END LOOP;

 -- Deixa um único espaço de US$ 0,10 para a prova de concorrência do script.
 DELETE FROM public.ai_gasto_diario;
 UPDATE public.ai_gasto_tetos SET usd_dia=0.1, usd_mes=20 WHERE escopo='anthropic:publico';
END $$;
