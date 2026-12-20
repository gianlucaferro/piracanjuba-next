-- Fecha a gravação pública: anon e authenticated só gravam pelos formulários do site, nas colunas
-- que eles enviam e com teto. Dos contadores de acesso, só o de cliques no WhatsApp do anúncio muda aqui.
-- Daqui em diante, tabela nova que receber gravação do navegador precisa de GRANT próprio além da política.
-- Aplicar por último, separada, depois das funções e do site; não usar push único.
-- Volta: supabase/rollbacks/20261219230500_fecha_gravacao_publica.sql
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- Fora do schema public as funções das políticas não viram RPC da API.
create schema if not exists interno;
revoke all on schema interno from public;
grant usage on schema interno to anon, authenticated;

-- Imagem só do bucket do portal. A foto da conta Google aparece só para a própria pessoa e nunca é gravada.
create or replace function interno.imagens_do_portal(p_fotos text[], p_perfil text) returns boolean
language sql immutable security definer set search_path to '' as $$
  select p_fotos is not null and coalesce(bool_and(coalesce(imagem ~
      '^https://oinweocqcptwxqsztlcl\.supabase\.co/storage/v1/object/public/classificados/[A-Za-z0-9_-]+\.[a-z]+$', false)), true)
    from (select unnest(p_fotos) union all select p_perfil where p_perfil is not null) as i (imagem)
$$;

-- Se algo parar aqui, nada muda. Anúncio antigo fora da regra ficaria preso: o dono não editaria nem venderia.
do $$
declare v_fora uuid[] := array(select id from public.classificados where not interno.imagens_do_portal(fotos, foto_perfil));
begin
  if to_regprocedure('storage.operation()') is null then
    raise exception 'O Storage deste projeto não tem storage.operation(), usada na política de fotos: nada foi aplicado.';
  end if;
  if v_fora <> '{}' then
    raise exception '% anúncio(s) com lista de fotos nula ou imagem de fora do bucket classificados: nada foi aplicado. Corrija estas linhas e aplique de novo: select id, status, fotos, foto_perfil from public.classificados where id = any (''%'')', cardinality(v_fora), v_fora;
  end if;
end $$;

-- 1. Privilégios. O retrato de antes é o que a volta devolve; reaplicar não o refaz.
create table if not exists interno.grants_antes_20261219 as
  select c.relname::text as objeto, a.grantee::regrole::text as papel, a.privilege_type as privilegio
    from pg_catalog.pg_class c, pg_catalog.aclexplode(c.relacl) a
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm', 'f')
     and a.grantee in ('anon'::regrole, 'authenticated'::regrole)
     and (a.privilege_type in ('INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER')
       or (c.relname = 'tse_resumo_candidato' and a.privilege_type = 'SELECT'))
  union all
  select c.relname::text, a.grantee::regrole::text, format('%s (%I)', a.privilege_type, t.attname)
    from pg_catalog.pg_class c join pg_catalog.pg_attribute t on t.attrelid = c.oid, pg_catalog.aclexplode(t.attacl) a
   where c.relnamespace = 'public'::regnamespace and a.grantee in ('anon'::regrole, 'authenticated'::regrole)
     and a.privilege_type in ('INSERT', 'UPDATE', 'REFERENCES');

revoke insert, update, delete, truncate, references, trigger on all tables in schema public from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke insert, update, delete, truncate, references, trigger on tables from anon, authenticated;

grant insert (email) on public.subscriptions to anon, authenticated;
grant insert (name, whatsapp, category, status) on public.zap_establishments to anon, authenticated;
grant insert (establishment_id, suggestion_text) on public.zap_suggestions to anon, authenticated;
grant insert (nome, whatsapp, categoria, titulo, descricao, preco, preco_tipo, fotos, user_id, bairro, foto_perfil),
  update (titulo, descricao, categoria, preco, preco_tipo, bairro, fotos, foto_perfil, status), delete
  on public.classificados to authenticated;

