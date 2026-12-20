#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
nome="20261219230500_fecha_gravacao_publica.sql"
contador="$root/supabase/migrations/20261219230400_tentativas_painel.sql"
container="gravacao-publica-fixture-$$"
results="$root/artifacts/gravacao-publica"
mkdir -p "$results"
cleanup() { docker rm -f "$container" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker run --rm -d --name "$container" -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17 >/dev/null
for attempt in {1..60}; do
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; then break; fi
  sleep 1
done
run_sql() { docker exec -i "$container" psql -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
migration() { run_sql < "$root/supabase/migrations/$nome"; }
provas() { run_sql -o /dev/null < "$root/tests/sql/gravacao-publica-assertions.sql"; }
confere() { run_sql -o /dev/null -c "select teste.confere(($1), '$2')"; }
# Oito pedidos ao mesmo tempo: passam quantos se espera e os outros caem no teto. VAGA vira o número do pedido.
disputa() {
  local esperados=$1 papel=$2 conta=$3 ip=$4 comando=$5 pids=() passou=0 vaga
  rm -f "$results"/disputa-*.log
  for vaga in {1..8}; do
    run_sql -v VERBOSITY=sqlstate -o /dev/null -c "select teste.entra('$papel', $conta, '{\"cf-connecting-ip\": \"${ip//VAGA/$vaga}\"}')" \
      -c "${comando//VAGA/$vaga}" > "$results/disputa-$vaga.log" 2>&1 < /dev/null &
    pids+=("$!")
  done
  for vaga in "${pids[@]}"; do if wait "$vaga"; then passou=$((passou + 1)); fi; done
  if [ "$passou" != "$esperados" ] || [ "$(cat "$results"/disputa-*.log | grep -c 'ERROR:  PT429')" != $((8 - esperados)) ]; then
    echo "Disputa deixou passar $passou, e não $esperados: $comando"; cat "$results"/disputa-*.log; exit 1
  fi
}
sem_mudanca="not exists ((select * from teste.estado() except all table teste.antes) union all (table teste.antes except all select * from teste.estado()))"

run_sql < "$root/tests/sql/gravacao-publica-fixture.sql"
# O contador do WhatsApp vem de uma migration anterior, e a volta desta precisa deixá-lo como estava.
run_sql < "$contador"
run_sql -c "truncate teste.antes; insert into teste.antes select * from teste.estado()"
if provas > "$results/sem-migration.log" 2>&1; then echo 'As provas passaram sem a migration.'; exit 1; fi
# Sem a função que identifica a operação do Storage, a migration para com aviso e não aplica nada.
run_sql -c "alter function storage.operation() rename to ausente"
if migration > "$results/sem-operacao.log" 2>&1; then echo 'A migration passou sem storage.operation().'; exit 1; fi
grep -q 'nada foi aplicado' "$results/sem-operacao.log"
confere "$sem_mudanca" "a migration recusada não deixa rastro"
run_sql -c "alter function storage.ausente() rename to operation"
# Anúncio antigo fora da regra também para a migration. A consulta do aviso mostra só ele e funciona no banco como está.
foto() { run_sql -tAc "select teste.foto('$1')"; }
run_sql -c "insert into public.classificados (nome, whatsapp, titulo, fotos, foto_perfil) values
  ('X', '64999990000', 'Bom', array['$(foto boa-1-0.webp)'], '$(foto perfil-1.webp)'), ('X', '64999990000', 'Bom sem foto', '{}', null),
  ('X', '64999990000', 'Fotos nulas', null, null), ('X', '64999990000', 'Item nulo', array[null]::text[], null),
  ('X', '64999990000', 'Foto de fora', array['$(foto boa-1-0.webp)', 'https://exemplo.test/x.webp'], null),
  ('X', '64999990000', 'Perfil de fora', '{}', 'https://exemplo.test/x.webp')"
# A conferência prévia do README acha os mesmos, com o banco como está antes da migration.
previa="$(awk '/^```sql$/ {sql = 1; next} /^```$/ {sql = 0} sql' "$root/supabase/functions/README.md" | tr -d ';')"
confere "select count(*) = 4 and bool_and(c.titulo not like 'Bom%') from ($previa) q join public.classificados c using (id)" "a conferência do README não acha o que faz a migration parar"
if migration > "$results/anuncio-antigo.log" 2>&1; then echo 'A migration passou com anúncio fora da regra.'; exit 1; fi
grep -q '4 anúncio(s).*nada foi aplicado' "$results/anuncio-antigo.log"
confere "$sem_mudanca" "a migration recusada por anúncio antigo não deixa rastro"
consulta="$(sed -n 's/.*\(select id, .*\)$/\1/p' "$results/anuncio-antigo.log")"
confere "select count(*) = 4 and bool_and(c.titulo not like 'Bom%') from ($consulta) q join public.classificados c using (id)" "a consulta do aviso mostra as linhas erradas"
run_sql -c "delete from public.classificados where titulo not like 'Bom%'"
# Texto, preço e quantidade de fotos acima do limite, e conta acima do teto, não impedem a migration nem são alterados por ela.
run_sql <<'SQL'
insert into public.classificados (nome, whatsapp, categoria, titulo, descricao, preco, preco_tipo, bairro, fotos, foto_perfil, user_id)
  select repeat('n', 250), repeat('9', 30), repeat('c', 60), 'Antigo ' || repeat('t', 250), repeat('d', 12000), preco, repeat('p', 30), repeat('b', 250),
    array_fill(teste.foto('x.webp'), array[60]), teste.foto(repeat('x', 1200) || '.webp'), '00000000-0000-4000-8000-000000000001'
  from unnest(array[-1, 1e12, 'NaN']::numeric[]) preco;
insert into public.classificados (nome, whatsapp, titulo, status, user_id)
  select 'Loja', '64999990000', t, s, '00000000-0000-4000-8000-000000000002'
  from (select 'Loja ' || n, 'ativo' from generate_series(1, 31) n union all select 'Vendido ' || n, 'vendido' from generate_series(1, 2) n) v (t, s);
create table teste.anuncios_antes as table public.classificados;
SQL
for _ in 1 2; do
  migration
  confere "select count(*) = 38 from (table public.classificados intersect all table teste.anuncios_antes) iguais" "a migration não muda anúncio que já existia"
  run_sql -o /dev/null < "$root/tests/sql/gravacao-publica-antigos-assertions.sql"
done
run_sql < "$root/supabase/rollbacks/$nome"
confere "select count(*) = 38 from (table public.classificados intersect all table teste.anuncios_antes) iguais" "a volta não muda anúncio que já existia"
run_sql -c "truncate public.classificados"
for _ in 1 2; do migration; provas; done
# Reaplicar a anterior não tira o teto do contador, conferido na disputa de cliques abaixo.
run_sql < "$contador"

conta="'00000000-0000-4000-8000-000000000001'"
inscreve="insert into public.subscriptions (email) values"
disputa 8 anon null 192.0.2.VAGA "$inscreve ('mesmo@exemplo.test')"
confere "select count(*) = 1 from public.subscriptions where email = 'mesmo@exemplo.test'" "o mesmo e-mail em oito pedidos vira uma linha"
run_sql -c "insert into interno.envios (acao, origem) select 'newsletter', 'outra' || n from generate_series(1, 191) n"
disputa 1 anon null 192.0.2.1VAGA "$inscreve ('portalVAGA@exemplo.test')"
run_sql -c "truncate interno.envios" -c "select teste.entra('anon', null, '{\"cf-connecting-ip\": \"192.0.2.30\"}')" \
  -c "insert into public.subscriptions (email) select 'a' || n || '@exemplo.test' from generate_series(1, 19) n" -o /dev/null
disputa 1 anon null 192.0.2.30 "$inscreve ('origemVAGA@exemplo.test')"
run_sql -c "insert into public.classificados (id, nome, whatsapp, titulo, user_id) select ('00000000-0000-4000-8000-0000000000' || n)::uuid, 'X', '64999990000', 'X', $conta from generate_series(10, 38) n"
disputa 1 authenticated "$conta" 192.0.2.VAGA "insert into public.classificados (nome, whatsapp, titulo, user_id) values ('X', '64999990000', 'VAGA', auth.uid())"
# Conta cheia: oito edições juntas passam todas; com uma vaga aberta, só uma de oito reativações passa, e o mesmo anúncio reativado oito vezes gasta uma.
disputa 8 authenticated "$conta" 192.0.2.VAGA "update public.classificados set titulo = 'Editado' where id = '00000000-0000-4000-8000-00000000001VAGA'"
confere "select count(*) = 8 from public.classificados where titulo = 'Editado'" "as oito edições da conta cheia valem"
outra="'00000000-0000-4000-8000-000000000003'"
run_sql -c "insert into public.classificados (nome, whatsapp, titulo, status, user_id) select 'X', '64999990000', 'Y' || n, case when n <= 8 then 'vendido' else 'ativo' end, $outra from generate_series(1, 37) n"
no_ar="select count(*) = 30 from public.classificados where user_id = $outra and status = 'ativo'"
disputa 1 authenticated "$outra" 192.0.2.VAGA "update public.classificados set status = 'ativo' where titulo = 'YVAGA'"
confere "$no_ar" "reativações simultâneas param no teto"
run_sql -c "update public.classificados set status = 'vendido' where titulo = 'Y37'"
disputa 8 authenticated "$outra" 192.0.2.VAGA "update public.classificados set status = 'ativo' where titulo = 'Y37'"
confere "$no_ar" "o mesmo anúncio reativado oito vezes gasta uma vaga"
run_sql -c "delete from public.classificados where user_id = $outra"
disputa 8 anon null 192.0.2.40 "select public.denunciar_classificado('00000000-0000-4000-8000-000000000010')"
disputa 8 anon null 192.0.2.40 "select public.increment_classificado_whatsapp('00000000-0000-4000-8000-000000000010')"
confere "select denuncias = 1 and whatsapp_clicks = 1 from public.classificados where id = '00000000-0000-4000-8000-000000000010'" "oito pedidos da mesma origem contam uma vez"
# Oito anúncios à espera da terceira denúncia, todas juntas: saem do ar os três do dia.
run_sql -c "insert into interno.envios (acao, origem, alvo) select 'denuncia', 'outra' || o, id from public.classificados, generate_series(1, 2) o where id::text ~ '-00000000002[1-8]$'" \
  -c "update public.classificados set denuncias = 2 where id::text ~ '-00000000002[1-8]$'"
disputa 8 anon null 192.0.2.41 "select public.denunciar_classificado('00000000-0000-4000-8000-00000000002VAGA')"
confere "select count(*) filter (where status = 'denunciado') = 3 and count(*) = 8 from public.classificados where denuncias = 3" "teto diário de retiradas sob disputa"
inscritos="$(run_sql -tAc "select count(*) from public.subscriptions")"

for _ in 1 2; do
  run_sql < "$root/supabase/rollbacks/$nome"
  confere "$sem_mudanca" "a volta devolve o estado de antes"
  confere "select count(*) = 30 from public.classificados" "a volta não apaga anúncio"
  confere "select count(*) = $inscritos from public.subscriptions" "a volta não apaga inscrito"
done
# O site novo ainda está no ar depois da volta: o clique segue contando, agora sem o teto.
disputa 8 anon null 192.0.2.40 "select public.increment_classificado_whatsapp('00000000-0000-4000-8000-000000000010')"
confere "select whatsapp_clicks = 9 from public.classificados where id = '00000000-0000-4000-8000-000000000010'" "a volta mantém o contador do WhatsApp"
run_sql -c "truncate public.classificados; delete from public.subscriptions where lower(email) <> 'repetido@exemplo.test'"
# Na ordem de produção, a inscrição já está restrita à coluna email antes desta migration, e a volta a mantém assim.
run_sql < "$root/supabase/migrations/20261219230110_inscricao_so_email.sql"
run_sql -c "truncate teste.antes; insert into teste.antes select * from teste.estado()"
migration
provas
run_sql < "$root/supabase/rollbacks/$nome"
confere "$sem_mudanca" "a volta mantém a migration anterior"
migration
provas
printf 'PostgreSQL: gravação pública fechada, fluxos do site, tetos sob disputa, reaplicação e volta aprovados.\n'
