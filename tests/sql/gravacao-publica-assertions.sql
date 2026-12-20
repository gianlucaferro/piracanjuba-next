-- Cada recusa e cada fluxo do site depois da migration 20261219230500, com o papel e o JWT de quem chama.
-- 42501 é a recusa da política ou do privilégio, 23514 a do tamanho e PT429 a do teto (HTTP 429).
begin;

-- Privilégios: nada além do que as políticas usam, inclusive em tabela criada depois.
create table public.tabela_futura (id int primary key);
select teste.confere(
  not has_table_privilege(papel, c.oid, 'INSERT, UPDATE, TRUNCATE, REFERENCES, TRIGGER'),
  papel || ' ainda grava em ' || c.relname)
from pg_class c, unnest(array['anon', 'authenticated']) papel
where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm', 'f');
select teste.confere(
  has_table_privilege(papel, c.oid, 'DELETE') = (papel = 'authenticated' and c.relname = 'classificados'),
  'DELETE de ' || papel || ' em ' || c.relname)
from pg_class c, unnest(array['anon', 'authenticated']) papel
where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm', 'f');
select teste.confere(
  (select array_agg(concat_ws(' ', a.grantee::regrole, a.privilege_type, attrelid::regclass::text, attname) order by attrelid::regclass::text, a.grantee::regrole::text, a.privilege_type, attname)
     from pg_attribute, aclexplode(attacl) a where attrelid::regclass::text not like 'pg_%')
  = (select array_agg(concat_ws(' ', papel, acao, tabela, coluna) order by tabela, papel, acao, coluna) from (
       select 'authenticated' as papel, 'INSERT' as acao, 'classificados' as tabela,
         unnest(array['nome', 'whatsapp', 'categoria', 'titulo', 'descricao', 'preco', 'preco_tipo', 'fotos', 'user_id', 'bairro', 'foto_perfil']) as coluna
       union all select 'authenticated', 'UPDATE', 'classificados',
         unnest(array['titulo', 'descricao', 'categoria', 'preco', 'preco_tipo', 'bairro', 'fotos', 'foto_perfil', 'status'])
       union all select p, 'INSERT', 'subscriptions', 'email' from unnest(array['anon', 'authenticated']) p
       union all select p, 'INSERT', 'zap_establishments', unnest(array['name', 'whatsapp', 'category', 'status']) from unnest(array['anon', 'authenticated']) p
       union all select p, 'INSERT', 'zap_suggestions', unnest(array['establishment_id', 'suggestion_text']) from unnest(array['anon', 'authenticated']) p
     ) esperado),
  'as colunas liberadas são só as dos formulários');

select teste.confere(has_table_privilege('service_role', 'public.tse_resumo_candidato', 'SELECT'), 'rotina lê o resumo do TSE');
select teste.confere(has_function_privilege('service_role', 'public.servidores_sem_resumo(integer)', 'EXECUTE'), 'rotina lista servidores');
select teste.confere(
  not exists (select from pg_proc p, unnest(array['anon', 'authenticated']) papel
    where p.pronamespace = 'interno'::regnamespace
      and has_function_privilege(papel, p.oid, 'EXECUTE')
      and p.proname not in ('pode_inscrever', 'vaga', 'vaga_classificado', 'vaga_foto_classificado', 'imagens_do_portal')),
  'só as funções das políticas são executáveis');
select teste.confere(
  not exists (select from pg_proc p where p.pronamespace = 'interno'::regnamespace
    and (not p.prosecdef or p.proconfig is distinct from array['search_path=""'])),
  'funções privadas fixam o search_path');

select teste.entra('anon');
select teste.recusa('select * from public.tse_resumo_candidato', '42501', 'visitante lê o resumo do TSE');
select teste.recusa('select * from public.servidores_sem_resumo(1)', '42501', 'visitante lista servidores');
select teste.recusa('select * from interno.grants_antes_20261219', '42501', 'visitante lê tabela privada');
select teste.recusa('select * from ' || tabela, '42501', 'visitante lê ' || tabela) from unnest(array['interno.envios', 'interno.segredo']) tabela;
select teste.recusa('update public.empresa_sancionada_ativa set nome = ''x''', '42501', 'visitante grava pela view');
select teste.confere((select count(*) = 1 from public.empresa_sancionada_ativa), 'a view continua legível');

-- Anúncios do portal: só o painel grava, e o contador de cliques segue.
select teste.recusa('delete from public.anuncios', '42501', 'visitante apaga anúncio');
select public.increment_anuncio_clique('00000000-0000-4000-8000-0000000000a1');
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000001');
select teste.recusa('select * from public.tse_resumo_candidato', '42501', 'conta lê o resumo do TSE');
select teste.recusa('delete from public.anuncios', '42501', 'conta apaga anúncio');
select teste.recusa('update public.anuncios set link_destino = ''https://exemplo.test''', '42501', 'conta troca o link do anúncio');
select teste.recusa('insert into public.anuncios (nome_empresa) values (''x'')', '42501', 'conta cria anúncio');
select teste.entra('service_role');
select teste.confere(teste.linhas('update public.anuncios set link_destino = ''/x'' where cliques = 1') = 1, 'painel grava anúncio');