-- REVOKE só desfaz o que o próprio papel concedeu: se sobrar gravação, nada é aplicado.
do $$
declare v_abertas text;
begin
  select string_agg(distinct c.relname, ', ') into v_abertas
    from pg_catalog.pg_class c, unnest(array['anon', 'authenticated']) papel
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm', 'f')
     and (has_table_privilege(papel, c.oid, 'INSERT, UPDATE, TRUNCATE, REFERENCES, TRIGGER')
       or (has_table_privilege(papel, c.oid, 'DELETE') and (papel, c.relname) <> ('authenticated', 'classificados')));
  if v_abertas is not null then raise exception 'Gravação pública continua aberta em: %', v_abertas; end if;
end $$;

-- A view do TSE traz CPF e existe só em produção.
do $$
begin
  if to_regclass('public.tse_resumo_candidato') is not null then
    revoke select on public.tse_resumo_candidato from anon, authenticated;
  end if;
end $$;
revoke execute on function public.servidores_sem_resumo(integer) from public, anon, authenticated;
grant execute on function public.servidores_sem_resumo(integer) to service_role;

-- 2. Políticas sem uso no site.
drop policy if exists "Authenticated users can insert anuncios" on public.anuncios;
drop policy if exists "Authenticated users can update anuncios" on public.anuncios;
drop policy if exists "Authenticated users can delete anuncios" on public.anuncios;
drop policy if exists "Push subscriptions insert público" on public.push_subscriptions;
drop policy if exists contestacao_insert_anyone on public.processo_contestacao;
drop policy if exists "Anyone can add vereador follows" on public.subscription_vereadores;
drop policy if exists "Anyone can follow a vereador" on public.subscription_vereadores;

-- 3. Tetos. Cada envio aceito deixa uma linha aqui: a origem é um hash com segredo do banco, ou a conta no caso
-- de anúncio, e some depois de um dia. A de denúncia fica 30.
create table if not exists interno.segredo (
  unico boolean primary key default true check (unico),
  valor text not null default gen_random_uuid()::text || gen_random_uuid()::text
);
insert into interno.segredo default values on conflict do nothing;
create table if not exists interno.envios (
  acao text not null,
  origem text not null,
  alvo uuid,
  criado_em timestamptz not null default now()
);
create index if not exists envios_recentes on interno.envios (acao, criado_em);
alter table interno.segredo enable row level security;
alter table interno.envios enable row level security;
alter table interno.grants_antes_20261219 enable row level security;

-- O hash muda de uma ação para outra, para não ligar o e-mail de quem se inscreve à denúncia que a pessoa fez.
-- Nulo quando o pedido não traz endereço válido.
create or replace function interno.origem(p_acao text) returns text
language plpgsql stable security definer set search_path to '' as $$
declare
  v_cabecalhos jsonb := nullif(current_setting('request.headers', true), '')::jsonb;
  v_ip inet;
begin
  v_ip := coalesce(nullif(btrim(v_cabecalhos ->> 'cf-connecting-ip'), ''),
    btrim(split_part(v_cabecalhos ->> 'x-forwarded-for', ',', 1)))::inet;
  -- Um assinante recebe até uma faixa /48 inteira de IPv6.
  if family(v_ip) = 6 then v_ip := network(set_masklen(v_ip, 48)); end if;
  return (select encode(sha256(convert_to(concat_ws('|', s.valor, p_acao, host(v_ip)), 'UTF8')), 'hex')
            from interno.segredo s where v_ip is not null);
exception when invalid_text_representation then
  return null;
end $$;

create or replace function interno.anota(p_acao text, p_origem text, p_alvo uuid default null) returns void
language sql volatile security definer set search_path to '' as $$
  delete from interno.envios where criado_em < now() - case acao when 'denuncia' then interval '30 days' else interval '1 day' end;
  insert into interno.envios (acao, origem, alvo) values (p_acao, p_origem, p_alvo);
