-- Volta do limite de tentativas e da troca de emendas. Rodar só DEPOIS de republicar as versões anteriores de
-- admin-login, nepotismo-analise, historia-fotos e sync-emendas: as novas respondem erro sem estas RPCs.
-- cpf_completo continua aceitando nulo: a versão anterior de admin-cpf-consulta grava do mesmo jeito,
-- e exigir o valor de novo falharia com os registros feitos sem ele.
begin;
set local lock_timeout = '5s';
drop function if exists public.painel_tentativa_reservar(text, text);
drop function if exists public.painel_tentativa_devolver(uuid);
drop function if exists public.painel_tentativa_acertou(uuid);
drop function if exists public.trocar_emendas_estaduais(jsonb);
drop table if exists public.painel_tentativas;
drop table if exists public.painel_origens_certas;
commit;
