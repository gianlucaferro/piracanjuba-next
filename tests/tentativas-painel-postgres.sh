#!/usr/bin/env bash
# Limite de tentativas do painel e contador do WhatsApp em PostgreSQL de verdade. Sem PGHOST, sobe um container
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

# O site novo já chama o contador antes da 20261219230500, com a chave pública.
run_sql -c "create table public.classificados (id uuid primary key, status text, whatsapp_clicks int);
  insert into public.classificados values ('00000000-0000-4000-8000-000000000001', 'ativo', null), ('00000000-0000-4000-8000-000000000002', 'vendido', 0);
  revoke all on public.classificados from anon, authenticated"
for papel in anon authenticated; do
  run_sql -o /dev/null -c "set role $papel; select public.increment_classificado_whatsapp(('00000000-0000-4000-8000-00000000000' || n)::uuid) from generate_series(1, 3) n"
done
run_sql -o /dev/null -c "select public.fixture_assert(array_agg(whatsapp_clicks order by id) = array[2, 0], 'o clique conta só no anúncio ativo') from public.classificados"

run_sql < "$migration"
run_sql -c "SELECT public.fixture_assert(count(*)=5,'reaplicar preserva a contagem') FROM public.painel_tentativas; SELECT public.fixture_assert(count(*)=1,'reaplicar preserva a origem que acertou') FROM public.painel_origens_certas;"
run_sql < "$rollback"
run_sql < "$rollback"
run_sql -c "SELECT public.fixture_assert(to_regclass('public.painel_tentativas') IS NULL AND to_regclass('public.painel_origens_certas') IS NULL AND to_regprocedure('public.painel_tentativa_acertou(uuid)') IS NULL AND to_regprocedure('public.painel_tentativa_reservar(text,text)') IS NULL AND to_regprocedure('public.painel_tentativa_devolver(uuid)') IS NULL AND to_regprocedure('public.increment_classificado_whatsapp(uuid)') IS NULL,'volta remove só o que a migration criou'); SELECT public.fixture_assert(count(*)=1,'volta preserva o log de CPF') FROM public.admin_cpf_consulta_log;"
run_sql < "$migration"
printf 'PostgreSQL: permissões, limites, janelas, retenção, concorrência, contador do WhatsApp, reaplicação e volta aprovados.\n'