-- Inserções sem uso no site.
select teste.entra('anon');
select teste.recusa('insert into public.push_subscriptions (endpoint) values (''x'')', '42501', 'push aberto');
select teste.recusa('insert into public.processo_contestacao (mensagem) values (''x'')', '42501', 'contestação aberta');
select teste.recusa('insert into public.subscription_vereadores (subscription_id, vereador_id) values (gen_random_uuid(), gen_random_uuid())', '42501', 'vereadores aberto');
select teste.entra('service_role');
insert into public.push_subscriptions (endpoint) values ('rotina');

-- Storage: anúncios só por service_role; fotos do Compra e Venda só de conta, pelo envio comum, no formato do site e
-- com teto por dia.
select set_config('storage.operation', 'storage.object.upload', false);
insert into storage.objects (bucket_id, name) values ('anuncios', 'instagram/video.mp4');
select teste.entra('anon');
select teste.recusa('insert into storage.objects (bucket_id, name) values (''anuncios'', ''x.webp'')', '42501', 'visitante envia banner');
select teste.recusa('insert into storage.objects (bucket_id, name) values (''classificados'', ''x-1-0.webp'')', '42501', 'visitante envia foto');
select teste.confere(teste.linhas('update storage.objects set name = ''trocado.webp'' where bucket_id = ''anuncios''') = 0, 'visitante troca banner');
select teste.confere((select count(*) = 2 from storage.objects where bucket_id = 'anuncios'), 'banner continua público');
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000001');
select teste.recusa('insert into storage.objects (bucket_id, name) values (''anuncios'', ''x.webp'')', '42501', 'conta envia banner');
select teste.confere(teste.linhas('update storage.objects set name = ''trocado.webp'' where bucket_id = ''anuncios''') = 0, 'conta troca banner');
select teste.recusa('insert into storage.objects (bucket_id, name) values (''temp-uploads'', ''x-1-0.webp'')', '42501', 'conta envia a temp-uploads');
select teste.recusa('insert into storage.objects (bucket_id, name) values (''classificados'', ''pasta/pagina.html'')', '42501', 'nome fora do padrão do site');
insert into storage.objects (bucket_id, name, owner_id) values
  ('classificados', 'fogao-4-bocas-1766100000000-0.webp', auth.uid()::text),
  ('classificados', '-1766100000000-0.webp', auth.uid()::text),
  ('classificados', 'perfil-' || auth.uid() || '-1766100000000.webp', auth.uid()::text);
select set_config('storage.operation', operacao, false),
  teste.recusa('insert into storage.objects (bucket_id, name, owner_id) values (''classificados'', ''x-1-0.webp'', auth.uid()::text)', '42501', 'foto pela operação ' || operacao)
from unnest(array['storage.object.sign_upload_url', 'storage.object.copy', 'storage.tus.upload.create', 'storage.s3.upload', '']) operacao;
select set_config('storage.operation', 'storage.object.upload', false);
reset role;
insert into storage.objects (bucket_id, name, owner_id, created_at)
  select 'classificados', 'antiga-' || n || '.webp', '00000000-0000-4000-8000-000000000001', now() - interval '25 hours' from generate_series(1, 80) n;
insert into storage.objects (bucket_id, name, owner_id)
  select 'classificados', 'hoje-' || n || '.webp', '00000000-0000-4000-8000-000000000001' from generate_series(1, 56) n;
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000001');
insert into storage.objects (bucket_id, name, owner_id) values ('classificados', 'ultima-1-0.webp', auth.uid()::text);
select teste.recusa('insert into storage.objects (bucket_id, name, owner_id) values (''classificados'', ''a-mais-1-0.webp'', auth.uid()::text)', '42501', '61ª foto do dia');
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000002');
insert into storage.objects (bucket_id, name, owner_id) values ('classificados', 'outra-conta-1-0.webp', auth.uid()::text);
reset role;
select teste.confere(
  (select array_agg(concat_ws(' ', id, file_size_limit, allowed_mime_types::text) order by id) from storage.buckets) = array[
    'anuncios',
    'classificados 5242880 {image/webp,image/png}',
    'farmacia-fotos 524288 {image/webp}',
    'historia-fotos 4194304 {image/webp,image/jpeg,image/png}',
    'secretarios-fotos 5242880 {image/jpeg,image/png,image/webp}',
    'temp-uploads 5242880 {image/jpeg,image/png,image/webp}',
    'vereadores-fotos 5242880 {image/jpeg,image/png,image/webp}'],
  'limites dos buckets');

