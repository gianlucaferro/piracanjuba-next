SELECT public.fixture_assert(public.trocar_emendas_estaduais(2027, '[{"parlamentar_nome":"A","valor_pago":10},{"parlamentar_nome":"B","valor_pago":20}]') = 2, 'ano novo entra inteiro');
SELECT public.fixture_assert(public.trocar_emendas_estaduais(2027, '[{"parlamentar_nome":"A","valor_pago":10}]') = 0, 'fonte incompleta não troca');
DO $$
BEGIN
  PERFORM public.trocar_emendas_estaduais(2027, '[{"parlamentar_nome":"A","valor_pago":90},{"parlamentar_nome":null,"valor_pago":20}]');
  RAISE EXCEPTION 'aceitou linha sem nome';
EXCEPTION WHEN not_null_violation THEN NULL;
END $$;
DO $$
BEGIN
  PERFORM public.trocar_emendas_estaduais(2026, '[{"parlamentar_nome":"A","valor_pago":90}]');
  RAISE EXCEPTION 'trocou ano conferido' USING errcode = 'XX000';
EXCEPTION WHEN raise_exception THEN NULL;
END $$;
SELECT public.fixture_assert(count(*) = 2 AND sum(valor_pago) = 30, 'falha e recusa deixam o ano como estava') FROM public.emendas_parlamentares;
SELECT public.fixture_assert(NOT has_function_privilege(r, 'public.trocar_emendas_estaduais(integer,jsonb)', 'execute'), r || ' não executa a troca') FROM unnest(ARRAY['anon', 'authenticated']) r;