$$;

-- Teto por origem (ou por conta) em 24 horas e, nos formulários sem conta, o do portal: 200 no mesmo prazo.
-- VOLATILE e sob trava de propósito: cada linha de um lote e cada pedido simultâneo enxerga os anteriores.
create or replace function interno.vaga(p_acao text, p_por_dia int, p_conta uuid default null) returns boolean
language plpgsql volatile security definer set search_path to '' as $$
declare
  v_origem text := coalesce(p_conta::text, interno.origem(p_acao), 'sem endereço');
begin
  perform pg_advisory_xact_lock(hashtext(p_acao));
  if (select count(*) filter (where origem = v_origem) >= p_por_dia or (p_conta is null and count(*) >= 200)
        from interno.envios where acao = p_acao and criado_em > now() - interval '1 day') then
    raise sqlstate 'PT429' using message = 'Muitos envios agora. Tente novamente mais tarde.';
  end if;
  perform interno.anota(p_acao, v_origem);
  return true;
end $$;

create or replace function interno.pode_inscrever(p_email text) returns boolean
language plpgsql volatile security definer set search_path to '' as $$
begin
  if char_length(p_email) > 254
    or p_email !~* '^[a-z0-9.!#$%&''*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$' then
    raise sqlstate 'PT422' using message = 'E-mail inválido.';
  end if;
  -- Vários celulares da mesma operadora saem pela mesma faixa: o teto precisa caber uma divulgação na cidade.
  return interno.vaga('newsletter', 20);
end $$;

-- Teto por conta de anúncios no ar; vale para publicar e para reativar. A política roda antes de a linha mudar: se o
-- anúncio já está no ar, é edição e não gasta vaga, mesmo em conta que já passava do teto.
create or replace function interno.vaga_classificado(p_id uuid) returns boolean
language plpgsql volatile security definer set search_path to '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  if not exists (select from public.classificados where id = p_id and user_id = auth.uid() and status = 'ativo')
    and (select count(*) from public.classificados where user_id = auth.uid() and status = 'ativo') >= 30 then
    raise sqlstate 'PT429' using message = 'Sua conta chegou ao limite de 30 anúncios no ar.';
  end if;
  return true;
end $$;

-- Devolve falso em vez de erro próprio: o Storage responderia 500 a um código que não conhece.
create or replace function interno.vaga_foto_classificado() returns boolean
language sql stable security definer set search_path to '' as $$
  select count(*) < 60 from storage.objects
   where bucket_id = 'classificados' and owner_id = auth.uid()::text and created_at > now() - interval '1 day'
$$;

drop policy if exists "Anyone can subscribe" on public.subscriptions;
create policy "Anyone can subscribe" on public.subscriptions for insert to anon, authenticated
  with check (not is_verified and not is_paused and verify_token_hash is null and verified_at is null
    and interno.pode_inscrever(email));

-- E-mail repetido entra e sai na mesma transação: a resposta, inclusive a contagem de linhas, é a de um e-mail novo.
-- Inscrição pausada não conta como repetida: quem se inscreve de novo volta a receber.
create or replace function interno.ignora_inscricao_repetida() returns trigger
language plpgsql volatile security definer set search_path to '' as $$
begin
  delete from public.subscriptions s where s.id = new.id
    and exists (select from public.subscriptions o where o.id <> new.id and lower(o.email) = lower(new.email) and not o.is_paused);
  return null;
end $$;
drop trigger if exists ignora_inscricao_repetida on public.subscriptions;
create trigger ignora_inscricao_repetida after insert on public.subscriptions
  for each row execute function interno.ignora_inscricao_repetida();

drop policy if exists "Public can insert establishments" on public.zap_establishments;
create policy "Public can insert establishments" on public.zap_establishments for insert to anon, authenticated
  with check (status = 'pending' and click_count = 0 and char_length(coalesce(category, '')) <= 80
    and interno.vaga('cadastro zap', 10));

