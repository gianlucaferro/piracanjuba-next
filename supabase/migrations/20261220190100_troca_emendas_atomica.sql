-- Troca das emendas estaduais de um ano numa transação só, com trava, para o sync-emendas.
-- Antes, a rotina inseria e apagava em pedidos separados: uma falha no meio, ou duas execuções juntas, dobrava o ano.
-- Rollback: supabase/rollbacks/20261220190100_troca_emendas_atomica.sql
create or replace function public.trocar_emendas_estaduais(p_ano integer, p_linhas jsonb)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_fonte constant text := 'https://dadosabertos.go.gov.br/dataset/emendas-parlamentares';
  v_novas integer;
  v_novo_pago numeric;
  v_antigas integer;
  v_antigo_pago numeric;
begin
  if p_ano is null or p_ano <= 2026 then
    raise exception 'as emendas até 2026 foram conferidas à mão e não são trocadas pela rotina';
  end if;

  -- A trava vem antes da leitura: a segunda execução espera e já enxerga o que a primeira gravou.
  lock table public.emendas_parlamentares in share row exclusive mode;

  select count(*), coalesce(sum((l ->> 'valor_pago')::numeric), 0)
    into v_novas, v_novo_pago
    from jsonb_array_elements(p_linhas) l;
  select count(*), coalesce(sum(e.valor_pago), 0)
    into v_antigas, v_antigo_pago
    from public.emendas_parlamentares e
   where e.parlamentar_esfera = 'estadual' and e.ano = p_ano and e.fonte_url = v_fonte;

  -- Fonte com menos emendas ou menos dinheiro pago do que já temos, ou linha que veio de outra conferência:
  -- o ano fica como está.
  if v_novas = 0 or v_novas < v_antigas or v_novo_pago < v_antigo_pago or exists (
    select 1 from public.emendas_parlamentares e
     where e.parlamentar_esfera = 'estadual' and e.ano = p_ano and e.fonte_url is distinct from v_fonte
  ) then
    return 0;
  end if;

  delete from public.emendas_parlamentares e
   where e.parlamentar_esfera = 'estadual' and e.ano = p_ano and e.fonte_url = v_fonte;

  insert into public.emendas_parlamentares
    (parlamentar_nome, parlamentar_esfera, valor_empenhado, valor_pago, objeto, ano, fonte_url)
  select l ->> 'parlamentar_nome', 'estadual', (l ->> 'valor_empenhado')::numeric, (l ->> 'valor_pago')::numeric,
         l ->> 'objeto', p_ano, v_fonte
    from jsonb_array_elements(p_linhas) l;

  return v_novas;
end;
$$;

revoke all on function public.trocar_emendas_estaduais(integer, jsonb) from public, anon, authenticated;
grant execute on function public.trocar_emendas_estaduais(integer, jsonb) to service_role;
