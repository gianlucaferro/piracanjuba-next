-- Limite de tentativas do painel: senha errada no admin-login e na nepotismo-analise, e envio público
-- de fotos da história. A vaga é reservada ANTES de conferir a senha e devolvida a quem acerta.
-- O limite por origem vale para todos. O total vale só para quem não acertou uma senha do painel nos últimos
-- 30 dias, para o erro dos outros não deixar o dono de fora.
-- No fim do arquivo, a troca da carga de emendas, usada por sync-emendas.
-- Aplicar ANTES de publicar as quatro funções: sem estas RPCs as três primeiras respondem 503, e sync-emendas para com
-- erro sem mexer na tabela.
-- Se o dono for recusado pelo total numa rede nova, liberar sem deploy e entrar em seguida (o acerto isenta a rede):
--   delete from public.painel_tentativas where escopo = 'admin-login';

create table if not exists public.painel_tentativas (
  id uuid primary key default gen_random_uuid(),
  escopo text not null,
  -- Hash da origem (clientIpHash), nunca o endereço.
  origem text not null,
  criada_em timestamptz not null default now()
);
create index if not exists painel_tentativas_recentes on public.painel_tentativas (escopo, criada_em desc);

create table if not exists public.painel_origens_certas (
  -- O mesmo hash de painel_tentativas.
  origem text primary key,
  acertou_em timestamptz not null default now()
);

alter table public.painel_tentativas enable row level security;
alter table public.painel_origens_certas enable row level security;
revoke all on public.painel_tentativas, public.painel_origens_certas from public, anon, authenticated;

create or replace function public.painel_tentativa_reservar(p_escopo text, p_origem text)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog'
as $function$
declare
  v_limite record;
  v_id uuid;
begin
  select * into v_limite from (values
    ('admin-login', 5, interval '15 minutes', 50, interval '1 hour'),
    ('nepotismo-analise', 5, interval '15 minutes', 50, interval '1 hour'),
    -- O formulário manda até 8 fotos, uma por pedido: cabem três envios por dia em cada origem.
    ('historia-fotos', 24, interval '1 day', 100, interval '1 day')
  ) as l (escopo, max_origem, janela_origem, max_total, janela_total)
  where l.escopo = p_escopo;
  if not found or coalesce(p_origem, '') = '' then
    return jsonb_build_object('permitido', false, 'motivo', 'invalido');
  end if;

  -- Contar e reservar sob trava: pedidos simultâneos não passam juntos pela contagem.
  perform pg_advisory_xact_lock(hashtext('painel_tentativas:' || p_escopo));
  -- Outro escopo pode estar limpando ao mesmo tempo: pula a linha em vez de esperar por ela.
  delete from public.painel_tentativas where id in (
    select id from public.painel_tentativas where criada_em < now() - interval '1 day' for update skip locked);

  if (select count(*) from public.painel_tentativas
      where escopo = p_escopo and origem = p_origem and criada_em > now() - v_limite.janela_origem) >= v_limite.max_origem then
    return jsonb_build_object('permitido', false, 'motivo', 'origem');
  end if;
  if (select count(*) from public.painel_tentativas
      where escopo = p_escopo and criada_em > now() - v_limite.janela_total) >= v_limite.max_total
    and not exists (select 1 from public.painel_origens_certas
      where origem = p_origem and acertou_em > now() - interval '30 days') then
    return jsonb_build_object('permitido', false, 'motivo', 'total');
  end if;
  insert into public.painel_tentativas (escopo, origem) values (p_escopo, p_origem) returning id into v_id;
  return jsonb_build_object('permitido', true, 'id', v_id);
end;
$function$;

create or replace function public.painel_tentativa_devolver(p_id uuid)
returns void language sql security definer set search_path to 'pg_catalog'
as $function$
  delete from public.painel_tentativas where id = p_id;
$function$;

-- Senha certa: devolve a vaga e registra a origem dela.
create or replace function public.painel_tentativa_acertou(p_id uuid)
returns void language sql security definer set search_path to 'pg_catalog'
as $function$
  delete from public.painel_origens_certas where acertou_em < now() - interval '30 days';
  with vaga as (delete from public.painel_tentativas where id = p_id returning origem)
  insert into public.painel_origens_certas (origem) select origem from vaga
  on conflict (origem) do update set acertou_em = now();
$function$;

revoke all on function public.painel_tentativa_reservar(text, text) from public, anon, authenticated;
revoke all on function public.painel_tentativa_devolver(uuid) from public, anon, authenticated;
revoke all on function public.painel_tentativa_acertou(uuid) from public, anon, authenticated;
grant execute on function public.painel_tentativa_reservar(text, text) to service_role;
grant execute on function public.painel_tentativa_devolver(uuid) to service_role;
grant execute on function public.painel_tentativa_acertou(uuid) to service_role;

-- O log da consulta de CPF passa a guardar só o número mascarado. A tabela foi criada fora das
-- migrations: se a coluna do número completo for obrigatória, deixa de ser. Nenhuma linha muda.
do $$
begin
  if exists (select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'admin_cpf_consulta_log'
      and column_name = 'cpf_completo' and is_nullable = 'NO') then
    alter table public.admin_cpf_consulta_log alter column cpf_completo drop not null;
  end if;
end $$;

-- sync-emendas: troca a carga estadual inteira numa transação só. Quem lê vê a carga antiga ou a nova, e qualquer erro
-- desfaz tudo. Sem security definer: quem chama precisa do próprio acesso à tabela.
create or replace function public.trocar_emendas_estaduais(p_emendas jsonb)
returns integer language plpgsql set search_path to 'pg_catalog'
as $function$
declare
  v_antigas integer;
  v_novas integer;
begin
  -- Duas coletas ao mesmo tempo: a segunda espera a primeira gravar e troca a carga dela. A leitura segue livre.
  lock table public.emendas_parlamentares in share row exclusive mode;

  -- Vale a maior carga, e não a soma: a versão anterior podia deixar duas, de dias diferentes ou a mesma repetida.
  with saiu as (
    delete from public.emendas_parlamentares
    where parlamentar_esfera = 'estadual'
      and (fonte_url like '%dadosabertos.go.gov.br%' or fonte_url like '%sislog.go.gov.br%')
    returning parlamentar_nome, ano, objeto, valor_empenhado, valor_pago, atualizado_em
  )
  select coalesce(max(linhas), 0) into v_antigas from (
    select count(distinct (parlamentar_nome, ano, objeto, valor_empenhado, valor_pago)) as linhas
    from saiu group by atualizado_em::date) as cargas;

  insert into public.emendas_parlamentares
    (parlamentar_nome, parlamentar_esfera, ano, valor_empenhado, valor_pago, objeto, fonte_url)
  select parlamentar_nome, 'estadual', ano, valor_empenhado, valor_pago, objeto,
    'https://dadosabertos.go.gov.br/dataset/emendas-parlamentares'
  from jsonb_to_recordset(p_emendas)
    as nova (parlamentar_nome text, ano integer, valor_empenhado numeric, valor_pago numeric, objeto text);
  get diagnostics v_novas = row_count;

  -- Carga vazia ou bem menor é falha da fonte, não emenda cancelada.
  if v_novas = 0 or v_novas < v_antigas / 2.0 then
    raise exception 'A fonte trouxe % emendas e há % gravadas: nada foi trocado', v_novas, v_antigas;
  end if;
  return v_novas;
end;
$function$;
revoke all on function public.trocar_emendas_estaduais(jsonb) from public, anon, authenticated;
grant execute on function public.trocar_emendas_estaduais(jsonb) to service_role;
