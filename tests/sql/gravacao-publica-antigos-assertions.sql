-- Anúncios que já existiam fora dos limites da migration 20261219230500 (conta 1) e conta que já passava do teto de
-- anúncios no ar (conta 2). Os dados entram em tests/gravacao-publica-postgres.sh, antes da migration.
begin;

-- Clique no WhatsApp e denúncia.
select teste.entra('anon', null, '{"cf-connecting-ip": "192.0.2.1"}');
select public.increment_classificado_whatsapp(id), public.denunciar_classificado(id) from public.classificados where titulo like 'Antigo%';
select teste.confere((select count(*) = 3 and bool_and(whatsapp_clicks = 1 and denuncias = 1) from public.classificados where titulo like 'Antigo%'), 'anúncio antigo conta clique e denúncia');

-- A dona edita, troca a foto de perfil, vende e reativa. A edição do site manda todos os campos.
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000001');
select teste.confere(teste.linhas('update public.classificados set titulo = titulo, descricao = ''Texto novo'', categoria = categoria, preco = preco, preco_tipo = preco_tipo, bairro = bairro, fotos = fotos where titulo like ''Antigo%''') = 3, 'dona edita um campo e manda os outros como estavam');
select teste.confere(teste.linhas('update public.classificados set status = ''' || s || ''' where titulo like ''Antigo%''') = 3, 'dona muda o anúncio antigo para ' || s) from unnest(array['vendido', 'ativo']) s;
select teste.confere(teste.linhas('update public.classificados set titulo = left(titulo, 220), fotos = fotos[1:12], foto_perfil = teste.foto(''nova.webp'') where titulo like ''Antigo%''') = 3, 'dona diminui sem chegar ao limite');
-- O que passa do limite não cresce, e campo já dentro dele não sai mais.
select teste.recusa('update public.classificados set ' || mudanca || ' where titulo like ''Antigo%''', '23514', 'anúncio antigo cresce: ' || mudanca)
from unnest(array['titulo = titulo || ''x''', 'bairro = bairro || ''x''', 'categoria = categoria || ''x''', 'preco_tipo = preco_tipo || ''x''',
  'fotos = fotos || teste.foto(''x.webp'')', 'descricao = repeat(''d'', 10001)', 'preco = -2', 'foto_perfil = teste.foto(repeat(''x'', 1001) || ''.webp'')']) mudanca;
select teste.confere(teste.linhas('update public.classificados set titulo = ''Corrigido'', categoria = ''outros'', preco = 10, preco_tipo = ''fixo'', bairro = null, fotos = fotos[1:6] where titulo like ''Antigo%''') = 3, 'dona corrige o anúncio antigo');
select teste.recusa('update public.classificados set ' || mudanca || ' where titulo = ''Corrigido''', '23514', 'anúncio corrigido volta a passar: ' || mudanca)
from unnest(array['titulo = repeat(''t'', 201)', 'fotos = array_fill(teste.foto(''x.webp''), array[11])', 'preco = 1e12']) mudanca;
select teste.entra('service_role');
select teste.confere(teste.linhas('update public.classificados set status = ''removido'' where titulo = ''Corrigido''') = 3, 'painel modera anúncio antigo');
select teste.recusa('update public.classificados set ' || coluna || ' = ' || coluna || ' || ''x'' where titulo = ''Corrigido''', '23514', 'painel aumenta ' || coluna) from unnest(array['nome', 'whatsapp']) coluna;

-- Conta com 31 no ar e 2 vendidos: editar o que já está no ar não gasta vaga, publicar e reativar gastam.
select teste.entra('authenticated', '00000000-0000-4000-8000-000000000002');
select teste.confere(teste.linhas('update public.classificados set titulo = ''Loja 1 nova'' where titulo = ''Loja 1''') = 1, 'conta acima do teto edita o título');
select teste.confere(teste.linhas('update public.classificados set descricao = ''x'', status = ''ativo'' where titulo = ''Loja 2''') = 1, 'conta acima do teto edita mandando o status');
select teste.confere(teste.linhas('update public.classificados set foto_perfil = teste.foto(''p.webp'') where user_id = auth.uid()') = 33, 'conta acima do teto troca a foto de perfil de todos');
select teste.recusa('insert into public.classificados (nome, whatsapp, titulo, user_id) values (''X'', ''6499'', ''X'', auth.uid())', 'PT429', 'conta acima do teto publica');
select teste.recusa('update public.classificados set status = ''ativo'' where titulo = ''Vendido 1''', 'PT429', 'conta acima do teto reativa');
select teste.recusa('update public.classificados set status = ''ativo'' where user_id = auth.uid()', 'PT429', 'reativa no meio de uma edição de todos');
select teste.recusa('update public.classificados set id = (select id from public.classificados where titulo = ''Loja 1 nova''), status = ''ativo'' where titulo = ''Vendido 1''', '42501', 'reativa com o número de outro anúncio');
select teste.confere(teste.linhas('update public.classificados set status = ''vendido'' where titulo = ''Loja 3''') = 1, 'conta acima do teto vende');
select teste.recusa('update public.classificados set status = ''ativo'' where titulo = ''Vendido 1''', 'PT429', 'com 30 no ar ainda não reativa');
select teste.confere(teste.linhas('update public.classificados set status = ''vendido'' where titulo = ''Loja 4''') = 1, 'vende outro');
select teste.recusa('update public.classificados set status = ''ativo'' where titulo like ''Vendido%''', 'PT429', 'com 29 no ar não reativa dois');
select teste.confere(teste.linhas('update public.classificados set status = ''ativo'' where titulo = ''Vendido 1''') = 1, 'com 29 no ar reativa um');
select teste.recusa('update public.classificados set status = ''ativo'' where titulo = ''Vendido 2''', 'PT429', 'e só um');

rollback;