-- Newsletter: e-mail novo e repetido recebem a mesma resposta, e o repetido não vira outra linha.
select teste.entra('anon', null, '{"cf-connecting-ip": "192.0.2.10"}');
select teste.confere(teste.resposta(format('insert into public.subscriptions (email) values (%L)', email)) = '1', 'inscrição de ' || email)
from unnest(array['novo.leitor+portal@exemplo.test', 'novo.leitor+portal@exemplo.test', 'REPETIDO@Exemplo.test']) email;
select teste.confere(teste.resposta('insert into public.subscriptions (email) values (''lote@exemplo.test''), (''Lote@exemplo.test'')') = '2', 'repetido no mesmo comando');
reset role;
select teste.confere((select array_agg(lower(email) order by lower(email)) = array['lote@exemplo.test', 'novo.leitor+portal@exemplo.test', 'repetido@exemplo.test', 'repetido@exemplo.test'] from public.subscriptions), 'o repetido não vira linha nova e o antigo fica');
-- Quem pausou e se inscreve de novo volta a receber, com a mesma resposta e numa linha só.
insert into public.subscriptions (email, is_paused) values ('Pausado@exemplo.test', true);
select teste.entra('anon', null, '{"cf-connecting-ip": "192.0.2.14"}');
select teste.confere(teste.resposta('insert into public.subscriptions (email) values (''pausado@exemplo.test'')') = '1', 'pausado se inscreve, pedido ' || n) from generate_series(1, 2) n;
reset role;
select teste.confere((select array_agg(is_paused order by is_paused) = array[false, true] from public.subscriptions where lower(email) = 'pausado@exemplo.test'), 'o pausado volta a receber uma vez só');
select teste.entra('anon', null, '{"cf-connecting-ip": "192.0.2.11"}');
select teste.confere(teste.resposta(format('insert into public.subscriptions (email) values (%L), (''sem-arroba'')', email)) = 'PT422', 'lote com e-mail inválido: ' || email)
from unnest(array['repetido@exemplo.test', 'outro@exemplo.test']) email;
select teste.recusa(format('insert into public.subscriptions (email) values (%L) returning id', email), '42501', 'pedir a linha de volta: ' || email)
from unnest(array['repetido@exemplo.test', 'outro@exemplo.test']) email;
select teste.recusa(format('insert into public.subscriptions (email) values (%L)', email), 'PT422', 'e-mail inválido: ' || left(email, 30))
from unnest(array['', 'sem-arroba', 'a@b', 'a b@exemplo.test', E'a@exemplo.test\nBcc: b@exemplo.test', 'a@exemplo.test,b@exemplo.test', '<a@exemplo.test>', repeat('a', 250) || '@exemplo.test']) email;
select teste.recusa('insert into public.subscriptions (email, is_verified) values (''a@exemplo.test'', true)', '42501', 'já confirmado');
select teste.recusa('insert into public.subscriptions (email, is_paused) values (''a@exemplo.test'', true)', '42501', 'já pausado');
select teste.recusa('insert into public.subscriptions (email, verify_token_hash) values (''a@exemplo.test'', ''x'')', '42501', 'token escolhido');
select teste.recusa('insert into public.subscriptions (email, verified_at) values (''a@exemplo.test'', now())', '42501', 'data de confirmação');
select teste.recusa('insert into public.subscriptions (email, created_at) values (''a@exemplo.test'', ''2020-01-01'')', '42501', 'data de inscrição');
select teste.recusa('update public.subscriptions set is_paused = true', '42501', 'visitante pausa inscritos');
select teste.confere((select count(*) = 0 from public.subscriptions), 'inscritos não são legíveis');

-- Teto por origem: 20 por dia, contando o repetido, para o teto também não distinguir quem já está inscrito.
select teste.recusa('insert into public.subscriptions (email) select ''lote'' || n || ''@exemplo.test'' from generate_series(1, 30) n', 'PT429', 'lote acima do teto da origem');
reset role;
insert into interno.envios (acao, origem) select 'newsletter', interno.origem('newsletter') from generate_series(1, 15);
select teste.entra('anon', null, '{"cf-connecting-ip": "192.0.2.11"}');
insert into public.subscriptions (email) values ('repetido@exemplo.test'), ('repetido@exemplo.test'), ('leitor1@exemplo.test'), ('leitor2@exemplo.test');
select teste.confere(teste.resposta(format('insert into public.subscriptions (email) values (%L), (''leitor3@exemplo.test'')', email)) = 'PT429', 'teto com ' || email)
from unnest(array['repetido@exemplo.test', 'outro@exemplo.test']) email;
insert into public.subscriptions (email) values ('leitor3@exemplo.test');
select teste.confere(teste.resposta(format('insert into public.subscriptions (email) values (%L)', email)) = 'PT429', 'inscrição 21 da origem: ' || email)
from unnest(array['repetido@exemplo.test', 'outro@exemplo.test']) email;
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000001', '{"cf-connecting-ip": "192.0.2.11"}');
select teste.recusa('insert into public.subscriptions (email) values (''conta@exemplo.test'')', 'PT429', 'entrar na conta não renova o teto da origem');
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000001', '{"cf-connecting-ip": "192.0.2.12"}');
insert into public.subscriptions (email) values ('conta@exemplo.test');
-- Pedido sem endereço divide um teto só.
select teste.entra('anon');
select teste.confere(teste.resposta(format('insert into public.subscriptions (email) values (''sem-endereco%s@exemplo.test'')', n)) = case when n <= 20 then '1' else 'PT429' end, 'sem endereço, pedido ' || n) from generate_series(1, 21) n;

