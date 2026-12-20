-- Emendas parlamentares: valores oficiais no lugar dos errados e dos de exemplo.
-- 1. O sync-emendas lia "390000.0" como 3.900.000: as emendas estaduais de 2025 e 2026 estavam 10 vezes maiores.
-- 2. Saem as 32 linhas cadastradas à mão em 2026-03-01 (24 federais e 8 estaduais), sem correspondência na fonte oficial.
-- 3. Entram as 83 emendas federais de 2015 a 2026 do Portal da Transparência e 12 estaduais que faltavam,
--    confirmadas nos pagamentos do Estado. Sai o convênio 979025, que estava como pago e entra como a emenda 202550480002, só empenhada.
--    Sai também a emenda 325 de 2026 (Dr. George Morais), que a LOA estadual passou de Piracanjuba para Goiânia em 2026-11-24.
-- 4. Cada deputado fica com um nome só. O pago de cada deputado estadual, ano a ano, bate com os pagamentos do Estado até 2026-11-30.
-- Fontes, conciliação e backup das 145 linhas: ~/dev/claude-code/output/piracanjuba-emendas-valores-20261220/ (fora do Git).
-- Rollback: supabase/rollbacks/20261220190000_emendas_valores_oficiais.sql
begin;
lock table public.emendas_parlamentares in share row exclusive mode;

create function pg_temp.resumo_emendas() returns text language sql as $$
  select count(*) || ':' || md5(string_agg(concat_ws('|', id, coalesce(parlamentar_nome, '~'), coalesce(parlamentar_esfera, '~'),
    coalesce(trim_scale(valor_empenhado)::text, '~'), coalesce(trim_scale(valor_pago)::text, '~'),
    coalesce(objeto, '~'), ano, coalesce(fonte_url, '~')), E'\n' order by id))
  from public.emendas_parlamentares
$$;

do $$
begin
  if pg_temp.resumo_emendas() <> '145:5efd510f7a860f16725824e3b637b872' then
    raise exception 'emendas_parlamentares mudou desde 2026-12-20: refazer a conciliação antes de aplicar';
  end if;
end $$;


