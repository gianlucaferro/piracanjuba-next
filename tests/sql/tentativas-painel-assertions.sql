-- Roda depois de 20261219230400_tentativas_painel.sql.
SELECT public.fixture_assert(NOT has_function_privilege(papel,funcao,'EXECUTE'),papel||' não chama '||funcao)
FROM unnest(ARRAY['anon','authenticated']) papel,
     unnest(ARRAY['public.painel_tentativa_reservar(text,text)','public.painel_tentativa_devolver(uuid)','public.painel_tentativa_acertou(uuid)']) funcao;
SELECT public.fixture_assert(has_function_privilege('service_role',funcao,'EXECUTE'),'função interna chama '||funcao)
FROM unnest(ARRAY['public.painel_tentativa_reservar(text,text)','public.painel_tentativa_devolver(uuid)','public.painel_tentativa_acertou(uuid)']) funcao;
SELECT public.fixture_assert(NOT has_table_privilege(papel,tabela,privilegio),papel||' sem '||privilegio||' em '||tabela)
FROM unnest(ARRAY['anon','authenticated']) papel, unnest(ARRAY['public.painel_tentativas','public.painel_origens_certas']) tabela,
     unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE']) privilegio;
SELECT public.fixture_assert(count(*)=2 AND bool_and(relrowsecurity),'RLS ligada nas duas tabelas')
FROM pg_class WHERE oid IN ('public.painel_tentativas'::regclass,'public.painel_origens_certas'::regclass);
SELECT public.fixture_assert(is_nullable='YES','log de CPF aceita registro sem o número completo')
FROM information_schema.columns WHERE table_name='admin_cpf_consulta_log' AND column_name='cpf_completo';
SELECT public.fixture_assert(cpf_completo='registro antigo','registro antigo do log preservado') FROM public.admin_cpf_consulta_log;

