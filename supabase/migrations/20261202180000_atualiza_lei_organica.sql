-- Lei Orgânica de Piracanjuba, Emendas 017/2020 a 022/2026.
-- Base de conferência: backup de 2026-12-02. A trava impede edições entre a guarda e a escrita.
begin;
lock table public.lei_organica_artigos in share row exclusive mode;

do $guarda$
declare
  divergente uuid;
begin
  select esperado.id::uuid into divergente
  from (values
    ('32c43fde-776d-4f97-b82c-70566b76ec5d', 11, 10, '951617968cc3271dfb6d6ec971022e67'),
    ('69ac4405-e0bd-4c84-8aab-55df13f9b9cf', 18, 19, '8767fdea7710bcebf9d4c169f7bacae1'),
    ('8cf515ab-f9f6-4876-b490-bd0ea5f06200', 19, 20, '9d6820f7d510dd73b146665ac4977628'),
    ('375a65b8-b04f-45ee-99ef-3c01433e1755', 20, 21, 'd7e795382bfc2eb0743e265f73fa3b82'),
    ('823acb8b-e9da-4600-9a3e-ba3379cd243b', 21, 22, '544a6a639b0d05d2879302baaaefa24e'),
    ('f73fa6d7-7321-4b80-9d92-0fa62d415268', 23, 24, '9744cb61e14286d8daa9ab4cb5f067bb'),
    ('c8e679de-72b4-448c-91c5-ddd89c5b17c1', 27, 28, '4112ba60d04683d1c34aa1f28665fb70'),
    ('24635ffe-a20e-45fe-8415-49eb581af9a1', 35, 54, 'ab4b5f1b8623c20a23bb1b2a39c40560'),
    ('7c11b73d-f771-4281-a13b-ddb514c95cf2', 39, 58, 'c6769add24ed230f4ca8fea14b7f3294'),
    ('333362a2-0db5-4605-94a9-273f09347e05', 40, 59, '5b4a644f5e2384997f578f16f8908d42'),
    ('df63592c-3627-4556-88e3-6a104225c0a8', 45, 64, 'e20d65dfa838f907e487e170f69ca6e0'),
    ('30812110-eeab-4721-a596-638b4af954b8', 48, 67, '1be9ebbc2940b152d7387c93694ccfc1'),
    ('75213474-e15b-43c2-929e-d719ec2ef108', 50, 69, '1f8b43bfab7db020703fa6ef25cad062'),
    ('98492896-abe3-46dd-8cfe-6a6f3f27701b', 63, 102, '1f17f9c6b49e94ef13a108f080501d86'),
    ('b7eb9727-02eb-4cec-a658-2ce5b591a5c7', 82, 122, 'dffb529d615aac7b0a69e837c8467193'),
    ('0f2c22df-6b94-4f16-99da-c9ab932b9a66', 83, 123, '68c4e22e929b090eae7a0341065e90dd'),
    ('b94171c1-9daa-4af5-8812-911340dcf3a9', 93, 133, '99dd9fdaa9e8ca724c603a3d4ed25ac0'),
    ('e4e18bdb-0f00-4f51-b4c4-e8930e015cf4', 98, 138, '7e438acfc6ec93b548060ff6f404d699'),
    ('c5c56a92-aec2-4e18-a25b-07bb4449db24', 100, 150, '01eb4819b2cbe02723f38ac5420b4471'),
    ('fe9ccd2c-b9f3-4398-a30c-d046092c5dbc', 104, 154, '098b70e11469db4365ceca0c01314afb'),
    ('8ed5efdd-70d8-4f95-9a3f-37e409d6724f', 109, 160, '5b45d0d1c440464a1beef7b1a56759c1'),
    ('f85a2520-bbbe-4bcd-bd20-c11874166bab', 111, 164, '6d3e5b805798b1ca7fc0dab48a59f03f'),
    ('2240dd51-ebef-478e-95bf-6a6c8b269559', 115, 168, 'ee5754e5a13125281f70b7191d31e862'),
    ('aebaf57c-8015-4dd1-b628-f3f90f2b0d56', 120, 173, '169c784e60878221b365ef658896de7c'),
    ('4508b087-5e3e-4eb5-b689-3e9de1f637dc', 121, 177, 'da492fb496cbeb5e867b02c178b534a2'),
    ('68829a22-5eac-445e-bee5-962bb1569be6', 126, 182, '1b9dd1cd0039859550810da1a7245105'),
    ('b4c22219-984a-4277-8a84-c0b5d9c15412', 127, 183, '0348ce7826928ee2d9acee4021e860d3'),
    ('4721376b-b374-4c5b-95c7-3be81d9af382', 132, 189, '656444a1e9eab600aa42240a7b206d93'),
    ('175afc74-70c9-4938-8c5a-8dfc011e9279', 133, 190, 'b4f6165fe8852261adef2601d2351d63'),
    ('b0d7619a-acee-4779-adda-178f66d1abbb', 136, 193, '72a3c61ff53abb93c65305bcd43fa272'),
    ('bf5ce3ce-8117-4baa-8c17-dd3042bb6bec', 138, 195, '59ce1a250666b01f267261996ce2495e'),
    ('dc8e084a-1129-4c61-88a7-804e3f7eb1f0', 139, 196, '280b53c4b7c34d380b88ca62ee9b37ea'),
    ('56687028-f833-48cb-a13a-96c55500a418', 148, 205, '1fddbf13c76ee38269f8e1d4108fc326'),
    ('49ed3da4-5986-4963-97f2-c4a9e29bcbe6', 149, 207, '3cc8766c44b472439122c5776edeaf28'),
    ('71b47609-aa89-4c83-bc91-72dd4bc06e94', 150, 212, '5d5fbb8ad743340611b5e7abf849d4a7'),
    ('fe594180-9d2e-42ea-bc60-098b9d36b061', 152, 214, 'a0e8cdd7f979af4990c93f7acfedffd2'),
    ('6db793e9-e6dd-4560-b44c-8e298d800cd0', 153, 200, '1eac9dcf3205b00135cb3d890c38d051'),
    ('cbe548fb-2676-4d55-9d08-d553ae6997c3', 154, 201, '274c50ddd8fea3ece928b892d100692c'),
    ('10a62eaf-e5d4-4ba8-a45c-9f6ac0baad8b', 155, 202, '0025be5c0e10da0ad133a176a5c47fcd'),
    ('19b6d2b6-dd26-485e-b581-ec07178c2c1d', 156, 203, 'e854b555ee3bc78ecfc634d96e2bbc06'),
    ('79722edb-bb26-4501-aa7e-9b814b1f1a7e', 157, 204, 'f979dd7596c00aca41ab92d916c32ec7'),
    ('8ef94cf3-8b0b-4229-9acb-735362a02737', 158, 205, '16fc71181ee0fdae473335be6a972229'),
    ('ad876ef4-e5d9-4545-9a35-85ab580089e5', 159, 206, 'd74e379499fcf42f293f916524561034'),
    ('28c766e1-d115-456e-8851-32e49d21922c', 160, 207, '012b67ebe0dba9e062856dcf1484a845'),
    ('6a786878-2d6f-4023-a4ab-d24acb2428ad', 161, 208, '1bc0f1d605d4b8c2fc84b06f1b589a6e'),
    ('314c4361-4759-4975-8657-e15c7f7eba5e', 162, 209, '332652dd0bf55355e7aa8cbbfb70410c'),
    ('278bc1ee-e958-4d9d-add3-9055f8c836ea', 163, 210, 'f88013d33338ee2222f01dae7650d4a5'),
    ('e4552c0e-88a3-4dc8-af70-67a35c93432f', 164, 211, 'e748df3ad81c4579f44c4712a8272077'),
    ('3849869b-7f44-4937-8040-41ac10cc008b', 165, 212, '4225ed9ceef95feb7993ac8657edb0d7'),
    ('249cf35a-cc8d-4f0e-a6ee-655992189f33', 166, 217, '27ed1a4aae15eee74dad216b2d290187'),
    ('9a2d71bc-fce2-43fa-ab0d-602d89c2472f', 167, 219, '6e15727a5639abcb5b970d89d486a7c0'),
    ('9ac3747d-063b-455e-8e8b-bf5d9f12a90e', 168, 220, '1cc002942126b04489a1c3c61ae81a3a'),
    ('0694f1dd-4870-4151-a9b5-0d68970eff76', 169, 221, '0a56478bdcb792f7cce1c82b2afee45b'),
    ('ff7eeca8-b65d-40f8-bc1e-4ec0223ed3f3', 170, 222, 'c00025b8a4d0fef542fe88a64fb19606'),
    ('a3fe1954-620d-45d0-8f60-913e0e137026', 171, 223, '5c5cd3ae506bdf3f3ae7fe676e7202ac'),
    ('f3d8fe63-c5c0-4d52-9b6d-5e9b4b79b5d6', 172, 225, '873375181f98509835b3f261e5fd4fc3'),
    ('5c2b0fab-6992-4f56-909f-65624f6a15c4', 173, 226, '7c5ff3ac47a8d1e0e71ed5a841763931'),
    ('efab72cd-7f2d-4d94-8b23-c2dfa49610fa', 174, 227, 'e337eb3900ec295419b084289b1d9d2a'),
    ('df993dff-8d50-4ae4-974f-d99bc9d3c68f', 175, 228, '1c9bc38f9ea26cd3c30fb7d2bb21c3a1'),
    ('763de939-4ef5-41ed-8957-d4cee649ba00', 176, 230, '4504e1303e331fdcbc0f3a623ca8c394'),
    ('8f5fa911-ee12-4bcb-a056-24e02310abd1', 177, 231, '66d347698115b59546572fb8cf672f1a'),
    ('c0816a81-d180-47df-abc2-4b3406a40fa4', 178, 232, 'f8178e74717a6cd9e18d2382963a43c4'),
    ('5d0ee40d-0820-4e17-a3df-8bb443868b7a', 179, 233, '7634b7cde17d7713dd9726174fcb801f'),
    ('9f9ba5e7-03c3-4e46-a205-b6b2905c1332', 180, 234, 'a30374d0755a9248ef5080f07486cfb8'),
    ('19b42aa6-daae-40b9-8daa-54730e2aa25a', 181, 236, '3ca603f39cd8d322cfef1f0f003d24a0'),
    ('9d53920d-bf25-4ec4-bef8-41a4ed6d0a3f', 182, 237, 'd81aec1a410b308830ccbe70050a0af3'),
    ('f7b2121a-aadf-4f0f-8518-800d20f854dd', 183, 238, '89f5a5362fc3b18558bc818cc77e4816'),
    ('462042cc-81bb-495d-8b22-ae8319a047b1', 184, 239, '9d3a9cbbb4d5545a478e15a13adebfe9'),
    ('f427eed4-9008-464c-8472-89122ebbe170', 185, 240, 'f611dc91aad37fec7b459700c44c8924'),
    ('fedf2c5b-2767-4bdd-9575-a7719e5937de', 186, 241, '9fd50b27c23effe3797eaad9ba7faecd'),
    ('97f22c71-6e3e-4e04-a1e5-7c050477efd1', 187, 242, '6cd20c3519c3339a115c1bded9b3e59f'),
    ('e5fc374a-e29d-43e9-87e8-6bae385e6556', 188, 243, '36f07fceadc83a0db894bc3b2e0af401'),
    ('ea0a31f1-be7a-468f-b74a-00a475b3856c', 189, 244, '49e720e4e8092d4f61c562e687e64f61'),
    ('6337d6a6-38cf-49e6-92b2-f3b15602ec52', 190, 245, '744d91ac73d003783152febaeaf072d6'),
    ('5c62d117-a7a0-453c-9d35-f24ab0d2680b', 191, 246, '6add2b13d4a14423e1bd86bce4732b45'),
    ('b622102f-c894-4750-b509-6ff2cd580fe7', 192, 248, 'd820cda1be684ea43be04ebbfb93fa57'),
    ('77a0d2d9-c85f-4fd5-9429-633a953d61a2', 193, 249, '2ded5a35fa7c3f7159386de5900ecad5'),
    ('936d200b-b9f0-46ff-9e7e-d629a516af1a', 194, 250, '965cfd41812035fa3fc0753c02962361'),
    ('3a92bf2d-21d6-46f2-a1d3-39fc29790e94', 195, 251, '946ee4c8278a1ec769ecc0ad2d2c4220'),
    ('3b2f1d2a-3374-4a03-adf0-ec2eeb209a0a', 196, 252, 'db6c687e37fedfb011702abab8602b32'),
    ('06f8f3ca-6b15-4ad1-85d6-c41adc6351a0', 197, 254, '2d432f82a6af413f8cad3c18ebf837b0'),
    ('c68a4f54-7386-49d5-a456-e28183dd73a7', 198, 255, '8fbf36e7fcadd4f83d9ae9ce19cea643'),
    ('a77e67ef-e53a-4bfa-986c-6a58456ec5e0', 199, 256, '71656f502959253f840beb4914d56592'),
    ('0dfdda4a-8d84-488a-b849-0644274d90a6', 200, 257, '3e2e377ecf781c6710fabb0c984d1d54'),
    ('ff66c414-5f52-47c4-a855-8ef1e3044fdb', 201, 250, '095238bffa089f3c35342f49b4473766'),
    ('266e79cd-d99c-4ce5-b262-baa0bb60b5e4', 20101, 251, 'ce4eb87cff45a63726ba562c47d78bbe'),
    ('f1fcd015-b5bf-4d39-b3be-a7a9f566a24f', 20102, 252, 'e3d0d58b64be6e8fa56c9d00c8d8a598'),
    ('d4a4080c-db64-4939-8050-027202419f1c', 202, 253, 'dc3bd4d8c64c4d5b737bcc0f1433986b'),
    ('68017fc4-41b4-4ab1-9aa6-50c948e55b38', 203, 254, '2fb8a5a6065346c925754407c8277e19'),
    ('83483eca-f430-4ed7-b78f-b3f1730250ac', 204, 255, '28d5e62840c90d29145ff96963cda8bb'),
    ('466cb0e0-d14f-4256-820b-769fa5701eda', 205, 256, '8149389f3d9e60431670d022b4798564'),
    ('665b884c-503b-44c3-9f8d-86014387fe33', 206, 257, '1eb3a92d64564ffab2190e90e6f1a9c9'),
    ('03686f5e-b3f9-4aab-bb64-6d22b996901e', 20601, 258, '17ff8bd1494053c1e2428e7e22084a25'),
    ('ce2f840c-ea9d-4d42-8c92-f2cdba21efec', 20602, 259, 'c01117465a8963a4180b061bcf16f867'),
    ('cce9debe-31bc-4280-9941-47fd5c00258e', 207, 260, 'f2bc627677d2f7a0da6f12c854df3faa'),
    ('e4794cdf-99a3-4f37-adbb-34c148a94aca', 208, 261, '6ed9da53aad033582e43d4dec54e5959'),
    ('07b265d4-d4f1-48cf-a5f6-0b5340596135', 209, 262, '7ffb7202b91217a282625b1bc53eab7c'),
    ('38f021da-6942-4511-a931-8e1f93d6f1c2', 210, 263, 'b35f2b844990d60582db5d1425fadc63'),
    ('68e20228-0261-4b8b-9689-fd1bff80ce13', 211, 264, 'bbaa7d97a0af2e0df2649fca705af184'),
    ('2747a628-4f2d-4d48-886b-dc40dd7274ad', 212, 265, '152670f1f365bd91b7c2567896e2e19d'),
    ('fa22c9e1-1d60-4055-be62-1c541b483ca0', 213, 266, '77bd22584e5656fa02c73dc23b9239b5'),
    ('7ac7d841-d32f-4347-b103-f0a5f3de20d8', 214, 267, 'e464d642406444b2fc1a9928605d715c'),
    ('a0cb4255-70cc-4950-928b-ae3c4c0fe8bd', 215, 268, 'd03a91c292c664d86bf1c5247d28f61d'),
    ('ae13178b-4e9d-434c-9b42-c5e9796c02db', 216, 269, 'f6a37ebb6fedba5cf8894eeb16cb8e7d'),
    ('42cc4dca-c693-4664-a05e-89e2cbfc2ff3', 217, 270, '54d40003d77415a1fb112ecc045e3c4a'),
    ('0a064612-6d87-4f1a-ac7f-45d093500f3e', 218, 271, '45208fd0c246df3b885b6231a8d604af'),
    ('6840d829-291f-41aa-b74f-8b29cf1c3b4e', 21801, 272, '4c99be2adf60ba0cb809a6cbfcfdb2c3'),
    ('df8f77a6-4580-4c97-a9bc-9ffa0993defd', 219, 273, '9ec55fae966d2a6a28f40075a9bc7308'),
    ('399b1e76-4cec-4361-a595-a73c2b7179c6', 220, 274, '2696d298514cb876bdfc9e385f44fe33'),
    ('21deec2a-480e-481f-b09f-eb0e588085c5', 221, 275, 'e29e652d36f98e40734a2ca7e2f6466a'),
    ('e65cab9d-4b7c-4832-b9c8-8507c1b56f48', 222, 276, '3fc5bf16e60b535a6e67bc2485a92b0f'),
    ('0bc7dc52-7384-4a20-8637-3cebf661e6d1', 223, 277, 'c381b976444420b61462173188280c84'),
    ('d60dfffd-9e47-490d-a512-4302fdf8bba5', 224, 278, '6563380c1ff0d5e543ca961cad16b92c'),
    ('69f1d418-d8f4-421f-8973-c2c7376972d5', 225, 279, '5bf00adca6652116b6486602fb3a67df'),
    ('ad2f086c-68e3-464e-9750-3433582a21f3', 226, 280, 'fdcf8be52ffb7cc118b8df4f2f556162'),
    ('c842b32c-3122-499e-8b45-58a2fc86d6ca', 227, 281, 'c37f671310bf3e5e30cf5c542caf6d8e'),
    ('d6eca2e9-1308-4828-b88c-fe7d7db3ceb9', 228, 282, 'fac0a5715277846b214957e7ad91b398'),
    ('e08f4a2e-23b4-4a30-b3ea-d4fa8bd05f54', 229, 283, 'f65ffbc27a2bef499ff88af5cf30b460'),
    ('ea395dfe-9621-43c3-84cf-153feb98bac7', 230, 284, 'aedd3f1422dc9c09b1fb65114fcbc094'),
    ('2600970f-110e-4045-8b18-100321e605cc', 231, 285, '9207e2974d7deb59ed2971e6b37337b0'),
    ('d0e3dc2c-8c20-4123-85ee-2b6458b765c9', 232, 286, 'b5e3171df53af7ff40f2bc9d3863628a'),
    ('d539be6b-e2a1-4306-9cdb-29bea6c5b7bc', 233, 287, 'd078203f0fe9706555de14b58685bfea'),
    ('5111a341-f4f7-497c-9481-eea733123de7', 9001, 288, 'e28f7c8625a4ddaf911197fae49bb613'),
    ('a9c21b9e-1a38-437d-8ac6-3cfce5e5a6d4', 9002, 289, '4f065f5b52a2e04c3f37e5574748f8d3'),
    ('2a12929e-a752-4470-9d43-06cb08fb7035', 9003, 290, '4eb91a3366653a7d5f0a79c4824570bc'),
    ('e44acab1-03cc-4db4-b28a-3b17b2149b03', 9004, 291, '71657e274ce7f15efc70671adfea2599'),
    ('d1095633-5623-4afc-a6c1-91c7b151eca7', 9005, 292, '6ffbae9012104724d3749ac07ff10aff'),
    ('59b36bd4-2e18-4e43-9d52-c02d3c2162b3', 9006, 293, '3d98fe58b46b3863096454f81912981f'),
    ('9b18ea81-6c94-4f40-8839-93016e8e5af4', 9007, 294, '00f01246ba314ac286939a2902dbe555'),
    ('444079c0-b2bf-4763-9d36-3ee58472dd8f', 9008, 295, 'b3cd7a97ad249818f5ee762ae5a9d390'),
    ('71ecd3a4-f64b-430c-b1a0-6bfcaff9b0a4', 9009, 296, '21c99117a973a09cd806df0002d5c50c'),
    ('bdb132b5-ecaf-4304-abc6-f5688f1a6b1b', 9010, 297, 'e51ce30ee8c80e2ef0a96a69c5bc9b51'),
    ('d6282463-64bc-4ee0-9600-e922974e2a00', 9011, 298, '0e7e7ee8a73257884f7a6a1d43ea80d3'),
    ('38ea801a-4260-41dc-b223-fdee0869e4b8', 9012, 299, 'b468ad1ed3ec3e0e8de979949239b308'),
    ('768849c1-1fb3-474e-985d-cb11acc6cfc4', 9013, 300, '4d7cc5b4a052085aba94ed3b60cc9f04'),
    ('e3d5eff8-89c0-4e52-b6b3-4c2e64126728', 9014, 301, '4f0e25b99ea5af8df792efda03173452'),
    ('4f78d812-108c-4255-a881-3933cae3df2e', 9015, 302, '9e8e187c4f8a20a63af68d0507904837'),
    ('560f9a93-0a3a-43d4-acb8-7a1b5c26e19a', 9016, 303, 'f2ceead7667a32369ae2a9326e379289')
  ) as esperado(id, numero, ordem, hash_texto)
  left join public.lei_organica_artigos a on a.id = esperado.id::uuid
  where a.id is null
     or a.artigo_numero is distinct from esperado.numero
     or a.ordem <> esperado.ordem
     or md5(a.artigo_texto) <> esperado.hash_texto
  limit 1;

  if found then
    raise exception 'Lei Orgânica: artigo % ausente ou divergente antes da atualização.', divergente;
  end if;

  if exists (
    select 1 from public.lei_organica_artigos
    where artigo_numero in (1701, 1702, 7901, 10701, 10901, 10902, 13101, 14801, 14901, 14902, 14903, 14904, 16501, 16502, 16503, 16504, 16601, 17101, 17501, 18001, 19101, 19601)
  ) then
    raise exception 'Lei Orgânica: um artigo a inserir já está cadastrado.';
  end if;