-- Teto do portal, em segunda camada: 200 em 24 horas, por formulário. Passado o dia, o formulário volta sozinho, por
-- mais que tenha recebido antes.
reset role;
insert into interno.envios (acao, origem) select 'newsletter', 'outra' || n from generate_series(1, 200 - (select count(*) from interno.envios where acao = 'newsletter')) n;
select teste.entra('anon', null, '{"cf-connecting-ip": "192.0.2.13"}');
select teste.recusa('insert into public.subscriptions (email) values (''a-mais@exemplo.test'')', 'PT429', 'teto do dia');
reset role;
update interno.envios set criado_em = now() - interval '23 hours';
select teste.entra('anon', null, '{"cf-connecting-ip": "192.0.2.13"}');
select teste.recusa('insert into public.subscriptions (email) values (''a-mais@exemplo.test'')', 'PT429', 'teto do dia, 23 horas depois');
reset role;
update interno.envios set criado_em = now() - interval '25 hours';
insert into interno.envios (acao, origem, criado_em) select 'newsletter', 'outra', now() - interval '25 hours' from generate_series(1, 1000) n;
insert into interno.envios (acao, origem, criado_em) values ('denuncia', 'recente', now() - interval '29 days'), ('denuncia', 'vencida', now() - interval '31 days');
select teste.entra('anon', null, '{"cf-connecting-ip": "192.0.2.11"}');
select teste.confere(teste.resposta('insert into public.subscriptions (email) values (''dia-seguinte@exemplo.test'')') = '1', 'o formulário volta no dia seguinte a vários dias cheios');
reset role;
select teste.confere((select array_agg(acao || ' ' || regexp_replace(origem, '^[0-9a-f]{64}$', 'hash') order by acao) = array['denuncia recente', 'newsletter hash'] from interno.envios),
  'o registro some em um dia, o de denúncia em 30, e só o hash fica');
select teste.confere((select count(distinct interno.origem(acao)) = 2 from unnest(array['newsletter', 'denuncia']) acao), 'o hash de uma ação não serve para ligar à outra');

-- Zap PBA.
select teste.entra('anon', null, '{"cf-connecting-ip": "192.0.2.20"}');
insert into public.zap_establishments (name, whatsapp, category, status) values ('Loja Nova', '64999990000', 'Serviços Especializados', 'pending');
select teste.recusa('insert into public.zap_establishments (name, whatsapp, category, status) values (''X'', ''64999990000'', ''Outros'', ''pending'')', '23505', 'WhatsApp repetido continua sendo avisado');
select teste.recusa('insert into public.zap_establishments (name, whatsapp, category, status) values (''X'', ''64999990001'', ''Outros'', ''approved'')', '42501', 'cadastro já aprovado');
select teste.recusa('insert into public.zap_establishments (name, whatsapp, category, status, click_count) values (''X'', ''64999990001'', ''Outros'', ''pending'', 9)', '42501', 'cliques escolhidos');
select teste.recusa(format('insert into public.zap_establishments (name, whatsapp, category, status) values (''X'', ''64999990001'', %L, ''pending'')', repeat('c', 81)), '42501', 'categoria longa');
select teste.recusa('update public.zap_establishments set status = ''approved''', '42501', 'visitante aprova cadastro');
insert into public.zap_suggestions (establishment_id, suggestion_text) values ('00000000-0000-4000-8000-0000000000b1', 'O telefone mudou');
select teste.recusa('insert into public.zap_suggestions (establishment_id, suggestion_text, created_at) values (''00000000-0000-4000-8000-0000000000b1'', ''x'', ''2020-01-01'')', '42501', 'data da sugestão');
select public.increment_click_count('00000000-0000-4000-8000-0000000000b1');
select teste.confere((select click_count = 1 from public.zap_establishments where status = 'approved'), 'clique do guia conta');
-- Dez por dia de cada origem em cada formulário; fila antiga e cadastro do painel não fecham o formulário.
select teste.recusa('insert into public.zap_establishments (name, whatsapp, category, status) select ''Lote'', (64900000000 + n)::text, ''Outros'', ''pending'' from generate_series(1, 40) n', 'PT429', 'lote de cadastros');
select teste.recusa('insert into public.zap_suggestions (establishment_id, suggestion_text) select ''00000000-0000-4000-8000-0000000000b1'', ''x'' from generate_series(1, 40) n', 'PT429', 'lote de sugestões');
insert into public.zap_establishments (name, whatsapp, category, status) select 'Lote', (64900000000 + n)::text, 'Outros', 'pending' from generate_series(1, 9) n;
insert into public.zap_suggestions (establishment_id, suggestion_text) select '00000000-0000-4000-8000-0000000000b1', 'x' from generate_series(1, 9) n;
select teste.recusa('insert into public.zap_establishments (name, whatsapp, category, status) values (''X'', ''64999990003'', ''Outros'', ''pending'')', 'PT429', '11º cadastro da origem');
select teste.recusa('insert into public.zap_suggestions (establishment_id, suggestion_text) values (''00000000-0000-4000-8000-0000000000b1'', ''x'')', 'PT429', '11ª sugestão da origem');
reset role;
insert into public.zap_establishments (name, whatsapp, created_at) select 'Pendente', (64700000000 + n)::text, now() - interval '90 days' from generate_series(1, 300) n;
insert into public.zap_suggestions (establishment_id, suggestion_text, created_at) select '00000000-0000-4000-8000-0000000000b1', 'x', now() - interval '90 days' from generate_series(1, 400) n;
select teste.entra('anon', null, '{"cf-connecting-ip": "192.0.2.21"}');
insert into public.zap_establishments (name, whatsapp, category, status) values ('Segunda Loja', '64999990002', null, 'pending');
insert into public.zap_suggestions (establishment_id, suggestion_text) values ('00000000-0000-4000-8000-0000000000b1', 'x');
select teste.entra('service_role');
insert into public.zap_establishments (name, whatsapp, status) values ('Painel', '64999990004', 'pending');

