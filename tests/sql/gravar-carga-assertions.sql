-- gravar_carga como as coletas chamam: com o papel service_role. Roda depois de 20261219230400_tentativas_painel.sql.
SELECT public.fixture_assert(has_function_privilege(papel,'public.gravar_carga(text,jsonb,jsonb,text[],numeric)','EXECUTE')=(papel='service_role'),papel||' e gravar_carga')
FROM unnest(ARRAY['anon','authenticated','service_role']) papel;

CREATE TABLE public.saude_indicadores(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), categoria text NOT NULL, indicador text NOT NULL, ano int NOT NULL,
 mes int, semana_epidemiologica int, valor numeric, fonte text, updated_at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX ON public.saude_indicadores(categoria,indicador,ano,coalesce(mes,0),coalesce(semana_epidemiologica,0));
CREATE TABLE public.despesas(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), data date, favorecido text, valor numeric NOT NULL, fonte_url text, updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.lei_organica_artigos(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), artigo_numero int NOT NULL, artigo_texto text NOT NULL);

-- Meses de um ano, todos com o mesmo valor, e o total do ano, que não tem mês.
CREATE FUNCTION public.fixture_indicadores(meses int, quanto numeric) RETURNS jsonb LANGUAGE sql AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('categoria','covid','indicador','mensal','ano',2024,'mes',n,'valor',quanto)),'[]')
  || jsonb_build_object('categoria','covid','indicador','anual','ano',2024,'valor',meses*quanto) FROM generate_series(1,meses) n;
$$;
CREATE FUNCTION public.fixture_troca_indicadores(carga jsonb) RETURNS int LANGUAGE sql AS $$
 SELECT public.gravar_carga('saude_indicadores',carga,p_escopo=>'{"categoria":["covid"],"indicador":["mensal","anual"]}',p_minimo=>0.5);
$$;
-- Soma dos meses e total do ano: só batem quando as linhas são da mesma coleta.
CREATE FUNCTION public.fixture_totais() RETURNS numeric[] LANGUAGE sql AS $$
 SELECT ARRAY[sum(valor) FILTER (WHERE indicador='mensal'), sum(valor) FILTER (WHERE indicador='anual')] FROM public.saude_indicadores WHERE categoria='covid';
$$;
CREATE FUNCTION public.fixture_despesas(favorecidos text[], quanto numeric DEFAULT 1000) RETURNS jsonb LANGUAGE sql AS $$
 SELECT jsonb_agg(jsonb_build_object('data','2026-02-10','favorecido',f,'valor',quanto)) FROM unnest(favorecidos) f;
$$;
CREATE FUNCTION public.fixture_completa_despesas(carga jsonb) RETURNS int LANGUAGE sql AS $$
 SELECT public.gravar_carga('despesas',carga,p_chave=>ARRAY['favorecido','data','valor']);
$$;
CREATE FUNCTION public.fixture_artigos(numeros int[], texto text) RETURNS jsonb LANGUAGE sql AS $$
 SELECT jsonb_agg(jsonb_build_object('artigo_numero',n,'artigo_texto',texto)) FROM unnest(numeros) n;
$$;
CREATE FUNCTION public.fixture_lei() RETURNS text LANGUAGE sql AS $$
 SELECT string_agg(artigo_numero||artigo_texto,',' ORDER BY artigo_numero,artigo_texto) FROM public.lei_organica_artigos;
$$;

