-- Volta da migration 20261219230110: o registro de envio aceita repetição e o público grava qualquer
-- coluna de subscriptions, como em produção em 2026-12-19. Com a 20261219230500 aplicada, o privilégio
-- continua como ela deixou.
begin;
set local lock_timeout = '5s';

drop index if exists public.email_digest_log_um_por_semana;
do $$
begin
  if to_regclass('interno.grants_antes_20261219') is null then
    grant insert on public.subscriptions to anon, authenticated;
  end if;
end $$;

commit;