-- Compra e Venda: publicar, editar, vender, reativar, trocar a foto de perfil e excluir, como o site faz.
select teste.entra('anon');
select teste.recusa('insert into public.classificados (nome, whatsapp, titulo) values (''X'', ''64999990000'', ''X'')', '42501', 'visitante publica');
select teste.recusa('update public.classificados set status = ''vendido''', '42501', 'visitante vende');
select teste.recusa('delete from public.classificados', '42501', 'visitante apaga');
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000001');
insert into public.classificados (nome, whatsapp, categoria, titulo, descricao, preco, preco_tipo, fotos, user_id, bairro, foto_perfil) values
  ('Vendedora', '64999990000', 'eletronicos', 'Fogão', repeat('d', 6000), 1234.56, 'fixo', array_fill(teste.foto('fogao-4-bocas-1766100000000-0.webp'), array[6]), auth.uid(), 'Centro', teste.foto('perfil-' || auth.uid() || '-1766100000000.webp')),
  ('Vendedora', '6433330000', 'outros', 'Doação', null, 0, 'gratuito', array[teste.foto('-1766100000000-0.webp')], auth.uid(), null, null);
select teste.confere((select bool_and(status = 'ativo' and denuncias = 0 and visualizacoes = 0 and whatsapp_clicks = 0 and codigo_gestao is null) from public.classificados), 'anúncio nasce ativo e zerado');
select teste.confere(teste.linhas('update public.classificados set titulo = ''Fogão novo'', descricao = null, categoria = ''outros'', preco = 10, preco_tipo = ''fixo'', bairro = null, fotos = array[teste.foto(''nova-1-0.webp'')] where titulo = ''Fogão''') = 1, 'dona edita');
select teste.confere(teste.linhas('update public.classificados set status = ''vendido'' where titulo = ''Fogão novo'' returning id') = 1, 'dona vende');
select teste.confere(teste.linhas('update public.classificados set status = ''ativo'' where titulo = ''Fogão novo''') = 1, 'dona reativa');
select teste.confere(teste.linhas('update public.classificados set foto_perfil = teste.foto(''p2.webp'') where user_id = auth.uid()') = 2, 'dona troca a foto de perfil');
select teste.recusa(format('update public.classificados set %I = default', coluna), '42501', 'dona mexe em ' || coluna)
from unnest(array['denuncias', 'visualizacoes', 'whatsapp_clicks', 'user_id', 'codigo_gestao', 'created_at', 'expira_em', 'id', 'whatsapp']) coluna;
select teste.recusa(format('update public.classificados set status = %L', s), '42501', 'dona escolhe o status ' || s) from unnest(array['denunciado', 'removido', 'destaque']) s;
select teste.recusa('insert into public.classificados (nome, whatsapp, titulo, user_id, status) values (''X'', ''6499'', ''X'', auth.uid(), ''vendido'')', '42501', 'status na publicação');
select teste.recusa('insert into public.classificados (nome, whatsapp, titulo, user_id, denuncias) values (''X'', ''6499'', ''X'', auth.uid(), -99)', '42501', 'denúncias na publicação');
select teste.recusa('insert into public.classificados (nome, whatsapp, titulo, user_id) values (''X'', ''6499'', ''X'', ''00000000-0000-4000-8000-000000000002'')', '42501', 'anúncio em nome de outra conta');
select teste.recusa(format('update public.classificados set %I = %L where titulo = ''Doação''', coluna, repeat('x', tamanho)), '23514', coluna || ' longo demais')
from (values ('titulo', 201), ('descricao', 10001), ('categoria', 51), ('preco_tipo', 21), ('bairro', 201)) t(coluna, tamanho);
do $$
begin
  update public.classificados set titulo = repeat('x', 201) where titulo = 'Doação';
  raise exception 'Falhou: título longo passou';
exception when check_violation then
  perform teste.confere(sqlerrm like '%check constraint "classificados_tamanhos"%', 'o site reconhece a recusa por este texto');
end $$;
select teste.recusa('update public.classificados set preco = ' || valor, '23514', 'preço ' || valor) from unnest(array['-1', '1e12', '''NaN''']) valor;
select teste.recusa('update public.classificados set fotos = array_fill(teste.foto(''x.webp''), array[11])', '23514', '11 fotos');
select teste.recusa('update public.classificados set ' || coluna || ' = ' || format(valor, 'teste.foto(repeat(''x'', 5001) || ''.webp'')'), '23514', coluna || ' com endereço gigante')
from (values ('fotos', 'array[%s]'), ('foto_perfil', '%s')) t(coluna, valor);

