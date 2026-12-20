#!/usr/bin/env bash
# Limite de tentativas do painel, cargas das coletas e contador do WhatsApp em PostgreSQL de verdade. Sem PGHOST, sobe
# um container descartável; com PGHOST, usa esse servidor, que precisa ser vazio e temporário.
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
results="$(mktemp -d)"
container=""
cleanup() { rm -rf "$results"; [ -z "$container" ] || docker rm -f "$container" >/dev/null 2>&1 || true; }
trap cleanup EXIT
if [ -n "${PGHOST:-}" ]; then
  run_sql() { psql -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
else
  container="tentativas-painel-fixture-$$"
  docker run --rm -d --name "$container" -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17 >/dev/null
  for _ in {1..60}; do
    if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; then break; fi
    sleep 1
  done
  run_sql() { docker exec -i "$container" psql -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
fi
migration="$root/supabase/migrations/20261219230400_tentativas_painel.sql"
rollback="$root/supabase/rollbacks/20261219230400_tentativas_painel.sql"

run_sql < "$root/tests/sql/paid-endpoints-fixture.sql"
# Em produção, o padrão do schema public dá tudo a anon e authenticated.
run_sql -c "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role; ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role; ALTER ROLE service_role BYPASSRLS;"
run_sql < "$root/supabase/migrations/20260228071704_01517173-27a0-45f8-ac7b-4165af7f4d78.sql"
# A tabela do log de CPF não tem migration: esta precisa rodar com e sem ela.
run_sql < "$migration"
run_sql -c "CREATE TABLE public.admin_cpf_consulta_log(id bigint GENERATED ALWAYS AS IDENTITY, cpf_mascarado text NOT NULL, cpf_completo text NOT NULL); INSERT INTO public.admin_cpf_consulta_log(cpf_mascarado,cpf_completo) VALUES('***','registro antigo');"
run_sql < "$migration"
run_sql < "$root/tests/sql/tentativas-painel-assertions.sql"

# Oito pedidos simultâneos, de origens diferentes, disputam a última vaga do total.
pids=()
for slot in {1..8}; do
  run_sql -tAc "select public.painel_tentativa_reservar('admin-login','paralela-$slot')->>'permitido'" > "$results/total-$slot.txt" &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
[ "$(cat "$results"/total-*.txt | grep -c '^true$')" = 1 ]
# Doze da mesma origem: só cinco chegam a conferir a senha.
run_sql -c "DELETE FROM public.painel_tentativas;"
pids=()
for slot in {1..12}; do
  run_sql -tAc "select public.painel_tentativa_reservar('admin-login','mesma')->>'permitido'" > "$results/origem-$slot.txt" &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
[ "$(cat "$results"/origem-*.txt | grep -c '^true$')" = 5 ]

# Coletas de emendas sobrepostas: a segunda começa com a primeira no meio da troca, espera e troca a carga dela.
run_sql < "$root/tests/sql/emendas-troca-assertions.sql"
troca() { printf "set local role service_role; select public.trocar_emendas_estaduais(public.fixture_carga(%s, '%s'));" "$1" "$2"; }
espera() { # trava concedida (t) ou na fila (f) na tabela
  for _ in {1..100}; do
    [ "$(run_sql -tAc "select count(*) from pg_locks where relation = 'public.$2'::regclass and mode = 'ShareRowExclusiveLock' and granted = '$1'")" = 0 ] || return 0
    sleep 0.1
  done
  echo "A trava de $2 não apareceu ($1)."; exit 1
}
sobrou() { run_sql -c "select public.fixture_assert(public.fixture_emendas() = '$1', 'emendas depois de $2: ' || public.fixture_emendas()::text)" -o /dev/null; }
run_sql -o /dev/null -c "begin; $(troca 9 Primeira) select pg_sleep(6); commit" & primeira=$!
espera t emendas_parlamentares
run_sql -o /dev/null -c "begin; $(troca 8 Segunda) commit" & segunda=$!
espera f emendas_parlamentares
sobrou '{"Antiga": 10}' 'uma troca ainda aberta'
wait "$primeira"; wait "$segunda"
sobrou '{"Segunda": 8}' 'duas coletas sobrepostas'
pids=()
for slot in {1..8}; do run_sql -o /dev/null -c "begin; $(troca 9 Junta) commit" & pids+=("$!"); done
for pid in "${pids[@]}"; do wait "$pid"; done
sobrou '{"Junta": 9}' 'oito coletas juntas'

# As outras coletas, do mesmo jeito: a segunda começa com a primeira aberta, espera e decide com o que ela deixou.
run_sql < "$root/tests/sql/gravar-carga-assertions.sql"
sobrepoe() { # tabela, primeira coleta, segunda coleta
  run_sql -o /dev/null -c "begin; set local role service_role; select $2; select pg_sleep(3); commit" & local primeira=$!
  espera t "$1"
  run_sql -o /dev/null -c "begin; set local role service_role; select $3; commit" & local segunda=$!
  espera f "$1"
  wait "$primeira"; wait "$segunda"
}
confere() { run_sql -o /dev/null -c "select public.fixture_assert(($1), '$2')"; }
sobrepoe saude_indicadores "public.fixture_troca_indicadores(public.fixture_indicadores(12, 1))" "public.fixture_troca_indicadores(public.fixture_indicadores(11, 2))"
confere "public.fixture_totais() = array[22, 22]::numeric[]" "indicadores das duas coletas não se misturam"
bia="public.fixture_completa_despesas(public.fixture_despesas(array['Ana', 'Bia', 'Bia']))"
sobrepoe despesas "$bia" "$bia"
confere "select count(*) = 3 from public.despesas" "duas coletas não dobram o mês"
sobrepoe lei_organica_artigos "public.gravar_carga('lei_organica_artigos', public.fixture_artigos('{1,2}', 'a'), p_chave => '{}')" \
  "public.gravar_carga('lei_organica_artigos', public.fixture_artigos('{1,2}', 'b'), p_chave => '{}')"
confere "public.fixture_lei() = '1a,2a'" "a segunda importação não soma à primeira"
sobrepoe lei_organica_artigos "public.gravar_carga('lei_organica_artigos', public.fixture_artigos('{1,2}', 'c'), p_escopo => '{}')" \
  "public.gravar_carga('lei_organica_artigos', public.fixture_artigos('{1,2,3}', 'd'), p_escopo => '{}')"
confere "public.fixture_lei() = '1d,2d,3d'" "fica só a última importação inteira"

# Lotes do extrator com a tabela vazia no começo: cada um grava os próprios artigos, e o mesmo lote duas vezes, uma só.
run_sql -c "delete from public.lei_organica_artigos"
lote() { printf "public.gravar_carga('lei_organica_artigos', public.fixture_artigos('%s', '%s'), p_chave => '{artigo_numero}')" "$1" "$2"; }
sobrepoe lei_organica_artigos "$(lote '{1,2}' a)" "$(lote '{31,32}' b)"
sobrepoe lei_organica_artigos "$(lote '{61}' c)" "$(lote '{61}' d)"
confere "public.fixture_lei() = '1a,2a,31b,32b,61c'" "lotes simultâneos não se anulam nem se repetem"

# O site novo já chama o contador antes da 20261219230500, com a chave pública.
run_sql -c "create table public.classificados (id uuid primary key, status text, whatsapp_clicks int);
  insert into public.classificados values ('00000000-0000-4000-8000-000000000001', 'ativo', null), ('00000000-0000-4000-8000-000000000002', 'vendido', 0);
  revoke all on public.classificados from anon, authenticated"
for papel in anon authenticated; do
  run_sql -o /dev/null -c "set role $papel; select public.increment_classificado_whatsapp(('00000000-0000-4000-8000-00000000000' || n)::uuid) from generate_series(1, 3) n"
done
confere "select array_agg(whatsapp_clicks order by id) = array[2, 0] from public.classificados" "o clique conta só no anúncio ativo"

run_sql < "$migration"
run_sql -c "SELECT public.fixture_assert(count(*)=5,'reaplicar preserva a contagem') FROM public.painel_tentativas; SELECT public.fixture_assert(count(*)=1,'reaplicar preserva a origem que acertou') FROM public.painel_origens_certas;"
run_sql < "$rollback"
run_sql < "$rollback"
run_sql -c "SELECT public.fixture_assert(to_regclass('public.painel_tentativas') IS NULL AND to_regclass('public.painel_origens_certas') IS NULL AND to_regprocedure('public.painel_tentativa_acertou(uuid)') IS NULL AND to_regprocedure('public.painel_tentativa_reservar(text,text)') IS NULL AND to_regprocedure('public.painel_tentativa_devolver(uuid)') IS NULL AND to_regprocedure('public.trocar_emendas_estaduais(jsonb)') IS NULL AND to_regprocedure('public.gravar_carga(text,jsonb,jsonb,text[],numeric)') IS NULL AND to_regprocedure('public.increment_classificado_whatsapp(uuid)') IS NULL,'volta remove só o que a migration criou'); SELECT public.fixture_assert(count(*)=1,'volta preserva o log de CPF') FROM public.admin_cpf_consulta_log;"
sobrou '{"Junta": 9}' 'reaplicar e voltar'
run_sql < "$migration"
printf 'PostgreSQL: permissões, limites, janelas, retenção, concorrência, coletas sobrepostas, contador do WhatsApp, reaplicação e volta aprovados.\n'
