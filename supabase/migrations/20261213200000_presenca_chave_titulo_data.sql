-- Presença por sessão: a chave passa a ser título + data + vereador (2026-12-13).
-- O título da lista da Câmara não traz o ano ("1ª SESSÃO EXTRAORDINÁRIA, REFERENTE AO MÊS DE
-- NOVEMBRO" vale para 2025 e 2026), e a regra antiga (título + vereador) impedia gravar a mesma
-- sessão de outro ano: a extraordinária de 2026-11-30 nunca entrou.
--
-- Etapa 1 de 2: cria a chave nova sem tirar a antiga. Todas as linhas atuais já cumprem a nova
-- (ela é mais folgada), e o código publicado antes da troca continua funcionando. NULLS NOT
-- DISTINCT mantém a proteção para linha gravada sem data, como a chave antiga fazia.
-- Desfazer: alter table public.presenca_sessoes drop constraint presenca_sessoes_titulo_data_vereador_unique;
alter table public.presenca_sessoes
  add constraint presenca_sessoes_titulo_data_vereador_unique
  unique nulls not distinct (sessao_titulo, sessao_data, vereador_nome);
