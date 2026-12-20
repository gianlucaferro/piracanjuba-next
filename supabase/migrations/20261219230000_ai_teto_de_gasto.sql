-- Teto de gasto em dólar das IAs pagas, por dia e por mês, reservado antes de cada chamada.
-- Motivo: de 2026-12-14 a 2026-12-16 o ai_guard (que conta pedidos) não segurou cerca de
-- US$ 180 de gasto por abuso de uma função pública. Nada existente muda aqui: ai_guard segue valendo.
-- Mudar um teto, sem deploy:
--   update public.ai_gasto_tetos set usd_dia = 3 where escopo = 'anthropic:publico';

create table if not exists public.ai_gasto_tetos (
  escopo text primary key,
  usd_dia numeric(10, 4) not null check (usd_dia >= 0),
  usd_mes numeric(10, 4) not null check (usd_mes >= 0)
);

create table if not exists public.ai_gasto_diario (
  dia date not null,
  escopo text not null references public.ai_gasto_tetos (escopo),
  funcao text not null,
  usd numeric(12, 6) not null default 0,
  pedidos integer not null default 0,
  bloqueados integer not null default 0,
  atualizado_em timestamptz not null default now(),
  primary key (dia, escopo, funcao)
);

create table if not exists public.ai_gasto_avisos (
  dia date not null,
  escopo text not null references public.ai_gasto_tetos (escopo),
  primary key (dia, escopo)
);

-- Uso real medido em 2026-12-19: de 1 a 20 gerações por dia no site, a menos de US$ 0,01 cada.
insert into public.ai_gasto_tetos (escopo, usd_dia, usd_mes) values
  ('anthropic:publico', 2, 20),
  ('anthropic:rotina', 5, 60),
  ('openrouter:publico', 1, 10),
  ('openrouter:rotina', 1, 15),
  -- API Placas: US$ 0,05 de referência por consulta, ou seja, 60 por dia.
  ('placas:publico', 3, 30)
on conflict (escopo) do nothing;

alter table public.ai_gasto_tetos enable row level security;
alter table public.ai_gasto_diario enable row level security;
alter table public.ai_gasto_avisos enable row level security;
revoke all on public.ai_gasto_tetos, public.ai_gasto_diario, public.ai_gasto_avisos from public, anon, authenticated;
grant select, insert, update, delete on public.ai_gasto_tetos, public.ai_gasto_diario, public.ai_gasto_avisos to service_role;

create or replace function public.ai_gasto_reservar(p_escopo text, p_funcao text, p_usd numeric)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog'
as $function$
declare
  v_dia date := (now() at time zone 'America/Sao_Paulo')::date;
  v_funcao text := left(coalesce(nullif(btrim(p_funcao), ''), 'sem nome'), 80);
  v_teto public.ai_gasto_tetos;
  v_usd_dia numeric;
  v_usd_mes numeric;
  v_motivo text;
  v_alertar boolean := false;
begin
  -- NaN passa em "p_usd > 0" no Postgres; o teto de US$ 5 por pedido o exclui.
  if p_usd is null or not (p_usd > 0 and p_usd <= 5) then
    return jsonb_build_object('permitido', false, 'motivo', 'invalido', 'alertar', false);
  end if;
  -- Trava a linha do teto: duas reservas do mesmo escopo não somam ao mesmo tempo.
  select * into v_teto from public.ai_gasto_tetos where escopo = p_escopo for update;
  if not found then
    return jsonb_build_object('permitido', false, 'motivo', 'invalido', 'alertar', false);
  end if;

  select coalesce(sum(usd) filter (where dia = v_dia), 0), coalesce(sum(usd), 0)
    into v_usd_dia, v_usd_mes
    from public.ai_gasto_diario
    where escopo = p_escopo and dia >= date_trunc('month', v_dia)::date and dia <= v_dia;

  v_motivo := case
    when v_usd_dia + p_usd > v_teto.usd_dia then 'dia'
    when v_usd_mes + p_usd > v_teto.usd_mes then 'mes'
  end;

  insert into public.ai_gasto_diario as g (dia, escopo, funcao, usd, pedidos, bloqueados)
  values (v_dia, p_escopo, v_funcao, case when v_motivo is null then p_usd else 0 end,
          case when v_motivo is null then 1 else 0 end, case when v_motivo is null then 0 else 1 end)
  on conflict (dia, escopo, funcao) do update set
    usd = g.usd + excluded.usd,
    pedidos = g.pedidos + excluded.pedidos,
    bloqueados = g.bloqueados + excluded.bloqueados,
    atualizado_em = now();

  if v_motivo is null then
    v_usd_dia := v_usd_dia + p_usd;
    v_usd_mes := v_usd_mes + p_usd;
  end if;
  if v_motivo is not null or v_usd_dia >= v_teto.usd_dia * 0.8 or v_usd_mes >= v_teto.usd_mes * 0.8 then
    insert into public.ai_gasto_avisos (dia, escopo) values (v_dia, p_escopo) on conflict do nothing;
    v_alertar := found;
  end if;

  return jsonb_build_object(
    'permitido', v_motivo is null, 'motivo', v_motivo, 'dia', v_dia, 'alertar', v_alertar,
    'usd_dia', v_usd_dia, 'teto_dia', v_teto.usd_dia, 'usd_mes', v_usd_mes, 'teto_mes', v_teto.usd_mes);
end;
$function$;

-- Troca a reserva pelo gasto real. O gasto real pode passar da reserva: é registrado mesmo assim.
create or replace function public.ai_gasto_acertar(p_dia date, p_escopo text, p_funcao text, p_reservado numeric, p_real numeric)
returns void language plpgsql security definer set search_path to 'pg_catalog'
as $function$
begin
  if p_reservado is null or p_real is null
     or not (p_reservado >= 0 and p_reservado <= 5) or not (p_real >= 0 and p_real <= 100) then
    return;
  end if;
  update public.ai_gasto_diario
    set usd = greatest(usd - p_reservado + p_real, 0), atualizado_em = now()
    where dia = p_dia and escopo = p_escopo and funcao = left(coalesce(nullif(btrim(p_funcao), ''), 'sem nome'), 80);
end;
$function$;

revoke all on function public.ai_gasto_reservar(text, text, numeric) from public, anon, authenticated;
revoke all on function public.ai_gasto_acertar(date, text, text, numeric, numeric) from public, anon, authenticated;
grant execute on function public.ai_gasto_reservar(text, text, numeric) to service_role;
grant execute on function public.ai_gasto_acertar(date, text, text, numeric, numeric) to service_role;