-- Imagem só do bucket do portal, e lista de fotos nunca nula nem com item nulo.
select teste.recusa('update public.classificados set fotos = ' || lista, '42501', 'dona grava fotos ' || lista),
  teste.recusa('insert into public.classificados (nome, whatsapp, titulo, user_id, fotos) values (''X'', ''6499'', ''X'', auth.uid(), ' || lista || ')', '42501', 'conta publica fotos ' || lista)
from unnest(array['null', 'array[null]::text[]', 'array[teste.foto(''x.webp''), null]', 'array['''']']) lista;
select teste.recusa('update public.classificados set fotos = array[array[teste.foto(''x.webp'')]]', '0A000', 'lista dentro de lista');
select teste.recusa(format('update public.classificados set fotos = array[teste.foto(''x.webp''), %L]', endereco), '42501', 'foto de fora: ' || endereco),
  teste.recusa(format('update public.classificados set foto_perfil = %L', endereco), '42501', 'perfil de fora: ' || endereco),
  teste.recusa(format('insert into public.classificados (nome, whatsapp, titulo, user_id, foto_perfil) values (''X'', ''6499'', ''X'', auth.uid(), %L)', endereco), '42501', 'publica com perfil de fora: ' || endereco)
from unnest(array['https://exemplo.test/foto.webp', 'javascript:alert(1)', '/imagem.webp', replace(teste.foto('x.webp'), 'supabase.co/', 'supabase.co.exemplo.test/'),
  replace(teste.foto('x.webp'), 'https:', 'http:'), replace(teste.foto('x.webp'), '/classificados/', '/temp-uploads/'), teste.foto('../temp-uploads/x.webp'), teste.foto('x.webp?y=1'), teste.foto('')]) endereco;
select teste.entra('service_role');
select teste.recusa('update public.classificados set fotos = ' || lista, '23514', 'painel grava fotos ' || lista) from unnest(array['null', 'array[null]::text[]']) lista;
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000001');
select teste.recusa('insert into public.classificados (nome, whatsapp, titulo, user_id) values (repeat(''x'', 201), ''6499'', ''X'', auth.uid())', '23514', 'nome longo demais');
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000002');
select teste.confere(teste.linhas('update public.classificados set titulo = ''x''') = 0, 'outra conta edita');
select teste.confere(teste.linhas('delete from public.classificados') = 0, 'outra conta exclui');

-- Teto por conta: 30 no ar e 30 publicações por dia; vender ou excluir não abre vaga no mesmo dia.
select teste.recusa('insert into public.classificados (nome, whatsapp, titulo, user_id) select ''X'', ''6499'', ''X'', auth.uid() from generate_series(1, 31)', 'PT429', '31 anúncios em um comando');
insert into public.classificados (nome, whatsapp, titulo, user_id) select 'Loja', '64999990000', 'Item ' || n, auth.uid() from generate_series(1, 30) n;
select teste.recusa('insert into public.classificados (nome, whatsapp, titulo, user_id) values (''X'', ''6499'', ''X'', auth.uid())', 'PT429', '31º anúncio');
select teste.confere(teste.linhas('update public.classificados set titulo = titulo || ''.'' where user_id = auth.uid()') = 30, 'conta no teto ainda edita');
select teste.confere(teste.linhas('update public.classificados set status = ''vendido'' where user_id = auth.uid()') = 30, 'conta no teto ainda vende');
select teste.recusa('insert into public.classificados (nome, whatsapp, titulo, user_id) values (''X'', ''6499'', ''X'', auth.uid())', 'PT429', 'vender tudo abre vaga no mesmo dia');
reset role;
update interno.envios set criado_em = now() - interval '25 hours' where acao = 'anuncio';
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000002');
insert into public.classificados (nome, whatsapp, titulo, user_id) select 'Loja', '64999990000', 'Outro dia', auth.uid() from generate_series(1, 30);
select teste.recusa('update public.classificados set status = ''ativo'' where status = ''vendido'' and user_id = auth.uid()', 'PT429', 'reativar passa do teto');
select teste.confere(teste.linhas('delete from public.classificados where user_id = auth.uid()') = 60, 'dono exclui');
select teste.recusa('insert into public.classificados (nome, whatsapp, titulo, user_id) values (''X'', ''6499'', ''X'', auth.uid())', 'PT429', 'excluir tudo abre vaga no mesmo dia');
-- Publicação não tem teto do portal: as contas cheias não fecham a seção para as outras.
reset role;
insert into interno.envios (acao, origem) select 'anuncio', gen_random_uuid()::text from generate_series(1, 1000);
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000003');
insert into public.classificados (nome, whatsapp, titulo, user_id) values ('X', '64999990000', 'Outra conta', auth.uid());

-- Denúncias: três origens diferentes tiram do ar, inclusive o vendido, que continua público. Repetição, origem ausente
-- e cabeçalho estranho não contam.
reset role;
create function teste.anuncio(n int) returns uuid language sql as $$ select ('00000000-0000-4000-8000-00000000c' || lpad(n::text, 3, '0'))::uuid $$;
insert into public.classificados (id, nome, whatsapp, titulo, status, user_id, denuncias)
  select teste.anuncio(n), 'X', '6499', 'Alvo ' || n, case n when 2 then 'vendido' when 3 then 'removido' else 'ativo' end,
    '00000000-0000-4000-8000-000000000003', case n when 3 then 5 when 4 then 2 else 0 end
  from generate_series(1, 40) n;
