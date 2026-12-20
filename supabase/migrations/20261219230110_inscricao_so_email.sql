-- O resumo semanal envia para os 200 inscritos mais antigos. O público podia gravar created_at e furar
-- essa fila: agora só grava a coluna que o formulário envia. E o registro de envio passa a aceitar uma
-- linha por inscrito e semana, para duas execuções juntas não mandarem o mesmo e-mail.
-- Pode entrar antes ou depois da função nova e da 20261219230200, e pode ser reaplicada.
-- Volta: supabase/rollbacks/20261219230110_inscricao_so_email.sql
begin;
set local lock_timeout = '5s';

revoke insert on public.subscriptions from public, anon, authenticated;
grant insert (email) on public.subscriptions to anon, authenticated;

-- REVOKE só desfaz o que o próprio papel concedeu: se sobrar outra coluna, nada é aplicado.
do $$
declare v_abertas text;
begin
  select string_agg(distinct a.attname, ', ') into v_abertas
    from pg_catalog.pg_attribute a, unnest(array['anon', 'authenticated']) papel
   where a.attrelid = 'public.subscriptions'::regclass and a.attnum > 0 and not a.attisdropped
     and a.attname <> 'email' and has_column_privilege(papel, a.attrelid, a.attnum, 'INSERT');
  if v_abertas is not null then raise exception 'O público ainda grava em subscriptions: %', v_abertas; end if;
end $$;

-- Falha de envio (`error`) fica fora do índice e libera a semana. As linhas antigas têm o horário exato da
-- execução em period_start, então não se repetem.
create unique index if not exists email_digest_log_um_por_semana
  on public.email_digest_log (subscription_id, period_start) where status <> 'error';

commit;
