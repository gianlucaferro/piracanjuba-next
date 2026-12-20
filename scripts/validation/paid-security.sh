#!/usr/bin/env bash
set -u
cd "$(dirname "$0")/../.."
mkdir -p artifacts/paid-security
node --test tests/*.test.ts tests/*.test.mjs > artifacts/paid-security/node-tests.log 2>&1
node_status=$?
sql_status=0
for prova in paid-endpoints gravacao-publica tentativas-painel; do
  bash "tests/$prova-postgres.sh" > "artifacts/paid-security/$prova-postgres.log" 2>&1 || sql_status=$?
done
printf '{"node_exit":%d,"sql_exit":%d}\n' "$node_status" "$sql_status" > artifacts/paid-security/checks.json
cat artifacts/paid-security/checks.json
# O resultado fica no artefato para permitir o pull mesmo em falha.
exit 0
