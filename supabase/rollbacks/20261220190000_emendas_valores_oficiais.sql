-- Rollback de 20261220190000_emendas_valores_oficiais: devolve as 145 linhas de 2026-12-20, com os valores antigos (errados).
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
  if pg_temp.resumo_emendas() <> '206:60e9e0ad8470a7652fd53817f5f23ae7' then
    raise exception 'emendas_parlamentares mudou depois da migração: conferir as linhas novas antes de voltar';
  end if;
end $$;

delete from public.emendas_parlamentares where id in (
  '97851478-2774-5945-9e34-97c374c0971d',
  'eb9a403e-df43-530b-91fc-ef0cbf417e9b',
  'aed37351-ca23-5410-b1fc-dd87e0057e19',
  '87ff1ae5-47aa-5d38-af91-1849bf120802',
  '31b4c226-f7a8-5ab8-be9c-90c2bdd977cd',
  'b8bbfa5f-93e7-58e1-8ad0-da84841f7c82',
  '9bdb2cda-f41b-519e-9c8c-1b3b863f8abf',
  '9bd25bb7-7c50-5505-89c1-21825863a4e5',
  '22a15356-acea-5594-a8d6-e45aae60d8ce',
  '8c541737-d358-5f8e-8a2a-3bd7845036e0',
  '93967d8a-9642-5337-a942-0e7809fff77b',
  '13d91d5d-b576-5576-86b7-9c5eaa1cb826',
  'c05245d6-0765-50c7-9253-a16e128c96b4',
  'c21c78cb-ce8e-59e0-80e6-7d19f6c80518',
  'c6c16750-aec7-54b6-9026-33f43f1ffc97',
  '78405d6b-f6bd-5f56-aaf9-d4c120ad7e52',
  'a00fb666-9849-5881-bf43-f04ab230482c',
  '2198b07b-8c11-55fa-bdc3-98868887cbfd',
  '3504c961-21d2-546d-9b1e-b926f3423432',
  'fa0c15a2-7979-5f96-a789-cf8327158cb9',
  'dddc280c-82f6-56a7-b0d7-b82fa0e96180',
  '7172611f-2246-5138-a4c0-0d36ae02cacc',
  '4ab500df-7159-5cd0-b162-48459b9bc17a',
  '828bf80c-ee86-5fcf-a5a4-3e5a9c23496b',
  'c96c5e37-538a-57a8-9b5c-02896981c35a',
  '618fd5c0-cbbc-5ca5-8931-1e5c8250c2cf',
  '4e1a6888-89be-5ffb-8147-8b87592cfde2',
  '67ba08d3-2bf6-55a1-8592-fc292af918fe',
  '86fd4d18-360d-5759-b899-1ffd661907d1',
  'bfa96a2d-3e3e-5475-89c7-14aca85d494b',
  'a0e560e9-7c6d-58e6-bed0-e035f5c82a73',
  'c3f9043a-835d-5f42-9bd5-ef42a94009d2',
  '47b519f5-9201-5c47-b8ae-b22f94b3a7fc',
  '26a89715-e5df-5110-9310-6b44646c5c9d',
  '5ab8272b-19ad-52ff-b991-38fbd2272662',
  '68f068b8-8ab8-57c7-8d55-c97a9bc4a7e0',
  '9b4be0b8-73d8-56ca-b17a-7402d657b805',
  '3e94751d-4e4f-5fed-b747-ba3ec763cb83',
  '8ebfc19f-c51d-5370-8453-a6b7ba83ad61',
  '5d909e60-3414-55aa-b718-ad11d20978d8',
  '1e37916f-40f2-557b-9d0b-b8939a40366b',
  '4589b8e4-c94e-5fcf-8369-56d1addd6a8c',
  'd0d1f253-48e2-505b-9b8a-eb73f2a016e6',
  '07e0e0bc-4e35-50bf-9ddd-5f77ae66a5d5',
  'cc7795cd-d85b-5a14-a3ce-306a31387761',
  '20192a35-637d-5fd6-a94a-f1e9b6d89655',
  'a49c1802-f3c3-5acb-b86b-09bfdf0c9b67',
  '9736317d-3ea9-59a4-906f-4d6ad288c309',
  'ab27e5f3-26bb-5b0e-97ed-0ae6ea261a5b',
  '2d7dd8bd-19c7-544c-8cd0-a6e4e2693f74',
  'b0b082aa-20f1-5951-adf7-7c298ed44067',
  'dcb85850-24a5-5847-aa1f-fcc4011467a5',
  'b714d0b7-ec4b-567c-8e1f-078b78483c4d',
  'b92a52f7-0d25-5612-ba20-f24c1d63d248',
  'd3786493-cb46-5fe2-8df2-fb36ec506e4e',
  '4eb3a4b7-8831-54b0-92ab-a792bad4d25e',
  '50450ae3-80a9-5eac-9a91-a277b75b5e3d',
  '21e15130-5684-5430-b295-c3573542236b',
  '5818c8e8-0d95-56e1-8f49-815b3b8ab05f',
  'd139eda5-e7c6-5d79-8cd5-4a28ac2ffd12',
  '0c472595-0177-54c6-93ad-4d3dedd17f08',
  'b73eca60-8489-5eb6-9f6a-491cbd1361f1',
  '20ebb26a-f8ca-5e0c-a0db-a9058a27ba9b',
  '36d04a8a-5c1b-5757-a0af-c2ad63655eef',
  '62b2633c-e651-5fae-916e-853aed7a542c',
  '6b443654-5480-5218-8416-334879c077a2',
  '441d0b79-8931-58fc-a562-91e6d3df98d1',
  '0254ef56-659d-50af-b897-d84bf66422df',
  'd561cb3b-5ef9-58aa-8e58-67b7bff5177d',
  '92b524d7-6be0-5d38-bbe0-6c213039b200',
  'd7f358c8-7699-52ef-865f-2aab49b488ca',
  '1e412033-7da2-5eee-85b9-0074cb77d827',
  'da544d94-b898-5f24-8800-abacf9b5e676',
  'd7a46e48-f23b-53d6-82a9-5388cf3e3f4e',
  '7879970c-7f0a-5589-b97f-5214fd907012',
  'aaee6881-b2fc-54a2-9aac-27c2e5f6d8c3',
  '935cc4a7-4a1d-5ae3-b9b2-25cae1a08de5',
  '1d04ca5b-b4ff-5cbd-9ead-0eb810d48911',
  '0472200b-c011-5d22-bb28-696c5e443ee6',
  'ad4bf2a1-091a-55f1-a6a7-606fda97caab',
  '87edcc55-1d48-5fc6-8a6c-5118bff83672',
  '16d5d6f9-5d09-54c3-8ef6-9d9b004b7474',
  '27dc3a31-d8c0-56c1-b33f-7db4f4107dc9',
  'a322b288-3d52-543b-a896-f5f8d35d611b',
  '2c0bdd4a-cfd3-5892-9302-34d0958d559c',
  'fa0ccf53-1b1e-5a3f-bfdd-28d10f2fb70d',
  'c74267c2-3e3a-57c6-81c3-10af46454e66',
  '14f062f8-fd73-521a-8ee2-732f3d825a5b',
  'a1ee87b8-d53f-5386-8fee-df9aba648be2',
  '0c5bf6f9-5971-575b-921a-e257d04ba59e',
  '010f869f-550c-55a5-bc9e-16270f27cc57',
  'cc07c472-f8bb-5d3e-aec7-584455ba9ce1',
  'd4fb3ba5-20e2-55e2-b9f1-f223d4b18f01',
  'ac17da77-1d13-531e-8203-37fe21eaae16',
  '76c4617c-269d-5905-8a1c-6534e21fa8fd'
);

