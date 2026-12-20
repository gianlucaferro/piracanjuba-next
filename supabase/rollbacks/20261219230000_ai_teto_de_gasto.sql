-- Volta do teto de gasto. Rodar só DEPOIS de republicar as funções anteriores: as novas param de
-- gerar por IA quando não encontram ai_gasto_reservar. Apaga o histórico de gasto por função.
begin;
set local lock_timeout = '5s';
drop function if exists public.ai_gasto_reservar(text, text, numeric);
drop function if exists public.ai_gasto_acertar(uuid, numeric);
drop table if exists public.ai_gasto_avisos;
drop table if exists public.ai_gasto_reservas;
drop table if exists public.ai_gasto_diario;
drop table if exists public.ai_gasto_tetos;
commit;