update public.emendas_parlamentares e
set parlamentar_nome = v.nome, valor_empenhado = v.empenhado, valor_pago = v.pago, objeto = v.objeto, atualizado_em = now()
from (values
  ('880f121b-dd58-4780-9893-0701ca84a609'::uuid, 'Henrique César', 50000::numeric, 50000::numeric, 'INVESTIMENTO NA ÁREA DA SAÚDE'),
  ('2e74d0e8-d36b-4052-a084-17e4a5737051'::uuid, 'Lêda Borges', 50000::numeric, 50000::numeric, 'CUSTEIO NA ÁREA DA SAÚDE'),
  ('1d337b10-1b57-4959-b3e9-f4b4c22c5bff'::uuid, 'Lucas Calil', 65000::numeric, 65000::numeric, 'CUSTEIO NA ÁREA DA SAÚDE'),
  ('318127d3-9a0f-404f-8fcd-276ff77ee8f3'::uuid, 'Lêda Borges', 70000::numeric, 70000::numeric, 'Construção de um pátio coberto na Escola Municipal de Educação Básica Coronel João de Araújo'),
  ('986cc31c-45ce-4a6c-af67-f649acdce36d'::uuid, 'Amauri Ribeiro', 50000::numeric, 50000::numeric, 'CUSTEIO PARA AS DEMANDAS DA SAÚDE'),
  ('eaafb662-6566-431e-a614-ce0befa903d9'::uuid, 'Amauri Ribeiro', 100000::numeric, 100000::numeric, 'SAÚDE - Custeio para as demandas da saúde, implantação da Clínica da Mulher'),
  ('b59e271c-9bb8-45a9-b137-0b3f1a9aefca'::uuid, 'Amauri Ribeiro', 100000::numeric, 100000::numeric, 'SAÚDE - Custeio'),
  ('3e0cbb80-f579-4949-be1c-8d36f7ef3785'::uuid, 'Lineu Olímpio', 70000::numeric, 70000::numeric, 'SAÚDE - CUSTEIO'),
  ('0709a52a-644f-473c-858a-71e05c89ecff'::uuid, 'Amauri Ribeiro', 50000::numeric, 50000::numeric, 'SERINT - Compra de gasolina para as atividades administrativas e de logística do município'),
  ('7dd5ae51-87a5-4924-9daf-e84accda3af8'::uuid, 'Amauri Ribeiro', 50000::numeric, 50000::numeric, 'CUSTEIO PARA AS DEMANDAS DA SAÚDE'),
  ('c70f27d1-bbe4-4133-84bf-18a41f835baa'::uuid, 'Anderson Teodoro', 600000::numeric, 600000::numeric, 'EDUCAÇÃO - AQUISIÇÃO UNIFORMES ESCOLARES PARA ESTUDANTES DA REDE MUNICIPAL.'),
  ('640942d5-5a2a-4e2f-bff9-b5b3102a0df5'::uuid, 'Lincoln Tejota', 100000::numeric, 100000::numeric, 'SERINT - Aquisição de um veículo para o Conselho Tutelar de Piracanjuba'),
  ('86fca6c5-88ef-4439-a75c-47a7c919e7ca'::uuid, 'Bia de Lima', 50000::numeric, 50000::numeric, 'EDUCAÇÃO - Investimento: destinada para aquisição de equipamentos e/ou mobiliário para atender a Escola Municipal de Tempo Integral Dona Maria Barbosa Amorim'),
  ('99e9c77d-3232-40ee-a847-e1539de0c189'::uuid, 'Veter Martins', 150000::numeric, 150000::numeric, 'CUSTEIO SAÚDE MUNICIPAL'),
  ('13c1bfe5-64e4-4eed-8c49-2de04b251980'::uuid, 'Amauri Ribeiro', 60000::numeric, 60000::numeric, 'SERINT - Compra de motocicletas para o município'),
  ('9524b10d-6cf3-44dd-8bbf-ace7ac6a1c83'::uuid, 'Amauri Ribeiro', 100000::numeric, 100000::numeric, 'EDUCAÇÃO - Reforma da Escola Municipal Tia Emília'),
  ('ec2c40a7-a85f-49da-84dc-ef8eaba9e615'::uuid, 'Amauri Ribeiro', 100000::numeric, 100000::numeric, 'EDUCAÇÃO - Parquinho infantil para o CMEI Lar das Crianças'),
  ('8793d6e8-bd79-4c45-a750-c3d13bf40f86'::uuid, 'Amauri Ribeiro', 100000::numeric, 100000::numeric, 'EDUCAÇÃO - Reforma da Escola Municipal Reino Encantado'),
  ('ac07aa97-bb2d-4ebd-8e3c-645ab3d8857b'::uuid, 'Amauri Ribeiro', 150000::numeric, 150000::numeric, 'EDUCAÇÃO - Reforma da Escola Municipal Urbano Pedro Guimarães'),
  ('0d336489-9fa0-42ed-a4f3-831d65604756'::uuid, 'Amauri Ribeiro', 200000::numeric, 200000::numeric, 'EDUCAÇÃO - Reforma da Escola Municipal Maria Barbosa de Amorim'),
  ('6d286720-4db8-4c13-ac51-9e89bfaf5199'::uuid, 'Amauri Ribeiro', 250000::numeric, 250000::numeric, 'EDUCAÇÃO - Reforma e ampliação da Escola Municipal Sérgio Honorato'),
  ('f632795a-0312-4d4f-bb01-40f84767c786'::uuid, 'Amauri Ribeiro', 300000::numeric, 300000::numeric, 'SERINT - Compra de mata-burros para o município'),
  ('dc1238e0-de93-4c0b-b847-a427031fe2fe'::uuid, 'Amilton Filho', 50000::numeric, 50000::numeric, 'SAÚDE - Equipamentos para o Fundo Municipal de Saúde'),
  ('e4377ac5-5d6f-44fe-89f2-7dd1b791db22'::uuid, 'Anderson Teodoro', 120000::numeric, 120000::numeric, 'CUSTEIO PARA ÁREA DA EDUCAÇÃO (PARA ATENDER A ESCOLA MUNICIPAL REINO ENCANTADO)'),
  ('cfcc95c3-7535-46bc-83ba-269f444e1990'::uuid, 'Anderson Teodoro', 300000::numeric, 300000::numeric, 'Custeio na Área da Saúde'),
  ('f0233de0-b654-4c3f-a8f2-28b856c66b30'::uuid, 'Anderson Teodoro', 300000::numeric, 300000::numeric, 'CUSTEIO NA ÁREA DA SAÚDE'),
  ('087ec626-0855-432a-a988-ed8dc5b538d3'::uuid, 'Anderson Teodoro', 390000::numeric, 390000::numeric, 'EDUCAÇÃO - Compra de uniformes escolares'),
  ('47dcdd65-5145-4aa3-98f0-f681af3a0d97'::uuid, 'André do Premium', 125000::numeric, 125000::numeric, 'SAÚDE - Custeio para ações oftalmológicas'),
  ('4dbbf592-d7f4-4c4c-ad73-dafb9425b25d'::uuid, 'Bruno Peixoto', 100000::numeric, 100000::numeric, 'CUSTEIO PARA A SECRETARIA MUNICIPAL DE SAÚDE'),
  ('b20cde3d-b09d-4b61-9356-1de990bf2e9f'::uuid, 'Cristiano Galindo', 100000::numeric, 100000::numeric, 'EDUCAÇÃO - Custeio'),
  ('498dc11f-2be7-421a-84dd-e03870f186a7'::uuid, 'Bia de Lima', 50000::numeric, 50000::numeric, 'EDUCAÇÃO - Investimento: Aquisição de equipamentos e/ou mobiliário para atender a Creche Municipal Sininho no município de Piracanjuba.')
) as v(id, nome, empenhado, pago, objeto)
where e.id = v.id;

