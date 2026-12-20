-- Limite de tentativas do painel: senha errada no admin-login e na nepotismo-analise, e envio público
-- de fotos da história. A vaga é reservada ANTES de conferir a senha e devolvida a quem acerta.
-- O limite por origem vale para todos. O total vale só para quem não acertou uma senha do painel nos últimos
-- 30 dias, para o erro dos outros não deixar o dono de fora.
-- No fim do arquivo, a gravação das cargas das coletas e o contador de cliques no WhatsApp, que o site novo chama.
-- Aplicar ANTES de publicar as funções e o site: sem estas RPCs, as três funções da senha e das fotos respondem 503, as
-- coletas param com erro sem mexer nas tabelas e o clique não conta.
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
  v_linhas integer;
begin
  -- Duas coletas ao mesmo tempo: a segunda espera a primeira gravar e troca a carga dela. A leitura segue livre.
  lock table public.emendas_parlamentares in share row exclusive mode;

  -- Nos dois lados, a emenda é o parlamentar, o ano e o objeto: os valores mudam de uma versão para outra, e a versão
  -- anterior da coleta podia deixar várias. De cargas de dias diferentes vale a maior, e não a soma.
  with saiu as (
    delete from public.emendas_parlamentares
    where parlamentar_esfera = 'estadual'
      and (fonte_url like '%dadosabertos.go.gov.br%' or fonte_url like '%sislog.go.gov.br%')
    returning parlamentar_nome, ano, objeto, atualizado_em
  )
  select coalesce(max(emendas), 0) into v_antigas from (
    select count(distinct (parlamentar_nome, ano, objeto)) as emendas from saiu group by atualizado_em::date) as cargas;

  with entrou as (
    insert into public.emendas_parlamentares
      (parlamentar_nome, parlamentar_esfera, ano, valor_empenhado, valor_pago, objeto, fonte_url)
    select parlamentar_nome, 'estadual', ano, valor_empenhado, valor_pago, objeto,
      'https://dadosabertos.go.gov.br/dataset/emendas-parlamentares'
    from jsonb_to_recordset(p_emendas)
      as nova (parlamentar_nome text, ano integer, valor_empenhado numeric, valor_pago numeric, objeto text)
    returning parlamentar_nome, ano, objeto
  )
  select count(distinct (parlamentar_nome, ano, objeto)), count(*) into v_novas, v_linhas from entrou;

  -- Carga vazia ou bem menor é falha da fonte, não emenda cancelada.
  if v_novas = 0 or v_novas < v_antigas / 2.0 then
    raise exception 'A fonte trouxe % emendas e há % gravadas: nada foi trocado', v_novas, v_antigas;
  end if;
  return v_linhas;
end;
$function$;
revoke all on function public.trocar_emendas_estaduais(jsonb) from public, anon, authenticated;
grant execute on function public.trocar_emendas_estaduais(jsonb) to service_role;

-- As demais coletas que trocam ou completam uma carga: tudo numa transação só, com a tabela travada. A coleta que chega
-- no meio de outra espera e decide com o que ela deixou, e qualquer erro desfaz tudo. A leitura segue livre.
--   p_escopo: antes de gravar, apaga as linhas em que cada coluna tem um dos valores, como {"ano": [2024]}; {} apaga todas.
--   p_chave: deixa de fora a linha que já tem outra gravada com os mesmos valores nestas colunas; {} só grava em tabela vazia.
--   p_minimo: recusa a carga menor que esta fração do que saiu. Aí é falha da fonte.
-- Sem security definer: quem chama precisa do próprio acesso à tabela.
create or replace function public.gravar_carga(
  p_tabela text, p_linhas jsonb, p_escopo jsonb default null, p_chave text[] default null, p_minimo numeric default 0
) returns integer language plpgsql set search_path to 'pg_catalog'
as $function$
declare
  v_colunas text := (select string_agg(distinct format('%I', coluna), ', ')
    from jsonb_array_elements(p_linhas) as linha, jsonb_object_keys(linha) as coluna);
  v_filtro text := '';
  v_antigas integer := 0;
  v_novas integer;
begin
  if v_colunas is null then raise exception 'Carga vazia para %: nada foi gravado', p_tabela; end if;
  execute format('lock table public.%I in share row exclusive mode', p_tabela);

  if p_escopo is not null then
    -- Cada valor é lido no tipo da coluna: um id em maiúsculas é o mesmo id.
    execute format('delete from public.%I as gravada where true %s', p_tabela, (
      select string_agg(format('and gravada.%1$I in (select (jsonb_populate_record(null::public.%2$I, jsonb_build_object(%1$L, valor))).%1$I
        from jsonb_array_elements($1 -> %1$L) as lista (valor))', coluna, p_tabela), ' ')
      from jsonb_object_keys(p_escopo) as coluna)) using p_escopo;
    get diagnostics v_antigas = row_count;
  end if;

  if p_chave is not null then
    -- Em jsonb, 1000 é igual a 1000.00 e nulo é igual a nulo.
    select format('where not exists (select from public.%I as gravada where jsonb_build_array(%s) = jsonb_build_array(%s))',
        p_tabela, string_agg(format('gravada.%I', coluna), ', '), string_agg(format('nova.%I', coluna), ', '))
      into v_filtro from unnest(p_chave) as coluna;
  end if;
  execute format('insert into public.%1$I (%2$s) select %2$s from jsonb_populate_recordset(null::public.%1$I, $1) as nova %3$s',
    p_tabela, v_colunas, v_filtro) using p_linhas;
  get diagnostics v_novas = row_count;

  if v_novas < v_antigas * p_minimo then
    raise exception 'A carga de % trouxe % linhas e há % gravadas: nada foi trocado', p_tabela, v_novas, v_antigas;
  end if;
  return v_novas;
end;
$function$;
revoke all on function public.gravar_carga(text, jsonb, jsonb, text[], numeric) from public, anon, authenticated;
grant execute on function public.gravar_carga(text, jsonb, jsonb, text[], numeric) to service_role;

-- Clique no WhatsApp de um anúncio: o site novo chama esta função assim que entra. A 20261219230500 troca por uma com teto
-- por origem, e a volta dela devolve esta, com o mesmo texto. Reaplicar esta migration não tira o teto.
do $do$
begin
  if to_regprocedure('public.increment_classificado_whatsapp(uuid)') is null then
    create function public.increment_classificado_whatsapp(classificado_id uuid) returns void
    language plpgsql security definer set search_path to '' as $$
begin
  update public.classificados set whatsapp_clicks = coalesce(whatsapp_clicks, 0) + 1 where id = classificado_id and status = 'ativo';
end $$;
    revoke all on function public.increment_classificado_whatsapp(uuid) from public;
    grant execute on function public.increment_classificado_whatsapp(uuid) to anon, authenticated, service_role;
  end if;
end $do$;