drop policy if exists "Anyone can insert suggestions" on public.zap_suggestions;
create policy "Anyone can insert suggestions" on public.zap_suggestions for insert to anon, authenticated
  with check (interno.vaga('sugestao zap', 10));

-- 4. Compra e Venda. Anúncio denunciado ou removido só volta pelo painel, e a conta não apaga o denunciado.
drop policy if exists "Auth insert classificados" on public.classificados;
create policy "Auth insert classificados" on public.classificados for insert to authenticated
  with check (auth.uid() = user_id and status = 'ativo' and denuncias = 0 and visualizacoes = 0
    and whatsapp_clicks = 0 and codigo_gestao is null and interno.imagens_do_portal(fotos, foto_perfil)
    and interno.vaga_classificado(id) and interno.vaga('anuncio', 30, auth.uid()));
drop policy if exists "Owner can update classificados" on public.classificados;
create policy "Owner can update classificados" on public.classificados for update to authenticated
  using (auth.uid() = user_id and status in ('ativo', 'vendido'))
  with check (auth.uid() = user_id and interno.imagens_do_portal(fotos, foto_perfil)
    and (status = 'vendido' or (status = 'ativo' and interno.vaga_classificado(id))));
drop policy if exists "Owner can delete classificados" on public.classificados;
create policy "Owner can delete classificados" on public.classificados for delete to authenticated
  using (auth.uid() = user_id and status <> 'denunciado');

-- Tamanhos por gatilho, e não por CHECK: anúncio antigo acima do limite faria o CHECK parar a migration ou, sem validar,
-- recusar o clique, a denúncia e a edição dele. Aqui ele fica como está, pode ser editado e só não cresce.
-- Roda depois da gravação, para a política responder primeiro. O site reconhece a recusa pelo texto, igual ao do CHECK.
create or replace function interno.classificados_tamanhos() returns trigger
language plpgsql volatile security definer set search_path to '' as $$
begin
  -- Em anúncio novo, old é nulo e greatest() fica só com o limite.
  if char_length(new.nome) > greatest(200, char_length(old.nome))
    or char_length(new.whatsapp) > greatest(20, char_length(old.whatsapp))
    or char_length(new.categoria) > greatest(50, char_length(old.categoria))
    or char_length(new.titulo) > greatest(200, char_length(old.titulo))
    or char_length(new.descricao) > greatest(10000, char_length(old.descricao))
    or char_length(new.preco_tipo) > greatest(20, char_length(old.preco_tipo))
    or char_length(new.bairro) > greatest(200, char_length(old.bairro))
    or char_length(new.foto_perfil) > greatest(1000, char_length(old.foto_perfil))
    or (new.preco is distinct from old.preco and not (new.preco >= 0 and new.preco < 1e12))
    or new.fotos is null or array_position(new.fotos, null) is not null
    or cardinality(new.fotos) > greatest(10, cardinality(old.fotos))
    or char_length(array_to_string(new.fotos, '')) > greatest(5000, char_length(array_to_string(old.fotos, ''))) then
    raise check_violation using schema = 'public', table = 'classificados', constraint = 'classificados_tamanhos',
      message = 'new row for relation "classificados" violates check constraint "classificados_tamanhos"';
  end if;
  return null;
end $$;
drop trigger if exists classificados_tamanhos on public.classificados;
create trigger classificados_tamanhos
  after insert or update of nome, whatsapp, categoria, titulo, descricao, preco, preco_tipo, bairro, fotos, foto_perfil
  on public.classificados for each row execute function interno.classificados_tamanhos();

-- O clique no WhatsApp conta uma vez por origem, anúncio e hora.
create or replace function public.increment_classificado_whatsapp(classificado_id uuid) returns void
language plpgsql security definer set search_path to '' as $$
declare
  v_id uuid := classificado_id;
  v_origem text := coalesce(interno.origem('clique'), 'sem endereço');
