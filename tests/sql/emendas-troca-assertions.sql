-- Troca da carga de emendas estaduais, como a coleta chama: com o papel service_role.
-- Roda depois de 20261219230400_tentativas_painel.sql.
SELECT public.fixture_assert(has_function_privilege(papel,'public.trocar_emendas_estaduais(jsonb)','EXECUTE')=(papel='service_role'),papel||' e a troca de emendas')
FROM unnest(ARRAY['anon','authenticated','service_role']) papel;

CREATE FUNCTION public.fixture_carga(quantas int, nome text) RETURNS jsonb LANGUAGE sql AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('parlamentar_nome','Fulano de Tal','ano',2023,'valor_empenhado',1500.5,'valor_pago',0,'objeto',nome||' '||n)),'[]')
 FROM generate_series(1,quantas) n;
$$;
-- Cada linha com o próprio milissegundo, como gravava a versão anterior da coleta.
CREATE FUNCTION public.fixture_gravadas(quantas int, nome text, quando timestamptz, fonte text DEFAULT 'https://dadosabertos.go.gov.br/dataset/emendas-parlamentares', esfera text DEFAULT 'estadual', pago numeric DEFAULT NULL)
RETURNS void LANGUAGE sql AS $$
 INSERT INTO public.emendas_parlamentares(parlamentar_nome,parlamentar_esfera,ano,objeto,fonte_url,atualizado_em,valor_pago)
 SELECT 'Fulano de Tal',esfera,2023,nome||' '||n,fonte,quando+n*interval '1 millisecond',pago FROM generate_series(1,quantas) n;
$$;
-- Quantas linhas há de cada carga, pelo primeiro nome do objeto.
CREATE FUNCTION public.fixture_emendas() RETURNS jsonb LANGUAGE sql AS $$
 SELECT coalesce(jsonb_object_agg(nome,n),'{}') FROM (SELECT split_part(objeto,' ',1), count(*) FROM public.emendas_parlamentares GROUP BY 1) t(nome,n);