create function teste.alvo(n int) returns text language sql security definer as
  $$ select status || ' ' || denuncias from public.classificados where id = teste.anuncio(n) $$;
create function teste.denuncia(n int, cabecalhos jsonb) returns text language plpgsql as $$
begin
  perform teste.entra('anon', null, cabecalhos);
  perform public.denunciar_classificado(teste.anuncio(n));
  return teste.alvo(n);
end; $$;
create function teste.denuncia_de(n int, final_ip int) returns text language sql as
  $$ select teste.denuncia(n, jsonb_build_object('cf-connecting-ip', '192.0.2.' || final_ip)) $$;
select teste.confere(teste.denuncia_de(1, 1) = 'ativo 1', 'primeira origem');
select teste.confere(teste.denuncia(1, '{"cf-connecting-ip": "192.0.2.1", "x-forwarded-for": "198.51.100.9"}') = 'ativo 1', 'a mesma origem não soma');
select teste.confere(teste.denuncia(1, '{}') = 'ativo 1', 'origem ausente não soma');
select teste.confere(teste.denuncia(1, '{"cf-connecting-ip": "", "x-forwarded-for": "desconhecida"}') = 'ativo 1', 'origem inválida não soma');
select teste.confere(teste.denuncia(1, '{"x-forwarded-for": "2001:db8:1:100::1, 192.0.2.9"}') = 'ativo 2', 'cai para o primeiro endereço encaminhado');
select teste.confere(teste.denuncia(1, '{"x-forwarded-for": "2001:db8:1:ff00:ffff::2"}') = 'ativo 2', 'a mesma faixa /48 de IPv6 não soma');
select teste.confere(teste.denuncia(1, '{"x-forwarded-for": "2001:db8:2:100::1"}') = 'denunciado 3', 'terceira origem, de outra faixa IPv6, tira do ar');
select teste.confere(teste.denuncia_de(1, 4) = 'denunciado 3', 'anúncio fora do ar não soma');
select teste.confere(teste.denuncia_de(2, n) = case n when 3 then 'denunciado 3' else 'vendido ' || n end, 'denúncia ' || n || ' do vendido') from generate_series(1, 3) n;
select teste.confere(teste.denuncia_de(3, 1) = 'removido 5', 'removido não muda');
select teste.confere(teste.denuncia_de(4, 11) = 'ativo 3', 'contagem antiga sozinha não tira do ar');
select teste.confere(teste.denuncia_de(4, 12) = 'ativo 4', 'segunda origem ainda não tira');
select teste.confere(teste.denuncia_de(4, 13) = 'denunciado 5', 'terceira origem tira');

-- Teto único do portal: três retiradas automáticas por dia, venham de onde vierem. O resto soma e espera o painel.
reset role;
delete from interno.envios;
select teste.confere(teste.denuncia_de(n, ip) = case when ip = 23 and n <= 13 then 'denunciado 3' else 'ativo ' || (ip - 20) end, format('anúncio %s, origem %s', n, ip))
from generate_series(21, 23) ip, generate_series(11, 20) n order by ip, n;
reset role;
update public.classificados set status = 'ativo', denuncias = 0 where id = teste.anuncio(11);
delete from public.classificados where id = teste.anuncio(12);
update interno.envios set criado_em = now() - interval '23 hours';
select teste.confere(teste.denuncia_de(14, 24) = 'ativo 4', 'restaurar ou excluir pelo painel não abre vaga no mesmo dia');
select teste.confere(teste.denuncia_de(15, 21) = 'ativo 3', 'a mesma origem não soma de novo no mesmo anúncio');
reset role;
update interno.envios set criado_em = now() - interval '25 hours';
select teste.confere(teste.denuncia_de(14, 21) = 'ativo 4', 'nem no dia seguinte');
select teste.confere(teste.denuncia_de(14, 25) = 'denunciado 5', 'o dia seguinte libera a retirada');

-- As três origens valem juntas por 30 dias.
select teste.denuncia_de(n, ip) from generate_series(31, 32) n, generate_series(1, 2) ip;
reset role;
update interno.envios set criado_em = now() - case alvo when teste.anuncio(31) then interval '29 days' else interval '31 days' end where alvo in (teste.anuncio(31), teste.anuncio(32));
select teste.confere(teste.denuncia_de(31, 3) = 'denunciado 3', 'denúncia de 29 dias ainda vale');
select teste.confere(teste.denuncia_de(32, 3) = 'ativo 3', 'denúncia de 31 dias não vale mais');

