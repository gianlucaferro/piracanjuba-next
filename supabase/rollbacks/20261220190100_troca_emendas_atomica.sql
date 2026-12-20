-- Sem esta função, o sync-emendas novo falha ao gravar anos depois de 2026 e não altera nada.
drop function if exists public.trocar_emendas_estaduais(integer, jsonb);