$$;
-- A troca falha com este aviso e nenhuma linha muda.
CREATE FUNCTION public.fixture_recusa(carga jsonb, aviso text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE antes jsonb:=(SELECT jsonb_agg(e ORDER BY id) FROM public.emendas_parlamentares e);
BEGIN
 BEGIN
  PERFORM public.trocar_emendas_estaduais(carga);
 EXCEPTION WHEN OTHERS THEN
  PERFORM public.fixture_assert(sqlerrm LIKE aviso,'aviso inesperado: '||sqlerrm);
  PERFORM public.fixture_assert(antes IS NOT DISTINCT FROM (SELECT jsonb_agg(e ORDER BY id) FROM public.emendas_parlamentares e),'recusa não muda nada');
  RETURN;
 END;
 RAISE EXCEPTION 'Assertion: a troca devia ter sido recusada';
END; $$;

SET ROLE service_role;
DO $$
DECLARE quantas int;
BEGIN
 PERFORM public.fixture_assert(public.trocar_emendas_estaduais(public.fixture_carga(5,'Nova'))=5,'primeira carga entra na tabela vazia');
 PERFORM public.fixture_assert(count(*)=5 AND count(DISTINCT atualizado_em)=1 AND bool_and(parlamentar_esfera='estadual' AND valor_empenhado=1500.5
  AND fonte_url='https://dadosabertos.go.gov.br/dataset/emendas-parlamentares'),'a carga entra completa') FROM public.emendas_parlamentares;

 -- Fonte vazia ou com menos da metade da maior carga gravada é falha da fonte, não emenda cancelada.
 DELETE FROM public.emendas_parlamentares;
 PERFORM public.fixture_recusa('[]','%0 emendas%nada foi trocado');
 PERFORM public.fixture_gravadas(10,'Sobra','2026-07-01 05:00Z'), public.fixture_gravadas(10,'Atual','2026-10-01 05:00Z');
 PERFORM public.fixture_recusa('[]','%0 emendas%10 gravadas%nada foi trocado');
 PERFORM public.fixture_recusa(NULL,'%0 emendas%nada foi trocado');
 PERFORM public.fixture_recusa(public.fixture_carga(4,'Nova'),'%4 emendas%10 gravadas%nada foi trocado');
 -- Uma linha que o banco não aceita derruba a troca inteira.
 PERFORM public.fixture_recusa(public.fixture_carga(9,'Nova')||'[{"ano":2023}]','%parlamentar_nome%');
 -- Duas cargas que a versão anterior deixou viram uma.
 PERFORM public.fixture_assert(public.trocar_emendas_estaduais(public.fixture_carga(5,'Nova'))=5 AND public.fixture_emendas()='{"Nova":5}','duas cargas viram uma');

 -- A mesma carga gravada duas vezes no mesmo instante, por duas coletas da versão anterior, conta uma vez.
 DELETE FROM public.emendas_parlamentares;
 PERFORM public.fixture_gravadas(10,'Dobrada','2026-10-01 05:00Z'), public.fixture_gravadas(10,'Dobrada','2026-10-01 05:00:02Z');
 PERFORM public.fixture_recusa(public.fixture_carga(4,'Nova'),'%10 gravadas%');
 PERFORM public.trocar_emendas_estaduais(public.fixture_carga(9,'Nova'));
 PERFORM public.fixture_assert(public.fixture_emendas()='{"Nova":9}','carga dobrada volta a ser uma');

 -- Três versões das mesmas dez emendas no mesmo dia, com o pagamento atualizado, contam dez: nove recuperam a tabela, e quatro não.
 DELETE FROM public.emendas_parlamentares;
 PERFORM public.fixture_gravadas(10,'Versao','2026-10-01 05:00Z',pago=>0), public.fixture_gravadas(10,'Versao','2026-10-01 06:00Z',pago=>500), public.fixture_gravadas(10,'Versao','2026-10-01 07:00Z',pago=>900);
 PERFORM public.fixture_recusa(public.fixture_carga(4,'Nova'),'%10 gravadas%');
 -- A carga nova se mede do mesmo jeito: a mesma emenda em dez linhas é uma.
 PERFORM public.fixture_recusa((SELECT jsonb_agg(public.fixture_carga(1,'Nova')->0||jsonb_build_object('valor_pago',n)) FROM generate_series(1,10) n),'%1 emendas%10 gravadas%');
 PERFORM public.fixture_assert(public.trocar_emendas_estaduais(public.fixture_carga(9,'Nova'))=9 AND public.fixture_emendas()='{"Nova":9}','versões do mesmo dia não travam a recuperação');

 -- Linha avulsa mais nova que a carga não abre a conferência.
 DELETE FROM public.emendas_parlamentares;
 PERFORM public.fixture_gravadas(40,'Atual','2026-10-01 05:00Z'), public.fixture_gravadas(1,'Avulsa','2026-11-05 14:00Z');
 FOREACH quantas IN ARRAY ARRAY[1,19] LOOP PERFORM public.fixture_recusa(public.fixture_carga(quantas,'Nova'),'%40 gravadas%'); END LOOP;
 PERFORM public.trocar_emendas_estaduais(public.fixture_carga(39,'Nova'));
 PERFORM public.fixture_assert(public.fixture_emendas()='{"Nova":39}','a avulsa sai com a carga antiga');

 -- A troca cobre as duas fontes estaduais, aceita carga maior e não mexe no resto da tabela.
 DELETE FROM public.emendas_parlamentares;
 PERFORM public.fixture_gravadas(3,'Federal','2026-10-01 05:00Z',esfera=>'federal'), public.fixture_gravadas(2,'Manual','2026-10-01 05:00Z','https://piracanjuba.go.gov.br/emendas'),
  public.fixture_gravadas(2,'Semfonte','2026-10-01 05:00Z',NULL), public.fixture_gravadas(4,'Sislog','2026-10-01 05:00Z','https://sislog.go.gov.br/emendas'),
  public.fixture_gravadas(120,'Antiga','2026-10-01 05:00Z');
 PERFORM public.trocar_emendas_estaduais(public.fixture_carga(150,'Nova'));
 PERFORM public.fixture_assert(public.fixture_emendas()='{"Federal":3,"Manual":2,"Semfonte":2,"Nova":150}','só as fontes da coleta são trocadas');

 -- Ponto de partida da prova de coletas sobrepostas do script.
 DELETE FROM public.emendas_parlamentares;
 PERFORM public.fixture_gravadas(10,'Antiga','2026-10-01 05:00Z');
END $$;
RESET ROLE;