delete from public.emendas_parlamentares where id in (
  '8899865e-86a4-4186-b2c5-433d17f688f3',
  'fbbe552e-4455-4a27-ab18-3cf6a9e63c28',
  '0de0b7c9-e025-4a6c-af70-3b6f4c6440fd',
  'e9ec0fae-a2be-47e0-bb73-87fac5c221d3',
  '834627eb-5171-4946-9a78-60a5c1d4fa12',
  'f5199d6d-8620-43fc-98a6-82572ea44176',
  'a71218ef-67dd-4e36-ac81-86162f16b1e1',
  'c0a53c4e-889f-464c-a59d-bfbeeabfcf28',
  'b72b479f-1da7-4c71-8c0d-583fc7ea3a3e',
  'cd972db1-e4a6-47a1-a960-a3fdaed85f58',
  '92efe493-3444-40d2-92e5-1924aa34061b',
  'c002858c-c82f-4628-b4b3-b7927173ff92',
  '10dc6081-e836-4016-a156-ff61b843358f',
  'b2ea0bcb-b71f-4e85-844f-4d164affac56',
  'dcaf4ed9-3beb-4f84-9380-f83890cd22c5',
  '990b68f6-5d03-48a5-8d23-bb8f6a045523',
  '71c3e0c2-dfde-4df6-84ca-d39d3a01f75d',
  '78233f17-3078-49fa-b625-bbda1ec39f2d',
  'e5f28368-b3d0-4c83-b59a-065b743feeb6',
  'ff02cabe-bb20-4dfb-a58a-6e389b1ebd4b',
  '00bd81be-8662-4c0c-b070-d03b03393af9',
  '48c8376e-4a00-44fe-82e6-52dff25e1dd8',
  'c326ee97-2475-4d63-8d4b-c78b54c3e082',
  'a27d8898-b5e2-4053-8d17-07da0354fd1e',
  'f96897b1-9d4a-4d18-b25f-c3a9a3fae8ef',
  'ba3831c6-d552-4488-8121-ab5027fc857b',
  'e87042d0-f818-4ce1-b7bb-45911b30ede0',
  '8ff16925-2366-498d-b5d1-719770903212',
  '4517aa21-6c2b-4461-bcd7-58199cd5397b',
  '3ce43c42-9b66-4b5e-8767-aa0f3937d549',
  '065b94ad-1468-4764-92c6-c44465ca8b47',
  '3e41d5dd-b60d-4de5-bc81-b91cdd6cac0d',
  '56678185-0f7c-474e-a08a-4407602b7464',
  '2f5bb863-9ca8-452f-b7da-8e47e22cea0d'
);