begin
  perform pg_advisory_xact_lock(hashtext(v_origem));
  if exists (select from interno.envios where acao = 'clique' and alvo = v_id and origem = v_origem
      and criado_em > now() - interval '1 hour') then return; end if;
  update public.classificados set whatsapp_clicks = coalesce(whatsapp_clicks, 0) + 1 where id = v_id and status = 'ativo';
  if found then perform interno.anota('clique', v_origem, v_id); end if;
end $$;
revoke all on function public.increment_classificado_whatsapp(uuid) from public;
grant execute on function public.increment_classificado_whatsapp(uuid) to anon, authenticated, service_role;

-- 5. Denúncias: três origens diferentes em 30 dias tiram o anúncio do ar, ativo ou vendido, e saem no máximo três
-- anúncios por dia no portal. O que passa disso soma na contagem e espera o painel. A origem conta uma vez por anúncio
-- dentro dos mesmos 30 dias; depois deles pode denunciar de novo.
create or replace function public.denunciar_classificado(classificado_id uuid) returns void
language plpgsql security definer set search_path to '' as $$
declare
  v_id uuid := classificado_id;
  v_origem text := interno.origem('denuncia');
  v_desde timestamptz := now() - interval '30 days';
begin
  if v_origem is null then return; end if;
  perform pg_advisory_xact_lock(hashtext('denuncia'));
  perform from public.classificados c where c.id = v_id and c.status in ('ativo', 'vendido') for update;
  if not found or exists (select from interno.envios
      where acao = 'denuncia' and alvo = v_id and origem = v_origem and criado_em > v_desde) then return; end if;
  perform interno.anota('denuncia', v_origem, v_id);
  -- A contagem da coluna zera quando o painel restaura o anúncio; a das origens desconta as denúncias antigas, de
  -- quando qualquer repetição somava.
  update public.classificados c set denuncias = coalesce(c.denuncias, 0) + 1,
    status = case when coalesce(c.denuncias, 0) + 1 >= 3
        and (select count(distinct origem) from interno.envios where acao = 'denuncia' and alvo = v_id and criado_em > v_desde) >= 3
        and (select count(*) from interno.envios where acao = 'retirada' and criado_em > now() - interval '1 day') < 3
      then 'denunciado' else c.status end
   where c.id = v_id;
  perform interno.anota('retirada', 'portal', v_id) from public.classificados c where c.id = v_id and c.status = 'denunciado';
end $$;

-- 6. Storage.
drop policy if exists "Auth upload anuncios storage" on storage.objects;
drop policy if exists "Auth update anuncios storage" on storage.objects;
drop policy if exists "Upload público fotos classificados" on storage.objects;
drop policy if exists "Conta envia fotos classificados" on storage.objects;
-- Só o envio comum, o único que o site usa.
create policy "Conta envia fotos classificados" on storage.objects for insert to authenticated
  with check (bucket_id = 'classificados' and storage.operation() = 'storage.object.upload'
    and name ~ '^[a-z0-9-]{1,120}\.webp$' and interno.vaga_foto_classificado());

-- PNG: navegador que não grava WebP no canvas devolve PNG, e o tipo enviado é o do arquivo.
update storage.buckets set file_size_limit = 5242880, allowed_mime_types = array['image/webp', 'image/png'] where id = 'classificados';
update storage.buckets set file_size_limit = 4194304, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'] where id = 'historia-fotos';
update storage.buckets set file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
  where id in ('secretarios-fotos', 'temp-uploads');

revoke all on all tables in schema interno from public, anon, authenticated;
revoke all on all functions in schema interno from public, anon, authenticated;
grant execute on function interno.pode_inscrever(text), interno.vaga(text, int, uuid) to anon, authenticated;
grant execute on function interno.imagens_do_portal(text[], text), interno.vaga_classificado(uuid), interno.vaga_foto_classificado()
  to authenticated;
commit;
