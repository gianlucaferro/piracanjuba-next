-- Somente PostgreSQL 17 descartável. Reproduz o que a migration 20261219230500 toca:
-- políticas, buckets, funções e grants de produção lidos em 2026-12-19.
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create schema storage;
grant usage on schema public, auth, storage to anon, authenticated, service_role;

create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid $$;
create function auth.role() returns text language sql stable as
  $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role' $$;
insert into auth.users values
  ('00000000-0000-4000-8000-000000000001'), ('00000000-0000-4000-8000-000000000002'), ('00000000-0000-4000-8000-000000000003');

-- O Supabase dá tudo a anon e authenticated em cada tabela e função nova do papel postgres.
alter default privileges for role postgres in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on functions to anon, authenticated, service_role;

create table storage.buckets (id text primary key, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (
  id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text,
  owner_id text, created_at timestamptz default now(), unique (bucket_id, name)
);
alter table storage.objects enable row level security;
-- Igual à do Supabase: a API do Storage diz em qual operação está.
create function storage.operation() returns text language plpgsql stable as
  $$ begin return current_setting('storage.operation', true); end; $$;
grant all on storage.objects to anon, authenticated, service_role;
insert into storage.buckets values
  ('anuncios', true, null, null), ('classificados', true, null, null), ('historia-fotos', false, null, null),
  ('secretarios-fotos', true, null, null), ('temp-uploads', true, null, null),
  ('farmacia-fotos', true, 524288, array['image/webp']),
  ('vereadores-fotos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);
insert into storage.objects (bucket_id, name) values ('anuncios', 'banner.webp');
create policy "Leitura pública fotos classificados" on storage.objects for select using (bucket_id = 'classificados');
create policy "Public read anuncios storage" on storage.objects for select using (bucket_id = 'anuncios');
create policy "Auth upload anuncios storage" on storage.objects for insert with check (bucket_id = 'anuncios');
create policy "Auth update anuncios storage" on storage.objects for update using (bucket_id = 'anuncios');
create policy "Upload público fotos classificados" on storage.objects for insert with check (bucket_id = 'classificados');
create policy "Service role can upload to temp" on storage.objects for insert
  with check (bucket_id = 'temp-uploads' and auth.role() = 'service_role');
create policy "farmacia_storage_no_public_insert" on storage.objects as restrictive
  for insert to anon, authenticated with check (bucket_id <> 'farmacia-fotos');

create table public.anuncios (
  id uuid primary key default gen_random_uuid(), nome_empresa text not null, link_destino text,
  impressoes int not null default 0, cliques int not null default 0
);
alter table public.anuncios enable row level security;
create policy "Public read anuncios" on public.anuncios for select using (true);
create policy "Service role write anuncios" on public.anuncios for all to service_role using (true) with check (true);
create policy "Authenticated users can insert anuncios" on public.anuncios for insert to authenticated with check (true);
create policy "Authenticated users can update anuncios" on public.anuncios for update to authenticated using (true) with check (true);
create policy "Authenticated users can delete anuncios" on public.anuncios for delete to authenticated using (true);
insert into public.anuncios (id, nome_empresa) values ('00000000-0000-4000-8000-0000000000a1', 'Anunciante');

create table public.classificados (
  id uuid primary key default gen_random_uuid(), nome text not null, whatsapp text not null,
  categoria text not null default 'outros', titulo text not null, descricao text, preco numeric,
  preco_tipo text default 'fixo', fotos text[] default '{}', status text not null default 'ativo',
  denuncias int default 0, visualizacoes int default 0, expira_em timestamptz,
  created_at timestamptz default now(), updated_at timestamptz default now(),
  user_id uuid references auth.users (id), bairro text, notificado_expiracao timestamptz,
  whatsapp_clicks int default 0, codigo_gestao text unique, foto_perfil text
);
alter table public.classificados enable row level security;
create policy "Public read classificados" on public.classificados for select using (true);
create policy "Auth insert classificados" on public.classificados for insert
  with check ((auth.uid() is not null) and (auth.uid() = user_id));
create policy "Owner can update classificados" on public.classificados for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Owner can delete classificados" on public.classificados for delete to authenticated
  using (auth.uid() = user_id);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(), email text not null, is_verified boolean not null default false,
  verify_token_hash text, is_paused boolean not null default false, created_at timestamptz not null default now(),
  verified_at timestamptz
);
alter table public.subscriptions enable row level security;
create policy "Anyone can subscribe" on public.subscriptions for insert to anon, authenticated with check (true);
-- Produção tem um e-mail repetido, que precisa continuar lá.
insert into public.subscriptions (email, created_at) values
  ('Repetido@exemplo.test', now() - interval '30 days'), ('repetido@exemplo.test', now() - interval '20 days');

create table public.email_digest_log (subscription_id uuid, period_start timestamptz, status text);
alter table public.email_digest_log enable row level security;

create table public.subscription_vereadores (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions (id) on delete cascade, vereador_id uuid not null
);
alter table public.subscription_vereadores enable row level security;
create policy "Anyone can add vereador follows" on public.subscription_vereadores for insert to anon, authenticated with check (true);
create policy "Anyone can follow a vereador" on public.subscription_vereadores for insert with check (true);

create table public.push_subscriptions (id uuid primary key default gen_random_uuid(), endpoint text not null);
alter table public.push_subscriptions enable row level security;
create policy "Push subscriptions insert público" on public.push_subscriptions for insert with check (true);

create table public.processo_contestacao (id uuid primary key default gen_random_uuid(), mensagem text not null);
alter table public.processo_contestacao enable row level security;
create policy contestacao_insert_anyone on public.processo_contestacao for insert with check (true);

create table public.zap_establishments (
  id uuid primary key default gen_random_uuid(),
  name text not null constraint zap_establishments_name_length check (char_length(name) <= 200),
  whatsapp text not null unique constraint zap_establishments_whatsapp_format check (whatsapp ~ '^[0-9]{10,15}$'),
  category text, status text not null default 'pending', click_count int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.zap_establishments enable row level security;
create policy "Public can read approved establishments" on public.zap_establishments for select using (status = 'approved');
create policy "Public can insert establishments" on public.zap_establishments for insert with check (status = 'pending');
insert into public.zap_establishments (id, name, whatsapp, status) values
  ('00000000-0000-4000-8000-0000000000b1', 'Aprovado', '6400000000', 'approved');

create table public.zap_suggestions (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.zap_establishments (id),
  suggestion_text text not null constraint zap_suggestions_text_length check (char_length(suggestion_text) <= 1000),
  created_at timestamptz not null default now()
);
alter table public.zap_suggestions enable row level security;
create policy "Anyone can insert suggestions" on public.zap_suggestions for insert with check (true);

-- Tabela comum do portal, view sem security_invoker (grava com os direitos do dono, por cima da RLS),
-- view com CPF e uma tabela que já nasceu fechada e não pode ser aberta pela volta.
create table public.empresa_sancionada (id int primary key, nome text, ativa boolean default true);
alter table public.empresa_sancionada enable row level security;
create policy "Leitura pública" on public.empresa_sancionada for select using (true);
insert into public.empresa_sancionada values (1, 'Empresa', true);
create view public.empresa_sancionada_ativa as select * from public.empresa_sancionada where ativa;
create table public.tse_receita (cpf_candidato text, valor numeric);
create view public.tse_resumo_candidato as select cpf_candidato, sum(valor) as total from public.tse_receita group by 1;
create table public.tabela_fechada (id int primary key);
revoke all on public.tabela_fechada from anon, authenticated;

create table public.servidores (id uuid primary key default gen_random_uuid());
create function public.servidores_sem_resumo(lim int default 12) returns table (id uuid)
language sql stable security definer set search_path to 'public' as $$ select s.id from public.servidores s limit lim; $$;

create function public.increment_anuncio_clique(anuncio_id uuid) returns void language sql security definer set search_path = public as
  $$ update anuncios set cliques = cliques + 1 where id = anuncio_id; $$;
create function public.increment_classificado_view(classificado_id uuid) returns void language sql security definer set search_path = public as
  $$ update classificados set visualizacoes = visualizacoes + 1 where id = classificado_id; $$;
create function public.increment_click_count(establishment_id uuid) returns void language sql security definer set search_path = public as
  $$ update public.zap_establishments set click_count = click_count + 1 where id = establishment_id and status = 'approved'; $$;
CREATE OR REPLACE FUNCTION denunciar_classificado(classificado_id UUID)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE classificados SET denuncias = denuncias + 1,
    status = CASE WHEN denuncias + 1 >= 3 THEN 'denunciado' ELSE status END
  WHERE id = classificado_id;
$$;

-- Ferramentas do teste. As duas primeiras rodam com o papel de quem chama.
create schema teste;
grant usage on schema teste to anon, authenticated, service_role;

create function teste.confere(condicao boolean, mensagem text) returns void language plpgsql as $$
begin if condicao is distinct from true then raise exception 'Falhou: %', mensagem; end if; end; $$;

-- Executa e devolve quantas linhas mudaram.
create function teste.linhas(comando text) returns bigint language plpgsql as $$
declare n bigint;
begin execute comando; get diagnostics n = row_count; return n; end; $$;

create function teste.recusa(comando text, codigo text, mensagem text) returns void language plpgsql as $$
begin
  begin
    execute comando;
  exception when others then
    if sqlstate = codigo then return; end if;
    raise exception 'Falhou: % (veio % %)', mensagem, sqlstate, sqlerrm;
  end;
  raise exception 'Falhou: % (passou)', mensagem;
end; $$;

-- O que a API responde a uma gravação: quantas linhas entraram ou o código do erro.
create function teste.resposta(comando text) returns text language plpgsql as $$
declare n bigint;
begin
  execute 'with enviado as (' || comando || ' returning 1) select count(*) from enviado' into n;
  return n;
exception when others then return sqlstate;
end; $$;

create function teste.foto(nome text) returns text language sql as
  $$ select 'https://oinweocqcptwxqsztlcl.supabase.co/storage/v1/object/public/classificados/' || nome $$;

-- Papel, conta e origem do pedido, como o PostgREST faz.
create function teste.entra(papel text, conta text default null, cabecalhos jsonb default '{}') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', jsonb_build_object('role', papel, 'sub', conta)::text, false);
  perform set_config('request.headers', cabecalhos::text, false);
  perform set_config('role', papel, false);
end; $$;

-- Tudo o que a volta precisa devolver igual.
create function teste.estado() returns setof text language sql as $$
  select concat_ws('|', 'política', schemaname, tablename, policyname, permissive, roles::text, cmd, qual, with_check) from pg_policies
  union all
  select concat_ws('|', 'grant', c.oid::regclass::text, a.grantee::regrole::text, a.privilege_type)
    from pg_class c, aclexplode(c.relacl) a where c.relnamespace in ('public'::regnamespace, 'storage'::regnamespace)
  union all
  select concat_ws('|', 'grant de coluna', attrelid::regclass::text, attname, a.grantee::regrole::text, a.privilege_type)
    from pg_attribute, aclexplode(attacl) a where attrelid::regclass::text not like 'pg_%'
  union all
  select concat_ws('|', 'função', p.oid::regprocedure::text, pg_get_functiondef(p.oid)) from pg_proc p where pronamespace = 'public'::regnamespace
  union all
  select concat_ws('|', 'execute', p.oid::regprocedure::text, case a.grantee when 0 then 'public' else a.grantee::regrole::text end)
    from pg_proc p, aclexplode(p.proacl) a where pronamespace = 'public'::regnamespace
  union all
  select concat_ws('|', 'padrão', defaclobjtype::text, a.grantee::regrole::text, a.privilege_type) from pg_default_acl, aclexplode(defaclacl) a
  union all
  select concat_ws('|', 'bucket', b::text) from storage.buckets b
  union all
  select concat_ws('|', 'restrição', conrelid::regclass::text, conname, convalidated::text, pg_get_constraintdef(oid))
    from pg_constraint where connamespace = 'public'::regnamespace
  union all
  select concat_ws('|', 'gatilho', tgrelid::regclass::text, tgname) from pg_trigger where not tgisinternal
  union all
  select concat_ws('|', 'schema', nspname) from pg_namespace where nspname !~ '^pg_'
$$;
create table teste.antes as select * from teste.estado() as linha;
