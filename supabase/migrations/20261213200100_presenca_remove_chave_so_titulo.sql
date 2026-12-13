-- Presença por sessão, etapa 2 de 2 (2026-12-13): tira as duas chaves antigas, iguais entre si,
-- de título + vereador. Aplicar só depois de publicar as rotinas sync-presenca-sessoes,
-- sync-presenca-centi e sync-presenca-atas com a chave nova (título + data + vereador).
-- Desfazer (só funciona enquanto não houver duas sessões de mesmo título com o mesmo vereador):
--   alter table public.presenca_sessoes add constraint presenca_sessoes_sessao_vereador_unique unique (sessao_titulo, vereador_nome);
--   alter table public.presenca_sessoes add constraint presenca_sessoes_titulo_vereador_unique unique (sessao_titulo, vereador_nome);
alter table public.presenca_sessoes drop constraint if exists presenca_sessoes_sessao_vereador_unique;
alter table public.presenca_sessoes drop constraint if exists presenca_sessoes_titulo_vereador_unique;