insert into public.emendas_parlamentares
  (id, parlamentar_nome, parlamentar_esfera, valor_empenhado, valor_pago, objeto, ano, fonte_url) values
  ('97851478-2774-5945-9e34-97c374c0971d', 'Diego Sorgatto', 'estadual', 701000, 701000, 'SAÚDE - Custeio da Casa de Apoio Paixão pela Vida (emenda 336)', 2019, 'https://dadosabertos.go.gov.br/dataset/pagamentos'),
  ('eb9a403e-df43-530b-91fc-ef0cbf417e9b', 'Lucas Calil', 'estadual', 50000, 50000, 'SAÚDE - Custeio do Fundo Municipal de Saúde, pago em 2020 (emenda 486)', 2019, 'https://dadosabertos.go.gov.br/dataset/pagamentos'),
  ('aed37351-ca23-5410-b1fc-dd87e0057e19', 'Delegado Eduardo Prado', 'estadual', 30000, 30000, 'SAÚDE - Investimento do Fundo Municipal de Saúde, pago em 2022 (emenda 690)', 2021, 'https://dadosabertos.go.gov.br/dataset/pagamentos'),
  ('87ff1ae5-47aa-5d38-af91-1849bf120802', 'Delegado Eduardo Prado', 'estadual', 30000, 30000, 'SAÚDE - Repasse ao Fundo Municipal de Saúde, pago em 2022 (emenda 692)', 2021, 'https://dadosabertos.go.gov.br/dataset/pagamentos'),
  ('31b4c226-f7a8-5ab8-be9c-90c2bdd977cd', 'Delegado Eduardo Prado', 'estadual', 50000, 50000, 'SAÚDE - Investimento do Fundo Municipal de Saúde, pago em 2022 (emenda 701)', 2021, 'https://dadosabertos.go.gov.br/dataset/pagamentos'),
  ('b8bbfa5f-93e7-58e1-8ad0-da84841f7c82', 'Delegado Eduardo Prado', 'estadual', 50000, 50000, 'SAÚDE - Investimento do Fundo Municipal de Saúde, pago em 2022 (emenda 709)', 2021, 'https://dadosabertos.go.gov.br/dataset/pagamentos'),
  ('9bdb2cda-f41b-519e-9c8c-1b3b863f8abf', 'Amauri Ribeiro', 'estadual', 230000, 230000, 'Reforma das feiras cobertas de Piracanjuba (emenda 1489)', 2022, 'https://dadosabertos.go.gov.br/dataset/pagamentos'),
  ('9bd25bb7-7c50-5505-89c1-21825863a4e5', 'Amauri Ribeiro', 'estadual', 40000, 40000, 'Aquisição de mata-burros para a região do Povoado do Rochedo (emenda 1492)', 2022, 'https://dadosabertos.go.gov.br/dataset/pagamentos'),
  ('22a15356-acea-5594-a8d6-e45aae60d8ce', 'Amilton Filho', 'estadual', 100000, 100000, 'Grama sintética, alambrado e iluminação para campo society (emenda 1912)', 2022, 'https://dadosabertos.go.gov.br/dataset/pagamentos'),
  ('8c541737-d358-5f8e-8a2a-3bd7845036e0', 'Amauri Ribeiro', 'estadual', 200000, 200000, 'EDUCAÇÃO - Reforma e ampliação da EMEB Dona Maria Barbosa de Amorim (emenda 815)', 2023, 'https://dadosabertos.go.gov.br/dataset/pagamentos'),
  ('93967d8a-9642-5337-a942-0e7809fff77b', 'Dra. Zeli', 'estadual', 60000, 60000, '14º Encontro de Motociclistas de Piracanjuba, pago à Associação Brasil de Motociclistas (emenda 837)', 2025, 'https://dadosabertos.go.gov.br/dataset/pagamentos'),
  ('13d91d5d-b576-5576-86b7-9c5eaa1cb826', 'Lincoln Tejota', 'estadual', 100000, 100000, '14º Encontro de Motociclistas de Piracanjuba, pago à Associação Brasil de Motociclistas (emenda 1036)', 2025, 'https://dadosabertos.go.gov.br/dataset/pagamentos'),
  ('c05245d6-0765-50c7-9253-a16e128c96b4', 'Wilder Morais', 'federal', 249744.56, 249744.56, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 201529690010.', 2015, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201529690010'),
  ('c21c78cb-ce8e-59e0-80e6-7d19f6c80518', 'Cyro Miranda', 'federal', 149836.9, 149836.9, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 201528910013.', 2015, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201528910013'),
  ('c6c16750-aec7-54b6-9026-33f43f1ffc97', 'Marcos Abrão', 'federal', 146250, 146250, 'AGRICULTURA - Fomento ao setor agropecuário. Emenda individual 201637210008.', 2016, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201637210008'),
  ('78405d6b-f6bd-5f56-aaf9-d4c120ad7e52', 'Giuseppe Vecci', 'federal', 200000, 200000, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 201632570005.', 2016, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201632570005'),
  ('a00fb666-9849-5881-bf43-f04ab230482c', 'Magda Mofatto', 'federal', 104790, 104790, 'SAÚDE - Equipamentos e estrutura para postos de saúde. Emenda individual 201629350009.', 2016, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201629350009'),
  ('2198b07b-8c11-55fa-bdc3-98868887cbfd', 'Fábio Sousa', 'federal', 200000, 200000, 'SAÚDE - Equipamentos e estrutura para postos de saúde. Emenda individual 201631030001.', 2016, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201631030001'),
  ('3504c961-21d2-546d-9b1e-b926f3423432', 'Ronaldo Caiado', 'federal', 189985, 189985, 'SAÚDE - Equipamentos e estrutura para postos de saúde. Emenda individual 201738000007.', 2017, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201738000007'),
  ('fa0c15a2-7979-5f96-a789-cf8327158cb9', 'Magda Mofatto', 'federal', 104950, 104950, 'SAÚDE - Equipamentos e estrutura para postos de saúde. Emenda individual 201729350003.', 2017, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201729350003'),
  ('dddc280c-82f6-56a7-b0d7-b82fa0e96180', 'Pedro Chaves', 'federal', 150000, 150000, 'SAÚDE - Equipamentos e estrutura para postos de saúde. Emenda individual 201736720008.', 2017, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201736720008'),
  ('7172611f-2246-5138-a4c0-0d36ae02cacc', 'Lucas Vergilio', 'federal', 199990, 199990, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 201737040003.', 2017, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201737040003'),
  ('4ab500df-7159-5cd0-b162-48459b9bc17a', 'Magda Mofatto', 'federal', 180000, 180000, 'ASSISTÊNCIA SOCIAL - Estrutura da proteção social básica. Emenda individual 201729350008.', 2017, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201729350008'),
  ('828bf80c-ee86-5fcf-a5a4-3e5a9c23496b', 'Daniel Vilela', 'federal', 359700, 359700, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 201730810005.', 2017, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201730810005'),
  ('c96c5e37-538a-57a8-9b5c-02896981c35a', 'Lucas Vergilio', 'federal', 185909.98, 0, 'AGRICULTURA - Desenvolvimento rural e inclusão produtiva. Emenda individual 201837040005.', 2018, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201837040005'),
  ('618fd5c0-cbbc-5ca5-8931-1e5c8250c2cf', 'Fábio Sousa', 'federal', 200000, 200000, 'SAÚDE - Manutenção de unidades de saúde. Emenda individual 201831030003.', 2018, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201831030003'),
  ('4e1a6888-89be-5ffb-8147-8b87592cfde2', 'Thiago Peixoto', 'federal', 500000, 500000, 'SAÚDE - Manutenção de unidades de saúde. Emenda individual 201828350005.', 2018, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201828350005'),
  ('67ba08d3-2bf6-55a1-8592-fc292af918fe', 'Marcos Abrão', 'federal', 199880, 199880, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 201837210010.', 2018, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201837210010'),
  ('86fd4d18-360d-5759-b899-1ffd661907d1', 'Ronaldo Caiado', 'federal', 450000, 0, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 201838000008.', 2018, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201838000008'),
  ('bfa96a2d-3e3e-5475-89c7-14aca85d494b', 'Flávia Morais', 'federal', 228912, 228912, 'EDUCAÇÃO - Veículo para transporte escolar. Emenda individual 201828330003.', 2018, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201828330003'),
  ('a0e560e9-7c6d-58e6-bed0-e035f5c82a73', 'Delegado Waldir', 'federal', 119995, 0, 'SAÚDE - Equipamentos e estrutura para postos de saúde. Emenda individual 201829270013.', 2018, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201829270013'),
  ('c3f9043a-835d-5f42-9bd5-ef42a94009d2', 'Flávia Morais', 'federal', 219000, 219000, 'INFRAESTRUTURA - Investimentos em infraestrutura. Emenda individual 201928330013.', 2019, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201928330013'),
  ('47b519f5-9201-5c47-b8ae-b22f94b3a7fc', 'Sandes Júnior', 'federal', 286500, 286500, 'INFRAESTRUTURA - Implantação e qualificação de vias. Emenda individual 201919610020.', 2019, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=201919610020'),
  ('26a89715-e5df-5110-9310-6b44646c5c9d', 'Bancada de Goiás', 'federal', 180000, 180000, 'SAÚDE - Enfrentamento da covid-19. Emenda de bancada 202071100007.', 2020, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202071100007'),
  ('5ab8272b-19ad-52ff-b991-38fbd2272662', 'Relator-Geral do Orçamento', 'federal', 81600, 81600, 'SAÚDE - Equipamentos e estrutura para postos de saúde. Emenda de relator 202081000221.', 2020, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202081000221'),
  ('68f068b8-8ab8-57c7-8d55-c97a9bc4a7e0', 'Rubens Otoni', 'federal', 100000, 100000, 'SAÚDE - Custeio dos postos de saúde (atenção primária). Emenda individual 202019600009.', 2020, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202019600009'),
  ('9b4be0b8-73d8-56ca-b17a-7402d657b805', 'Flávia Morais', 'federal', 50000, 49962.15, 'EDUCAÇÃO - Apoio à educação básica. Emenda individual 202028330007.', 2020, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202028330007'),
  ('3e94751d-4e4f-5fed-b747-ba3ec763cb83', 'Dr. Zacharias Calil', 'federal', 200000, 200000, 'SAÚDE - Custeio de atendimento hospitalar e especializado. Emenda individual 202039650002.', 2020, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202039650002'),
  ('8ebfc19f-c51d-5370-8453-a6b7ba83ad61', 'Professor Alcides', 'federal', 99999, 99999, 'SAÚDE - Equipamentos e estrutura para postos de saúde. Emenda individual 202040580014.', 2020, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202040580014'),
  ('5d909e60-3414-55aa-b718-ad11d20978d8', 'Delegado Waldir', 'federal', 55990, 55990, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 202029270001.', 2020, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202029270001'),
  ('1e37916f-40f2-557b-9d0b-b8939a40366b', 'Magda Mofatto', 'federal', 134997, 134997, 'SAÚDE - Equipamentos e estrutura para postos de saúde. Emenda individual 202029350005.', 2020, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202029350005'),
  ('4589b8e4-c94e-5fcf-8369-56d1addd6a8c', 'Adriano do Baldy', 'federal', 128917.41, 0, 'EDUCAÇÃO - Apoio à educação básica. Emenda individual 202039000025.', 2020, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202039000025'),
  ('d0d1f253-48e2-505b-9b8a-eb73f2a016e6', 'Elias Vaz', 'federal', 199984, 199984, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 202039740001.', 2020, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202039740001'),
  ('07e0e0bc-4e35-50bf-9ddd-5f77ae66a5d5', 'Luiz do Carmo', 'federal', 100454, 100454, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 202040990003.', 2020, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202040990003'),
  ('cc7795cd-d85b-5a14-a3ce-306a31387761', 'Jorge Kajuru', 'federal', 299998.64, 0, 'EDUCAÇÃO - Apoio à educação básica. Emenda individual 202092060004.', 2020, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202092060004'),
  ('20192a35-637d-5fd6-a94a-f1e9b6d89655', 'Relator-Geral do Orçamento', 'federal', 143250, 0, 'AGRICULTURA - Fomento ao setor agropecuário. Emenda de relator 202081001451.', 2020, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202081001451'),
  ('a49c1802-f3c3-5acb-b86b-09bfdf0c9b67', 'Bancada de Goiás', 'federal', 250000, 249460.15, 'SEGURANÇA PÚBLICA - Prevenção e enfrentamento à criminalidade. Emenda de bancada 202071100004.', 2020, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202071100004'),
  ('9736317d-3ea9-59a4-906f-4d6ad288c309', 'Bancada de Goiás', 'federal', 100000, 100000, 'SAÚDE - Enfrentamento da covid-19. Emenda de bancada 202171100015.', 2021, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202171100015'),
  ('ab27e5f3-26bb-5b0e-97ed-0ae6ea261a5b', 'Relator-Geral do Orçamento', 'federal', 1313647, 1313647, 'SAÚDE - Equipamentos e estrutura para postos de saúde; equipamentos e estrutura para atendimento especializado. Emenda de relator 202181000792.', 2021, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202181000792'),
  ('2d7dd8bd-19c7-544c-8cd0-a6e4e2693f74', 'Professor Alcides', 'federal', 99941, 99941, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 202140580012.', 2021, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202140580012'),
  ('b0b082aa-20f1-5951-adf7-7c298ed44067', 'Dr. Zacharias Calil', 'federal', 50000, 50000, 'SAÚDE - Custeio dos postos de saúde (atenção primária). Emenda individual 202139650004.', 2021, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202139650004'),
  ('dcb85850-24a5-5847-aa1f-fcc4011467a5', 'Relator-Geral do Orçamento', 'federal', 50000, 50000, 'ASSISTÊNCIA SOCIAL - Estrutura da rede de assistência social. Emenda de relator 202181000789.', 2021, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202181000789'),
  ('b714d0b7-ec4b-567c-8e1f-078b78483c4d', 'Francisco Jr.', 'federal', 264944, 264944, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 202139890002.', 2021, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202139890002'),
  ('b92a52f7-0d25-5612-ba20-f24c1d63d248', 'Professor Alcides', 'federal', 300000, 300000, 'Transferência especial, a chamada emenda Pix. Emenda individual 202140580010.', 2021, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202140580010'),
  ('d3786493-cb46-5fe2-8df2-fb36ec506e4e', 'Bancada de Goiás', 'federal', 400000, 400000, 'SAÚDE - Custeio de atendimento hospitalar e especializado. Emenda de bancada 202171100001.', 2021, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202171100001'),
  ('4eb3a4b7-8831-54b0-92ab-a792bad4d25e', 'Comissão de Educação, Cultura e Esporte', 'federal', 605971.37, 0, 'ESPORTE - Infraestrutura esportiva. Emenda de comissão 202260040004.', 2022, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202260040004'),
  ('50450ae3-80a9-5eac-9a91-a277b75b5e3d', 'Professor Alcides', 'federal', 100000, 100000, 'SAÚDE - Custeio dos postos de saúde (atenção primária). Emenda individual 202240580006.', 2022, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202240580006'),
  ('21e15130-5684-5430-b295-c3573542236b', 'Glaustin da Fokus', 'federal', 283775, 283775, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 202240100002.', 2022, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202240100002'),
  ('5818c8e8-0d95-56e1-8f49-815b3b8ab05f', 'Professor Alcides', 'federal', 100000, 100000, 'ASSISTÊNCIA SOCIAL - Estrutura da rede de assistência social. Emenda individual 202240580010.', 2022, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202240580010'),
  ('d139eda5-e7c6-5d79-8cd5-4a28ac2ffd12', 'Bancada de Goiás', 'federal', 67184, 67184, 'SAÚDE - Custeio dos postos de saúde (atenção primária). Emenda de bancada 202271100004.', 2022, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202271100004'),
  ('0c472595-0177-54c6-93ad-4d3dedd17f08', 'Flávia Morais', 'federal', 40000, 40000, 'Transferência especial, a chamada emenda Pix. Emenda individual 202228330006.', 2022, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202228330006'),
  ('b73eca60-8489-5eb6-9f6a-491cbd1361f1', 'Francisco Jr.', 'federal', 200000, 200000, 'SAÚDE - Custeio de atendimento hospitalar e especializado. Emenda individual 202239890003.', 2022, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202239890003'),
  ('20ebb26a-f8ca-5e0c-a0db-a9058a27ba9b', 'Dr. Zacharias Calil', 'federal', 130025, 130025, 'SAÚDE - Custeio dos postos de saúde (atenção primária). Emenda individual 202239650006.', 2022, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202239650006'),
  ('36d04a8a-5c1b-5757-a0af-c2ad63655eef', 'Glaustin da Fokus', 'federal', 110000, 110000, 'SAÚDE - Custeio dos postos de saúde (atenção primária). Emenda individual 202240100004.', 2022, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202240100004'),
  ('62b2633c-e651-5fae-916e-853aed7a542c', 'Relator-Geral do Orçamento', 'federal', 480000, 480000, 'ASSISTÊNCIA SOCIAL - Estrutura da rede de assistência social. Emenda de relator 202281000306.', 2022, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202281000306'),
  ('6b443654-5480-5218-8416-334879c077a2', 'Relator-Geral do Orçamento', 'federal', 80000, 80000, 'SAÚDE - Custeio dos postos de saúde (atenção primária). Emenda de relator 202281000312.', 2022, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202281000312'),
  ('441d0b79-8931-58fc-a562-91e6d3df98d1', 'Rubens Otoni', 'federal', 100000, 100000, 'SAÚDE - Custeio dos postos de saúde (atenção primária). Emenda individual 202319600001.', 2023, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202319600001'),
  ('0254ef56-659d-50af-b897-d84bf66422df', 'Elias Vaz', 'federal', 368220, 368220, 'SAÚDE - Custeio de atendimento hospitalar e especializado. Emenda individual 202339740001.', 2023, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202339740001'),
  ('d561cb3b-5ef9-58aa-8e58-67b7bff5177d', 'Elias Vaz', 'federal', 365850, 365850, 'SAÚDE - Custeio dos postos de saúde (atenção primária). Emenda individual 202339740002.', 2023, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202339740002'),
  ('92b524d7-6be0-5d38-bbe0-6c213039b200', 'Dr. Zacharias Calil', 'federal', 300044, 300044, 'SAÚDE - Custeio de atendimento hospitalar e especializado. Emenda individual 202339650001.', 2023, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202339650001'),
  ('d7f358c8-7699-52ef-865f-2aab49b488ca', 'João Campos', 'federal', 399931, 399931, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 202319550012.', 2023, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202319550012'),
  ('1e412033-7da2-5eee-85b9-0074cb77d827', 'Elias Vaz', 'federal', 285847, 285847, 'Transferência especial, a chamada emenda Pix. Emenda individual 202339740005.', 2023, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202339740005'),
  ('da544d94-b898-5f24-8800-abacf9b5e676', 'Francisco Jr.', 'federal', 499306, 499306, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 202339890004, paga ao Hospital São Vicente de Paulo de Piracanjuba.', 2023, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202339890004'),
  ('d7a46e48-f23b-53d6-82a9-5388cf3e3f4e', 'Dr. Zacharias Calil', 'federal', 100000, 100000, 'SAÚDE - Custeio dos postos de saúde (atenção primária). Emenda individual 202439650001.', 2024, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202439650001'),
  ('7879970c-7f0a-5589-b97f-5214fd907012', 'Bancada de Goiás', 'federal', 400000, 400000, 'ASSISTÊNCIA SOCIAL - Estrutura da rede de assistência social. Emenda de bancada 202471100002.', 2024, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202471100002'),
  ('aaee6881-b2fc-54a2-9aac-27c2e5f6d8c3', 'Glaustin da Fokus', 'federal', 100363, 100363, 'SAÚDE - Custeio de atendimento hospitalar e especializado. Emenda individual 202440100001.', 2024, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202440100001'),
  ('935cc4a7-4a1d-5ae3-b9b2-25cae1a08de5', 'Daniel Agrobom', 'federal', 200000, 200000, 'ASSISTÊNCIA SOCIAL - Estrutura da rede de assistência social. Emenda individual 202443360007.', 2024, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202443360007'),
  ('1d04ca5b-b4ff-5cbd-9ead-0eb810d48911', 'Rubens Otoni', 'federal', 100000, 100000, 'SAÚDE - Custeio de atendimento hospitalar e especializado. Emenda individual 202419600016.', 2024, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202419600016'),
  ('0472200b-c011-5d22-bb28-696c5e443ee6', 'Bancada de Goiás', 'federal', 200000, 200000, 'SAÚDE - Custeio de atendimento hospitalar e especializado. Emenda de bancada 202471100006.', 2024, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202471100006'),
  ('ad4bf2a1-091a-55f1-a6a7-606fda97caab', 'Jorge Kajuru', 'federal', 200000, 200000, 'SAÚDE - Custeio de atendimento hospitalar e especializado. Emenda individual 202492060001.', 2024, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202492060001'),
  ('87edcc55-1d48-5fc6-8a6c-5118bff83672', 'Adriano do Baldy', 'federal', 749675, 0, 'INFRAESTRUTURA - Compra de motoniveladora, convênio 979025. Emenda de comissão 202550480002, da Comissão de Integração Nacional e Desenvolvimento Regional, com apoio registrado de Adriano do Baldy.', 2025, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202550480002'),
  ('16d5d6f9-5d09-54c3-8ef6-9d9b004b7474', 'Flávia Morais', 'federal', 202906, 202906, 'SAÚDE - Custeio dos postos de saúde (atenção primária). Emenda individual 202528330002.', 2025, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202528330002'),
  ('27dc3a31-d8c0-56c1-b33f-7db4f4107dc9', 'Adriano do Baldy', 'federal', 314200, 314200, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 202539000006.', 2025, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202539000006'),
  ('a322b288-3d52-543b-a896-f5f8d35d611b', 'Adriano do Baldy', 'federal', 976392, 0, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda individual 202539000011.', 2025, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202539000011'),
  ('2c0bdd4a-cfd3-5892-9302-34d0958d559c', 'Pedro Chaves', 'federal', 500000, 500000, 'SAÚDE - Custeio de atendimento hospitalar e especializado. Emenda de comissão 202560060004, da Comissão de Assuntos Sociais, com apoio registrado do senador Pedro Chaves.', 2025, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202560060004'),
  ('fa0ccf53-1b1e-5a3f-bfdd-28d10f2fb70d', 'Adriano do Baldy', 'federal', 230000, 230000, 'SAÚDE - Custeio dos postos de saúde (atenção primária). Emenda individual 202539000007.', 2025, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202539000007'),
  ('c74267c2-3e3a-57c6-81c3-10af46454e66', 'Bancada de Goiás', 'federal', 100000, 100000, 'SAÚDE - Custeio de atendimento hospitalar e especializado. Emenda de bancada 202571100001.', 2025, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202571100001'),
  ('14f062f8-fd73-521a-8ee2-732f3d825a5b', 'Marussa Boldrin', 'federal', 228690, 228690, 'Transferência especial, a chamada emenda Pix. Emenda individual 202544240008.', 2025, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202544240008'),
  ('a1ee87b8-d53f-5386-8fee-df9aba648be2', 'Professor Alcides', 'federal', 400000, 400000, 'SAÚDE - Custeio de atendimento hospitalar e especializado. Emenda individual 202540580004.', 2025, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202540580004'),
  ('0c5bf6f9-5971-575b-921a-e257d04ba59e', 'Adriano do Baldy', 'federal', 150000, 150000, 'SAÚDE - Equipamentos e estrutura para postos de saúde. Emenda individual 202639000012.', 2026, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202639000012'),
  ('010f869f-550c-55a5-bc9e-16270f27cc57', 'Bancada de Goiás', 'federal', 480000, 480000, 'SAÚDE - Custeio de atendimento hospitalar e especializado. Emenda de bancada 202671100004.', 2026, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202671100004'),
  ('cc07c472-f8bb-5d3e-aec7-584455ba9ce1', 'Dr. Zacharias Calil', 'federal', 299962, 299962, 'SAÚDE - Equipamentos e estrutura para atendimento especializado. Emenda de comissão 202650410003, da Comissão de Saúde, com apoio registrado de Dr. Zacharias Calil.', 2026, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202650410003'),
  ('d4fb3ba5-20e2-55e2-b9f1-f223d4b18f01', 'Bancada de Goiás', 'federal', 720000, 0, 'SAÚDE - Custeio dos postos de saúde (atenção primária). Emenda de bancada 202671100003.', 2026, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202671100003'),
  ('ac17da77-1d13-531e-8203-37fe21eaae16', 'Adriano do Baldy', 'federal', 118449, 118449, 'SAÚDE - Equipamentos e estrutura para postos de saúde. Emenda individual 202639000011.', 2026, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202639000011'),
  ('76c4617c-269d-5905-8a1c-6534e21fa8fd', 'Flávia Morais', 'federal', 500000, 500000, 'SAÚDE - Custeio de atendimento hospitalar e especializado. Emenda individual 202628330006.', 2026, 'https://portaldatransparencia.gov.br/emendas/detalhe?codigoEmenda=202628330006');

do $$
begin
  if pg_temp.resumo_emendas() <> '206:60e9e0ad8470a7652fd53817f5f23ae7' then
    raise exception 'emendas_parlamentares ficou diferente do conferido na fonte';
  end if;
end $$;

drop function pg_temp.resumo_emendas();
commit;