-- Quem denunciou há mais de 30 dias denuncia de novo e volta a contar, mesmo sem ninguém ter limpado o registro antigo.
reset role;
delete from interno.envios;
select teste.denuncia_de(33, ip) from generate_series(1, 2) ip;
reset role;
update interno.envios set criado_em = now() - interval '31 days';
select teste.confere(teste.denuncia_de(33, 1) = 'ativo 3', 'a mesma origem denuncia de novo depois de 30 dias');
select teste.confere(teste.denuncia_de(33, 1) = 'ativo 3', 'e não soma duas vezes no mesmo prazo');
reset role;
update interno.envios set criado_em = now() - interval '29 days';
select teste.confere(teste.denuncia_de(33, 1) = 'ativo 3', 'nem 29 dias depois');
select teste.confere(teste.denuncia_de(33, 2) = 'ativo 4', 'a segunda origem também volta a contar');
select teste.confere(teste.denuncia_de(33, 3) = 'denunciado 5', 'três origens dentro do prazo tiram do ar');
-- Duas origens de agora e uma que volta depois de 31 dias: são três no prazo.
select teste.denuncia_de(34, 1);
reset role;
update interno.envios set criado_em = now() - interval '31 days' where alvo = teste.anuncio(34);
insert into interno.envios (acao, origem, alvo) select 'denuncia', 'outra' || n, teste.anuncio(34) from generate_series(1, 2) n;
update public.classificados set denuncias = 3 where id = teste.anuncio(34);
select teste.confere(teste.denuncia_de(34, 1) = 'denunciado 4', 'a origem que volta completa as três');
-- O prazo vale mesmo se a limpeza do registro parar, e a mesma origem anotada duas vezes é uma só.
reset role;
savepoint sem_limpeza;
create or replace function interno.anota(p_acao text, p_origem text, p_alvo uuid default null) returns void
language sql volatile security definer set search_path to '' as
  $$ insert into interno.envios (acao, origem, alvo) values (p_acao, p_origem, p_alvo) $$;
insert into interno.envios (acao, origem, alvo, criado_em) select 'denuncia', 'velha' || n, teste.anuncio(35), now() - interval '31 days' from generate_series(1, 2) n;
insert into interno.envios (acao, origem, alvo) select 'denuncia', 'repetida', teste.anuncio(36) from generate_series(1, 2) n;
update public.classificados set denuncias = 2 where id in (teste.anuncio(35), teste.anuncio(36));
select teste.confere(teste.denuncia_de(35, 1) = 'ativo 3', 'denúncia vencida e não limpa não conta');
select teste.confere(teste.denuncia_de(36, 1) = 'ativo 3', 'origem repetida no registro conta uma vez');
rollback to savepoint sem_limpeza;

-- A dona não desfaz a moderação nem apaga o anúncio denunciado; os outros ela apaga.
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000003');
select teste.confere(teste.linhas('update public.classificados set status = ''ativo'' where titulo in (''Alvo 1'', ''Alvo 3'')') = 0, 'dona reativa anúncio moderado');
select teste.confere(teste.linhas('update public.classificados set titulo = ''x'' where titulo in (''Alvo 1'', ''Alvo 3'')') = 0, 'dona edita anúncio moderado');
select teste.confere(teste.linhas('delete from public.classificados where titulo = ''Alvo 1'' returning id') = 0, 'dona exclui anúncio denunciado');
select teste.confere(teste.linhas('delete from public.classificados where titulo in (''Alvo 3'', ''Alvo 40'') returning id') = 2, 'dona exclui os outros');
select teste.entra('service_role');
select teste.confere(teste.linhas('delete from public.classificados where titulo = ''Alvo 2''') = 1, 'painel exclui anúncio denunciado');

-- Restaurado pelo painel (que zera a contagem), precisa de três origens novas.
reset role;
delete from interno.envios;
select teste.denuncia_de(39, ip) from generate_series(1, 3) ip;
select teste.entra('service_role');
update public.classificados set status = 'ativo', denuncias = 0 where titulo = 'Alvo 39' and status = 'denunciado';
select teste.confere(teste.denuncia_de(39, 1) = 'ativo 0', 'quem já denunciou não soma de novo');
select teste.confere(teste.denuncia_de(39, 5) = 'ativo 1', 'origem nova soma depois de restaurado');

-- Contadores do anúncio pelas funções; clique no WhatsApp vale um por origem, anúncio e hora, só no ar.
select teste.entra('anon', null, '{"cf-connecting-ip": "192.0.2.1"}');
select public.increment_classificado_view(teste.anuncio(39));
select public.increment_classificado_whatsapp(teste.anuncio(n)) from unnest(array[1, 38, 39, 39, 39]) n;
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000002', '{"cf-connecting-ip": "192.0.2.2"}');
select public.increment_classificado_whatsapp(teste.anuncio(39));
reset role;
select teste.confere((select array_agg(whatsapp_clicks order by titulo) = array[0, 1, 2] and max(visualizacoes) = 1 from public.classificados where titulo in ('Alvo 1', 'Alvo 38', 'Alvo 39')), 'cliques e visualizações');
update interno.envios set criado_em = now() - interval '61 minutes';
select teste.entra('anon', null, '{"cf-connecting-ip": "192.0.2.1"}');
select public.increment_classificado_whatsapp(teste.anuncio(39));
reset role;
select teste.confere((select whatsapp_clicks = 3 from public.classificados where titulo = 'Alvo 39'), 'a mesma origem conta de novo na hora seguinte');

rollback;
