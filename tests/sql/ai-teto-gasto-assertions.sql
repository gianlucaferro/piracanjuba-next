-- Roda depois de 20261219230000_ai_teto_de_gasto.sql.
SELECT public.fixture_assert(NOT has_function_privilege('anon','public.ai_gasto_reservar(text,text,numeric)','EXECUTE'),'anon não reserva gasto');
SELECT public.fixture_assert(NOT has_function_privilege('authenticated','public.ai_gasto_acertar(date,text,text,numeric,numeric)','EXECUTE'),'usuário não acerta gasto');
SELECT public.fixture_assert(has_function_privilege('service_role','public.ai_gasto_reservar(text,text,numeric)','EXECUTE'),'função interna reserva');
SELECT public.fixture_assert(NOT has_table_privilege(papel,tabela,privilegio),papel||' sem '||privilegio||' em '||tabela)
FROM unnest(ARRAY['anon','authenticated']) papel, unnest(ARRAY['public.ai_gasto_tetos','public.ai_gasto_diario','public.ai_gasto_avisos']) tabela,
     unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE']) privilegio;
SELECT public.fixture_assert(bool_and(relrowsecurity),'RLS ligada') FROM pg_class WHERE relname IN ('ai_gasto_tetos','ai_gasto_diario','ai_gasto_avisos');

DO $$
DECLARE r jsonb; hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
 DELETE FROM public.ai_gasto_avisos; DELETE FROM public.ai_gasto_diario;
 UPDATE public.ai_gasto_tetos SET usd_dia=1, usd_mes=3 WHERE escopo='anthropic:publico';

 r:=public.ai_gasto_reservar('anthropic:publico','a',0.5);
 PERFORM public.fixture_assert((r->>'permitido')::boolean AND NOT (r->>'alertar')::boolean,'abaixo de 80% passa sem aviso');
 PERFORM public.ai_gasto_acertar(hoje,'anthropic:publico','a',0.5,0.1);
 PERFORM public.fixture_assert((SELECT usd=0.1 AND pedidos=1 FROM public.ai_gasto_diario WHERE funcao='a'),'acerto troca a reserva pelo gasto real');

 r:=public.ai_gasto_reservar('anthropic:publico','b',0.75);
 PERFORM public.fixture_assert((r->>'permitido')::boolean AND (r->>'alertar')::boolean,'80% do teto avisa');
 r:=public.ai_gasto_reservar('anthropic:publico','b',0.2);
 PERFORM public.fixture_assert(NOT (r->>'permitido')::boolean AND r->>'motivo'='dia','soma das funções passa do dia');
 PERFORM public.fixture_assert(NOT (r->>'alertar')::boolean,'um aviso por dia');
 PERFORM public.fixture_assert((SELECT usd=0.75 AND bloqueados=1 FROM public.ai_gasto_diario WHERE funcao='b'),'bloqueado não soma gasto');
 r:=public.ai_gasto_reservar('anthropic:rotina','b',0.2);
 PERFORM public.fixture_assert((r->>'permitido')::boolean,'público no teto não para a rotina');

 -- Gasto do dia 1 do mês conta no mês; o do mês passado, não.
 DELETE FROM public.ai_gasto_diario;
 INSERT INTO public.ai_gasto_diario(dia,escopo,funcao,usd) VALUES
  (date_trunc('month',hoje)::date-1,'anthropic:publico','c',50);
 r:=public.ai_gasto_reservar('anthropic:publico','c',0.1);
 PERFORM public.fixture_assert((r->>'permitido')::boolean,'mês passado não conta');
 UPDATE public.ai_gasto_tetos SET usd_mes=0.15 WHERE escopo='anthropic:publico';
 r:=public.ai_gasto_reservar('anthropic:publico','c',0.1);
 PERFORM public.fixture_assert(r->>'motivo'='mes','teto do mês');

 FOREACH r IN ARRAY ARRAY[
  public.ai_gasto_reservar('anthropic:publico','x',NULL), public.ai_gasto_reservar('anthropic:publico','x',0),
  public.ai_gasto_reservar('anthropic:publico','x',-1), public.ai_gasto_reservar('anthropic:publico','x','NaN'),
  public.ai_gasto_reservar('anthropic:publico','x',5.01), public.ai_gasto_reservar('inventado','x',0.1),
  public.ai_gasto_reservar(NULL,'x',0.1)]
 LOOP PERFORM public.fixture_assert(r->>'motivo'='invalido' AND NOT (r->>'permitido')::boolean,'pedido inválido negado'); END LOOP;
 PERFORM public.ai_gasto_acertar(hoje,'anthropic:publico','c',0,'NaN');
 PERFORM public.ai_gasto_acertar(hoje,'anthropic:publico','c',0,-5);
 PERFORM public.fixture_assert((SELECT usd=0.1 FROM public.ai_gasto_diario WHERE funcao='c' AND dia=hoje),'acerto inválido não muda o saldo');

 -- Deixa um único espaço de US$ 0,10 para a prova de concorrência do script.
 DELETE FROM public.ai_gasto_diario;
 UPDATE public.ai_gasto_tetos SET usd_dia=0.1, usd_mes=20 WHERE escopo='anthropic:publico';
END $$;
