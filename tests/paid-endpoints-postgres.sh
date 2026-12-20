#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
container="paid-endpoints-fixture-$$"
results="$root/artifacts/paid-security"
mkdir -p "$results"
cleanup() { docker rm -f "$container" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker run --rm -d --name "$container" -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17 >/dev/null
for attempt in {1..60}; do
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; then break; fi
  sleep 1
done
run_sql() { docker exec -i "$container" psql -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
run_sql < "$root/tests/sql/paid-endpoints-fixture.sql"
run_sql < "$root/supabase/migrations/20260622120000_ai_guard_rate_limit.sql"
run_sql < "$root/supabase/migrations/20261104010000_protect_paid_admin_endpoints.sql"
run_sql < "$root/tests/sql/paid-endpoints-assertions.sql"
pids=()
for slot in {1..8}; do
  run_sql -tAc "select (public.ai_guard('parallel-$slot','fixture')->>'allowed')::boolean" > "$results/reservation-$slot.txt" &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
allowed=0
for slot in {1..8}; do
  if [ "$(tr -d '[:space:]' < "$results/reservation-$slot.txt")" = t ]; then allowed=$((allowed+1)); fi
done
[ "$allowed" = 1 ]
run_sql -c "SELECT public.fixture_assert(total=4000,'concorrência respeita último slot') FROM ai_usage_daily WHERE dia=(now() AT TIME ZONE 'America/Sao_Paulo')::date;"
# O rollback da quota restaura sua definição, mantendo wrappers privados e dados.
run_sql < "$root/supabase/migrations/20260622120000_ai_guard_rate_limit.sql"
run_sql < "$root/supabase/migrations/20261104010000_protect_paid_admin_endpoints.sql"
run_sql -c "SELECT public.fixture_assert(total=4000,'reaplicação preserva consumo') FROM ai_usage_daily WHERE dia=(now() AT TIME ZONE 'America/Sao_Paulo')::date;"
# Um ambiente novo não tem a função opcional encontrada em produção.
run_sql -c "DROP FUNCTION public.invoke_enrich_cnpj(text,integer);"
run_sql < "$root/supabase/migrations/20261104010000_protect_paid_admin_endpoints.sql"
run_sql -c "SELECT public.fixture_assert(to_regprocedure('public.invoke_enrich_cnpj(text,integer)') IS NULL,'migration aceita função opcional ausente');"
# Teto de gasto em dólar: regras, depois oito reservas disputando o último espaço.
teto="$root/supabase/migrations/20261219230000_ai_teto_de_gasto.sql"
run_sql < "$teto"
run_sql < "$root/tests/sql/ai-teto-gasto-assertions.sql"
pids=()
for slot in {1..8}; do
  run_sql -tAc "select (public.ai_gasto_reservar('anthropic:publico','paralelo-$slot',0.1)->>'permitido')::boolean" > "$results/gasto-$slot.txt" &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
[ "$(cat "$results"/gasto-*.txt | grep -c '^t$')" = 1 ]
# O mesmo acerto oito vezes ao mesmo tempo vale uma vez.
reserva="$(run_sql -tAc "SELECT id FROM public.ai_gasto_reservas WHERE escopo='anthropic:publico' AND funcao LIKE 'paralelo-%'")"
pids=()
for slot in {1..8}; do
  run_sql -tAc "select public.ai_gasto_acertar('$reserva',0.04)" >/dev/null &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
run_sql -c "SELECT public.fixture_assert(sum(usd)=0.04,'acertos simultâneos da mesma reserva contam uma vez') FROM public.ai_gasto_diario WHERE funcao LIKE 'paralelo-%';"
run_sql < "$teto"
run_sql -c "SELECT public.fixture_assert(usd_dia=0.1,'reaplicar não apaga o teto escolhido') FROM public.ai_gasto_tetos WHERE escopo='anthropic:publico';"
run_sql < "$root/supabase/rollbacks/20261219230000_ai_teto_de_gasto.sql"
run_sql -c "SELECT public.fixture_assert(NOT EXISTS (SELECT 1 FROM pg_class WHERE relname LIKE 'ai_gasto%') AND NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname LIKE 'ai_gasto%') AND to_regprocedure('public.ai_guard(text,text)') IS NOT NULL,'volta remove só o teto');"
# Segredo do cron: definição e permissões iguais às de antes depois da volta, e às de depois na reaplicação.
cron="supabase/migrations/20261219230100_cron_envia_segredo.sql"
helper() {
  run_sql -tAc "SELECT pg_get_functiondef(oid), (SELECT array_agg(a::text ORDER BY a::text) FROM aclexplode(proacl) a) FROM pg_proc WHERE oid='public.invoke_edge_function(text)'::regprocedure"
}
igual() { [ "$1" = "$2" ] || { printf 'Helper do cron: %s\n' "$3" >&2; diff <(printf '%s' "$1") <(printf '%s' "$2") >&2; exit 1; }; }
# Estado de produção: a base versionada mais o timeout de 60 s, que só existe em produção.
sed -n '/^CREATE OR REPLACE FUNCTION public.invoke_edge_function/,/^\$\$;/p' "$root/supabase/migrations/20260503000000_sync_cron_orchestration_new_supabase.sql" \
  | sed "s/^    body := '{}'::jsonb\$/    body := '{}'::jsonb,\n    timeout_milliseconds := 60000/" | run_sql
run_sql < "$root/supabase/migrations/20260724074700_revoga_helper_cron_legado.sql"
antes="$(helper)"
[[ "$antes" == *60000* ]]
run_sql < "$root/$cron"
depois="$(helper)"
run_sql < "$root/tests/sql/cron-segredo-assertions.sql"
coletas="20261219230300_cron_segredo_coletas.sql"
for _ in 1 2; do
  run_sql < "$root/supabase/migrations/$coletas"
  run_sql < "$root/tests/sql/cron-segredo-coletas-assertions.sql"
done
run_sql < "$root/supabase/rollbacks/$coletas"
run_sql < "$root/tests/sql/cron-segredo-assertions.sql"
# Sem versão anterior no repositório, esta função fica no ar exigindo o segredo depois da volta.
run_sql -c "TRUNCATE public.fixture_requests; SELECT public.invoke_edge_function('sync-infraestrutura-mensal'); SELECT public.fixture_assert(count(*)=1 AND coalesce(bool_and(headers->>'x-cron-secret'='fixture-internal'),false),'a volta mantém o segredo da infraestrutura mensal') FROM public.fixture_requests;"
run_sql < "$root/supabase/rollbacks/20261219230100_cron_envia_segredo.sql"
igual "$antes" "$(helper)" 'a volta não restaurou a definição ou as permissões de antes'
run_sql -c "TRUNCATE public.fixture_requests; SELECT public.invoke_edge_function('send-weekly-digest'); SELECT public.fixture_assert(count(*)=1 AND NOT bool_or(headers ? 'x-cron-secret') AND bool_and(url LIKE '%/send-weekly-digest'),'volta restaura o helper antigo') FROM public.fixture_requests;"
run_sql < "$root/$cron"
igual "$depois" "$(helper)" 'a reaplicação mudou a definição ou as permissões'
printf 'PostgreSQL: ACLs, wrappers, quotas, função opcional, teto de gasto, segredo do cron, voltas e reservas concorrentes aprovados.\n'
# Emendas: a troca de um ano é tudo ou nada, e execuções ao mesmo tempo não repetem linhas.
run_sql < "$root/tests/sql/emendas-troca-fixture.sql"
run_sql < "$root/supabase/migrations/20261220190100_troca_emendas_atomica.sql"
run_sql < "$root/tests/sql/emendas-troca-assertions.sql"
pids=()
for slot in {1..4}; do
  run_sql -tAc "select public.trocar_emendas_estaduais(2027, '[{\"parlamentar_nome\":\"A\",\"valor_pago\":10},{\"parlamentar_nome\":\"B\",\"valor_pago\":20}]')" >/dev/null &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
run_sql -c "SELECT public.fixture_assert(count(*)=2,'trocas simultâneas não repetem emendas') FROM public.emendas_parlamentares;"