DO $$
DECLARE r jsonb; i int; escopo_nome text;
BEGIN
 DELETE FROM public.painel_tentativas;
 FOREACH escopo_nome IN ARRAY ARRAY['admin-login','nepotismo-analise'] LOOP
  FOR i IN 1..5 LOOP
   r:=public.painel_tentativa_reservar(escopo_nome,'casa');
   PERFORM public.fixture_assert((r->>'permitido')::boolean AND (r->>'id') IS NOT NULL,'cinco erros cabem em '||escopo_nome);
  END LOOP;
  PERFORM public.fixture_assert(public.painel_tentativa_reservar(escopo_nome,'casa')='{"permitido":false,"motivo":"origem"}'::jsonb,'sexta é recusada em '||escopo_nome);
  PERFORM public.fixture_assert((public.painel_tentativa_reservar(escopo_nome,'outra')->>'permitido')::boolean,'outra origem segue livre');
 END LOOP;
 PERFORM public.fixture_assert(count(*)=12,'recusa não aumenta a contagem') FROM public.painel_tentativas;

 -- Acertos seguidos devolvem a vaga, nunca bloqueiam e guardam uma linha só, com o hash da origem.
 DELETE FROM public.painel_tentativas;
 FOR i IN 1..60 LOOP
  r:=public.painel_tentativa_reservar('admin-login','dono');
  PERFORM public.fixture_assert((r->>'permitido')::boolean,'quem acerta não é travado');
  PERFORM public.painel_tentativa_acertou((r->>'id')::uuid);
 END LOOP;
 PERFORM public.fixture_assert(count(*)=0,'acerto não conta como tentativa') FROM public.painel_tentativas;
 PERFORM public.fixture_assert(array_agg(origem)=ARRAY['dono'],'acerto guarda só a origem') FROM public.painel_origens_certas;
 -- Vaga devolvida sem senha certa, ou que não existe, não isenta ninguém.
 r:=public.painel_tentativa_reservar('historia-fotos','visitante');
 PERFORM public.painel_tentativa_devolver((r->>'id')::uuid);
 PERFORM public.painel_tentativa_devolver(NULL);
 PERFORM public.painel_tentativa_acertou(NULL);
 PERFORM public.painel_tentativa_acertou((r->>'id')::uuid);
 PERFORM public.fixture_assert(count(*)=1,'só senha certa registra origem') FROM public.painel_origens_certas;

 -- A janela da origem anda: erro de 16 minutos atrás não conta.
 INSERT INTO public.painel_tentativas(escopo,origem,criada_em) SELECT 'admin-login','dono',now()-interval '16 minutes' FROM generate_series(1,5);
 PERFORM public.fixture_assert((public.painel_tentativa_reservar('admin-login','dono')->>'permitido')::boolean,'libera depois de 15 minutos');

 -- Total: 50 por hora, de qualquer origem, sem misturar escopos.
 DELETE FROM public.painel_tentativas;
 INSERT INTO public.painel_tentativas(escopo,origem,criada_em) SELECT 'admin-login','origem-'||n,now()-interval '50 minutes' FROM generate_series(1,50) n;
 PERFORM public.fixture_assert(public.painel_tentativa_reservar('admin-login','nova')->>'motivo'='total','total por hora');
 PERFORM public.fixture_assert((public.painel_tentativa_reservar('nepotismo-analise','nova')->>'permitido')::boolean,'escopos separados');
 -- O dono entra mesmo com o total atingido por outras origens, e continua com cinco erros por vez.
 FOR i IN 1..5 LOOP
  PERFORM public.fixture_assert((public.painel_tentativa_reservar('admin-login','dono')->>'permitido')::boolean,'total não barra quem já acertou');
 END LOOP;
 PERFORM public.fixture_assert(public.painel_tentativa_reservar('admin-login','dono')->>'motivo'='origem','limite por origem vale para quem já acertou');
 PERFORM public.fixture_assert(public.painel_tentativa_reservar('admin-login','nova')->>'motivo'='total','as demais seguem no total');
 -- A isenção vence em 30 dias sem acerto.
 DELETE FROM public.painel_tentativas WHERE origem='dono';
 UPDATE public.painel_origens_certas SET acertou_em=now()-interval '29 days';
 PERFORM public.fixture_assert((public.painel_tentativa_reservar('admin-login','dono')->>'permitido')::boolean,'isenta até 30 dias');
 UPDATE public.painel_origens_certas SET acertou_em=now()-interval '31 days';
 PERFORM public.fixture_assert(public.painel_tentativa_reservar('admin-login','dono')->>'motivo'='total','isenção vencida');
 r:=public.painel_tentativa_reservar('nepotismo-analise','outra-rede');
 PERFORM public.painel_tentativa_acertou((r->>'id')::uuid);
 PERFORM public.fixture_assert(array_agg(origem)=ARRAY['outra-rede'],'origem vencida some no próximo acerto') FROM public.painel_origens_certas;
 DELETE FROM public.painel_tentativas WHERE origem='dono';
 UPDATE public.painel_tentativas SET criada_em=now()-interval '61 minutes' WHERE escopo='admin-login';
 PERFORM public.fixture_assert((public.painel_tentativa_reservar('admin-login','nova')->>'permitido')::boolean,'total libera depois de uma hora');

 -- Fotos da história: três envios de 8 por dia em cada origem, o dia todo, e sobra vaga para as outras. O portal para em 100.
 DELETE FROM public.painel_tentativas;
 FOR i IN 1..24 LOOP
  PERFORM public.fixture_assert((public.painel_tentativa_reservar('historia-fotos','casa')->>'permitido')::boolean,'três envios de 8 fotos');
 END LOOP;
 PERFORM public.fixture_assert(public.painel_tentativa_reservar('historia-fotos','casa')->>'motivo'='origem','25ª foto da origem');
 FOR i IN 1..139 LOOP
  UPDATE public.painel_tentativas SET criada_em=criada_em-interval '10 minutes';
  FOR n IN 1..8 LOOP
   PERFORM public.fixture_assert(public.painel_tentativa_reservar('historia-fotos','casa')->>'motivo'='origem','insistência '||i*10||' minutos depois');
  END LOOP;
 END LOOP;
 PERFORM public.fixture_assert((public.painel_tentativa_reservar('historia-fotos','morador')->>'permitido')::boolean,'sobra vaga para outra origem');
 INSERT INTO public.painel_tentativas(escopo,origem,criada_em) SELECT 'historia-fotos','origem-'||n,now()-interval '23 hours' FROM generate_series(1,75) n;
 PERFORM public.fixture_assert(public.painel_tentativa_reservar('historia-fotos','nova')->>'motivo'='total','100 fotos por dia');

 -- Retenção: o que passou de um dia some, de qualquer escopo.
 UPDATE public.painel_tentativas SET criada_em=now()-interval '25 hours';
 PERFORM public.painel_tentativa_reservar('admin-login','nova');
 PERFORM public.fixture_assert(count(*)=1,'guarda só o último dia') FROM public.painel_tentativas;

 FOREACH r IN ARRAY ARRAY[
  public.painel_tentativa_reservar('inventado','x'), public.painel_tentativa_reservar(NULL,'x'),
  public.painel_tentativa_reservar('admin-login',''), public.painel_tentativa_reservar('admin-login',NULL)]
 LOOP PERFORM public.fixture_assert(r='{"permitido":false,"motivo":"invalido"}'::jsonb,'pedido inválido negado'); END LOOP;

 -- Deixa uma única vaga no total para a prova de concorrência do script.
 DELETE FROM public.painel_tentativas;
 INSERT INTO public.painel_tentativas(escopo,origem) SELECT 'admin-login','origem-'||n FROM generate_series(1,49) n;
END $$;
