-- Rollback de 20261208230000_camara_despesas_um_por_empenho.
-- Remove o índice único. As cópias apagadas não voltam por aqui: eram repetições do sync. Se for
-- preciso reinseri-las, o backup completo das linhas de 2026 antes da limpeza está em
-- ~/dev/claude-code/output/piracanjuba-camara-despesas-20261208/backup/ (JSON, fora do Git).
-- Voltar o código antigo do sync sem o índice recria as repetições nos meses curtos.
drop index if exists public.camara_despesas_ano_descricao_key;