SET ROLE service_role;
DO $$
DECLARE antes jsonb; carga jsonb; aviso text; erro text;
BEGIN
 -- Troca: sai só o que está no escopo, e entra a carga com os valores padrão da tabela.
 INSERT INTO public.saude_indicadores(categoria,indicador,ano,mes,valor) VALUES('covid','obitos_anual',2024,NULL,7),('dengue','mensal',2024,1,7);
 PERFORM public.fixture_assert(public.fixture_troca_indicadores(public.fixture_indicadores(12,1))=13,'primeira carga entra');
 PERFORM public.fixture_assert(public.fixture_troca_indicadores(public.fixture_indicadores(11,2))=12,'a seguinte troca tudo, sem deixar o mês que saiu da fonte');
 PERFORM public.fixture_assert(count(*)=14 AND count(*) FILTER (WHERE valor=7)=2 AND bool_and(id IS NOT NULL AND updated_at IS NOT NULL),'o que é de outra coleta fica') FROM public.saude_indicadores;
 PERFORM public.fixture_assert(public.fixture_totais()=ARRAY[22,22]::numeric[],'meses e ano da mesma carga');

 -- Carga vazia, com menos da metade ou com linha que o banco não aceita: erro, e nada muda.
 SELECT jsonb_agg(i ORDER BY id) INTO antes FROM public.saude_indicadores i;
 FOR carga,aviso IN VALUES ('[]'::jsonb,'%nada foi gravado%'),(NULL,'%nada foi gravado%'),(public.fixture_indicadores(4,3),'%5 linhas%12 gravadas%nada foi trocado%'),
  (public.fixture_indicadores(11,3)||'[{"categoria":"covid","indicador":"mensal","ano":2024,"mes":1,"valor":9}]','%unique%'),
  (public.fixture_indicadores(11,3)||'[{"coluna_errada":1}]','%coluna_errada%') LOOP
  erro:='aceitou a carga';
  BEGIN PERFORM public.fixture_troca_indicadores(carga); EXCEPTION WHEN OTHERS THEN erro:=sqlerrm; END;
  PERFORM public.fixture_assert(erro LIKE aviso,'devia recusar com '||aviso||', e não: '||erro);
  PERFORM public.fixture_assert(antes=(SELECT jsonb_agg(i ORDER BY id) FROM public.saude_indicadores i),'recusa não muda nada');
 END LOOP;
 PERFORM public.fixture_assert(public.fixture_troca_indicadores(public.fixture_indicadores(5,3))=6,'metade exata passa');

 -- O total do ano entra sem mês, que o índice trata como zero: a linha antiga sai, com mês nulo ou zero, e as outras ficam.
 DELETE FROM public.saude_indicadores WHERE categoria='covid';
 PERFORM public.fixture_troca_indicadores(public.fixture_indicadores(3,1));
 INSERT INTO public.saude_indicadores(categoria,indicador,ano,mes,valor) VALUES('covid','obitos_anual',2023,0,5),('covid','obitos_anual',2024,NULL,10),('hiv','obitos_anual',2024,NULL,1);
 PERFORM public.gravar_carga('saude_indicadores',jsonb_build_array(linha),p_escopo=>jsonb_build_object('categoria',jsonb_build_array('covid'),'indicador',jsonb_build_array('obitos_anual'),'ano',jsonb_build_array(linha->'ano')))
 FROM jsonb_array_elements('[{"categoria":"covid","indicador":"obitos_anual","ano":2023,"mes":null,"valor":6},{"categoria":"covid","indicador":"obitos_anual","ano":2024,"mes":null,"valor":14}]') linha;
 PERFORM public.fixture_assert(public.gravar_carga('saude_indicadores',format('[{"categoria":"hiv","indicador":"obitos_anual","ano":%s,"valor":9}]',ano)::jsonb,p_chave=>'{categoria,indicador,ano}')=entra,'hiv de '||ano)
 FROM (VALUES(2024,0),(2025,1)) v(ano,entra);
 PERFORM public.fixture_assert(string_agg(categoria||ano||'='||valor,' ' ORDER BY categoria,ano)='covid2023=6 covid2024=14 hiv2024=1 hiv2025=9','o número do ano é trocado, e o da outra coleta fica')
 FROM public.saude_indicadores WHERE indicador='obitos_anual';
 PERFORM public.fixture_assert(public.fixture_totais()=ARRAY[3,3]::numeric[],'os outros indicadores de covid ficam');

 -- Acréscimo: só o que falta, com 1000 igual a 1000.00 e vazio igual a vazio. Duas compras iguais na mesma leitura são duas.
 INSERT INTO public.despesas(data,favorecido,valor) VALUES('2026-02-10','Ana',1000.00),(NULL,'Semdata',50);
 PERFORM public.fixture_assert(public.fixture_completa_despesas(public.fixture_despesas(ARRAY['Ana','Bia','Bia'])||'[{"favorecido":"Semdata","valor":50}]')=2,'entram só as que faltam');
 PERFORM public.fixture_assert(public.fixture_completa_despesas(public.fixture_despesas(ARRAY['Ana','Bia','Bia']))=0,'repetir a leitura não grava de novo');
 PERFORM public.fixture_assert(public.fixture_completa_despesas(public.fixture_despesas(ARRAY['Ana'],1000.01))=1,'outro valor é outra despesa');
 PERFORM public.fixture_assert(count(*)=5,'cinco despesas') FROM public.despesas;

 -- Chave vazia só grava em tabela vazia; escopo vazio troca a tabela inteira; escopo por número, só os números.
 PERFORM public.fixture_assert(public.gravar_carga('lei_organica_artigos',public.fixture_artigos('{1,2}','a'),p_chave=>'{}')=2,'tabela vazia aceita');
 PERFORM public.fixture_assert(public.gravar_carga('lei_organica_artigos',public.fixture_artigos('{1,2}','b'),p_chave=>'{}')=0 AND public.fixture_lei()='1a,2a','tabela preenchida não muda');
 PERFORM public.gravar_carga('lei_organica_artigos',public.fixture_artigos('{2,3}','c'),p_escopo=>'{"artigo_numero":[2,3]}');
 PERFORM public.fixture_assert(public.fixture_lei()='1a,2c,3c','troca por número');
 PERFORM public.gravar_carga('lei_organica_artigos',public.fixture_artigos('{9}','d'),p_escopo=>'{}');
 PERFORM public.fixture_assert(public.fixture_lei()='9d','troca inteira');
 -- O escopo compara no tipo da coluna: o id em maiúsculas é o mesmo id, e 9.0 é 9.
 PERFORM public.gravar_carga('lei_organica_artigos',public.fixture_artigos('{9}','m'),p_escopo=>jsonb_build_object('id',jsonb_build_array(upper(id::text)))) FROM public.lei_organica_artigos;
 PERFORM public.fixture_assert(public.fixture_lei()='9m','id em maiúsculas');
 PERFORM public.gravar_carga('despesas',public.fixture_despesas('{Ana}',2),p_escopo=>'{"favorecido":["Ana"],"valor":[1000,1000.010]}');
 PERFORM public.fixture_assert(count(*) FILTER (WHERE favorecido='Ana')=1,'valor com outra escrita') FROM public.despesas;
 -- Os mesmos argumentos em JSON, como a API os entrega, inclusive lista vazia e escopo nulo.
 PERFORM public.fixture_assert(public.gravar_carga(a.t,a.l,p_escopo=>a.e,p_chave=>a.c)=entram,'argumentos da API: '||pedido)
 FROM (VALUES ('{"t":"lei_organica_artigos","l":[{"artigo_numero":9,"artigo_texto":"e"}],"e":null,"c":[]}',0),
  ('{"t":"lei_organica_artigos","l":[{"artigo_numero":9,"artigo_texto":"e"}],"c":["artigo_numero","artigo_texto"]}',1),
  ('{"t":"lei_organica_artigos","l":[{"artigo_numero":9,"artigo_texto":"f"}],"e":{"artigo_numero":[9]}}',1)) v(pedido,entram),
  json_to_record(pedido::json) a(t text,l jsonb,e jsonb,c text[]);
 PERFORM public.fixture_assert(public.fixture_lei()='9f','os três pedidos da API');
 DELETE FROM public.lei_organica_artigos; DELETE FROM public.despesas;
END $$;
RESET ROLE;
