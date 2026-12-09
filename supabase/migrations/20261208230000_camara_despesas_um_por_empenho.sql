-- Despesas da Câmara: uma linha por empenho no ano.
-- Até 2026-12-08 o sync-camara-despesas buscava o que já existia no mês até o dia 31. Nos meses
-- curtos a data não existe, a consulta falhava sem aviso e o mês inteiro era gravado de novo a cada
-- execução do cron diário: em 2026, 30.187 linhas para 586 empenhos, enquanto o portal da Câmara
-- mostra cada empenho uma vez. A chave também deixava de fora o número do empenho, e cada correção
-- da Câmara no credor ou na data virava outra linha.
-- Fica a versão mais recente de cada empenho (a que a fonte mostra hoje). O índice único impede a
-- volta das cópias. Backup das linhas de 2026 antes da limpeza:
-- ~/dev/claude-code/output/piracanjuba-camara-despesas-20261208/backup/ (fora do Git).
begin;
lock table public.camara_despesas in share row exclusive mode;

with ordenadas as (
  select id,
         row_number() over (partition by ano, descricao order by updated_at desc, id desc) as posicao
  from public.camara_despesas
  where descricao is not null
)
delete from public.camara_despesas d
using ordenadas o
where d.id = o.id
  and o.posicao > 1;

create unique index if not exists camara_despesas_ano_descricao_key
  on public.camara_despesas (ano, descricao)
  where descricao is not null;

commit;
