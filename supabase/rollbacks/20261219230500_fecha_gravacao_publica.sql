-- Volta da migration 20261219230500: devolve políticas, privilégios, limites de bucket e funções como
-- estavam em produção em 2026-12-19. Reabre a gravação pública, então só use se o site parar.
-- Nenhum dado do portal é apagado; some só o registro de envios que alimenta os tetos.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- 6. Storage.
drop policy if exists "Conta envia fotos classificados" on storage.objects;
drop policy if exists "Auth upload anuncios storage" on storage.objects;
create policy "Auth upload anuncios storage" on storage.objects for insert with check (bucket_id = 'anuncios');
drop policy if exists "Auth update anuncios storage" on storage.objects;
create policy "Auth update anuncios storage" on storage.objects for update using (bucket_id = 'anuncios');
drop policy if exists "Upload público fotos classificados" on storage.objects;
create policy "Upload público fotos classificados" on storage.objects for insert with check (bucket_id = 'classificados');
update storage.buckets set file_size_limit = null, allowed_mime_types = null
  where id in ('classificados', 'historia-fotos', 'secretarios-fotos', 'temp-uploads');

-- 5. Denúncias.
CREATE OR REPLACE FUNCTION public.denunciar_classificado(classificado_id UUID)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE classificados SET denuncias = denuncias + 1,
    status = CASE WHEN denuncias + 1 >= 3 THEN 'denunciado' ELSE status END
  WHERE id = classificado_id;
$$;

-- 4. Compra e Venda.
-- O contador volta a ser o da 20261219230400, sem teto: o site que o chama ainda está no ar. Quem o retira é a volta dela.
create or replace function public.increment_classificado_whatsapp(classificado_id uuid) returns void
language plpgsql security definer set search_path to '' as $$
begin
  update public.classificados set whatsapp_clicks = coalesce(whatsapp_clicks, 0) + 1 where id = classificado_id and status = 'ativo';
end $$;
drop trigger if exists classificados_tamanhos on public.classificados;
drop function if exists interno.classificados_tamanhos();
drop policy if exists "Auth insert classificados" on public.classificados;
create policy "Auth insert classificados" on public.classificados for insert
  with check ((auth.uid() is not null) and (auth.uid() = user_id));
drop policy if exists "Owner can update classificados" on public.classificados;
create policy "Owner can update classificados" on public.classificados for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Owner can delete classificados" on public.classificados;
create policy "Owner can delete classificados" on public.classificados for delete to authenticated using (auth.uid() = user_id);

-- 3. Formulários.
drop trigger if exists ignora_inscricao_repetida on public.subscriptions;
drop policy if exists "Anyone can subscribe" on public.subscriptions;
create policy "Anyone can subscribe" on public.subscriptions for insert to anon, authenticated with check (true);
drop policy if exists "Public can insert establishments" on public.zap_establishments;
create policy "Public can insert establishments" on public.zap_establishments for insert with check (status = 'pending');
drop policy if exists "Anyone can insert suggestions" on public.zap_suggestions;
create policy "Anyone can insert suggestions" on public.zap_suggestions for insert with check (true);
drop function if exists interno.ignora_inscricao_repetida();
drop function if exists interno.pode_inscrever(text);
drop function if exists interno.vaga_classificado(uuid);
drop function if exists interno.vaga_foto_classificado();
drop function if exists interno.imagens_do_portal(text[], text);
drop function if exists interno.vaga(text, int, uuid);
drop function if exists interno.anota(text, text, uuid);
drop function if exists interno.origem(text);
drop table if exists interno.envios;
drop table if exists interno.segredo;

-- 2. Políticas sem uso no site.
drop policy if exists "Authenticated users can insert anuncios" on public.anuncios;
create policy "Authenticated users can insert anuncios" on public.anuncios for insert to authenticated with check (true);
drop policy if exists "Authenticated users can update anuncios" on public.anuncios;
create policy "Authenticated users can update anuncios" on public.anuncios for update to authenticated using (true) with check (true);
drop policy if exists "Authenticated users can delete anuncios" on public.anuncios;
create policy "Authenticated users can delete anuncios" on public.anuncios for delete to authenticated using (true);
drop policy if exists "Push subscriptions insert público" on public.push_subscriptions;
create policy "Push subscriptions insert público" on public.push_subscriptions for insert with check (true);
drop policy if exists contestacao_insert_anyone on public.processo_contestacao;
create policy contestacao_insert_anyone on public.processo_contestacao for insert with check (true);
drop policy if exists "Anyone can add vereador follows" on public.subscription_vereadores;
create policy "Anyone can add vereador follows" on public.subscription_vereadores for insert to anon, authenticated with check (true);
drop policy if exists "Anyone can follow a vereador" on public.subscription_vereadores;
create policy "Anyone can follow a vereador" on public.subscription_vereadores for insert with check (true);

-- 1. Privilégios: só os que o retrato da migration registrou. Tabela criada depois dela fica fechada.
grant execute on function public.servidores_sem_resumo(integer) to public, anon, authenticated;
do $$
declare r record;
begin
  if to_regclass('interno.grants_antes_20261219') is null then return; end if;
  revoke insert, update on public.subscriptions, public.zap_establishments, public.zap_suggestions, public.classificados
    from anon, authenticated;
  for r in select * from interno.grants_antes_20261219 where to_regclass(format('public.%I', objeto)) is not null loop
    execute format('grant %s on public.%I to %I', r.privilegio, r.objeto, r.papel);
  end loop;
  alter default privileges for role postgres in schema public
    grant insert, update, delete, truncate, references, trigger on tables to anon, authenticated;
  drop table interno.grants_antes_20261219;
end $$;
do $$
begin
  drop schema if exists interno;
exception when dependent_objects_still_exist then null;
end $$;
commit;
