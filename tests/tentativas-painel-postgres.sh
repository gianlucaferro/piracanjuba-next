#!/usr/bin/env bash
# Limite de tentativas do painel e troca da carga de emendas em PostgreSQL de verdade. Sem PGHOST, sobe um container
# descartável; com PGHOST, usa esse servidor, que precisa ser vazio e temporário.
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
espera() { # trava concedida (t) ou na fila (f) na tabela de emendas
  for _ in {1..100}; do
    [ "$(run_sql -tAc "select count(*) from pg_locks where relation = 'public.emendas_parlamentares'::regclass and mode = 'ShareRowExclusiveLock' and granted = '$1'")" = 0 ] || return 0
    sleep 0.1
  done
  echo "A trava das emendas não apareceu ($1)."; exit 1
}
sobrou() { run_sql -c "select public.fixture_assert(public.fixture_emendas() = '$1', 'emendas depois de $2: ' || public.fixture_emendas()::text)" -o /dev/null; }
run_sql -o /dev/null -c "begin; $(troca 9 Primeira) select pg_sleep(6); commit" & primeira=$!
espera t
run_sql -o /dev/null -c "begin; $(troca 8 Segunda) commit" & segunda=$!
espera f
sobrou '{"Antiga": 10}' 'uma troca ainda aberta'
wait "$primeira"; wait "$segunda"
sobrou '{"Segunda": 8}' 'duas coletas sobrepostas'
pids=()
for slot in {1..8}; do run_sql -o /dev/null -c "begin; $(troca 9 Junta) commit" & pids+=("$!"); done
for pid in "${pids[@]}"; do wait "$pid"; done
sobrou '{"Junta": 9}' 'oito coletas juntas'

run_sql < "$migration"
run_sql -c "SELECT public.fixture_assert(count(*)=5,'reaplicar preserva a contagem') FROM public.painel_tentativas; SELECT public.fixture_assert(count(*)=1,'reaplicar preserva a origem que acertou') FROM public.painel_origens_certas;"
run_sql < "$rollback"
run_sql < "$rollback"
run_sql -c "SELECT public.fixture_assert(to_regclass('public.painel_tentativas') IS NULL AND to_regclass('public.painel_origens_certas') IS NULL AND to_regprocedure('public.painel_tentativa_acertou(uuid)') IS NULL AND to_regprocedure('public.painel_tentativa_reservar(text,text)') IS NULL AND to_regprocedure('public.painel_tentativa_devolver(uuid)') IS NULL AND to_regprocedure('public.trocar_emendas_estaduais(jsonb)') IS NULL,'volta remove só o limite e a troca de emendas'); SELECT public.fixture_assert(count(*)=1,'volta preserva o log de CPF') FROM public.admin_cpf_consulta_log;"
sobrou '{"Junta": 9}' 'reaplicar e voltar'
run_sql < "$migration"
printf 'PostgreSQL: permissões, limites, janelas, retenção, concorrência, emendas com coletas sobrepostas, reaplicação e volta aprovados.\n'