update public.emendas_parlamentares e
set parlamentar_nome = v.nome, valor_empenhado = v.empenhado, valor_pago = v.pago, objeto = v.objeto, atualizado_em = v.quando
from (values
  ('880f121b-dd58-4780-9893-0701ca84a609'::uuid, 'Henrique Cesar', 50000::numeric, 50000::numeric, 'INVESTIMENTO NA ÁREA DA SAÚDE', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('2e74d0e8-d36b-4052-a084-17e4a5737051'::uuid, 'Leda Borges', 50000::numeric, 50000::numeric, 'CUSTEIO NA ÁREA DA SAÚDE', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('1d337b10-1b57-4959-b3e9-f4b4c22c5bff'::uuid, 'Wilde Cambão', 65000::numeric, 65000::numeric, 'CUSTEIO NA ÁREA DA SAÚDE', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('318127d3-9a0f-404f-8fcd-276ff77ee8f3'::uuid, 'Leda Borges', 70000::numeric, 70000::numeric, 'Construção de um pátio coberto na Escola Municipal de Educação Básica Coronel João de Araújo', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('986cc31c-45ce-4a6c-af67-f649acdce36d'::uuid, 'Amauri Ribeiro', 50000::numeric, 0::numeric, 'CUSTEIO PARA AS DEMANDAS DA SAÚDE', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('eaafb662-6566-431e-a614-ce0befa903d9'::uuid, 'Amauri Ribeiro', 100000::numeric, 0::numeric, 'CUSTEIO PARA DAS DEMANDAS DA SAÚDE -IMPLANTAÇÃO DA CLÍNICA DA MULHER', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('b59e271c-9bb8-45a9-b137-0b3f1a9aefca'::uuid, 'Amauri Ribeiro', 100000::numeric, 0::numeric, 'SAÚDE - Custeio', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('3e0cbb80-f579-4949-be1c-8d36f7ef3785'::uuid, 'Lineu Olimpio', 70000::numeric, 70000::numeric, 'SAÚDE - CUSTEIO', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('0709a52a-644f-473c-858a-71e05c89ecff'::uuid, 'Amauri Ribeiro', 0::numeric, 0::numeric, 'SERINT - CUSTEIO', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('7dd5ae51-87a5-4924-9daf-e84accda3af8'::uuid, 'Amauri Ribeiro', 500000::numeric, 500000::numeric, 'CUSTEIO PARA AS DEMANDAS DA SAÚDE', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('c70f27d1-bbe4-4133-84bf-18a41f835baa'::uuid, 'Anderson Teodoro da Cunha', 6000000::numeric, 6000000::numeric, 'EDUCAÇÃO - AQUISIÇÃO UNIFORMES ESCOLARES PARA ESTUDANTES DA REDE MUNICIPAL.', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('640942d5-5a2a-4e2f-bff9-b5b3102a0df5'::uuid, 'Lincoln Graziani Pereira da Rocha', 0::numeric, 0::numeric, 'SERINT - Aquisição de um veículo para o conselho tutelar de piracanjuba', '2026-11-06 17:15:48.853+00'::timestamptz),
  ('86fca6c5-88ef-4439-a75c-47a7c919e7ca'::uuid, 'Maria Euzebia de Lima', 500000::numeric, 500000::numeric, 'EDUCAÇÃO - Investimento: destinada para aquisição de equipamentos e/ou mobiliário para atender a Escola Municipal de Tempo Integral Dona Maria Barbosa Amorim', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('99e9c77d-3232-40ee-a847-e1539de0c189'::uuid, 'Veter Martins Morais', 1500000::numeric, 1500000::numeric, 'CUSTEIO SAÚDE MUNICIPAL', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('13c1bfe5-64e4-4eed-8c49-2de04b251980'::uuid, 'Amauri Ribeiro', 600000::numeric, 600000::numeric, 'SERINT - Investimento', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('9524b10d-6cf3-44dd-8bbf-ace7ac6a1c83'::uuid, 'Amauri Ribeiro', 1000000::numeric, 1000000::numeric, 'EDUCAÇÃO - Custeio', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('ec2c40a7-a85f-49da-84dc-ef8eaba9e615'::uuid, 'Amauri Ribeiro', 1000000::numeric, 1000000::numeric, 'EDUCAÇÃO - Investimento', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('8793d6e8-bd79-4c45-a750-c3d13bf40f86'::uuid, 'Amauri Ribeiro', 1000000::numeric, 0::numeric, 'EDUCAÇÃO - Investimento', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('ac07aa97-bb2d-4ebd-8e3c-645ab3d8857b'::uuid, 'Amauri Ribeiro', 1500000::numeric, 1500000::numeric, 'EDUCAÇÃO - Custeio', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('0d336489-9fa0-42ed-a4f3-831d65604756'::uuid, 'Amauri Ribeiro', 2000000::numeric, 2000000::numeric, 'Investimento na Área da Educação', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('6d286720-4db8-4c13-ac51-9e89bfaf5199'::uuid, 'Amauri Ribeiro', 2500000::numeric, 2500000::numeric, 'EDUCAÇÃO - Investimento', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('f632795a-0312-4d4f-bb01-40f84767c786'::uuid, 'Amauri Ribeiro', 3000000::numeric, 3000000::numeric, 'SERINT - Investimento', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('dc1238e0-de93-4c0b-b847-a427031fe2fe'::uuid, 'Amilton Batista de Faria Filho', 500000::numeric, 0::numeric, 'SAÚDE - Recurso destinado para investimento na APAE do município de Piracanjuba.', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('e4377ac5-5d6f-44fe-89f2-7dd1b791db22'::uuid, 'Anderson Teodoro da Cunha', 1200000::numeric, 1200000::numeric, 'CUSTEIO PARA ÁREA DA EDUCAÇÃO (PARA ATENDER A ESCOLA MUNICIPAL REINO ENCANTADO)', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('cfcc95c3-7535-46bc-83ba-269f444e1990'::uuid, 'Anderson Teodoro da Cunha', 3000000::numeric, 3000000::numeric, 'Custeio na Área da Saúde', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('f0233de0-b654-4c3f-a8f2-28b856c66b30'::uuid, 'Anderson Teodoro da Cunha', 3000000::numeric, 3000000::numeric, 'CUSTEIO NA ÁREA DA SAÚDE', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('087ec626-0855-432a-a988-ed8dc5b538d3'::uuid, 'Anderson Teodoro da Cunha', 3900000::numeric, 3900000::numeric, 'EDUCAÇÃO - Custeio', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('47dcdd65-5145-4aa3-98f0-f681af3a0d97'::uuid, 'Andre Luiz Gomes Gontijo', 1250000::numeric, 1250000::numeric, 'SAÚDE - Custeio para ações oftalmológicas', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('4dbbf592-d7f4-4c4c-ad73-dafb9425b25d'::uuid, 'Bruno Regiany Peixoto Pimenta', 1000000::numeric, 1000000::numeric, 'CUSTEIO PARA A SECRETARIA MUNICIPAL DE SAÚDE', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('b20cde3d-b09d-4b61-9356-1de990bf2e9f'::uuid, 'Cristiano Galindo de Carvalho', 1000000::numeric, 1000000::numeric, 'EDUCAÇÃO - Custeio', '2026-11-06 17:15:48.854+00'::timestamptz),
  ('498dc11f-2be7-421a-84dd-e03870f186a7'::uuid, 'Maria Euzebia de Lima', 500000::numeric, 500000::numeric, 'EDUCAÇÃO - Investimento: Aquisição de equipamentos e/ou mobiliário para atender a Creche Municipal Sininho no município de Piracanjuba.', '2026-11-06 17:15:48.854+00'::timestamptz)
) as v(id, nome, empenhado, pago, objeto, quando)
where e.id = v.id;

insert into public.emendas_parlamentares
  (id, parlamentar_nome, parlamentar_esfera, valor_empenhado, valor_pago, objeto, ano, fonte_url, atualizado_em) values
  ('8899865e-86a4-4186-b2c5-433d17f688f3', 'Bruno Peixoto', 'estadual', 300000, 300000, 'Emenda Estadual - Recapeamento asfáltico em vias do Setor Vila Nova', 2023, 'https://al.go.leg.br/transparencia', '2026-03-01 05:05:28.415432+00'),
  ('fbbe552e-4455-4a27-ab18-3cf6a9e63c28', 'Coronel Adailton', 'estadual', 200000, 200000, 'Emenda Estadual - Equipamentos para Corpo de Bombeiros Voluntários', 2023, 'https://al.go.leg.br/transparencia', '2026-03-01 05:05:28.415432+00'),
  ('0de0b7c9-e025-4a6c-af70-3b6f4c6440fd', 'Bruno Peixoto', 'estadual', 500000, 500000, 'Emenda Estadual - Pavimentação asfáltica de vias urbanas no Setor Central', 2024, 'https://al.go.leg.br/transparencia', '2026-03-01 05:05:28.415432+00'),
  ('e9ec0fae-a2be-47e0-bb73-87fac5c221d3', 'Coronel Adailton', 'estadual', 350000, 350000, 'Emenda Estadual - Aquisição de ambulância tipo SAMU para o município', 2024, 'https://al.go.leg.br/transparencia', '2026-03-01 05:05:28.415432+00'),
  ('834627eb-5171-4946-9a78-60a5c1d4fa12', 'Lissauer Vieira', 'estadual', 400000, 200000, 'Emenda Estadual - Construção de quadra poliesportiva coberta na zona rural', 2024, 'https://al.go.leg.br/transparencia', '2026-03-01 05:05:28.415432+00'),
  ('f5199d6d-8620-43fc-98a6-82572ea44176', 'Bruno Peixoto', 'estadual', 450000, 450000, 'Emenda Estadual - Iluminação pública LED em bairros periféricos', 2025, 'https://al.go.leg.br/transparencia', '2026-03-01 05:05:28.415432+00'),
  ('a71218ef-67dd-4e36-ac81-86162f16b1e1', 'Henrique Cesar', 'estadual', 250000, 250000, 'Emenda Estadual - Aquisição de equipamentos para mecanização agrícola', 2025, 'https://al.go.leg.br/transparencia', '2026-03-01 05:05:28.415432+00'),
  ('c0a53c4e-889f-464c-a59d-bfbeeabfcf28', 'Lissauer Vieira', 'estadual', 300000, 0, 'Emenda Estadual - Reforma e ampliação do Centro Comunitário do Setor Pouso Alto', 2025, 'https://al.go.leg.br/transparencia', '2026-03-01 05:05:28.415432+00'),
  ('b72b479f-1da7-4c71-8c0d-583fc7ea3a3e', 'Delegado Waldir (União-GO)', 'federal', 150000, 150000, 'Emenda Individual - Defesa Civil - Prevenção de desastres e aquisição de equipamentos', 2022, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('cd972db1-e4a6-47a1-a960-a3fdaed85f58', 'Flávia Morais (PDT-GO)', 'federal', 100000, 50000, 'Emenda Individual - Cultura - Apoio a projetos culturais do município', 2022, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('92efe493-3444-40d2-92e5-1924aa34061b', 'Professor Alcides (PL-GO)', 'federal', 500000, 500000, 'Emenda Individual - Infraestrutura para Educação - Construção de creche', 2022, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('c002858c-c82f-4628-b4b3-b7927173ff92', 'Rubens Otoni (PT-GO)', 'federal', 200000, 200000, 'Emenda Individual - Atenção Básica em Saúde - Incremento PAB', 2022, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('10dc6081-e836-4016-a156-ff61b843358f', 'Adriana Accorsi (PT-GO)', 'federal', 100000, 100000, 'Emenda Individual - Proteção Social Especial - Equipamentos para CREAS', 2023, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('b2ea0bcb-b71f-4e85-844f-4d164affac56', 'Elias Vaz (PSB-GO)', 'federal', 200000, 200000, 'Emenda Individual - Infraestrutura hídrica para comunidades rurais', 2023, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('dcaf4ed9-3beb-4f84-9380-f83890cd22c5', 'Flávia Morais (PDT-GO)', 'federal', 150000, 150000, 'Emenda Individual - Atenção Básica em Saúde - Custeio de UBS', 2023, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('990b68f6-5d03-48a5-8d23-bb8f6a045523', 'José Nelto (PODE-GO)', 'federal', 200000, 0, 'Emenda Individual - Esporte e Lazer - Reforma de campo de futebol municipal', 2023, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('71c3e0c2-dfde-4df6-84ca-d39d3a01f75d', 'Professor Alcides (PL-GO)', 'federal', 300000, 300000, 'Emenda Individual - Apoio à Educação Básica - Aquisição de transporte escolar', 2023, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('78233f17-3078-49fa-b625-bbda1ec39f2d', 'Rubens Otoni (PT-GO)', 'federal', 250000, 250000, 'Emenda Individual - Incremento temporário do MAC (Média e Alta Complexidade) em Saúde', 2023, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('e5f28368-b3d0-4c83-b59a-065b743feeb6', 'Adriana Accorsi (PT-GO)', 'federal', 150000, 150000, 'Emenda Individual - Atenção Especializada em Saúde - Aquisição de equipamentos hospitalares', 2024, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('ff02cabe-bb20-4dfb-a58a-6e389b1ebd4b', 'Delegado Waldir (União-GO)', 'federal', 200000, 0, 'Emenda Individual - Segurança Pública - Aquisição de viaturas e equipamentos para Guarda Municipal', 2024, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('00bd81be-8662-4c0c-b070-d03b03393af9', 'Dr. Zacharias Calil (União-GO)', 'federal', 300000, 200000, 'Emenda Individual - Saúde - Custeio de serviços de média e alta complexidade', 2024, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('48c8376e-4a00-44fe-82e6-52dff25e1dd8', 'Elias Vaz (PSB-GO)', 'federal', 200000, 100000, 'Emenda Individual - Apoio à Agricultura Familiar e aquisição de equipamentos agrícolas', 2024, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('c326ee97-2475-4d63-8d4b-c78b54c3e082', 'Flávia Morais (PDT-GO)', 'federal', 150000, 150000, 'Emenda Individual - Assistência Social - Fortalecimento do SUAS e CRAS', 2024, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('a27d8898-b5e2-4053-8d17-07da0354fd1e', 'Professor Alcides (PL-GO)', 'federal', 250000, 250000, 'Emenda Individual - Apoio à infraestrutura para Educação Básica - Reforma de escola municipal', 2024, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('f96897b1-9d4a-4d18-b25f-c3a9a3fae8ef', 'Rubens Otoni (PT-GO)', 'federal', 200000, 200000, 'Emenda Individual - Estruturação da Rede de Serviços de Atenção Básica de Saúde', 2024, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('ba3831c6-d552-4488-8121-ab5027fc857b', 'Rubens Otoni (PT-GO)', 'federal', 300000, 300000, 'Emenda Individual - Incremento temporário do Piso da Atenção Básica em Saúde (PAB) - Atenção Primária', 2024, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('e87042d0-f818-4ce1-b7bb-45911b30ede0', 'Adriana Accorsi (PT-GO)', 'federal', 200000, 200000, 'Emenda Individual - Assistência Farmacêutica Básica e medicamentos essenciais', 2025, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('8ff16925-2366-498d-b5d1-719770903212', 'Dr. Zacharias Calil (União-GO)', 'federal', 350000, 350000, 'Emenda Individual - Saúde - Aquisição de equipamentos para diagnóstico por imagem', 2025, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('4517aa21-6c2b-4461-bcd7-58199cd5397b', 'Elias Vaz (PSB-GO)', 'federal', 500000, 0, 'Emenda Individual - Saneamento Básico - Ampliação de rede de esgoto sanitário', 2025, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('3ce43c42-9b66-4b5e-8767-aa0f3937d549', 'Glaustin Fokus (PODE-GO)', 'federal', 150000, 150000, 'Emenda Individual - Segurança Alimentar - Apoio ao Programa de Aquisição de Alimentos', 2025, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('065b94ad-1468-4764-92c6-c44465ca8b47', 'Professor Alcides (PL-GO)', 'federal', 400000, 200000, 'Emenda Individual - Educação Básica - Ampliação de escola municipal no Setor Sul', 2025, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('3e41d5dd-b60d-4de5-bc81-b91cdd6cac0d', 'Rubens Otoni (PT-GO)', 'federal', 350000, 350000, 'Emenda Individual - Atenção Primária à Saúde - Custeio de Equipes de Saúde da Família', 2025, 'https://portaldatransparencia.gov.br/emendas', '2026-03-01 05:05:28.415432+00'),
  ('56678185-0f7c-474e-a08a-4407602b7464', 'Governo Federal / MIDR / MAPA', 'federal', 769990, 769990, 'Aquisição de motoniveladora nova para manutenção de assentamentos agrícolas - Convênio 979025', 2025, 'https://portaldatransparencia.gov.br/localidades/5217104-piracanjuba', '2026-02-28 07:51:57.530997+00'),
  ('2f5bb863-9ca8-452f-b7da-8e47e22cea0d', 'George Morais Ferreira', 'estadual', 0, 0, 'Custeio na Área da Saúde', 2026, 'https://dadosabertos.go.gov.br/dataset/emendas-parlamentares', '2026-11-06 17:15:48.854+00');

do $$
begin
  if pg_temp.resumo_emendas() <> '145:5efd510f7a860f16725824e3b637b872' then
    raise exception 'emendas_parlamentares não voltou ao estado de 2026-12-20';
  end if;
end $$;

drop function pg_temp.resumo_emendas();
commit;