end;
$guarda$;

-- Aproveita as lacunas e corrige as duas faixas que tinham artigos intercalados.
-- A numeração final mantém o máximo de ordens existentes e minimiza o deslocamento.
-- Um texto nulo na lista indica que apenas a posição do artigo mudou.
update public.lei_organica_artigos as a
set artigo_texto = coalesce(dados.texto, a.artigo_texto),
    ordem = dados.ordem,
    updated_at = now()
from (values
    ('32c43fde-776d-4f97-b82c-70566b76ec5d', 10, U&'Art. 11. Cabe privativamente ao Município as seguintes atribuições:
A expressão: “dentre outras” foi suprimida” pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
I \2013 legislar sobre assuntos de interesse local;
II \2013 suplementar a legislação federal e a estadual no que couber;
III \2013 elaborar o plano plurianual, o orçamento anual e as diretrizes orçamentárias, bem como proceder à abertura de créditos suplementares, especiais e extraordinários;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: III \2013 elaborar o orçamento anual e plurianual de investimentos;
IV \2013 instituir e arrecadar os tributos de sua competência, bem como aplicar suas rendas, sem prejuízo da obrigatoriedade de prestar contas e publicar balancetes nos prazos fixados em lei;
V \2013 criar, organizar, suprimir e fundir distritos, observada a legislação estadual e esta Lei Orgânica;
VI \2013 organizar e prestar, diretamente ou sob regime de concessão ou permissão, os serviços públicos de interesse local, incluído o de transporte coletivo, que terá caráter essencial, e conceder licença à exploração de táxis, bem como fixar pontos de estacionamento destes, e de aplicativos de transporte privado urbano;
A expressão “e de aplicativos de transporte privado urbano”foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
VII \2013 manter, com a cooperação técnica e financeira da União e do Estado, programas de educação pré-escolar e de ensino fundamental;
VIII \2013 prestar, com a cooperação técnica e financeira da União e do Estado, serviços de atendimento à saúde da população, dando ênfase à saúde bucal;
IX \2013 promover, no que couber, adequado ordenamento territorial, mediante planejamento e controle do uso, do parcelamento e da ocupação do solo e do desenvolvimento urbano;
a) - REVOGADA.
Dispositivo revogado pela Emenda à Lei Orgânica nº 17, de 26 de outubro de 2020, e pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020: a) - para aprovação de loteamento urbano deverá ser exigida prévia instalação de rede de iluminação pública.
X \2013 promover a proteção do patrimônio histórico, cultural, artístico, turístico e paisagístico local, observada a legislação e a ação fiscalizadora federal e estadual;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: X \2013 promover a proteção do patrimônio histórico-cultural local, observada a legislação e a ação fiscalizadora federal e estadual;
XI \2013 dispor sobre administração, utilização e alienação dos bens públicos;
XII \2013 atuar prioritariamente no ensino fundamental e pré-escolar;
XIII \2013 recensear os educandos no ensino, fazer-lhes a chamada e zelar, junto aos pais ou responsáveis, pela frequência à escola;
XIV \2013 aplicar, anualmente, nunca menos de 25% (vinte e cinco por cento) da receita resultante de impostos, compreendida a proveniente de transferências, na manutenção e desenvolvimento do ensino, atendidos os princípios estabelecidos nas Constituições Federal e Estadual;
XV - executar obras de:
a)- abertura, pavimentação e conservação de vias;
b) - drenagem pluvial;
c) - construção e conservação de pontes, estradas, parques, jardins e hortos florestais;
d) - construção e conservação de estradas vicinais;
e) - edificação e conservação de prédios públicos municipais.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XV \2013 abrir, arborizar, conservar, melhorar e pavimentar as vias públicas;
XVI \2013 denominar, emplacar e numerar os logradouros e as edificações neles existentes;
XVII \2013 sinalizar as vias urbanas municipais, bem como regulamentar e fiscalizar sua utilização, lançando e arrecadando as multas de infração;
A expressão: “lançando e arrecadando as multas de infração” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XVIII \2013 estabelecer normas de edificação, de arruamento e de zoneamento urbano e rural, bem como as limitações urbanísticas convenientes à ordenação de seu território, observada as leis federal, estadual e municipal;
As expressões: “estadual e municipal” foram acrescentadas pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XIX \2013 autorizar e fiscalizar as edificações, bem como as obras de conservação, modificação ou demolição que nelas devam ser efetuadas;
XX \2013 responder pela limpeza das vias e dos logradouros e pela remoção do lixo domiciliar, hospitalar, comercial e promover o seu adequado tratamento, bem como a remoção dos rejeitos, que impliquem em riscos à saúde e à segurança da coletividade, e de outros resíduos de qualquer natureza;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XX \2013 responder pela limpeza dos logradouros, pela remoção do lixo domiciliar e hospitalar como também promover seu adequado tratamento;
XXI \2013 conceder licença ou autorização para abertura e funcionamento de estabelecimentos comerciais, industriais e similares, bem como fixar condições e horários para seu funcionamento, respeitada a legislação do trabalho;
XXII \2013 conceder alvará de licença municipal para o exercício de atividade profissional liberal, comercial e industrial, bem como autorizar o exercício de comércio eventual ou ambulante;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XXII \2013 conceder alvará para o exercício de atividade profissional liberal;
XXIII \2013 exercer inspeção sobre os estabelecimentos comerciais, industriais e similares, para neles impedir ou suspender os atos ou fatos que importem em prejuízo à saúde, higiene, moralidade, segurança, tranquilidade e ao meio ambiente, podendo inclusive, impedir ou suspender o funcionamento do estabelecimento que não atender ao disposto neste inciso;
XXIV \2013 regulamentar, fiscalizar e autorizar a fixação de cartazes, anúncios e a utilização de quaisquer outros meios de publicidade ou propaganda visual, nos logradouros públicos municipais;
As expressões: “regulamentar, fiscalizar” foram acrescentadas pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XXV \2013 demarcar e sinalizar as zonas de silêncio, de trânsito e tráfego em condições especiais;
As expressões: “de trânsito e tráfego em condições especiais” foram acrescentadas pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XXVI \2013 disciplinar os serviços de carga e descarga e a tonelagem máxima permitida aos veículos que devem executá-los;
XXVII \2013 adquirir bens para a constituição do patrimônio municipal, inclusive, através de desapropriação por necessidade ou utilidade pública, ou por interesse social, bem como administrá-los e aliená-los mediante licitação;
XXVIII - criar, extinguir e prover cargos, empregos e funções públicas, fixar-lhes a remuneração, respeitadas as regras do art. 37, da Constituição da República, e 92 da Constituição Estadual e instituir o regime jurídico do pessoal;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XXVIII \2013 criar e extinguir cargos públicos e fixar-lhes os vencimentos;
XXIX \2013 dispor sobre o serviço funerário e cemitérios, administrando aqueles que forem públicos e fiscalizando os pertencentes a associações religiosas ou de particulares;
XXX \2013 conceder licença para realização de jogos, espetáculos e divertimentos públicos, observadas as prescrições legais;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XXX \2013 instituir o regime jurídico de pessoal;
XXXI \2013 prestar assistência nas emergências médico-hospitalares de pronto socorro, por seus próprios serviços ou mediante convênio com instituição especializada;
A expressão “desde que não haja este tipo de serviço na cidade ou que o mesmo seja insuficiente” foi suprimida pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XXXII - instituir e realizar atividades de defesa civil, inclusive, a de combate a incêndios e prevenção de acidentes naturais em coordenação com a União e o Estado;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XXXIII \2013 estimular a criação, organização e desenvolvimento de cooperativas, associações comunitárias, concedendo-lhes apoio técnico, incentivo financeiro e tributário, inclusive doando área para atividades desportivas, recreativas, assistenciais e educacionais;
XXXIV \2013 aplicar penalidade, por infração a suas leis e regulamentos;
XXXV \2013 elaborar o Plano Diretor de Desenvolvimento Integrado;
XXXVI \2013 colocar as contas do Município, durante sessenta dias, anualmente, à disposição de qualquer contribuinte, para exame e apreciação, o qual poderá questionar-lhes a legitimidade nos termos da lei;
XXXVII - regulamentar o tráfego e o trânsito nas vias públicas municipais, atendidas as necessidades de disciplina do mesmo e a locomoção de pedestres, especialmente de pessoas portadoras de necessidades especiais;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XXXVII \2013 regulamentar o tráfego e o trânsito nas vias públicas municipais, atendidas as necessidades de locomoção das pessoas portadoras de deficiência física;
XXXVIII \2013 dispor sobre a concessão, permissão e autorização de uso dos bens públicos municipais, na forma da lei;
A expressão “na forma da lei” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XXXIX \2013 coibir práticas que ameacem os mananciais, a flora e a fauna, provoquem a extinção de espécies ou submetem os animais à crueldade;
XL \2013 disciplinar a localização de substância potencialmente perigosa, nas áreas urbanas e nas proximidades de culturas agrícolas e mananciais;
XLI \2013 dispor sobre o registro, vacinação e captura de animais para erradicação da raiva e outras moléstias que possam ser portadoras ou transmissoras;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XLI \2013 exercer o poder de polícia administrativa nas matérias acima enumeradas, inclusive quanto a funcionalidade e estética urbana, dispondo sobre as penalidades por infração às referidas normas;
XLII - dispor sobre depósito e destino de animais e mercadorias apreendidas em decorrência de transgressão das leis;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XLIII - dispor sobre a apreensão de animais, tais como equinos e bovinos, soltos pelas ruas e praças, com o objetivo de eliminar os riscos de acidentes com veículos e/ou pedestres;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XLIV- assegurar a expedição de certidões requeridas às repartições administrativas municipais, para defesa de direitos e esclarecimentos de situações, estabelecendo os prazos de atendimento, e que seja de forma gratuita às pessoas comprovadamente carentes;
XLV \2013 a promoção de políticas que visem à profissionalização das mulheres e lhes assegure acesso ao mercado de trabalho;
XLVI \2013 o Município deverá promover, nas unidades de ensino da rede municipal, a educação para o trânsito;
A expressão: “escolas” foi substituída por “unidades de ensino” pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XLVII \2013 tornar obrigatório o sistema de plantão para atendimento noturno, assim como aos domingos e feriados, para as farmácias instaladas no Município;
XLVIII \2013 implantar programas especiais, inclusive com a elaboração de material didático, objetivando o combate às alusões discriminatórias à mulher, ao negro, ao índio, instituindo prêmios a publicações de obras que possibilitem o atendimento desses objetivos;
§ 1º. As normas de loteamento e arruamento, a que se refere o inciso IX, deste artigo, deverão exigir reserva de áreas destinadas à:
a) áreas verdes e demais logradouros públicos;
b) vias de tráfego e de passagem de canalizações públicas, de esgoto e de águas pluviais nos fundos dos vales;
c) passagem de canalização públicas de esgoto e de águas pluviais, com largura mínima de dois metros, nos fundos de lotes, cujo desnível seja superior a um metro da frente ao fundo;
d) área de 5% (cinco por cento) do loteamento destinada a construção de moradias populares.
§ 2º. A lei complementar, de criação da Guarda Municipal, estabelecerá a organização e competência dessa força auxiliar na proteção dos bens, serviços e instalações municipais.'),
    ('69ac4405-e0bd-4c84-8aab-55df13f9b9cf', 19, U&'Art. 18. Cabe à Câmara Municipal, com a sanção do Prefeito, dispor sobre as matérias de competência ao Município e especialmente:
I \2013 legislar sobre os assuntos de interesse local, inclusive suplementando a legislação federal e estadual;
II \2013 legislar sobre tributos municipais, seu lançamento, arrecadação e normatização da receita não tributárias, bem como autorizar isenções e anistias fiscais e a remissão de dívidas;
A expressão “seu lançamento, arrecadação e normatização da receita não tributárias” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
III \2013 votar o orçamento anual, o plurianual de investimento e a lei de diretrizes orçamentárias, bem como autorizar a abertura de créditos suplementares e especiais;
IV \2013 deliberar sobre obtenção e concessão de empréstimos e operações de crédito, bem como a forma e os meios de pagamento;
V \2013 autorizar subvenções ou auxílios a serem concedidos pelo Município e qualquer outra forma de transferência, sendo obrigatória a prestação de contas nos termos da Constituição Federal;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: V \2013 autorizar a concessão de auxílios e subvenções;
VI \2013 autorizar a concessão de serviços públicos;
VII \2013 autorizar a exploração dos serviços municipais de transporte coletivo de passageiros, assim como de táxis e de aplicativo de transporte urbano, e definir critérios para fixação das respectivas tarifas a serem cobradas;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
VIII \2013 autorizar a concessão do direito real de uso de bens municipais;
IX \2013 autorizar a concessão administrativa de uso de bens municipais;
X \2013 autorizar a alienação de bens da administração direta, indireta e fundacional, vedada esta, em qualquer hipótese, nos últimos três meses do mandato do Prefeito;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: X \2013 autorizar a alienação de bens imóveis;
XI \2013 autorização para aquisição de bens imóveis, salvo quando houver dotação orçamentária para esse fim destinado, ou nos casos de doação sem encargos;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XI \2013 autorizar a aquisição de bens imóveis, salvo quando se tratar de doação sem encargos;
XII \2013 dispor sobre a criação, organização, fusão e supressão de distritos, mediante prévia consulta plebiscitária;
A expressão “fusão” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XIII \2013 regime jurídico único dos servidores públicos municipais, criação, transformação e extinção de cargos, empregos e funções públicas, estabilidade, aposentadoria, fixação e alteração de remuneração e subsídios, inclusive os dos serviços da Câmara Municipal;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XIII \2013 criar, alterar e extinguir cargos públicos e fixar os respectivos vencimentos, inclusive os dos serviços da Câmara;
XIV \2013 aprovar Plano Diretor de Desenvolvimento Urbano e as modificações que nele possam ou devam ser introduzidas;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XIV \2013 aprovar o Plano Diretor;
XV \2013 autorizar convênios com entidades públicas ou particulares e consórcios com outros Municípios;
XVI - normas gerais de ordenação urbanística e regulamentos sobre ocupação e uso de espaço urbano, parcelamento do solo e edificações;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XVI \2013 delimitar os perímetros urbanos;
XVII \2013 autorizar a alteração da denominação de próprios, vias e logradouros públicos;
XVIII \2013 criar órgãos permanentes necessários à execução dos serviços públicos locais, inclusive autarquias, fundações e constituição de empresas públicas e sociedade de economia mista.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XIX \2013 exercer, com auxílio do Tribunal de Contas dos Municípios, a fiscalização financeira, orçamentária, operacional e patrimonial do Município.
XX \2013 instituição de feriados municipais nos termos da legislação federal.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('8cf515ab-f9f6-4876-b490-bd0ea5f06200', 20, U&'Art. 19. À Câmara Municipal compete, privativamente, as seguintes atribuições:
I \2013 eleger sua Mesa e suas Comissões, bem como destituí-las na forma regimental;
A expressão “e suas Comissões” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
II \2013 elaborar o Regimento Interno;
III \2013 dispor sobre sua organização, funcionamento e polícia, respeitadas as Constituições Federal e Estadual e esta Lei Orgânica, criação, extinção e provimento dos cargos e funções de sua estrutura organizacional, respeitadas as regras concernentes a remuneração ou subsídio e limites de dispêndios com pessoal, expressas no art. 37, incisos X e XI, e art. 169, da Constituição Federal;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: III \2013 organizar seus serviços administrativos;
IV \2013 receber o compromisso dos Vereadores, do Prefeito e do Vice-Prefeito e dar-lhes posse;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: IV \2013 dar posse ao Prefeito e ao Vice-Prefeito, conhecer de sua renúncia e afastá-los definitivamente do exercício do cargo;
V - conceder licenças:
a) - ao Prefeito e ao Vice-Prefeito, para se afastarem temporariamente dos respectivos cargos;
b) - aos Vereadores, nos casos permitidos;
c) - ao Prefeito, para se ausentar do Município por tempo superior a quinze dias ou para o exterior em qualquer prazo;
d) - quando Prefeita, ser-lhe-á concedida licença-gestante por cento e vinte dias.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: V \2013 conceder licença ao Prefeito, ao Vice-Prefeito e aos Vereadores para afastamento do cargo;
VI - exercer, com o auxílio do Tribunal de Contas dos Municípios, o controle externo das contas anuais do Município, observados os termos das Constituições Federal e Estadual;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: VI \2013 autorizar o Prefeito, por necessidade de serviço, ausentar-se do Município por mais de quinze dias;
VII - julgar o balanço geral do Município, deliberando sobre o parecer prévio do Tribunal de Contas dos Municípios, observado o que estabelece a Constituição Federal.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
VIII - fixar, através de lei de sua iniciativa, até trinta dias antes da eleição municipal, os subsídios do Prefeito, do Vice-Prefeito, dos Secretários Municipais, do seu Presidente e de seus membros, para vigorar na legislatura subsequente, observado o que dispõem as Constituições Federal e Estadual e esta Lei Orgânica.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: VIII \2013 Fixar os subsídios e a verba de representação do Prefeito, do Vice-Prefeito e dos Vereadores;
IX \2013 criar comissão parlamentar de inquérito sobre fato determinado e prazo certo, mediante requerimento de um terço de seus membros, aprovado por maioria simples;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: IX \2013 criar comissões especiais de inquérito, sobre fato determinado que se inclua na competência municipal, sempre que o requerer pelo menos um terço de seus membros;
X - solicitar do Prefeito ou de Secretários Municipais ou autoridades equivalentes informações sobre assuntos administrativos, fatos sujeitos a sua fiscalização ou relacionados com matéria legislativa em tramitação, devendo essas informações serem apresentadas dentro do prazo máximo de quinze dias úteis, prorrogável por igual período, desde que solicitado e devidamente justificado;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: X \2013 solicitar informações ao Prefeito sobre assuntos referentes à administração;
XI - convocar Secretários Municipais ou Autoridades equivalentes, bem como dirigentes de entidades da administração descentralizada para prestarem informações, pessoalmente, no prazo máximo de quinze dias úteis, contados do recebimento da convocação, sobre assunto previamente determinado, importando, quanto aos dois primeiros, em crime de responsabilidade a ausência não justificada.
a) - a autoridade convocada enviará, até três dias úteis antes do seu comparecimento, exposição sobre as informações pretendidas;
b) - o Secretário Municipal ou Autoridade equivalente poderá comparecer à Câmara Municipal ou perante suas Comissões, por sua iniciativa ou mediante entendimento com a presidência respectiva, para expor assunto relevante de suas atribuições.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XI \2013 convocar os Secretários Municipais para prestarem informações sobre matéria de sua competência;
XII \2013 representar ao Procurador Geral da Justiça, mediante aprovação da maioria simples de seus membros, contra o Prefeito, o Vice-Prefeito e Secretários Municipais, pela prática de crime contra a Administração Pública, que tiver conhecimento;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XII \2013 autorizar referendo e plebiscito;
XIII \2013 requerer a intervenção estadual no Município, nos casos previstos no art. 61, da Constituição Estadual.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XIV \2013 processar e julgar o Prefeito e os Vereadores, nos casos indicados na Constituição Federal, nesta Lei Orgânica e na legislação federal aplicável;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.Redação original: XIV \2013 julgar o Prefeito, o Vice-Prefeito e os Vereadores, nos casos previstos em lei;
XV \2013 fiscalizar e controlar os atos do Poder Executivo, incluindo os da administração indireta, sendo garantido, inclusive, livre acesso e trânsito aos Vereadores, durante o horário de expediente, em todos os órgãos e ou repartições do Município, podendo diligenciar-se pessoalmente junto aos responsáveis, no momento da diligência para fiscalizar, coletar ou copiar, no local ou em outro que vier ser autorizado pela autoridade administrativa competente, informações ou documentos de interesse público;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XV \2013 decidir sobre a perda do mandato de Vereador, pelo voto da maioria absoluta, hipóteses previstas nos incisos I, II e IV, do art. 27, mediante provocação da Mesa Diretora ou de partido político representado na Sessão.
XVI - receber os projetos de lei encaminhados por iniciativa popular e dar-lhes tramitação regimental;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XVII - proceder a tomada de contas do Prefeito, através de comissão especial, quando não apresentadas à Câmara, dentro de sessenta dias após a abertura da sessão legislativa;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XVIII - requisitar o repasse mensal da Câmara, bem como solicitar abertura de créditos suplementares em casos que a circunstância determine a necessidade;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XIX - fixar o número de sessões ordinárias mensais, nunca em número inferior a cinco sessões;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XX \2013 sustar os atos normativos do Poder Executivo que exorbitarem o poder regulamentar ou dos limites de delegação legislativa;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XXI \2013 suspender, no todo ou em parte, a execução de leis, atos normativos municipais declarados inconstitucionais por decisão definitiva do Tribunal de Justiça;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XXII\2013 aprovar convênio, acordo ou qualquer outro instrumento celebrado pelo Município com a União, o Estado, outra pessoa jurídica de direito público interno ou entidades assistenciais e culturais;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XXIII \2013 deliberar sobre o adiamento e a suspensão de suas reuniões e estabelecer e mudar temporariamente o local destas.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§1º. A Câmara Municipal deliberará, mediante resolução, sobre assuntos de sua economia interna e nos demais casos de sua competência privativa, por meio de decreto legislativo.
§ 2º. REVOGADO.
Dispositivo revogado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020: §2º. É fixado em quinze dias, prorrogável por igual período, desde que solicitado e devidamente justificado, o prazo para que os responsáveis pelos órgãos da administração direta e indireta prestem as informações e encaminhem os documentos requisitados pelo Poder Legislativo, na forma do disposto na presente lei.
§3º. O não atendimento do prazo estipulado no inciso X, deste artigo, faculta ao Presidente da Câmara solicitar, na conformidade da Legislação Federal, a intervenção do Poder Judiciário para fazer cumprir a legislação.'),
    ('375a65b8-b04f-45ee-99ef-3c01433e1755', 21, 'Art. 20. Compete, exclusivamente, à Câmara Municipal conceder título de cidadão honorário, ou conferir homenagem a pessoas que comprovadamente tenham prestado relevantes serviços ao Município, ou nele se destacado pela atuação exemplar na vida pública e particular, mediante decreto legislativo, aprovado pelo voto de, no mínimo, dois terços de seus membros.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 20. Cabe, ainda, à Câmara, conceder título de cidadão honorário a pessoas que reconhecidamente tenham prestado serviços ao Município, mediante decreto legislativo, aprovado pelo voto de no mínimo, dois terços de seus membros.'),
    ('823acb8b-e9da-4600-9a3e-ba3379cd243b', 22, 'Art. 21. A Câmara Municipal reunir-se-á em sessões preparatórias, a partir das 19:00h., do dia 1º de janeiro, no primeiro ano da legislatura, para a posse de seus membros e eleição da Mesa.
§1º - A posse ocorrerá em sessão solene, que se iniciará independentemente de número, sob a Presidência do Vereador mais bem votado dentre os presentes, em havendo empate neste critério, sob a Presidência do mais idoso dentre esses.
Redação dada pela Emenda à Lei Orgânica nº 19, de 23 de maio de 2022.
§ 2º. O Vereador que não tomar posse na sessão prevista, no parágrafo anterior, deverá fazê-lo dentro do prazo de quinze dias do início do funcionamento normal da Câmara, sob pena de perda do mandato, salvo motivo justo, aceito pela maioria absoluta dos membros da Casa.
§ 3º. No ato da posse e ao término do mandato, os Vereadores deverão fazer declaração de seus bens, as quais ficarão arquivadas na Câmara, constando das respectivas atas o seu resumo.
§ 4º. Imediatamente à posse, os Vereadores se reunirão sob a Presidência daquele escolhido, conforme regramento anterior, e havendo maioria absoluta dos membros da Câmara, elegerão os componentes da Mesa, que serão automaticamente empossados.
§ 5º. Na eleição da Mesa, será considerado eleito o candidato, a qualquer dos cargos, que obtiver a maioria dos sufrágios. Os candidatos a um mesmo cargo, que obtiverem igual número de votos, concorrerão a um segundo escrutínio e se persistir o empate, será empossado o mais idoso.
§6º - Observado as determinações deste artigo, inexistindo número legal, o Vereador mais bem votado, dentre os presentes, ou mais idoso, numa segunda opção, permanecerá na Presidência e convocará sessões diárias até que seja eleita a Mesa.
Redação dada pela Emenda à Lei Orgânica nº 19, de 23 de maio de 2022.
§ 7º. O mandato da Mesa Diretora terá a duração de dois anos, facultada a recondução para o mesmo cargo, ainda, que na mesma legislatura.
§8º - A eleição para renovação da Mesa Diretora será realizada em uma das sessões ordinárias a serem realizadas no mês de dezembro do segundo ano da legislatura, e a Mesa eleita será automaticamente empossada no dia 1º de janeiro do ano subsequente ao da eleição.
Redação dada pela Emenda à Lei Orgânica nº 19, de 23 de maio de 2022.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 21. No primeiro ano de cada legislatura, no dia 1º de janeiro, às dezenove horas, em sessão solene de instalação, independentemente do número, sob a presidência do Vereador mais votado dentre os presentes, os Vereadores prestarão compromisso e tomarão posse.
§1º - O Vereador que não tomar posse, na sessão prevista neste artigo, deverá fazê-lo no prazo de quinze dias, salvo motivo justo aceito pela Câmara.
§2º - No ato da posse, os Vereadores desincompatibilizar-se-ão. Na mesma ocasião, e ao término do mandato, deverão fazer declaração de seus bens, a qual será transcrita em livro próprio, constando de ata o seu resumo.'),
    ('f73fa6d7-7321-4b80-9d92-0fa62d415268', 24, 'Art. 23. A Câmara fixará, através de lei de sua iniciativa, até trinta dias antes da eleição municipal, os subsídios do Prefeito, do Vice-Prefeito, dos Secretários Municipais, do seu Presidente e de seus membros, para vigorar na legislatura subsequente, observado o que dispõem as Constituições Federal e Estadual e esta Lei Orgânica.
§ 1º. A remuneração do Prefeito Municipal não poderá ultrapassar, anualmente, vinte por cento da média da receita do Município nos dois últimos anos, excluídas desta as resultantes de operações de crédito a qualquer título e as auferidas pela administração indireta, inclusive pelas fundações e pelas autarquias.
§ 2º. Em nenhuma hipótese a remuneração do Prefeito poderá ser fixada em valor inferior a dez por cento da dos Deputados Estaduais, caso em que poderá ultrapassar o limite do parágrafo anterior.
§ 3º. O valor do subsídio dos Vereadores será fixado na forma desta lei e com observância aos limites estabelecidos na Constituição Federal.
§4º - Fica assegurado aos Agentes Políticos do Município de Piracanjuba, o direito à percepção do décimo terceiro salário no mesmo valor do subsídio do mês de dezembro de cada ano, bem como o pagamento do abono de férias correspondente a 1/3 (um terço) do subsídio.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 21, de 24 de outubro de 2025.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 23. O mandato de Vereador será remunerado, na forma fixada pela Câmara Municipal, em cada legislatura, para a subsequente, estabelecido como limite máximo o valor percebido como remuneração, em espécie, pelo Prefeito, na forma do art. 29, inciso V, da Constituição Federal.
§ 1º - Fica assegurado aos Agentes Políticos do Município de Piracanjuba, o direito à percepção do décimo terceiro salário no mesmo valor do subsídio do mês de dezembro de cada ano. (Declarado Inconstitucional pela Adin Nº200904233299.)
§ 2º. O Vereador que se ausentar, injustificadamente, a 2/5 (dois quinto) das sessões ordinárias mensais, terá sua remuneração reduzida a 50% (cinquenta por cento).'),
    ('c8e679de-72b4-448c-91c5-ddd89c5b17c1', 28, U&'Art. 27. Perderá o mandato o Vereador:
I \2013 que infringir qualquer das proibições estabelecidas no artigo anterior;
II \2013 cujo procedimento for declarado incompatível com o decoro parlamentar;
III \2013 que deixar de comparecer, em cada sessão legislativa, à terça parte das sessões ordinárias da Casa, salvo licença ou missão por esta autorizada;
IV \2013 que perder ou tiver suspensos os direitos políticos;
V \2013 quando o decretar a Justiça Eleitoral, nos casos previstos na Constituição Feral;
VI \2013 que sofrer condenação criminal por sentença transitada em julgado;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020 .Redação original: VI \2013 que sofrer condenação criminal em sentença definitiva e irrecorrível;
VII \2013 que utilizar-se do mandato para a prática de atos de corrupção ou de improbidade administrativa.
§1º. É incompatível com o decoro parlamentar, além dos casos definidos no Regimento Interno, o abuso das prerrogativas asseguradas a membro da Câmara Municipal ou a percepção de vantagens indevidas.
§ 2º. Nos casos dos incisos I, II e VI, a perda do mandato será declarada pela Câmara por voto secreto e maioria absoluta, mediante provocação da Mesa ou de partido político representado na Câmara, assegurada ampla defesa.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: §2º. O Vereador investido no cargo de Secretário Municipal não perderá o mandato, considerando-se automaticamente licenciado.
§ 3º. Nos casos previstos nos incisos III, IV e V, a perda será declarada pela Mesa da Câmara, de ofício ou mediante provocação de qualquer de seus membros ou de partido político representado na Casa.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 4º. A renúncia de Vereador, submetido a processo que vise ou possa levar à perda do mandato, nos termos deste artigo, terá seus efeitos suspensos até as deliberações finais de que tratam os §§ 2º e 3º, deste artigo.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 5º. Extingue-se o mandato e assim será declarado pelo Presidente da Câmara, quando ocorrer falecimento ou renúncia, por escrito, do Vereador e nos casos de infração ao disposto no artigo 26.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('24635ffe-a20e-45fe-8415-49eb581af9a1', 54, 'Art. 35. A Câmara Municipal reunir-se-á, anualmente, na sede do Município, de 1º de fevereiro a 30 de junho e de 1º de agosto a 15 de dezembro.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 35. Independentemente da convocação, a sessão legislativa anual desenvolve-se de 1º de fevereiro a 30 de junho e de 1º de agosto a 31 de dezembro.
§1º. As reuniões marcadas para essas datas serão transferidas para o primeiro dia útil subsequente, quando recaírem em sábados, domingos e feriados.
§2º. A sessão legislativa não será interrompida sem a aprovação do projeto de lei de diretrizes orçamentárias.
§ 3º. A Câmara Municipal reunir-se-á em sessões ordinárias, extraordinárias, especiais, secretas ou solenes, conforme dispuser o seu Regimento Interno.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: § 3º. A Câmara se reunirá em sessões ordinárias, extraordinárias ou solenes, conforme dispuser o seu Regimento Interno, e as remunerará de acordo com o estabelecido na legislação específica.
§ 4º. A convocação extraordinária da Câmara Municipal far-se-á:
I - pelo Prefeito, quando este a entender necessária;
II - pelo Presidente da Câmara, para o compromisso e a posse do Prefeito e do Vice-Prefeito;
III - pelo Presidente da Câmara ou a requerimento da maioria dos membros da Casa, em caso de urgência ou interesse público relevante;
IV - pela Comissão Representativa da Câmara.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: §4º. As sessões extraordinárias serão convocadas pelo Presidente da Câmara, em sessão ou fora dela, na forma regimental.
§ 5º. REVOGADO.
Dispositivo revogado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020: §5º. As sessões ordinárias serão em número de 05 ( cinco) sessões mensais, realizadas semanalmente, nas segundas-feiras, sendo que no mês em que tiver apenas quatro segundas-feiras, será realizada uma sessão na última quinta-feira do mês, com início às 19:00 horas. (Modificado conforme Emenda Nº 011/06.)
§ 6º. REVOGADO.
Dispositivo revogado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020: §6º. As sessões ordinárias marcadas para as segundas ou quintas-feiras, que recaírem em feriados, serão transferidas para o primeiro dia útil subsequente.'),
    ('7c11b73d-f771-4281-a13b-ddb514c95cf2', 58, U&'Art. 39. A Câmara terá comissões permanentes e temporárias, constituídas na forma e com as atribuições previstas no respectivo Regimento Interno ou no ato de que resultar a sua criação.
§1°. Em cada comissão será assegurada, tanto quanto possível, a representação proporcional dos partidos ou dos blocos parlamentares que participam da Câmara.
§2º. Às comissões, em razão da matéria de sua competência, cabem:
I \2013 realizar audiências públicas com entidades da sociedade civil;
II - convocar Secretários Municipais ou ocupantes de cargos da mesma natureza, para prestarem informações sobre assuntos inerentes às suas atribuições;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: II - convocar Secretários Municipais para prestarem informações sobre assuntos inerentes às suas atribuições;
III - exercer, no âmbito de sua competência, a fiscalização dos atos do Poder Executivo e da administração indireta.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: III - acompanhar, junto ao Governo, os atos de regulamentação, velando por sua completa adequação;
IV \2013 receber petições, reclamações, representações ou queixas de qualquer pessoa contra atos ou omissões das autoridades ou entidades públicas;
V - emitir parecer sobre projeto de lei, cujas matérias sejam de sua competência.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: V - acompanhar junto à Prefeitura a elaboração da proposta orçamentária, bem como a sua posterior execução;
VI - solicitar depoimento de qualquer autoridade ou cidadão;
VII \2013 discutir e votar projeto de lei que dispensar, na forma do Regimento Interno, a competência do Plenário, salvo se houver recurso de um terço dos membros da Câmara.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: VII - apreciar programas de obras, planos nacionais, regionais e setoriais de desenvolvimento e sobre eles emitir parecer.
§ 3º. As Comissões Temporárias, criadas por deliberação do Plenário, serão destinadas ao estudo de assuntos específicos, investigação de possíveis irregularidades, na administração pública, e a representação da Câmara em congressos, solenidades ou outros atos públicos.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('333362a2-0db5-4605-94a9-273f09347e05', 59, U&'Art. 40. As Comissões Parlamentares de Inquérito, que terão poderes de investigação próprios das autoridades judiciais, além de outros previstos no Regimento Interno, serão criadas pela Câmara, mediante requerimento de um terço de seus membros, para apuração de fato determinado, e por prazo certo, sendo suas conclusões, se for o caso, encaminhadas ao Ministério Público, para que este promova a responsabilidade civil ou criminal dos infratores.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 40. As Comissões Especiais de Inquérito terão poderes de investigação próprios das autoridades judiciais, além de outros previstos no Regimento da Casa, e serão criadas pela Câmara, com aprovação da maioria absoluta dos Vereadores, e mediante requerimento de um terço dos seus membros, para apuração de fato determinado e por prazo certo, sendo suas conclusões, se for o caso, encaminhadas ao Ministério Público para que promova a responsabilidade civil ou criminal dos infratores.
§1°. As Comissões Parlamentares de Inquérito, no interesse da investigação poderão:
A expressão “Especiais” foi substituída por “Parlamentares” pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
I - proceder a vistoria e levantamentos nas repartições públicas municipais e entidades descentralizadas, onde terão livre ingresso e permanência e requisitar de seus responsáveis a exibição de documentos e a prestação dos esclarecimentos necessários;
A expressão “e requisitar de seus responsáveis a exibição de documentos e a prestação dos esclarecimentos necessários” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
II - transportar-se aos lugares onde se fizer mister a sua presença, ali realizando os atos que lhes competirem.
§2º. No exercício de suas atribuições poderão, ainda, as Comissões Parlamentares de Inquérito, por intermédio de seu Presidente:
A expressão “Especiais” foi substituída por “Parlamentares" pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
I \2013 determinar as diligências que reputarem necessárias;
II - requerer a convocação de Secretário Municipal ou autoridades equivalentes;
A expressão “autoridades equivalentes” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
III \2013 tomar o depoimento de quaisquer autoridades, intimar testemunhas e inquiri-las, sob compromisso;
IV - proceder às verificações contábeis em livros, papéis e documentos dos órgãos da administração direta e indireta.
§ 3º. Nos termos do art. 3º, da Lei Federal nº 1.579, de 18 de março de 1952, as testemunhas serão intimadas na forma da legislação penal e, em caso de não comparecimento sem motivo justificado, a intimação será solicitada ao Juiz Criminal da localidade onde residam ou se encontrem, na forma do art. 218, do Código de Processo Penal.
§4º. Ao término de cada sessão legislativa, a Câmara elegerá, dentre os seus membros, em votação secreta, uma Comissão Representativa, cuja composição reproduzirá, tanto quanto possível, a proporcionalidade da representação partidária ou dos blocos parlamentares na Casa, que funcionará nos interregnos das sessões legislativas ordinárias, com as seguintes atribuições:
I - reunir-se ordinariamente uma vez por semana e extraordinariamente sempre que convocada pelo Presidente;
II - zelar pelas prerrogativas do Poder Legislativo;
III - zelar pela observância da Lei Orgânica e dos direitos e garantias individuais;
IV - autorizar o Prefeito a se ausentar do Município por mais de quinze dias;
V - convocar extraordinariamente a Câmara em caso de urgência ou interesse público relevante.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: § 4º. Durante o recesso, salvo convocação extraordinária, haverá uma Comissão Representativa da Câmara, cuja composição reproduzirá, tanto quanto possível, a proporcionalidade da representação partidária, eleita na última sessão ordinária do período legislativo, com atribuições definidas no Regimento Interno.
§ 5º. A Comissão Representativa, constituída por número ímpar de Vereadores, será presidida pelo Presidente da Câmara.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 6º. A Comissão Representativa deverá apresentar relatório dos trabalhos realizados pela mesma, quando do reinício do período de funcionamento ordinário da Câmara.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('df63592c-3627-4556-88e3-6a104225c0a8', 64, 'Art. 45. As leis delegadas serão elaboradas pelo Prefeito, que deverá solicitar a delegação à Câmara Municipal.
§ 1º. Os atos de competência privativa da Câmara, a matéria reservada à lei complementar e as leis orçamentárias não serão objeto de delegação.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: § 1º. Não serão objeto de delegação os atos de competência exclusiva da Câmara Municipal, a matéria reservada à Lei Complementar e a legislação sobre planos plurianuais, diretrizes orçamentárias e orçamentos.
§2º. A delegação ao Prefeito terá a forma de resolução da Câmara Municipal, que especificará seu conteúdo e os termos de seu exercício.
§ 3º. Se a resolução determinar a apreciação do projeto pela Câmara, esta o fará em votação única, vedada qualquer emenda.'),
    ('30812110-eeab-4721-a596-638b4af954b8', 67, U&'Art. 48. Compete privativamente ao Prefeito a iniciativa dos projetos de lei que disponham sobre:
I \2013 criação, extinção ou transformação de cargos, funções ou empregos públicos na administração direta e autárquica;
II \2013 fixação ou aumento de remuneração dos servidores;
III - servidores públicos, seu regime jurídico, provimento de cargos, estabilidade e aposentadoria;
Redação dada pela Emenda à Lei Orgânica nº18, de 10 de dezembro de 2020. Redação original: III - regime jurídico, provimento de cargos, estabilidade e aposentadoria dos servidores;
IV - matéria orçamentária e a que autorize a abertura de créditos ou conceda auxílios, prêmios e subvenções.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: IV - organização administrativa, matéria tributária, orçamentária e pessoal da administração;
V - criação, estruturação e atribuições das secretarias e dos órgãos da administração pública.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: V - criação, estruturação e atribuições dos órgãos da administração pública municipal;'),
    ('75213474-e15b-43c2-929e-d719ec2ef108', 69, 'Art. 50. Não será admitido aumento da despesa prevista:
I - nos projetos de iniciativa popular, e nos de iniciativa exclusiva do Prefeito Municipal, ressalvados, neste caso, os projetos de leis orçamentárias;
II - nos projetos sobre organização dos serviços administrativos da Câmara Municipal.
Redação dada pela Emenda à Lei Orgânica n°18, de 10 de dezembro de 2020. Redação original: Art. 50. Não será admitido aumento da despesa prevista nos projetos sobre organização dos serviços administrativos da Câmara Municipal.'),
    ('98492896-abe3-46dd-8cfe-6a6f3f27701b', 102, 'Art. 63. O Prefeito e o Vice-Prefeito prestarão compromisso, tomarão posse e assumirão o exercício na sessão solene de instalação da Câmara Municipal, no dia 1º de janeiro do ano subsequente ao da eleição.
§ 1º. Se, decorridos dez dias da data fixada para a posse, o Prefeito ou o Vice-Prefeito, salvo motivo de força maior, não tiver assumido o cargo, este será declarado vago.
§ 2º. Enquanto não ocorrer a posse do Prefeito, assumirá o Vice-Prefeito, e, na falta ou impedimento deste, o Presidente da Câmara.
§ 3º. No ato da posse e ao término do mandato, o Prefeito e o Vice-Prefeito farão declaração pública de seus bens, as quais serão transcritas em livro próprio, constando de ata o seu resumo.
§ 4º. REVOGADO.
Dispositivo revogado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020: § 4º. Quando não remunerado, o Vice-Prefeito cumprirá essa exigência ao assumir o exercício do cargo.'),
    ('b7eb9727-02eb-4cec-a658-2ce5b591a5c7', 122, 'Art. 82. São infrações político-administrativas do Prefeito as previstas em lei federal.
Parágrafo único. O Prefeito será julgado pela prática de infrações político-administrativas, perante a Câmara Municipal.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 82. O Prefeito ficará suspenso de suas funções:
I - nas infrações penais comuns, se recebida a denúncia ou queixa crime pelo Tribunal de Justiça do Estado;
II - nos crimes de responsabilidade, após instauração de processo pela Câmara Municipal.
§ 1º. Se, decorrido o prazo de cento e oitenta dias, o julgamento não estiver concluído, cessará o afastamento do Prefeito, sem prejuízo do regular prosseguimento do processo.
§ 2º. Enquanto não sobreviver sentença condenatória nas infrações comuns, o Prefeito não estará sujeito a prisão.
§ 3º. O Prefeito, na vigência de seu mandato, não poderá ser responsabilizado por atos estranhos ao exercício de suas funções.'),
    ('0f2c22df-6b94-4f16-99da-c9ab932b9a66', 123, U&'Art. 83. São condições essenciais para a investidura no cargo de Secretário Municipal:
I - ser brasileiro;
II \2013 maior de vinte e um anos;
III - estar no exercício dos direitos políticos;
IV - REVOGADO.
Dispositivo revogado pela Emenda à Lei Orgânica nº 22, de 14 de setembro de 2026: IV - ser eleitor no Município, pelo menos há três anos.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 83. Os Secretários Municipais serão escolhidos dentre brasileiros maiores de vinte e um anos, residentes no Município, no exercício dos direitos políticos.'),
    ('b94171c1-9daa-4af5-8812-911340dcf3a9', 133, U&'Art. 93. A delimitação da zona urbana será definida por lei, observando-se o estabelecido no Plano Diretor.
§ 1º. O Plano Diretor incluirá necessariamente:
I \2013 programa de expansão urbana;
II \2013 programa de uso do solo urbano;
III \2013 programa de dotação urbana, equipamentos urbanos e comunitários;
IV \2013 instrumentos e suporte jurídico de ação do Poder Público, especialmente os Códigos de Posturas Municipais e o de Obras e Edificações, além de normas de preservação do meio ambiente natural e construído.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§2º. O Prefeito Municipal responderá, pessoalmente, pelas distorções na aplicação do Plano Diretor, na forma das leis penal e civil, inclusive por crime de responsabilidade.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('e4e18bdb-0f00-4f51-b4c4-e8930e015cf4', 138, U&'Art. 98. A Administração Pública direta e indireta autárquica e fundacional de qualquer dos Poderes do Município obedecerá aos princípios da legalidade, impessoalidade, moralidade, publicidade e eficiência e, também, ao seguinte:
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 98. A Administração pública direta e indireta, de qualquer dos Poderes do Município, obedecerá aos princípios de legalidade, impessoalidade, moralidade, publicidade, e também ao seguinte:
I \2013 os cargos, empregos e funções públicas são acessíveis aos brasileiros que preencham os requisitos estabelecidos em lei, assim como aos estrangeiros, na forma da lei;
A expressão “assim como aos estrangeiros, na forma da lei” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
II \2013 a investidura em cargo ou emprego público depende de aprovação prévia em concurso público de provas ou de provas e títulos, de acordo com a natureza e a complexidade do cargo ou emprego, na forma prevista em lei, ressalvadas nomeações para cargo em comissão, declarado em lei de livre nomeação e exoneração;
A expressão “de acordo com a natureza e a complexidade do cargo ou emprego, na forma prevista em lei” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
III \2013 o prazo de validade do concurso público será de até dois anos, prorrogável uma vez, por igual período;
IV \2013 durante o prazo improrrogável previsto no edital de convocação, aquele aprovado em concurso público de provas ou de provas e títulos será convocado, com prioridade sobre novos concursados, para assumir cargo ou emprego na carreira;
V - as funções de confiança, exercidas exclusivamente por servidores ocupantes de cargo efetivo, e os cargos em comissão, a serem preenchidos por servidores de carreira nos casos, condições e percentuais mínimos previstos em lei, destinam-se apenas às atribuições de direção, chefia e assessoramento;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: V - os cargos em comissão e as funções de confiança serão exercidos, preferencialmente, por servidores ocupantes de cargo de carreira técnica ou profissional, nos casos e condições previstas em lei;
VI \2013 é garantido ao servidor público civil o direito à livre associação sindical;
VII \2013 o direito de greve será exercido nos termos e nos limites definidos em lei complementar federal;
VIII \2013 a lei reservará percentual dos cargos e empregos públicos para pessoas portadoras de deficiência e definirá os critérios de sua admissão;
IX \2013 a lei estabelecerá os casos de contratação por tempo determinado para atender à necessidade temporária de excepcional interesse público;
X - a remuneração dos servidores públicos e o subsídio de que trata o § 4º, do art. 39, da Constituição Federal, somente poderão ser fixados ou alterados por lei específica, observada a iniciativa privativa em cada caso, assegurada revisão geral anual, sempre na mesma data e sem distinção de índices;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: X - a revisão geral da remuneração dos servidores públicos far-se-á sempre na mesma data;
XI - a remuneração e o subsídio dos ocupantes de cargos, funções e empregos públicos da administração direta, autárquica e fundacional, dos membros de qualquer dos Poderes do Município, dos detentores de mandato eletivo e dos demais agentes políticos e os proventos, pensões ou outra espécie remuneratória, percebidos cumulativamente ou não, incluídas as vantagens pessoais ou de qualquer outra natureza, não poderão exceder o subsídio mensal, em espécie, dos Ministros do Supremo Tribunal Federal, aplicando-se como limite o subsídio do Prefeito Municipal;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XI - a lei fixará o limite máximo e a relação de valores entre a maior e a menor remuneração dos servidores públicos, observados, como limite máximo, os valores percebidos como remuneração, em espécie, pelo Prefeito;
XII \2013 os vencimentos dos cargos do Poder Legislativo não poderão ser superiores aos pagos pelo Poder Executivo;
XIII - é vedada a vinculação ou equiparação de quaisquer espécies remuneratórias para o efeito de remuneração de pessoal do serviço público;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XIII - é vedada a vinculação ou equiparação de vencimentos, para efeito de remuneração de pessoal do serviço público, ressalvado o disposto no inciso anterior e no art. 118, § 1º desta Lei Orgânica;
XIV \2013 os acréscimos pecuniários percebidos por servidor público não serão computados nem acumulados, para fins de concessão de acréscimos ulteriores, sob o mesmo título ou idêntico fundamento;
XV - o subsídio e os vencimentos dos ocupantes de cargos e empregos públicos são irredutíveis, ressalvado o disposto nos incisos XI e XIV, deste artigo, e nos arts. 39, § 4º, 150, II; 153, III e 153, § 2º, I, da Constituição Federal;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XV - os vencimentos dos servidores públicos são irredutíveis e a remuneração observará o que dispõem os arts. 37, incisos XI e XII, 150, inciso II, 153, § 2º, inciso I, da Constituição Federal;
XVI - é vedada a acumulação remunerada de cargos públicos, exceto, quando houver compatibilidade de horários, observado em qualquer caso o disposto no inciso XII:
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XVI - é vedada a acumulação remunerada de cargos públicos, exceto quando houver compatibilidade de horários:
a) a de dois cargos de professor;
b) a de um cargo de professor com outro técnico ou científico;
c) - a de dois cargos ou empregos privativos de profissionais de saúde, com profissões regulamentadas.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: c)- a de dois cargos privativos de médico.
XVII \2013 a proibição de acumular estende-se a empregos e funções, e abrange autarquias, empresas públicas, sociedades de economia mista e fundações mantidas pelo Poder Público;
XVIII \2013 a administração fazendária e seus servidores fiscais terão, dentro de suas áreas de competência e jurisdição, precedência sobre os demais setores administrativos, na forma da lei;
XIX - somente por lei específica poderá ser criada autarquia e autorizada à instituição de empresa pública, de sociedade de economia mista e de fundação, cabendo à lei complementar, neste último caso, definir as áreas de sua atuação;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XIX - somente por lei específica poderão ser criadas empresa pública, sociedade de economia mista, autarquia ou fundação pública;
XX \2013 depende de autorização legislativa, em cada caso, a criação de subsidiária das entidades mencionadas no inciso anterior, assim como a participação de qualquer delas em empresa privada;
XXI \2013 ressalvados os casos especificados na legislação, as obras, serviços, compras e alienações serão contratados mediante processo de licitação pública, que assegure igualdade de condições a todos os concorrentes, com cláusulas que estabeleçam obrigações de pagamento, mantidas as condições efetivas da proposta, nos termos da lei, exigindo-se a qualificação técnico-econômica indispensável à garantia do cumprimento das obrigações;
XXII \2013 é vedada a estipulação de limite de idade para ingresso por concurso público na administração direta, empresa pública, sociedade de economia mista, autarquia e fundações instituídas ou mantidas pelo Poder Público, respeitando-se apenas o limite constitucional para aposentadoria compulsória;
XXIII \2013 a administração tributária do Município, exercida por servidores de carreiras específicas, terá recursos prioritários para a realização de suas atividades e atuará de forma integrada, inclusive com o compartilhamento de cadastros e de informações fiscais, na forma da lei ou convênio.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XXIV \2013 é vedado a membro de Poder, ou a quem couber a prática dos atos de provimento em qualquer dos Poderes do Município, nomear ou admitir cônjuge, companheiro ou parente por consanguinidade, adoção ou afinidade até o terceiro grau civil em linha reta ou colateral, para exercer cargo em comissão no âmbito de cada Poder do Município ou permitir a permanência de servidores em desacordo com o disposto nesta lei.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 1º. A publicidade dos atos, programas, obras, serviços e campanhas dos órgãos públicos deverá ter caráter educativo, informativo ou de orientação social, dela não podendo constar nomes, símbolos ou imagens que caracterizem promoção pessoal de autoridades ou servidores públicos.
§ 2º. A não observância do disposto nos incisos II e III importará na nulidade do ato e a punição da autoridade responsável, nos termos da lei.
§ 3º. A lei disciplinará as formas de participação do usuário na administração pública direta e indireta, regulando especialmente:
I - as reclamações relativas à prestação dos serviços públicos em geral, asseguradas a manutenção de serviços de atendimento ao usuário e a avaliação periódica, externa e interna, da qualidade dos serviços;
II - o acesso dos usuários a registros administrativos e a informações sobre atos de governo;
III - a disciplina da representação contra o exercício negligente ou abusivo de cargo, emprego ou função na administração pública.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: § 3º. As reclamações relativas à prestação de serviços públicos serão disciplinadas em lei.
§ 4º. Os atos de improbidade administrativa implicarão a suspensão dos direitos públicos, a perda da função pública, a disponibilidade dos bens e o ressarcimento ao erário, na forma e gradação prevista em lei, sem prejuízo da ação penal cabível.
§ 5º. A lei federal estabelecerá os prazos de prescrição para ilícitos praticados por qualquer agente, servidor ou não, que causem prejuízos ao erário, ressalvadas as respectivas ações de ressarcimento.
A expressão “federal” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 6º. As pessoas jurídicas de direito púbico e as de direito privado prestadoras de serviços públicos responderão pelos danos que seus agentes, nessa qualidade, causarem a terceiros, assegurado o direito de regressão contra o responsável nos casos de dolo ou culpa.
§ 7º. A lei disporá sobre os requisitos e as restrições ao ocupante de cargo ou emprego da administração direta e indireta, que possibilite o acesso a informações privilegiadas.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: § 7º. Fica o Município de Piracanjuba obrigado a promover o reajuste salarial de seus servidores e funcionários, obedecidos os índices oficiais de inflação, no máximo a cada dois meses.
§ 8º. A autonomia gerencial, orçamentária e financeira dos órgãos e entidades da administração direta e indireta poderá ser ampliada mediante contrato, a ser firmado entre seus administradores e o Poder Público, que tenha por objeto a fixação de metas de desempenho para o órgão ou entidade, cabendo à lei dispor sobre:
I - o prazo de duração do contrato;
II - os controles e critérios de avaliação de desempenho, direitos, obrigações e responsabilidade dos dirigentes;
III - a remuneração do pessoal.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 9º. O disposto no inciso XI aplica-se às empresas públicas e às sociedades de economia mista e suas subsidiárias, que receberem recursos da União, dos Estados, do Distrito Federal ou do Município para pagamento de despesas de pessoal ou de custeio em geral.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 10. É vedada a percepção simultânea de proventos de aposentaria, ressalvados os cargos acumuláveis na forma desta lei, os cargos eletivos e os cargos em comissão declarados em lei de livre nomeação e exoneração.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 11. Não serão computadas, para efeito dos limites remuneratórios, de que trata o inciso XI do caput deste artigo, as parcelas de caráter indenizatório previstas em lei federal.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('c5c56a92-aec2-4e18-a25b-07bb4449db24', 150, 'Art. 100. O Município poderá constituir nos termos de lei complementar:
I - a Guarda Municipal, força auxiliar destinada à proteção de seus bens, serviços e instalações;
II - a Guarda de Trânsito, nos termos do art. 89, da Constituição Estadual;
III - a Guarda Mirim para orientação da população.
§ 1º - A lei complementar de criação das corporações, de que trata este artigo, disporá sobre acesso, direitos, deveres, vantagens e regime de trabalho, com base na hierarquia e na disciplina.
§ 2º - A investidura nos cargos das corporações, de que trata este artigo, far-se-á mediante concurso público de provas ou de provas e títulos.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 100. O Município deverá constituir a Guarda Municipal, no prazo de cento e oitenta dias, a contar da data da promulgação desta Lei Orgânica, que atuará como força auxiliar destinada à proteção de seus bens, serviços e instalações, através de lei complementar.
§ 1º. A lei complementar de criação da Guarda Municipal disporá sobre o acesso, direitos, deveres, vantagens e regime de trabalho, com base na hierarquia e disciplina.
§ 2º. A investidura nos cargos da Guarda Municipal far se á mediante concurso público de provas ou de provas e títulos.
§ 3º. A Guarda Municipal poderá ser dissolvida a qualquer tempo mediante proposta do Prefeito aprovada pela Câmara Municipal.
§ 4º. Os componentes da Guarda Municipal são servidores civis, não podendo usar títulos, postos, graduações, insígnias e uniformes privativos das forças armadas, das polícias militares e corpo de bombeiros militares.
§ 5º. A Guarda Municipal poderá, ainda, participar dos sistemas de segurança pública e de defesa civil mediante convênio com a Polícia Militar e Corpo de Bombeiro Militar, situações em que ficará sob controle da Polícia Militar e Corpo de Bombeiro Militar, respectivamente.
§ 6º. Em caso de emergência, a Guarda Municipal poderá ficar sob controle do Estado mediante acordo prévio entre o Governador e o Prefeito.
§ 7º. Os componentes da Guarda Municipal só poderão usar armas exclusivamente em serviço.
§ 8º. É vedada a instituição de mecanismo que impeça a admissão e ascensão da mulher na Guarda Municipal ou no Serviço Público Municipal por quaisquer motivos, inclusive o estado civil, gestacional ou correlatos.'),
    ('fe9ccd2c-b9f3-4398-a30c-d046092c5dbc', 154, U&'Art. 104. Nenhum empreendimento de obras e serviços do Município poderá ter início sem prévia elaboração do plano respectivo, no qual, obrigatoriamente, conste:
I - a viabilidade do empreendimento, sua conveniência e oportunidade para o interesse comum;
II - projeto segundo as normas técnicas, contendo pormenores para sua execução;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: II \2013 os pormenores para a sua execução;
III \2013 os recursos para o atendimento das respectivas despesas;
IV \2013 os prazos para o seu início e conclusão, acompanhados da respectiva justificação;
V \2013 laudo ou parecer técnico aprovado pelo Conselho Regional de Arquitetura e Engenharia (CREA).
§ 1º. Nenhuma obra, serviço ou melhoramento, salvo casos de extrema urgência, será executada sem prévio orçamento de seu custo.
§ 2º. As obras públicas poderão ser executadas pela Prefeitura, por suas autarquias e demais entidades da administração indireta e, por terceiros, mediante licitação.'),
    ('8ed5efdd-70d8-4f95-9a3f-37e409d6724f', 160, 'Art. 109. São bens do Município:
I - os que atualmente lhe pertencem e os que vierem a ser-lhe atribuídos;
II - os direitos e ações e os bens móveis e imóveis situados no seu território e que não pertencerem à União, ao Estado e aos particulares;
III - o produto da arrecadação dos tributos municipais;
IV - os rendimentos provenientes dos seus bens, de execução de obras e prestação de serviços.
Parágrafo único. É assegurada ao Município, nos termos da lei, a participação no resultado da exploração de recursos hídricos, para fins de geração de energia elétrica, e de outros recursos minerais ou de eventual zona econômica, no seu território, ou compensação financeira por essa exploração.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 109. Constituem bens municipais todas as coisas móveis e imóveis, direitos e ações que, a qualquer título, pertençam ao Município.'),
    ('f85a2520-bbbe-4bcd-bd20-c11874166bab', 164, U&'Art. 111. A alienação de bens municipais, subordinada à existência de interesse público, devidamente justificado, será sempre precedida de avaliação e obedecerá às seguintes normas:
I - quando imóveis, dependerá de autorização legislativa para órgãos da administração direta e entidades autárquicas e fundacionais, e, para todos, inclusive as entidades paraestatais, dependerá de avaliação e de licitação na modalidade de concorrência, dispensada esta nos casos previstos em lei federal;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: I \2013 quando imóveis, dependerá de autorização legislativa e concorrência pública, dispensada esta nos casos de doação e permuta;
II - quando móveis, dependerá de avaliação prévia e de licitação, dispensada esta nos casos previstos em lei federal;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: II \2013 quando móveis, dependerá de autorização legislativa e concorrência pública, dispensada esta nos casos de doação, que será permitida exclusivamente para fins assistenciais ou quando houver interesse público relevante, justificado pelo Poder Executivo.
III - os bens doados não poderão ser vendidos ou negociados pelo período de dez anos, sob pena de ser revertido ao Município.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
Parágrafo único. A Administração também poderá conceder título de propriedade ou de direito real de uso de imóveis, dispensada licitação, quando o uso destinar-se:
I - a outro órgão ou entidade da Administração Pública, qualquer que seja a localização do imóvel;
II - a pessoa natural que, nos termos de lei, regulamento ou ato normativo do órgão competente, haja implementado os requisitos mínimos de cultura, ocupação mansa e pacífica e exploração direta sobre área rural, observado o limite de que trata a legislação federal pertinente.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('2240dd51-ebef-478e-95bf-6a6c8b269559', 168, 'Art. 115. Toda a frota motorizada do Município deverá ser recolhida à garagem municipal, após o expediente, exceto caminhões, máquinas pesadas, em efetiva atividade ou em situações de emergência, ambulâncias e o carro de representação do Prefeito e do Presidente da Câmara Municipal.
§1°. Qualquer munícipe poderá requerer, verbalmente ou por escrito, à autoridade competente a apreensão de veículos municipais, que estiverem sendo usados indevidamente, implicando crime de responsabilidade ao infrator.
§2º. É obrigatória a identificação de todos os veículos de propriedade do Município, bem como dos que ao mesmo estejam prestando serviços.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 115. Os veículos do Poder Público Municipal deverão ser utilizados somente a serviço da municipalidade, devendo ser estacionados no pátio ou garagem da Prefeitura, após o expediente, nos finais de semana e feriados.
Parágrafo único. Ao responsável pelo descumprimento do artigo anterior caberão, além de demissão, as sanções criminais cabíveis ao uso indevido de bens públicos.'),
    ('aebaf57c-8015-4dd1-b628-f3f90f2b0d56', 173, 'Art. 120. O Município instituirá conselho de política de administração e remuneração de pessoal, integrado por servidores designados pelos respectivos Poderes.
§ 1º. a fixação dos padrões de vencimento e dos demais componentes do sistema remuneratório observará:
I - a natureza, o grau de responsabilidade e a complexidade dos cargos componentes de cada carreira;
II - os requisitos para a investidura;
III - as peculiaridades dos cargos;
§ 2º. Aplica-se aos servidores ocupantes de cargo público o disposto no art. 7º, IV, VII, VIII, IX, XII, XIII, XV, XVI, XVII, XVIII, XIX, XX, XXII e XXX, da Constituição Federal, podendo a lei estabelecer requisitos diferenciados de admissão quando a natureza do cargo o exigir.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 120. O Estado e os Municípios instituirão, no âmbito de sua competência, regime jurídico único e planos de carreira para os servidores da Administração Pública direta, autárquica e fundacional.
§ 1º. Fica assegurada, aos servidores da Administração centralizada, isonomia de vencimentos para os cargos d atribuições iguais ou assemelhados do mesmo Poder ou entre servidores dos Poderes Executivo e Legislativo, ressalvadas as vantagens de caráter individual e as relativas à natureza ou local de trabalho.
§ 2º. Para os efeitos do § 1º, consideram-se assemelhados os cargos integrantes das carreiras a que se refere os arts. 135 e 241 da Constituição da República, e o art. 179, da Constituição Estadual, aplicando-se lhes, quanto à remuneração, as regras dos arts. 37, 150 e 153 da Constituição da República.
§ 3º. O Município manterá escolas de governo para a formação e aperfeiçoamento dos servidores públicos, constituindo-se a participação nos cursos um dos requisitos para a promoção na carreira, facultada, para tanto, a celebração de convênios ou contratos com outros entes federados.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 4º. O membro de Poder, o detentor de mandato eletivo e os Secretários Municipais serão remunerados exclusivamente por subsídio fixado em parcela única, vedado o acréscimo de qualquer gratificação, adicional, abono, prêmio, verba de representação ou outra espécie remuneratória, obedecido, em qualquer caso, o disposto no art. 37, X e XI, da Constituição Federal.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 5º. Lei poderá estabelecer a relação entre a maior e a menor remuneração dos servidores públicos, obedecido, em qualquer caso, o disposto no art. 37, XI, da Constituição Federal.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 6º. Os Poderes Executivo e Legislativo publicarão, anualmente, os valores do subsídio e da remuneração dos cargos e empregos públicos.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 7º. Lei disciplinará a aplicação de recursos orçamentários provenientes da economia com despesas correntes em cada órgão, autarquia e fundação, para aplicação no desenvolvimento de programas de qualidade e produtividade, treinamento e desenvolvimento, modernização, reaparelhamento e racionalização do serviço público, inclusive, sob a forma de adicional ou prêmio de produtividade.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 8º. A remuneração dos servidores públicos organizados em carreira poderá ser fixada nos termos do § 4º, deste artigo.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 9º. É vedada a incorporação de vantagens de caráter temporário ou vinculadas ao exercício de função de confiança ou de cargo em comissão à remuneração do cargo efetivo.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 10. Aos servidores do magistério será aplicado, no que couber, o disposto neste artigo e no Estatuto do Magistério Municipal.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('4508b087-5e3e-4eb5-b689-3e9de1f637dc', 177, 'Art. 121. São direitos dos servidores públicos do Município, além de outros que visem a melhoria de sua condição social:
I - percepção de vencimento básico nunca inferior ao salário mínimo fixado em lei, nos termos do art. 7º, da Constituição da República, mesmo para os que percebem remuneração variável;
II - irredutibilidade dos vencimentos ou dos proventos;
III - décimo terceiro salário com base na remuneração integral ou no valor da aposentadoria;
IV - remuneração do trabalho noturno superior a do diurno;
V - salário-família para os seus dependentes;
VI - duração do trabalho normal não superior a oito horas diárias e a quarenta e quatro semanais;
VII - repouso semanal remunerado, preferencialmente aos domingos;
VIII - remuneração do serviço extraordinário superior, no mínimo em 50% (cinquenta por cento) à do normal;
IX - gozo de férias anuais remuneradas com um terço a mais do que a remuneração do mês, e com o pagamento no ato de sua liberação para férias;
X - licença à gestante, sem prejuízo do emprego e da remuneração, com a duração de cento e vinte dias;
A expressão “sendo trinta dias antes do parto e noventa após o mesmo” foi suprimida pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XI - licença-paternidade nos termos da Constituição da República;
XII - intervalo de trinta minutos para amamentação do filho de até seis meses de idade, a cada três horas ininterruptas de trabalho;
XIII - licença maternidade e paternidade no caso de adoção de criança, na forma da lei;
XIV - proteção do mercado de trabalho para a mulher, mediante a oferta de creches e incentivos específicos, nos termos da lei;
XV - redução de riscos inerentes ao trabalho por meio de normas de saúde, higiene e segurança;
XVI - aposentadoria;
XVII - adicional de remuneração para as atividades penosas, insalubres ou perigosas, na forma da lei;
XVIII - proibição de diferença de remuneração, de exercício de funções e de critérios de admissão por motivos de sexo, idade, cor ou estado civil;
XIX - gratificação adicional, por quinquênio de serviço público, incorporável para efeito de cálculo de proventos ou pensões;
XX - REVOGADO.
Dispositivo revogado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020: XX - eleito Vereador, não poderá ser transferido do Município onde exerce suas funções, a partir da diplomação;
XXI - reciclagem com cursos de formação e profissionalização, sem discriminação de sexo em qualquer área ou setor;
XXII - o servidor, após noventa dias decorridos da apresentação do pedido de aposentadoria voluntária, instruído com prova de ter completado o tempo de serviço necessário à obtenção do direito, poderá cessar o exercício da função pública, independentemente de qualquer formalidade;
XXIII - o servidor público demitido por ato administrativo, se absolvido pela justiça, na ação referente ao ato que deu causa à demissão, será reintegrado ao serviço público com todos os direitos adquiridos;
XXIV - a concessão de licença com direito aos seus vencimentos integrais, para a frequência em cursos de treinamentos, atualização ou especialização.
XXV - direito a uma refeição diária, extensiva a todos os servidores que percebem o Piso Nacional de Salário;
Parágrafo único. REVOGADO.
Dispositivo revogado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020:
Parágrafo único - A regulamentação das licenças mencionadas no inciso XXIV será definida em lei complementar.
§ 1º. O Município pagará auxílio especial a seus servidores que tenham filhos excepcionais, matriculados em instituição especializada para receber tratamento, na forma e valor fixado em lei.
§ 2º. Aplicam-se aos servidores públicos as normas do art. 7º, inciso XXIX, alínea “a”, da Constituição da República.
§ 3º. Aplicam-se, ainda, aos servidores públicos as normas do art. 7º, incisos III e XXI, da Constituição Federal.
§ 4º. É livre o direito de associação profissional e/ou sindical e o direito de greve.
§ 5º. Fica assegurado ao servidor público, eleito para ocupar cargo em Diretoria de sindicato de categoria, o direito de afastar-se de suas funções durante o tempo em que durar o mandato, recebendo seus vencimentos e vantagens nos termos da lei.
A expressão “em Diretoria” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 6º. O tempo de mandato eletivo será computado para fins de aposentadoria.
§ 7º. Adicional de 20% (vinte por cento) sobre o salário, a título de gratificação, para os trabalhadores da Educação que residam na zona urbana e trabalharem na zona rural.
§ 8º. Ao servidor público que tiver sua capacidade de trabalho reduzida em decorrência de acidente de trabalho ou doença do trabalho, será garantida a transferência para locais ou atividades compatíveis com sua situação.'),
    ('68829a22-5eac-445e-bee5-962bb1569be6', 182, 'Art. 126 - Os servidores vinculados ao Regime Próprio de Previdência Social do Município de Piracanjuba serão aposentados nos termos dos seguintes dispositivos da Emenda Constitucional nº 103, de 2019:
I - incisos I, II e III do §1º, incisos II e III do §2º e §§ 3º e 4º, todos do art. 10; ou
II - caput do art. 22.
§1º - Os servidores de que trata caput serão aposentados com as idades mínimas previstas para os servidores vinculados ao Regime Próprio de Previdência Social da União no inciso III do §1º do art. 40 da Constituição Federal, com a redação da Emenda Constitucional nº 103, de 12 de novembro de 2019, observada a redução de idade mínima para os ocupantes de cargo de professor de que trata o §5º do Art. 40 da Constituição Federal e os demais requisitos e critérios estabelecidos nesta Emenda à Lei Orgânica.
§2º - Para concessão de pensão por morte, concedida a dependente de segurado do Regime Próprio de Previdenciária Social do Município de Piracanjuba, falecido a partir da vigência desta Emenda a Lei Orgânica, será aplicado o disposto nos §§ 1º ao 6º e caput do art. 23 da Emenda Constitucional nº 103, de 2019.
§3º - Para o cálculo e o reajustamento dos benefícios de que tratam este artigo, será aplicado o disposto no art. 26 da Emenda Constitucional nº 103, de 2019.
§4º - Aplica-se ainda, na presente Emenda a Lei Orgânica, o inciso I e IV do §2º, e inciso I do §3º, todos do art. 26 da Emenda Constitucional nº 103, de 2019.
Redação dada pela Emenda à Lei Orgânica nº 20, de 2 de agosto de 2023.'),
    ('b4c22219-984a-4277-8a84-c0b5d9c15412', 183, 'Art. 127 - Assegurado o direito de opção pelas regras previstas no caput do artigo anterior, o servidor que tiver ingressado no serviço público em cargo efetivo, antes da data de vigência desta Emenda à Lei Orgânica, poderá aposentar-se nos termos dos seguintes dispositivos da Emenda Constitucional nº 103, de 2019:
I - caput e §§1º ao 8º do art. 4º;
II - caput e §§1º ao 3º do art. 20º; ou
III - caput e §§1º e 2º do art. 21.
§1º - A concessão de aposentadoria ao servidor vinculado ao Regime Próprio de Previdência do Município e de pensão por morte aos respectivos dependentes, será assegurada, a qualquer tempo, desde que tenham sido cumpridos os requisitos para obtenção destes benefícios antes da data de vigência desta Emenda à Lei Orgânica, observados os critérios da legislação vigente na data em que foram atendidos os requisitos para a concessão da aposentadoria ou da pensão por morte.
§2º - Os proventos de aposentadoria a serem concedidos ao servidor a que se refere o caput e as pensões por morte devidas aos seus dependentes, serão calculados e reajustados, de acordo com a legislação em vigor à época em que foram atendidos nela estabelecidos para a concessão destes benefícios.
§3º - É assegurado o direito ao recebimento do benefício de aposentadoria mais favorável ao servidor municipal, desde que tenham sido implementados todos os requisitos para sua concessão, ou de pensão aos seus dependentes, calculada com base na aposentadoria voluntária que seria devida se estivesse aposentado à data do óbito.
Redação dada pela Emenda à Lei Orgânica nº 20, de 2 de agosto de 2023.'),
    ('4721376b-b374-4c5b-95c7-3be81d9af382', 189, 'Art. 132. O Município manterá os livros que forem necessários ao registro de seus serviços.
§ 1º - Os livros serão abertos, rubricados e encerrados pelo Prefeito ou pelo Presidente da Câmara, conforme o caso, ou por funcionário designado para tal fim.
§ 2º - Os livros referidos neste artigo poderão ser substituídos por fichas ou outro sistema, convenientemente autenticado.
§3º. Os livros deverão ficar livres para consulta a quem o requerer por escrito, sem direito de retirada da repartição a que pertence, para registro de:
I - termo de compromisso e posse;
II - declaração de bens;
III - atas das sessões da Câmara;
IV - leis, decretos, resoluções, regulamentos, instruções e portarias;
V - protocolo, índice de papéis e livros arquivados;
VI - licitação e contratos para obras e serviços;
VII - contratos de servidores;
VIII - contratos em geral;
IX - concessões e permissões de uso de seus imóveis e serviços;
X - tombamento de seus imóveis;
XI - registro de loteamento aprovado.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 4º. Os documentos antigos da Prefeitura e da Câmara Municipal deverão ser microfilmados ou devidamente arquivados, conforme a conveniência administrativa.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 5º. Será fornecida aos interessados cópia de documentos solicitados, no prazo de quinze dias, podendo esse prazo ser prorrogado por uma única vez.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 6º. Os documentos considerados inservíveis, para atenderem a interesse público, deverão ser arquivados e acondicionados, como material histórico do Município, e a responsabilidade do referido patrimônio será do Poder Executivo ou do Legislativo, dependendo da origem dos mesmos.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('175afc74-70c9-4938-8c5a-8dfc011e9279', 190, 'Art. 133. Os atos administrativos de competência do Prefeito devem ser expedidos obedecidos as seguintes normas:
I - decreto numerado em ordem cronológica, nos seguintes casos:
a) regulamentação de lei;
b) instituição, modificação ou extinção de atribuições não constantes em lei;
c) regulamentação interna dos órgãos que forem criados na Administração Municipal;
d) abertura de créditos especiais e suplementares, até o limite autorizado por lei, assim como de créditos extraordinários;
e) declaração de utilidade pública ou necessidade social, para fins de desapropriação ou por servidão administrativa;
f) aprovação de regulamento ou de regimento das entidades que compõem a Administração Municipal;
g) - permissão para exploração de serviços e uso de bens municipais.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: g)- permissão de uso dos bens municipais;
h) medidas executórias do Plano Diretor de Desenvolvimento Integrado;
A expressão “de Desenvolvimento Integrado” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
i) normas de efeitos externos não privativos da lei;
j) fixação e alteração de preços;
II - portaria, numerada em ordem cronológica, nos seguintes casos:
a) provimento a vacância dos cargos públicos e demais atos de efeitos individuais;
b) lotação e relotação nos quadros de pessoal;
c) abertura de sindicância e processos administrativos, aplicação de penalidades e demais atos individuais de efeitos internos;
d) - criação de comissões e designação de seus membros;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
e) outros casos determinados em lei ou decreto.
III - contrato, nos seguintes casos:
a) admissão de servidores para serviços de caráter temporário;
b) execução de obras e serviços municipais, nos termos da lei.
Parágrafo único. Os atos constantes dos incisos II e III deste artigo, poderão ser delegados.'),
    ('b0d7619a-acee-4779-adda-178f66d1abbb', 193, 'Art. 136. A Prefeitura e a Câmara são obrigadas a fornecer, a qualquer interessado, no prazo máximo de quinze dias, certidões dos atos, contratos e decisões, desde que requeridos para fim de direito determinado, sob pena de responsabilidade de autoridade ou do servidor que negar ou retardar a sua expedição. No mesmo prazo deverão atender às requisições judiciais, se outro não for fixado pelo Poder Judiciário.
A expressão “Juiz” foi substituída por “Poder Judiciário” pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
Parágrafo único. As certidões relativas ao Poder Executivo serão fornecidas pelo Secretário da Administração, exceto as declaratórias de efetivo exercício do Prefeito que serão fornecidas pelo Presidente da Câmara.
A expressão “da Prefeitura” foi suprimida pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('bf5ce3ce-8117-4baa-8c17-dd3042bb6bec', 195, 'Art. 138. Compete ao Município instituir os seguintes tributos:
I - imposto sobre a Propriedade Predial e Territorial Urbana;
II - transmissão inter vivos, a qualquer título, por ato oneroso, de bens imóveis, por natureza ou acessão física, e de direitos reais sobre imóveis, exceto os de garantia, bem como cessão de direitos a sua aquisição;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: II - imposto sobre a transmissão inter vivos, a qualquer título por ato oneroso;
a) - de bens imóveis por natureza ou acessão física;
b) - de direitos reais sobre imóveis exceto os de garantia;
c) - cessão de direitos à aquisição de imóvel.
III - REVOGADO.
Dispositivo revogado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020: III - imposto sobre vendas a varejo de combustíveis líquidos e gasosos, exceto óleo diesel;
IV - imposto sobre serviços de qualquer natureza, não compreendidos na competência do Estado, definidos na lei complementar prevista no art. 155, I, “b”, da Constituição Federal;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: IV - imposto sobre serviços de qualquer natureza, não incluídos na competência estadual compreendida no art. 155, inciso I, alínea “b” da Constituição Federal, definidos em lei complementar;
V - taxas:
a) em razão do exercício do poder de polícia;
b) pela utilização efetiva ou potencial de serviços públicos específicos e divisíveis, prestados ao contribuinte ou postos à sua disposição;
VI - contribuição de melhoria, decorrente de obra pública;
VII - REVOGADO.
Dispositivo revogado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020: VII - contribuição para o custeio de sistema de previdência e assistência social.
§ 1º. Sem prejuízo da progressividade no tempo a que se refere a art. 182, § 4º, inciso II, da Constituição Federal, o imposto previsto no inciso I, poderá, em cumprimento de sua função social:
I - ser progressivo em razão do valor do imóvel;
II - ter alíquotas diferentes de acordo com a localização e o uso do imóvel.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: § 1º. O imposto previsto no inciso I será progressivo, na forma a ser estabelecida em lei, de modo a assegurar o cumprimento da função social da propriedade.
§ 2º. O imposto previsto no inciso II:
I- não incide sobre a transmissão de bens ou direitos incorporados ao patrimônio de pessoas jurídicas em realização de capital, nem sobre a transmissão de bens ou direitos decorrentes de fusão, incorporação, cisão ou extinção de pessoa jurídica, salvo se, nesses casos, a atividade preponderante do adquirente for a compra e venda desses bens ou direitos, locação de bens imóveis ou arrendamento mercantil;
II - compete ao Município da situação do bem.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: II - incide sobre imóveis situados na zona territorial do Município.
§ 3º. As taxas não poderão ter base de cálculo própria de impostos.
§ 4º. A lei determinará medidas para que os consumidores sejam esclarecidos acerca dos impostos previstos nos incisos III e IV deste artigo.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: § 4º - A contribuição prevista no inciso VII será cobrada dos servidores municipais em benefício destes.
§ 5º. Em relação ao imposto previsto no inciso IV, cabe à lei complementar:
I - fixar as suas alíquotas máximas e mínimas;
II - excluir da sua incidência exportações de serviços para o exterior;
III - regular a forma e as condições como isenções, incentivos e benefícios fiscais serão concedidos e revogados.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('dc8e084a-1129-4c61-88a7-804e3f7eb1f0', 196, 'Art. 139. É vedado ao Município:
I - exigir ou aumentar tributo sem que a lei previamente o estabeleça;
II - instituir tratamento desigual entre contribuintes que se encontrem em situação equivalente, proibida qualquer distinção em razão de ocupação profissional ou função por ele exercida, independentemente da denominação jurídica dos rendimentos, títulos ou direitos;
III - cobrar tributos:
a) relativamente a fatos geradores ocorridos antes do início da vigência da lei que os houver instituído ou aumentado;
b) no mesmo exercício financeiro em que haja sido publicada a lei que os instituiu ou aumentou;
c) - antes de decorridos noventa dias da data em que haja sido publicada a lei que os instituiu ou aumentou, observado o disposto na alínea b.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
IV - utilizar tributo com efeito de confisco;
V - conceder qualquer anistia ou remissão que envolva matéria tributária ou previdenciária, senão mediante a edição de lei municipal específica;
VI - estabelecer diferença tributária entre bens e serviços de qualquer natureza, em razão de sua procedência ou destino;
VII - instituir taxas que atentem contra:
a) o direito de petição aos Poderes Públicos em defesa de direitos ou contra ilegalidade ou abuso de poder;
b) a obtenção de certidões em repartições públicas, para defesa de direitos e esclarecimentos de situações de interesse pessoal.
VIII - instituir impostos sobre:
a) - patrimônio, renda ou serviços da União, dos Estados, do Distrito Federal ou dos outros municípios;
b) - templos de qualquer culto;
c) - patrimônio, renda ou serviços dos partidos políticos, inclusive suas fundações, das entidades sindicais dos trabalhadores, das instituições de educação e de assistência social, sem fins lucrativos, atendidos os requisitos da lei;
d) - livros, jornais, periódicos e o papel destinado à sua impressão.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 1º. A vedação do inciso VIII, "a", é extensiva às autarquias e às fundações instituídas e mantidas pelo Poder Público, no que se refere ao patrimônio, à renda e aos serviços vinculados a suas finalidades essenciais ou às delas decorrentes.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 2º. As vedações do inciso VIII, "a", e do parágrafo anterior não se aplicam ao patrimônio, à renda e aos serviços relacionados com a exploração de atividades econômicas regidas pelas normas aplicáveis a empreendimentos privados, ou em que haja contraprestação ou pagamento de preços ou tarifas pelo usuário, nem exonera o promitente comprador da obrigação de pagar imposto relativamente ao bem imóvel.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 3º. As vedações expressas no inciso VIII, "b" e "c", compreendem somente o patrimônio, a renda e os serviços relacionados com as finalidades essenciais das entidades nelas mencionadas.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 4º. Qualquer subsídio ou isenção, redução de base de cálculo, concessão de crédito presumido, anistia ou remissão, relativos a impostos, taxas ou contribuições, somente poderão ser concedidos mediante lei específica.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 5º. A lei determinará medidas para que os consumidores sejam esclarecidos acerca dos impostos que incidam sobre mercadorias e serviços.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 6º. A lei poderá atribuir a sujeito passivo de obrigação tributária a condição de responsável pelo pagamento de imposto ou contribuição, cujo fato gerador deva ocorrer posteriormente, assegurada a imediata e preferencial restituição da quantia paga, caso não se realize o fato gerador presumido.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('56687028-f833-48cb-a13a-96c55500a418', 205, 'Art. 148. A lei orçamentária anual compreenderá:
I - o orçamento fiscal referente aos Poderes do Município, fundos, órgãos e entidades da administração direta e indireta, inclusive fundações instituídas e mantidas pelo Poder Público;
II - o orçamento de investimentos das empresas em que o Município, direta ou indiretamente, detenha a maioria do capital social com direito a voto;
III - o orçamento da seguridade social, abrangendo todas as entidades e órgãos a eles vinculados, da administração direta ou indireta, bem como fundos e fundações instituídas e mantidas pelo Poder Público.
§ 1º. O projeto de lei orçamentária será instruído com demonstrativo setorizado do efeito sobre as receitas e despesas decorrentes de isenções, anistias, remissões, subsídios e benefícios de natureza financeira, tributária e creditícia.
§ 2º. A lei orçamentária anual não conterá dispositivo estranho à previsão da receita e à fixação da despesa, não se incluindo na proibição a autorização para abertura de créditos suplementares e contratação de operações de créditos, inclusive por antecipação de receita, nos termos da lei.
§ 3º. Os orçamentos previstos nos incisos I e II, do caput deste artigo, compatibilizados com o plano plurianual, terão entre suas funções a de reduzir desigualdades sociais.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 4º. A Lei Orçamentária Anual não conterá dispositivo estranho à previsão da receita e à fixação da despesa, não se incluindo na proibição autorização para abertura de créditos suplementares e contração de operações de crédito, ainda que por antecipação de receita.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 5º. Os planos e programas municipais globais e setoriais, previstos nesta Lei Orgânica, serão elaborados em concordância com o Plano Plurianual e apreciados pela Câmara Municipal.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 6º. A elaboração, organização e vigência do Plano Plurianual de investimentos, da Lei de Diretrizes Orçamentárias e da Lei Orçamentária Anual far-se-ão de conformidade com a lei complementar estadual prevista no § 9º, do art. 110, da Constituição Estadual.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('49ed3da4-5986-4963-97f2-c4a9e29bcbe6', 207, 'Art. 149. Os projetos de lei relativos ao plano plurianual, às diretrizes orçamentárias, ao orçamento anual e aos créditos adicionais serão elaborados pelo Poder Executivo e apreciados pela Câmara Municipal, com obediência à lei complementar a que se refere o art. 165, da Constituição Federal.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 149. Os projetos de lei relativos ao orçamento anual, ao plano plurianual, às diretrizes orçamentárias e aos créditos adicionais serão apreciados pela Câmara Municipal, na forma de seu regimento.
§ 1º - Caberá à Comissão de Finanças e Orçamentos da Câmara Municipal:
I - examinar e emitir parecer sobre projetos, planos e programas, bem como sobre as contas apresentadas pelo Prefeito;
II - examinar e emitir parecer sobre os planos e programas de investimentos e exercer o acompanhamento e fiscalização orçamentária, sem prejuízo de atuação das demais Comissões da Câmara.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: II-exercer o acompanhamento e a fiscalização orçamentária.
§ 2º - As emendas serão apresentadas à Comissão que sobre as mesmas emitirá parecer e serão apreciadas, na forma regimental, pelo Plenário.
A expressão “que sobre as mesmas emitirá parecer e serão apreciadas, na forma regimental, pelo Plenário” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 3º. As emendas ao projeto de lei do orçamento anual ou de créditos adicionais somente poderão ser aprovadas quando:
I - compatíveis com o plano plurianual e com a lei das diretrizes orçamentárias;
II - indiquem os recursos necessários, admitidos apenas os provenientes de anulações de despesas, excluídos os que incidam sobre:
a) dotação para pessoal e seus encargos;
b) serviços da dívida.
III - relacionados com a correção de erros ou omissões;
IV - relacionadas com os dispositivos do texto do projeto de lei de diretrizes orçamentárias, e somente poderão ser aprovadas quando compatíveis com o plano plurianual.
§ 4º. O Poder Executivo poderá enviar mensagem à Câmara Municipal para propor modificação nos projetos, a que se refere este artigo, enquanto não iniciada a votação, na Comissão, da parte cuja alteração é proposta.
§ 5º. Os projetos de lei do plano plurianual, o das diretrizes orçamentárias e do orçamento anual serão enviados pelo Prefeito à Câmara Municipal, obedecidos os critérios a serem estabelecidos em lei complementar federal.
A expressão “federal” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 6º. Aplicam-se aos projetos mencionados neste artigo, no que não contrariar o disposto neste capítulo, as demais normas relativas ao processo legislativo;
§ 7º. Os recursos que em decorrência de veto, emenda ou rejeição do projeto de lei orçamentária anual, ficarem sem despesas correspondente poderão ser utilizados, conforme o caso, mediante créditos especiais ou suplementares, com prévia e específica autorização legislativa.
§ 8º. As emendas individuais ao projeto de lei orçamentária serão aprovadas no limite de 1,2% (um inteiro e dois décimos por cento) da receita corrente líquida prevista no projeto, encaminhada pelo Poder Executivo, sendo que a metade deste percentual será destinada a ações e serviços públicos de saúde.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 9º. A execução do montante destinado a ações e serviços públicos de saúde previsto no § 8º, inclusive custeio, será computada para fins do cumprimento previsto no inciso I, § 2º, do art. 198, da Constituição Federal, vedada a destinação para pagamento de pessoal ou encargos sociais.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 10. É obrigatória a execução orçamentária e financeira das programações a que se refere o § 8º deste artigo, em montante correspondente a 1,2% (um inteiro e dois décimos por cento) da receita corrente líquida realizada no exercício anterior, conforme os critérios para a execução equitativa da programação definidos na lei complementar prevista no § 9º, do art. 165, da Constituição Federal.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 11. As programações orçamentárias previstas no § 8º, deste artigo, não serão de execução obrigatória nos casos de impedimentos de ordem técnica.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 12. Para fins de cumprimento do disposto no § 10, deste artigo, os órgãos de execução deverão observar, nos termos da lei de diretrizes orçamentárias, cronograma para análise e verificação de eventuais impedimentos das programações e demais procedimentos necessários à viabilização da execução dos respectivos montantes.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 13. Os restos a pagar, provenientes das programações orçamentárias previstas no § 10, deste artigo, poderão ser considerados para fins de cumprimento da execução financeira até o limite de 0,6% (seis décimos por cento) da receita corrente líquida, realizada no exercício anterior, para as programações das emendas individuais.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 14. Se for verificado que a reestimativa da receita e da despesa poderá resultar no não cumprimento da meta de resultado fiscal estabelecida na lei de diretrizes orçamentárias, os montantes previstos no § 10 deste artigo, poderão ser reduzidos em até a mesma proporção da limitação incidente sobre o conjunto das despesas discricionárias.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 15. Considera-se equitativa a execução das programações de caráter obrigatório que observe critérios objetivos e imparciais e que atenda de forma igualitária e impessoal às emendas apresentadas, independentemente da autoria.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('71b47609-aa89-4c83-bc91-72dd4bc06e94', 212, 'Art. 150. São vedados:
I - o início de programas ou projetos não incluídos na lei orçamentária anual;
II - a realização de despesas ou a assunção de obrigações diretas que excedam os créditos orçamentários ou adicionais;
III - a realização de operações de crédito que excedam o montante das despesas de capital, ressalvadas as autorizadas mediante créditos suplementares, ou especiais, com finalidade precisa, aprovados pela Câmara por maioria absoluta;
IV - a vinculação de receita de impostos a órgãos, fundo ou despesa, ressalvada a destinação de recursos para manutenção e desenvolvimento do ensino, como estabelecido na Constituição Federal, e a prestação de garantias às operações de crédito por antecipação de receita;
V - a abertura de crédito suplementar ou especial sem prévia autorização legislativa e sem indicação dos recursos correspondentes;
VI - a transposição, o remanejamento ou a transferência de recursos de uma categoria de programação para outra, ou de um órgão para outro, sem prévia autorização legislativa;
VII - a concessão ou utilização de créditos ilimitados;
VIII - a utilização, sem autorização legislativa específica, de recursos dos orçamentos fiscal e da seguridade social para suprir necessidade ou cobrir déficit de empresas, fundações e fundos;
IX - a instituição de fundos de qualquer natureza sem prévia autorização legislativa.
§ 1º. Nenhum investimento, cuja execução ultrapasse um exercício financeiro, poderá ser iniciado sem prévia inclusão no plano plurianual ou sem lei que autorize a inclusão, sob pena de crime de responsabilidade.
§ 2º. Os créditos especiais e extraordinários terão vigência no exercício financeiro em que forem autorizados, salvo se o ato de autorização for promulgado nos últimos quatro meses daquele exercício, caso em que, reabertos nos limites de seus saldos, serão incorporados ao orçamento do exercício financeiro subsequente.
§ 3º. A abertura de crédito extraordinário somente será admitida para atender às despesas imprevisíveis e urgentes, como as decorrentes de calamidade pública.
A expressão “como as decorrentes de calamidade pública” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('fe594180-9d2e-42ea-bc60-098b9d36b061', 214, 'Art. 152. A despesa com pessoal ativo e inativo do Município não poderá exceder os limites estabelecidos em lei complementar federal.
§ 1º. A concessão de qualquer vantagem ou aumento de remuneração, a criação de cargos, empregos e funções ou alteração de estrutura de carreiras, bem como a admissão ou contratação de pessoal, a qualquer título, pelos órgãos e entidades da administração direta ou indireta, inclusive fundações instituídas e mantidas pelo Poder Público, só poderão ser feitas:
I - se houver prévia dotação orçamentária suficiente para atender às projeções de despesa de pessoal e aos acréscimos dela decorrentes;
II - se houver autorização específica na lei de diretrizes orçamentárias, ressalvadas as empresas públicas e as sociedades de economia mista.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 152. A despesa com pessoal ativo e inativo do Município não poderá exceder aos limites estabelecidos em lei complementar.
Parágrafo único. A concessão de qualquer vantagem ou aumento de remuneração, a criação de cargos ou alterações de estrutura de carreira, bem como a admissão de pessoal, a qualquer título, pelos órgãos e entidades da administração direta ou indireta, inclusive fundações instituídas e mantidas pelo Poder Público, só poderão ser feitas:
I - se houver prévia dotação orçamentária suficiente para atender às projeções de despesa de pessoal e aos acréscimos dela decorrentes;
II - se houver autorização específica na lei de diretrizes orçamentárias, ressalvadas as empresas públicas e as sociedades de economia mista.
§ 2º. Para o cumprimento dos limites estabelecidos com base neste artigo, durante o prazo fixado na lei complementar referida no caput, o Município adotará as seguintes providências:
I - redução em pelo menos vinte por cento das despesas com cargos em comissão e funções de confiança;
II - exoneração dos servidores não estáveis.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 3º. Se as medidas adotadas com base no parágrafo anterior não forem suficientes para assegurar o cumprimento da determinação da lei complementar referida neste artigo, o servidor estável poderá perder o cargo, desde que ato normativo motivado de cada um dos Poderes especifique a atividade funcional, o órgão ou unidade administrativa objeto da redução de pessoal.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 4º. O servidor que perder o cargo na forma do parágrafo anterior fará jus a indenização correspondente a um mês de remuneração por ano de serviço.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 5º. O cargo objeto da redução prevista nos parágrafos anteriores será considerado extinto, vedada à criação de cargo, emprego ou função com atribuições iguais ou assemelhadas pelo prazo de quatro anos.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('6db793e9-e6dd-4560-b44c-8e298d800cd0', 215, null),
    ('cbe548fb-2676-4d55-9d08-d553ae6997c3', 216, null),
    ('10a62eaf-e5d4-4ba8-a45c-9f6ac0baad8b', 217, null),
    ('19b6d2b6-dd26-485e-b581-ec07178c2c1d', 218, null),
    ('79722edb-bb26-4501-aa7e-9b814b1f1a7e', 219, 'Art. 157. O Município intervirá no domínio econômico, com o objetivo de estimular e orientar a produção, defender os interesses do povo e promover a justiça e solidariedade social e, para tanto, deverá:
A expressão “e, para tanto, deverá: ” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
I - fortalecer a livre iniciativa;
II - privilegiar a geração de emprego;
III - utilizar tecnologia de uso intensivo da mão-de-obra;
IV - racionalizar a utilização dos recursos naturais;
V - proteger o meio ambiente;
VI - proteger os direitos dos usuários dos serviços e dos consumidores;
VII - dar tratamento diferenciado a pequena produção artesanal, ou mercantil, as microempresas e as pequenas empresas locais, considerando sua contribuição para a democratização de oportunidades econômicas, inclusive para os grupos sociais mais carentes;
VIII - estimular o associativismo, o cooperativismo e as microempresas;
IX - eliminar entraves burocráticos que possam limitar o exercício da atividade econômica;
X - desenvolver ação direta, ou reivindicativa, junto a outras esferas de Governo, de modo que sejam, entre outros, efetivados:
a) - assistência técnica;
b) - crédito especializado ou subsidiado;
c) - estímulos fiscais e financeiros;
d) - serviços de suporte informativo ou de mercado.
Incisos acrescentados pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('8ef94cf3-8b0b-4229-9acb-735362a02737', 220, null),
    ('ad876ef4-e5d9-4545-9a35-85ab580089e5', 221, null),
    ('28c766e1-d115-456e-8851-32e49d21922c', 222, null),
    ('6a786878-2d6f-4023-a4ab-d24acb2428ad', 223, null),
    ('314c4361-4759-4975-8657-e15c7f7eba5e', 224, null),
    ('278bc1ee-e958-4d9d-add3-9055f8c836ea', 225, null),
    ('e4552c0e-88a3-4dc8-af70-67a35c93432f', 226, null),
    ('3849869b-7f44-4937-8040-41ac10cc008b', 227, null),
    ('249cf35a-cc8d-4f0e-a6ee-655992189f33', 232, null),
    ('9a2d71bc-fce2-43fa-ab0d-602d89c2472f', 234, null),
    ('9ac3747d-063b-455e-8e8b-bf5d9f12a90e', 235, null),
    ('0694f1dd-4870-4151-a9b5-0d68970eff76', 236, null),
    ('ff7eeca8-b65d-40f8-bc1e-4ec0223ed3f3', 237, null),
    ('a3fe1954-620d-45d0-8f60-913e0e137026', 238, null),
    ('f3d8fe63-c5c0-4d52-9b6d-5e9b4b79b5d6', 240, 'Art. 172. A política de desenvolvimento urbano, executada pelo Poder Público, conforme diretrizes gerais fixadas em lei, tem por objetivo ordenar o pleno desenvolvimento das funções sociais da cidade e garantir o bem-estar de seus habitantes.
§ 1º. O Plano Diretor, aprovado pela Câmara Municipal, é o instrumento básico da política de desenvolvimento e de expansão urbana.
§ 2º. A propriedade urbana cumpre sua função social quando atende às exigências fundamentais de ordenação da cidade, expressas no Plano Diretor.
A expressão “social” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 3º. As desapropriações de imóveis urbanos serão feitas com prévia e justa indenização em dinheiro, nos termos da Lei Civil Brasileira.
§ 4º. A lei disporá sobre normas de construção dos logradouros e dos edifícios de uso público e facilidade de acesso nos transportes coletivos aos idosos e portadores de necessidades especiais.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: § 4º. Serão obrigatórios, nos edifícios, mecanismos que facilitem o acesso de deficientes físicos e pessoas idosas.'),
    ('5c2b0fab-6992-4f56-909f-65624f6a15c4', 241, null),
    ('efab72cd-7f2d-4d94-8b23-c2dfa49610fa', 242, null),
    ('df993dff-8d50-4ae4-974f-d99bc9d3c68f', 243, null),
    ('763de939-4ef5-41ed-8957-d4cee649ba00', 245, null),
    ('8f5fa911-ee12-4bcb-a056-24e02310abd1', 246, null),
    ('c0816a81-d180-47df-abc2-4b3406a40fa4', 247, null),
    ('5d0ee40d-0820-4e17-a3df-8bb443868b7a', 248, null),
    ('9f9ba5e7-03c3-4e46-a205-b6b2905c1332', 249, null),
    ('19b42aa6-daae-40b9-8daa-54730e2aa25a', 251, U&'Art. 181. Todos têm direito ao meio ambiente ecologicamente equilibrado, bem de uso comum do povo e essencial à sadia qualidade de vida, impondo-se ao Poder Público e à coletividade o dever de defendê-lo e preservá-lo para as presentes e futuras gerações.
§ 1º. Para assegurar a efetividade desse direito, incumbe ao Poder Público:
I \2013 preservar e restaurar os processos ecológicos essenciais e prover o manejo ecológico das espécies e ecossistemas;
II \2013 preservar a diversidade e a integridade do patrimônio genético do país e fiscalizar as entidades dedicadas à pesquisa e manipulação de material genético;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
III \2013 definir espaços territoriais e seus componentes a serem especialmente protegidos, sendo a alteração e a supressão permitidas somente através de lei, vedada qualquer utilização que comprometa a integridade dos atributos que justifiquem sua proteção;
IV \2013 controlar a produção, a comercialização e o emprego de técnicas, métodos e substâncias que comportem risco para a vida, a qualidade de vida e o meio ambiente;
V \2013 promover a educação ambiental em todos os níveis de ensino e a conscientização pública para preservação e respeito ao meio ambiente;
VI - proteger a fauna e a flora, em especial as espécies em risco de extinção, as vulneráveis e raras, preservando e assegurando as condições para a sua reprodução, reprimindo a caça, a captura, a matança, a coleção, a comercialização de animais capturados na natureza e consumo, seus espécimes e subprodutos, e vedadas às práticas que submetem os animais, nestes compreendidos também os exóticos e domésticos, a tratamento desnaturado;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: VI \2013 proteger a fauna e a flora, vedadas, na forma da lei, às práticas que coloquem em risco sua função ecológica, provoquem a extinção de espécie ou submetam os animais à crueldade.
VII - manter programas de incentivo à preservação de reservas florestais;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 2º. Aqueles que exploram recursos minerais ficam obrigados a recuperar o meio ambiente degradado, de acordo com solução técnica exigida pelo órgão público competente, na forma da lei.
§ 3º. Exigir, na forma da lei, para instalação de obras ou atividade potencialmente causadora de significativa degradação do meio ambiente, estudo prévio de impacto ambiental, a que se dará publicidade;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 4º. As condutas e atividades consideradas lesivas ao meio ambiente sujeitarão os infratores, pessoas físicas e jurídicas, a sanções penais e administrativas, independentemente da obrigação de reparar os danos causados.
§ 5º. As indústrias instaladas no Município, que se utilizem de matérias poluentes, serão obrigadas a adotar medidas que visem a excluir a possibilidade de poluição do ar, terra e rios.
§ 6º. Serão criados “cinturões verdes” da cidade, com áreas destinadas à preservação ambiental e manutenção do equilíbrio ecológico, à produção hortifrutigranjeira, à preservação e ampliação das áreas verdes, adequando-as ao lazer da população, sendo vedado loteamento nessas áreas.
§ 7º. O Município terá órgão com a finalidade de tratar dos assuntos referentes ao meio ambiente.
§ 8º. Não será permitida a instalação de indústrias poluentes em áreas residenciais.
§ 9º. As terras públicas ou devolutas, consideradas de interesse ambiental, não poderão ser transferidas a particulares a qualquer título.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 10. Estimular o reflorestamento em áreas devastadas, especialmente por queimadas, objetivando a proteção dos terrenos erosivos e reversos hídricos, das encostas das serras, bem como a conservação de índices mínimos de cobertura vegetal.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 11. Promover medidas administrativas e judiciais de apuração de responsabilidade dos causadores de poluição ou degradação ambiental.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 12. Preservar as áreas de vegetação natural e de produção de frutos nativos, indispensáveis à sobrevivência da fauna e das populações que dos mesmos utilizem.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 13. Para melhoria da qualidade de vida, no meio urbano, incumbe ao Poder Público:
I - implantar e manter hortos florestais destinados à recomposição da flora nativa e a produção de espécies diversas, destinadas à arborização de logradouros públicos;
II - promover ampla urbanização dos logradouros públicos, utilizando cinquenta por cento de espécies frutíferas, bem como repor e substituir as espécies doentes ou em processo de deterioração ou morte;
III - o serviço de derrubada de árvore, em vias públicas, somente poderá ser efetuado mediante prévia autorização do Poder Executivo Municipal;
IV - o desrespeito ao inciso anterior acarretará multa de cinco a cinquenta Unidades Fiscais Municipais, por cada árvore derrubada.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 14. Preservar permanentemente os lagos, as lagoas, as nascentes, as faixas marginais de águas superficiais, os costões rochosos, as serras e as cavidades naturais subterrâneas.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 15. A municipalidade promoverá a coleta seletiva do lixo urbano, inclusive, instalando recipientes adequados em locais estratégicos da cidade.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('9d53920d-bf25-4ec4-bef8-41a4ed6d0a3f', 252, null),
    ('f7b2121a-aadf-4f0f-8518-800d20f854dd', 253, null),
    ('462042cc-81bb-495d-8b22-ae8319a047b1', 254, null),
    ('f427eed4-9008-464c-8472-89122ebbe170', 255, null),
    ('fedf2c5b-2767-4bdd-9575-a7719e5937de', 256, 'Art. 186. No desempenho do dever de proteção ao meio ambiente e combate à poluição, o Município deverá agir em colaboração com a Secretaria Estadual de Agricultura, o IBAMA e outros órgãos que atuem na área do meio ambiente, podendo fornecer transporte e combustível a estes órgãos.
A expressão “e outros órgãos que atuem na área do meio ambiente” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('97f22c71-6e3e-4e04-a1e5-7c050477efd1', 257, null),
    ('e5fc374a-e29d-43e9-87e8-6bae385e6556', 258, null),
    ('ea0a31f1-be7a-468f-b74a-00a475b3856c', 259, null),
    ('6337d6a6-38cf-49e6-92b2-f3b15602ec52', 260, null),
    ('5c62d117-a7a0-453c-9d35-f24ab0d2680b', 261, null),
    ('b622102f-c894-4750-b509-6ff2cd580fe7', 263, null),
    ('77a0d2d9-c85f-4fd5-9429-633a953d61a2', 264, null),
    ('936d200b-b9f0-46ff-9e7e-d629a516af1a', 265, null),
    ('3a92bf2d-21d6-46f2-a1d3-39fc29790e94', 266, null),
    ('3b2f1d2a-3374-4a03-adf0-ec2eeb209a0a', 267, null),
    ('06f8f3ca-6b15-4ad1-85d6-c41adc6351a0', 269, null),
    ('c68a4f54-7386-49d5-a456-e28183dd73a7', 270, null),
    ('a77e67ef-e53a-4bfa-986c-6a58456ec5e0', 271, null),
    ('0dfdda4a-8d84-488a-b849-0644274d90a6', 272, null),
    ('ff66c414-5f52-47c4-a855-8ef1e3044fdb', 273, U&'Art. 201. Compete ao Sistema Municipal de Saúde, nos termos da lei, além de outras atribuições:
I \2013 gestão, planejamento, coordenação, controle e avaliação da política municipal de saúde, estabelecida em consonância com o inciso IV do art. 198, através da Constituição do Conselho Municipal de Saúde;
II \2013 garantir a assistência integral à saúde, respeitadas as necessidades específicas de todos os segmentos da população;
III \2013 oferecer ao usuário do Sistema Municipal de Saúde, através de equipes multidisciplinares, todas as formas reconhecidas de tratamento e assistência, incluídas as práticas alternativas baseadas em experiências populares, às quais serão garantidos: informação, divulgação e apoio financeiro, mediante a criação de Postos de Atendimento, laboratórios e áreas de cultivo de plantas medicinais, bem como a aquisição de aparelhos, equipamentos e o estímulo ao conhecimento da fitoterapia, através de cursos, debates e seminários para a população em geral e, especificamente, para a rede municipal de ensino, garantindo efetiva liberdade de escolha ao usuário;
IV \2013 garantir, no que diz respeito à rede conveniada e/ou contratada:
a) a corresponsabilidade pela qualidade dos serviços prestados;
b) que a assistência prestada seja progressivamente substituída pela assistência direta dos serviços públicos.
V \2013 prestação de serviços de saúde, de vigilância sanitária e epidemiológica, incluído o de saúde do trabalhador, da mulher, da criança, além dos outros complementares de responsabilidade do sistema, coordenados com os sistemas municipais;
VI \2013 participar da formulação da política e da execução das ações de saneamento básico e proteção ao meio ambiente;
VII \2013 desenvolver política de recursos humanos que garanta:
a) plano único de cargos, carreiras e salários para todos os servidores do sistema, extensivo aos inativos;
b) desenvolvimento do servidor na carreira mediante programa de capacitação permanente;
c) isonomia salarial e de jornada de trabalho, por nível de escolaridade e natureza de função, entre as categorias de servidores do sistema;
c) ingresso na carreira exclusivamente por concurso público.
VIII \2013 garantir aos usuários o acesso ao conjunto das informações referentes às atividades desenvolvidas pelo sistema, assim como sobre os agravos individuais ou coletivos identificados;
IX - estabelecer normas, fiscalizar e controlar edificações, instalações, estabelecimentos, atividades, procedimentos, produtos, substâncias e equipamentos, que interfiram na saúde individual e coletiva, incluindo os referentes à saúde do trabalhador;
X - desenvolver ações de proteção ao meio ambiente, inclusive o do trabalho, garantindo:
a) medidas que visem à eliminação de riscos de acidentes e doenças do trabalho, de modo a garantir a saúde física e mental e a vida dos trabalhadores;
b) informações aos trabalhadores a respeito de atividades que comportem riscos à saúde e dos resultados das avaliações realizadas;
c) participação dos trabalhadores, através dos seus sindicatos, no controle das atividades das instituições que desenvolvam ações relativas à saúde;
d) nos ambientes de trabalho, com controles de riscos à vida e a saúde, em desacordo com o Código Sanitário é assegurado o direito de recusa à permanência em ambientes e locais, que coloquem a saúde do trabalhador em risco, sem perda do emprego e sem redução salarial;
e) participação dos sindicatos dos trabalhadores nas ações de vigilância sanitária nos locais de trabalho;
f) estabilidade no emprego àquele que sofrer acidentes de trabalho com perda irreparável e aos portadores de doenças do trabalho, garantindo-lhes a transferências para locais e atividades compatíveis com sua situação.
XI - formulação e implantação de política de atendimento integral à saúde da mulher, em todas as fases da sua vida, garantido pelo Poder Público o direito à autorregulação da fertilidade, com livre decisão da mulher ou do casal, tanto para exercer a procriação como para evitá-la, competindo ao Município, em seus diversos níveis administrativos, fornecer os recursos educacionais, científicos e assistenciais para assegurar o exercício deste direito, vedada qualquer forma coercitiva ou de indução por parte de instituições pública ou privada, é direito da mulher vítima de violência, inclusive de estupro, independentemente de idade, a assistência médica e psicológica até a recuperação;
XII - formulação e implantação de política de atendimento à saúde da criança, garantindo:
a) a execução de programa municipal de atendimento pré-natal, com acompanhamento da mulher, gestante e o desenvolvimento do feto em todas as etapas da gestação;
b) a execução de programa municipal de aleitamento materno, que compreenda entre outras medidas: a informação, o estímulo e as condições gerais para a sua prática;
c) o cumprimento dos dispositivos legais que obriguem às empresas em geral, a manterem lactários, berçários e creches para os filhos da mulher trabalhadora.
XIII - o Município se encarregará da execução de um programa permanente de criação de creches públicas, que atendam às seguintes diretrizes:
a) contribuir para o crescimento e desenvolvimento da criança, com individualidade, preservando suas características próprias e promovendo seu ajuste às normas da sociedade;
b) atentar para a necessidade de profissionais de saúde na avaliação do crescimento e desenvolvimento da criança, e, em casos especiais, encaminha-las ao Serviço Social;
c) -manter creches e pré-escolas em número suficiente ao atendimento da demanda de crianças, de zero a seis anos, residentes no Município.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: c) manter o número de creches equivalente ao número de crianças, e às suas necessidades.
XIV - manter, através dos órgãos públicos municipais, programa de informações às mães, sobre cuidados primários de saúde, especialmente no que se refere aos cuidados principais com a criança nos primeiros anos de vida, como: imunizações, crescimento e desenvolvimento, estímulo ao aleitamento materno, higiene, desnutrição e primeiros socorros, creches, hospitais, escolas, bem como noções de nutrição adequada à criança de acordo com a idade e peso.
Parágrafo único. O Município garantirá, através de seus órgãos públicos, o atendimento odontológico a todas as crianças, com aplicação de flúor, fornecimento de material e informações quanto à prevenção de cáries.'),
    ('266e79cd-d99c-4ce5-b262-baa0bb60b5e4', 274, null),
    ('f1fcd015-b5bf-4d39-b3be-a7a9f566a24f', 275, null),
    ('d4a4080c-db64-4939-8050-027202419f1c', 276, null),
    ('68017fc4-41b4-4ab1-9aa6-50c948e55b38', 277, null),
    ('83483eca-f430-4ed7-b78f-b3f1730250ac', 278, null),
    ('466cb0e0-d14f-4256-820b-769fa5701eda', 279, null),
    ('665b884c-503b-44c3-9f8d-86014387fe33', 280, null),
    ('03686f5e-b3f9-4aab-bb64-6d22b996901e', 281, 'Art. 206-A. A assistência social será prestada a quem dela necessitar, tendo por finalidade:
I - proteção à maternidade;
II - apoio à instituição familiar em penúria;
III - promoção de programas de apoio à menoridade desassistida ou carente;
IV - amparo à pessoa idosa;
V - a habilitação e reabilitação das pessoas portadoras de deficiência e a promoção de sua integração à vida comunitária;
VI - a promoção da integração ao mercado de trabalho;
VII - defesa da mulher, da infância e do idoso contra a violência;
VIII - prevenção contra a marginalidade, especialmente na infância e na adolescência;
IX - erradicação da miséria e da mendicância;
X - recuperação moral, física, social e psicológica do indivíduo desajustado;
XI - formação de cidadãos livres, responsáveis e úteis aos semelhantes.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('ce2f840c-ea9d-4d42-8c92-f2cdba21efec', 282, null),
    ('cce9debe-31bc-4280-9941-47fd5c00258e', 283, null),
    ('e4794cdf-99a3-4f37-adbb-34c148a94aca', 284, null),
    ('07b265d4-d4f1-48cf-a5f6-0b5340596135', 285, null),
    ('38f021da-6942-4511-a931-8e1f93d6f1c2', 286, U&'Art. 210. O dever do Município com a educação será efetivado mediante a garantia de:
I \2013 ensino fundamental, obrigatório e gratuito, inclusive para os que ao mesmo não tiverem acesso na idade própria;
II \2013 atendimento escolar especializado e gratuito às crianças e adolescentes portadores de necessidades especiais;
A expressão “deficientes” foi substituída por “portadores de necessidades especiais” pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
III \2013 atendimento educacional em creches e pré-escolas às crianças de zero a seis anos de idade;
IV \2013 acesso aos níveis mais elevados do ensino, da pesquisa e do aperfeiçoamento artístico àqueles que demonstrarem elevada capacidade intelectual ou artística;
Parágrafo único. REVOGADO.
Dispositivo revogado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020: Parágrafo único. O Município garantirá meios didáticos modernos, visando a atender especificamente os deficientes e superdotados.
V \2013 atendimento ao educando no ensino fundamental, através de programas suplementares de material didático escolar, transporte, alimentação e assistência à saúde;
VI \2013 destinação de recursos financeiros, materiais e pessoal necessários ao cumprimento dos princípios de qualidade e eficiência no ensino;
VII \2013 participação democrática da comunidade nas decisões pedagógicas e administrativas das unidades escolares;
VIII \2013 atendimento educacional especializado, pela rede regular de ensino, aos portadores de necessidades especiais e com altas habilidades;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
IX - ensino de jovens e adultos;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
X - oferta do ensino técnico formal e não formal, dentro da realidade do Município.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 1º. O acesso ao ensino obrigatório gratuito é direito público subjetivo, acionável mediante mandado de injunção.
§ 2º. O não oferecimento do ensino obrigatório pelo Município ou sua oferta irregular, importa em responsabilidade da autoridade competente.
§ 3º. Compete ao Poder Público recensear os educandos no ensino fundamental, fazer-lhes a chamada e zelar, junto aos pais ou responsáveis, pela frequência à escola.
§ 4º. O Município deverá promover a instalação de unidades escolares nas comunidades rurais de maior densidade, dando condições para o transporte regular dos professores.
§ 5º. O transporte escolar deverá ser dotado de veículos que atendam aos requisitos de segurança e conforto dos usuários, salvo em caso de emergência e por prazo limitado.'),
    ('68e20228-0261-4b8b-9689-fd1bff80ce13', 287, null),
    ('2747a628-4f2d-4d48-886b-dc40dd7274ad', 288, null),
    ('fa22c9e1-1d60-4055-be62-1c541b483ca0', 289, null),
    ('7ac7d841-d32f-4347-b103-f0a5f3de20d8', 290, null),
    ('a0cb4255-70cc-4950-928b-ae3c4c0fe8bd', 291, null),
    ('ae13178b-4e9d-434c-9b42-c5e9796c02db', 292, null),
    ('42cc4dca-c693-4664-a05e-89e2cbfc2ff3', 293, null),
    ('0a064612-6d87-4f1a-ac7f-45d093500f3e', 294, null),
    ('6840d829-291f-41aa-b74f-8b29cf1c3b4e', 295, null),
    ('df8f77a6-4580-4c97-a9bc-9ffa0993defd', 296, 'Art. 219. O Município estimulará as atividades culturais, promovendo e zelando principalmente por aquelas que forem consideradas tradições, usos e costumes de seus habitantes.
§ 1º. Ao Município compete suplementar, quando necessário, a legislação federal e estadual dispondo sobre a cultura.
§ 2º. Compete ao Município proteger os documentos, as obras e outros bens de valor histórico, artístico e cultural, os monumentos, as paisagens naturais notáveis e os sítios arqueológicos.
§ 3°. O Município estimulará o estudo de sua história, levando em conta a contribuição das diferentes culturas e etnias para a formação de seu povo.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: § 3º. O Poder Público Municipal poderá considerar de valor histórico, ou seja, dos valores históricos de nossa cidade, impedindo assim a destruição desses verdadeiros monumentos.
§ 4º. Será obrigação do Município a conservação de seu patrimônio histórico, obrigando-se na sua restauração após o tombamento pelo órgão competente.'),
    ('399b1e76-4cec-4361-a595-a73c2b7179c6', 297, null),
    ('21deec2a-480e-481f-b09f-eb0e588085c5', 298, null),
    ('e65cab9d-4b7c-4832-b9c8-8507c1b56f48', 299, null),
    ('0bc7dc52-7384-4a20-8637-3cebf661e6d1', 300, U&'Art. 223. É dever do Município e da sociedade promover, garantir e proteger toda manifestação cultural, assegurar plena liberdade de expressão e criação, incentivar e valorizar a produção e a difusão cultural por meio de:
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 223. É dever do Município:
I \2013 desapropriar edificações de valor histórico e arquitetônico, além do uso de outras formas de acautelamento e preservação do patrimônio cultural do Município;
II \2013 criar e manter com recursos próprios ou em cooperação com outras entidades, estados e União, bibliotecas públicas no Município, mantendo atualizado o seu acervo;
III - garantir o funcionamento do Conselho Municipal de Cultura, obedecendo para a sua constituição e competência, o previsto em Lei complementar;
IV - criar e manter arquivo do acervo histórico-cultural do Município;
V - proceder ao tombamento do patrimônio histórico, arquitetônico, paisagístico, artístico e ecológico do Município;
VI - criar e manter a Banda Municipal.
VII - aperfeiçoamento dos profissionais da cultura;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
VIII - criação e manutenção de espaços públicos equipados e acessíveis à população para diversas manifestações culturais;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
IX - incentivo e proteção ao artesanato local;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
X - incentivo ao intercâmbio cultural com outros municípios;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XI - defesa dos sítios de valor histórico, religioso, arqueológico, espeleológico e etnológico.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 1º. A sociedade poderá propor ao Poder Executivo a desapropriação prevista no inciso I.
§ 2º. Os danos e ameaças ao patrimônio histórico-cultural, artístico, paisagístico e ecológico serão punidos na forma da lei.
§ 3º. O Poder Público Municipal é responsável pela restauração adequada dos documentos, objetos, fotos, monumentos, imagens, imóveis e móveis que façam parte do patrimônio histórico-cultural do Município.'),
    ('d60dfffd-9e47-490d-a512-4302fdf8bba5', 301, null),
    ('69f1d418-d8f4-421f-8973-c2c7376972d5', 302, U&'Art. 225. O Município desenvolverá atividades físicas, através da realização de torneios esportivos e recreação, que visem a atender a todos, cultivando assim a prática saudável do convívio social.
§ 1º. O fomento às práticas desportivas formais e não formais será realizado por meio de:
I \2013 respeito à integridade física e mental do desportista;
II \2013 promoção de torneios esportivos, principalmente aqueles que são de nível educacional;
III \2013 criação das condições necessárias para garantir ao portador de necessidades especiais à prática desportiva terapêuticas ou competitiva;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: III \2013 criação das condições necessárias para garantir acesso dos deficientes à prática desportiva, terapêutica ou competitiva.
IV \2013 autonomia das entidades e associações;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
V \2013 destinação de recursos públicos para a promoção do desporto educacional, do portador de necessidades especiais e, em casos específicos, para a do desportista de alto rendimento;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
VI \2013 tratamento diferenciado para o desporto profissional e o amador;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
VII \2013 proteção e incentivo às manifestações desportivas de criação nacionais e olímpicas.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 2º. A prática do desporto é livre à iniciativa privada.
§3º. O Município poderá manter convênios com entidades e associações para a prática do desporto e do lazer, sobretudo, visando o apoio às comunidades mais carentes.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: § 3º. Toda escola pública municipal poderá ser dotada de estrutura esportiva, tais como quadra de esporte ou campo de futebol.'),
    ('ad2f086c-68e3-464e-9750-3433582a21f3', 303, null),
    ('c842b32c-3122-499e-8b45-58a2fc86d6ca', 304, null),
    ('d6eca2e9-1308-4828-b88c-fe7d7db3ceb9', 305, null),
    ('e08f4a2e-23b4-4a30-b3ea-d4fa8bd05f54', 306, null),
    ('ea395dfe-9621-43c3-84cf-153feb98bac7', 307, null),
    ('2600970f-110e-4045-8b18-100321e605cc', 308, null),
    ('d0e3dc2c-8c20-4123-85ee-2b6458b765c9', 309, null),
    ('d539be6b-e2a1-4306-9cdb-29bea6c5b7bc', 310, null),
    ('5111a341-f4f7-497c-9481-eea733123de7', 311, null),
    ('a9c21b9e-1a38-437d-8ac6-3cfce5e5a6d4', 312, null),
    ('2a12929e-a752-4470-9d43-06cb08fb7035', 313, null),
    ('e44acab1-03cc-4db4-b28a-3b17b2149b03', 314, null),
    ('d1095633-5623-4afc-a6c1-91c7b151eca7', 315, null),
    ('59b36bd4-2e18-4e43-9d52-c02d3c2162b3', 316, null),
    ('9b18ea81-6c94-4f40-8839-93016e8e5af4', 317, null),
    ('444079c0-b2bf-4763-9d36-3ee58472dd8f', 318, null),
    ('71ecd3a4-f64b-430c-b1a0-6bfcaff9b0a4', 319, null),
    ('bdb132b5-ecaf-4304-abc6-f5688f1a6b1b', 320, null),
    ('d6282463-64bc-4ee0-9600-e922974e2a00', 321, null),
    ('38ea801a-4260-41dc-b223-fdee0869e4b8', 322, null),
    ('768849c1-1fb3-474e-985d-cb11acc6cfc4', 323, null),
    ('e3d5eff8-89c0-4e52-b6b3-4c2e64126728', 324, null),
    ('4f78d812-108c-4255-a881-3933cae3df2e', 325, null),
    ('560f9a93-0a3a-43d4-acb8-7a1b5c26e19a', 326, null)
) as dados(id, ordem, texto)
where a.id = dados.id::uuid;

-- Cada artigo com letra conserva a hierarquia do seu artigo-base. Os IDs são fixos.
insert into public.lei_organica_artigos
  (id, titulo, capitulo, secao, artigo_numero, artigo_texto, ordem, updated_at)
values
    ('716ad937-b3f0-5ed3-beab-8b9bc8d4541b', 'TÍTULO II - Da Organização dos Poderes', 'CAPÍTULO I - Do Poder Legislativo', 'SEÇÃO I - Da Câmara Municipal', 1701, 'Art. 17-A. A Câmara Municipal reunir-se-á, anualmente, na sede do Município, de 1º de fevereiro a 30 de junho e de 1º de agosto a 15 de dezembro.
§1º. As reuniões marcadas para essas datas serão transferidas para o primeiro dia útil subsequente, quando recaírem em sábados, domingos ou feriados.
§2º. A sessão legislativa não será interrompida sem a aprovação do projeto de lei de diretrizes orçamentárias.)
§3º. A Câmara Municipal se reunirá em sessões ordinárias, extraordinárias, especiais ou solenes, conforme dispuser o seu Regimento Interno.
§4º. A convocação extraordinária da Câmara Municipal far-se-á:
I - pelo Prefeito, quando este a entender necessária;
II - pelo Presidente da Câmara, para o compromisso e a posse do Prefeito e do Vice-Prefeito;
III - pelo Presidente da Câmara ou a requerimento da maioria dos membros da Casa, em caso de urgência ou interesse público relevante;
IV - pela Comissão Representativa da Câmara, conforme previsto no art. 40 desta Lei Orgânica.
§5º. Na sessão extraordinária, a Câmara Municipal somente deliberará sobre a matéria para a qual foi convocada.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 17, now()),
    ('4a7e4b76-d8bd-548e-b9ab-449de6b27ba0', 'TÍTULO II - Da Organização dos Poderes', 'CAPÍTULO I - Do Poder Legislativo', 'SEÇÃO I - Da Câmara Municipal', 1702, 'Art. 17-B. Salvo disposição constitucional e desta Lei Orgânica em contrário, as deliberações de Câmara Municipal e de suas Comissões serão tomadas por maioria dos votos, presente a maioria absoluta de seus membros.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 18, now()),
    ('4ebc383f-faa9-556a-a734-6c84a5af2694', 'TÍTULO II - Da Organização dos Poderes', 'CAPÍTULO II - Do Poder Executivo', 'SEÇÃO IV - Das Atribuições do Prefeito', 7901, 'Art. 79-A. A transmissão do cargo ao novo Prefeito Municipal, compreende, além dos atos tradicionais de assinatura de termos, à apresentação dos seguintes documentos:
I - orçamento do Município para o exercício;
II - demonstrativos dos saldos disponíveis transferidos de uma administração para outra, da seguinte forma:
a) - termo de conferência de saldo em caixa;
b) - termo de verificação de saldos em bancos;
c) - relação de valores pertencentes a terceiros sob a guarda da Prefeitura.
III - demonstrativos dos restos a pagar, referentes aos exercícios anteriores;
IV - relação das despesas realizadas e não empenhadas;
V - demonstrativo da dívida fundada interna;
VI - relação dos compromissos financeiros de longo prazo;
VII - inventário dos bens patrimoniais;
VIII - inventário dos bens de consumo existentes em almoxarifado;
IX - inventário da situação dos servidores municipais;
X - livros da Tesouraria, conciliação bancária e extratos das contas correntes, junto a instituições financeiras;
XI - relação de balanços e balancetes não apresentados ao Tribunal de Contas dos Municípios;
XII - relação das ações judiciais em andamento onde o Município figure como parte ou tenha interesse.
§ 1º. Recebidos os documentos mencionados neste artigo, o Prefeito empossado procederá a sua verificação, apresentando-os posteriormente à Câmara Municipal, juntamente com o parecer sobre a exatidão dos mesmos.
§ 2º. A não apresentação, ou apresentação com falhas, dos documentos, mencionados neste artigo, torna responsável o Prefeito transmitente pela omissão do Prefeito empossado, quando essa omissão resultar de desconhecimento de informações que deveriam constar dos documentos citados.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 119, now()),
    ('7a0f5cf0-94c1-5614-8185-4c77fc5ff3b2', 'TÍTULO III - Da Organização do Governo Municipal', 'CAPÍTULO IV - Das Obras e Serviços Municipais', null, 10701, 'Art. 107-A. Incumbe ao Poder Público, na forma da lei, diretamente ou sob regime de concessão ou permissão, sempre através de licitação, a prestação de serviços públicos.
Parágrafo único - A lei disporá sobre:
I - o regime das empresas concessionárias e permissionárias de serviços públicos, o caráter especial de seu contrato e de sua prorrogação, bem como as condições de caducidade, fiscalização e rescisão da concessão ou permissão;
II - os direitos dos usuários;
III - política tarifária;
IV - a obrigação de manter serviço adequado.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 158, now()),
    ('6f477f33-9f37-54af-82c4-886b105b82fc', 'TÍTULO III - Da Organização do Governo Municipal', 'CAPÍTULO V - Dos Bens Municipais', null, 10901, 'Art. 109-A. Os bens do Município têm as seguintes categorias:
I - os de uso comum do povo, tais como as estradas municipais, as vias urbanas, as praças, os parques e jardins e demais logradouros públicos, e ainda as águas superficiais ou subterrâneas, fluentes, emergentes e em depósito existentes no seu território e não pertencentes à União ou ao Estado;
II - os de uso especial, tais como edifícios e terrenos, os veículos, máquinas, móveis e equipamentos aplicados a serviço ou estabelecimento público municipal;
III - os dominicais, que constituem o patrimônio disponível do Poder Público Municipal.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 161, now()),
    ('54715d74-709c-5782-bd66-f4a79f2d76b4', 'TÍTULO III - Da Organização do Governo Municipal', 'CAPÍTULO V - Dos Bens Municipais', null, 10902, 'Art. 109-B. Os bens patrimoniais do Município deverão ser classificados pela sua natureza e em relação a cada serviço.
Parágrafo único. Deverá ser feita, anualmente, a conferência da escrituração patrimonial com os bens existentes e, na prestação de contas de cada exercício, será incluído o inventário de todos os bens municipais.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 162, now()),
    ('16db4cf2-e763-509f-b955-be80d627ad4b', 'TÍTULO III - Da Organização do Governo Municipal', 'CAPÍTULO VII - Dos Atos Municipais', 'SEÇÃO I - Da Publicidade', 13101, 'Art. 131-A. O Prefeito fará publicar:
I - mensalmente, por edital, o movimento de caixa do mês anterior;
II - mensalmente, o balancete resumido da receita e da despesa;
III - mensalmente, os montantes de cada um dos tributos arrecadados e os recursos recebidos;
IV - anualmente, até o dia 15 de abril, pelo órgão oficial do Município, as contas da administração, constituídas dos balanços financeiro, patrimonial e orçamentário e demonstração das variações patrimoniais, em forma sintética.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 188, now()),
    ('94d26db4-ffc9-5cd5-9074-90b98fa0b341', 'TÍTULO IV - Da Administração Financeira e Tributária', 'CAPÍTULO V - Do Orçamento', null, 14801, 'Art. 148-A. As entidades autárquicas e fundacionais do Município, depois de aprovados por lei, terão seus orçamentos aprovados por decreto executivo.
§ 1º. Os orçamentos das entidades referidas neste artigo vincular-se-ão ao orçamento do Município, pela inclusão:
a) como receita, salvo disposição legal em contrário, do saldo positivo previsto entre totais das receitas e despesas;
b) como subvenção econômica, na receita do orçamento da beneficiária, salvo disposição legal em contrário, do saldo negativo previsto entre os totais das receitas e das despesas.
§ 2º. Os investimentos ou inversões financeiras do Município, realizadas por intermédio das entidades aludidas neste artigo, serão classificadas como receita de capital destas e despesas de transferência de capital daquele.
§ 3º. As previsões para depreciação serão computadas para efeito de apuração do saldo líquido das mencionadas entidades.
§ 4º. Os orçamentos das autarquias municipais serão publicados como complemento do orçamento do Município.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 206, now()),
    ('19b0fc71-e6f6-5d1d-92e6-c636639fea6e', 'TÍTULO IV - Da Administração Financeira e Tributária', 'CAPÍTULO V - Do Orçamento', null, 14901, 'Art. 149-A. As entidades autárquicas e fundacionais do Município, depois de aprovados por lei, terão seus orçamentos aprovados por decreto executivo.
§ 1º. Os orçamentos das entidades referidas neste artigo vincular-se-ão ao orçamento do Município, pela inclusão:
a) como receita, salvo disposição legal em contrário, do saldo positivo previsto entre totais das receitas e despesas;
b) como subvenção econômica, na receita do orçamento da beneficiária, salvo disposição legal em contrário, do saldo negativo previsto entre os totais das receitas e das despesas.
§ 2º. Os investimentos ou inversões financeiras do Município, realizadas por intermédio das entidades aludidas neste artigo, serão classificadas como receita de capital destas e despesas de transferência de capital daquele.
§ 3º. As previsões para depreciação serão computadas para efeito de apuração do saldo líquido das mencionadas entidades.
§ 4º. Os orçamentos das autarquias municipais serão publicados como complemento do orçamento do Município.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 208, now()),
    ('00dd6fb2-9993-5c36-859b-89234f211fe1', 'TÍTULO IV - Da Administração Financeira e Tributária', 'CAPÍTULO V - Do Orçamento', null, 14902, 'Art. 149-B. Serão abertos por decreto executivo:
I - depois de autorizados por lei:
a) os créditos suplementares, destinados a reforço de dotação orçamentária;
b) os créditos especiais, destinados a despesas para as quais não haja dotação orçamentária específica;
II - independentemente de autorização em lei, os créditos extraordinários, dos quais deverá o Prefeito dar imediato conhecimento à Câmara.
§ 1º. O decreto que abrir qualquer dos créditos adicionais referidos neste artigo deverá indicar a importância e espécie do crédito e classificação da empresa, até onde for possível.
§ 2º. Os créditos adicionais e extraordinários não poderão ter vigência além do exercício financeiro em que forem autorizados, salvo se o ato de autorização for promulgado nos últimos quatro meses daquele exercício, caso em que, reabertos nos limites dos seus saldos, poderão vigorar até a término do exercício financeiro subsequente.
§ 3º. A abertura de crédito suplementar ou especial depende da existência de recursos disponíveis para prover a despesa, e será precedida de exposição justificada. Consideram-se recursos para o fim deste parágrafo, desde que não comprometidos:
a) o superávit financeiro apurado em balanço patrimonial do exercício anterior, entendendo-se como tal superávit, a diferença positiva entre o ativo financeiro e o passivo financeiro, conjugando-se ainda os saldos dos créditos vinculados;
b) os recursos provenientes de excesso de arrecadação, prevista e realizada, considerando-se, ainda, a tendência do exercício e deduzida, daquele saldo, a importância dos créditos extraordinários abertos no exercício;
c) os recursos resultantes de anulação parcial ou total de dotações orçamentárias ou de créditos adicionais autorizados em lei;
d) o produto de operações de crédito autorizadas na forma que juridicamente possibilite ao Poder Executivo autorizá-las.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 209, now()),
    ('e1cc74e5-2007-5d23-b3b5-13bd19a38318', 'TÍTULO IV - Da Administração Financeira e Tributária', 'CAPÍTULO V - Do Orçamento', null, 14903, 'Art. 149-C. Se, no curso do exercício financeiro a execução orçamentária demonstrar possibilidade de déficit superior a dez por cento do total da receita estimada, o Prefeito deverá propor à Câmara as medidas necessárias para restabelecer o equilíbrio orçamentário.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 210, now()),
    ('d75905e1-44b4-54f4-b39f-7ecbcb4313f4', 'TÍTULO IV - Da Administração Financeira e Tributária', 'CAPÍTULO V - Do Orçamento', null, 14904, 'Art.149-D. As operações de crédito por antecipação da receita autorizada no orçamento anual não excederão a quarta parte da receita estimada para o exercício financeiro, e até trinta dias depois do encerramento deste serão obrigatoriamente liquidadas.
Parágrafo único. A lei que autorizar operação de crédito para liquidação em exercício financeiro subsequente fixará, desde logo, as dotações que hajam de ser incluídas no orçamento anual, para os respectivos serviços de juros, amortização e resgate durante o prazo de liquidação.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 211, now()),
    ('b9165be2-cf20-55c0-b0e0-567ff240d83d', 'TÍTULO V - Da Ordem Econômica e Social', 'CAPÍTULO II - Do Desenvolvimento Econômico', 'SEÇÃO I - Do Estímulo à Industria, Comercio e Agricultura', 16501, 'Art. 165-A. É obrigatória, para a instalação de qualquer indústria, a concessão, pelo Município, do competente alvará de funcionamento, sem o qual não poderá ser instalada.
Parágrafo único. A concessão do alvará de licença para toda empresa, que trabalhe com produtos tóxicos ou potencialmente nocivos à saúde pública ou ao meio ambiente, fica condicionada ao parecer do Conselho Municipal de Saúde ou do Meio Ambiente, conforme o caso.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 228, now()),
    ('dde4e8e6-d738-537c-8953-ab7f715b6bcc', 'TÍTULO V - Da Ordem Econômica e Social', 'CAPÍTULO II - Do Desenvolvimento Econômico', 'SEÇÃO I - Do Estímulo à Industria, Comercio e Agricultura', 16502, 'Art. 165-B. A implantação de indústria de grande porte no Município obedecerá aos seguintes requisitos:
I - ser instalada em local apropriado, vedada a instalação às margens de rios, lagos, córregos ou lagoas;
II - ter infraestrutura capaz de receber e tratar os resíduos industriais, visando à preservação do meio ambiente e da saúde.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 229, now()),
    ('849cecef-875f-52d3-8fe4-45e0ca1c3674', 'TÍTULO V - Da Ordem Econômica e Social', 'CAPÍTULO II - Do Desenvolvimento Econômico', 'SEÇÃO I - Do Estímulo à Industria, Comercio e Agricultura', 16503, 'Art. 165-C. Fica proibida a instalação ou permanência em área urbana do Município, próxima a setores residenciais e hospitais, de estabelecimento que tenha por finalidade a exploração, o armazenamento ou a comercialização de gás liquefeito de petróleo, sem a observância das normas de segurança exigidas pela legislação pertinente.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 230, now()),
    ('e1990540-eebf-5703-9a66-cf92b816d1d9', 'TÍTULO V - Da Ordem Econômica e Social', 'CAPÍTULO II - Do Desenvolvimento Econômico', 'SEÇÃO I - Do Estímulo à Industria, Comercio e Agricultura', 16504, 'Art. 165-D. Todos os produtos e materiais produzidos no Município deverão conter, obrigatoriamente, em suas embalagens a expressão: "Município de Piracanjuba - GO".
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 231, now()),
    ('f7bd9046-64b6-5d82-9064-5ea3cad56a44', 'TÍTULO V - Da Ordem Econômica e Social', 'CAPÍTULO II - Do Desenvolvimento Econômico', 'SEÇÃO I - Do Estímulo à Industria, Comercio e Agricultura', 16601, 'Art. 166-A. O Município exercerá permanente vigilância nos estabelecimentos públicos ou privados que depositem, comercializem ou armazenem produtos químicos tóxicos, determinando os locais onde tais atividades devem ser exercidas, proibida a instalação daqueles em áreas urbanas próximas a residências, culturas ou mananciais.
Parágrafo único. Para os fins deste artigo, o Município controlará a venda e o uso de agrotóxicos, determinando a necessidade da prescrição do receituário agronômico ou sanitário.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 233, now()),
    ('14efc2c5-02bf-56dd-9955-9a0b1e7c8ceb', 'TÍTULO V - Da Ordem Econômica e Social', 'CAPÍTULO II - Do Desenvolvimento Econômico', 'SEÇÃO III - Do Turismo', 17101, 'Art. 171-A. Aliado a segmentos envolvidos no setor, o Município definirá a política de turismo, mediante planos integrados e permanentes e estímulo à pesquisa e à produção artesanal individual ou coletiva.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 239, now()),
    ('14549fb4-011d-542c-9700-3595d24a055c', 'TÍTULO V - Da Ordem Econômica e Social', 'CAPÍTULO III - Da Política Urbana e Habitação', null, 17501, 'Art. 175-A. O Município promoverá, de acordo com sua política urbana, dentro das disposições do Plano Diretor, programas de habitação popular aos carentes do Município.
Parágrafo único. São metas do Município:
I - facilitar o acesso às pessoas carentes a lotes urbanos dotados, no mínimo, com infraestrutura básica;
II - apoiar, com assistência técnica, projetos comunitários e associativos de construção de moradias e serviços;
III - urbanizar e legalizar as áreas ocupadas por população de baixa renda, passíveis de urbanização;
IV - estimular a iniciativa privada, que contribuir para o aumento da oferta de moradias compatíveis com a capacidade econômica da população.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 244, now()),
    ('bbe07f2b-17a1-5c27-a924-15401adee7ba', 'TÍTULO V - Da Ordem Econômica e Social', 'CAPÍTULO IV - Do Transporte Coletivo', null, 18001, 'Art. 180-A. A empresa que disponha de transporte coletivo próprio para seus empregados, inclusive trabalhadores rurais, subordina-se às normas municipais a que se refere este Capítulo.
Parágrafo único. A exploração direta, pelo Poder Público, da atividade de transporte, não isenta o mesmo do cumprimento das normas estabelecidas neste capítulo.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 250, now()),
    ('62d66271-846e-574e-8e13-c3809108ea4e', 'TÍTULO V - Da Ordem Econômica e Social', 'CAPÍTULO V - Do Meio Ambiente', null, 19101, 'Art. 191-A. Cumpre ao Município exigir a utilização de práticas conservacionistas, que assegurem a potencialidade produtiva do solo e coibir o uso das queimadas como técnica de manejo agrícola ou com outras finalidades ecologicamente inadequadas.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 262, now()),
    ('e881f002-8e68-5ebf-84be-1f376956ee18', 'TÍTULO V - Da Ordem Econômica e Social', 'CAPÍTULO VII - Da Saúde, Assistência Social e Previdência', null, 19601, 'Art. 196-A. Sempre que possível, o Município promoverá:
I - formação de consciência sanitária individual nas primeiras idades, através do ensino fundamental;
II - serviços hospitalares e dispensários, cooperando com a União e o Estado, bem como com a iniciativa privada e filantrópica;
III - combate às moléstias contagiosas e infectocontagiosas;
IV - combate ao uso de tóxicos e de substâncias que causem dependência física ou psíquica, bem como a prevenção, através de campanhas educativas, junto às escolas e entidades filantrópicas e religiosas;
V - programas de apoio à odontologia preventiva;
VI - pronto atendimento com os serviços de ambulância.
Parágrafo único. Compete ao Município suplementar, se necessário, a legislação federal e estadual que disponham sobre regulamentação, fiscalização e controle de ações e serviços de saúde, que constituem sistema único.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.', 268, now());

-- Uma linha criada depois do backup pode ter ocupado uma das posições reservadas.
do $ordem$
begin
  if exists (
    select 1 from public.lei_organica_artigos group by ordem having count(*) > 1
  ) then
    raise exception 'Lei Orgânica: a ordenação final contém posições duplicadas.';
  end if;
end;
$ordem$;

commit;
