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
    ('32c43fde-776d-4f97-b82c-70566b76ec5d', 11, 10, '9239fb7b23df64ce5508bdfc04f9b61f'),
    ('69ac4405-e0bd-4c84-8aab-55df13f9b9cf', 18, 19, '40ecca33d36936cbad92e363ece38d5f'),
    ('8cf515ab-f9f6-4876-b490-bd0ea5f06200', 19, 20, 'dd7433f335c32cea155be9b0cd10ce91'),
    ('375a65b8-b04f-45ee-99ef-3c01433e1755', 20, 21, 'b667a5c7f254812aa8d9be9909278c55'),
    ('823acb8b-e9da-4600-9a3e-ba3379cd243b', 21, 22, '6f95d6957fa18ebf7369900bcaec7925'),
    ('f73fa6d7-7321-4b80-9d92-0fa62d415268', 23, 24, '99b003a3b8e9a0c2c8e653c45d0124c6'),
    ('c8e679de-72b4-448c-91c5-ddd89c5b17c1', 27, 28, '7107ed7a971e543930d4a5324bf3fd1b'),
    ('24635ffe-a20e-45fe-8415-49eb581af9a1', 35, 54, 'a2a30d8c327e8870b1ae77b19ed11665'),
    ('7c11b73d-f771-4281-a13b-ddb514c95cf2', 39, 58, 'be0e924cbf6a135886a51f4dd1007b92'),
    ('333362a2-0db5-4605-94a9-273f09347e05', 40, 59, 'c82dabb5d41d41edf92b2edefcafdbb3'),
    ('df63592c-3627-4556-88e3-6a104225c0a8', 45, 64, '566fc6ec347b10533e0c3733a71a818c'),
    ('30812110-eeab-4721-a596-638b4af954b8', 48, 67, '622beaf1f89ae4b259f64d20a6c81e24'),
    ('75213474-e15b-43c2-929e-d719ec2ef108', 50, 69, '35ef719dd061be2921f506a004cb5d8d'),
    ('98492896-abe3-46dd-8cfe-6a6f3f27701b', 63, 102, 'bac2dd277984cd36e5017cccf2af11ff'),
    ('b7eb9727-02eb-4cec-a658-2ce5b591a5c7', 82, 122, 'a0d5abb161c5315a2dda4d8f44ddb704'),
    ('0f2c22df-6b94-4f16-99da-c9ab932b9a66', 83, 123, '84a2371d0ceb108133b8669cdc0947c5'),
    ('b94171c1-9daa-4af5-8812-911340dcf3a9', 93, 133, '00788fff4afb8023b6dc89260769b5b9'),
    ('e4e18bdb-0f00-4f51-b4c4-e8930e015cf4', 98, 138, '175abeeb407217e048d4ab5e5465b77d'),
    ('c5c56a92-aec2-4e18-a25b-07bb4449db24', 100, 150, '322583fd5fc8272e43d26c43414aa6cc'),
    ('fe9ccd2c-b9f3-4398-a30c-d046092c5dbc', 104, 154, '1fbe464ddfc52dc961833a4c8b4a7168'),
    ('8ed5efdd-70d8-4f95-9a3f-37e409d6724f', 109, 160, 'fc65b2324ee60d91eab350d711421ff8'),
    ('f85a2520-bbbe-4bcd-bd20-c11874166bab', 111, 164, '957875fb2992abb0a41d8d916e5db49f'),
    ('2240dd51-ebef-478e-95bf-6a6c8b269559', 115, 168, '835c9502e7743c75fa2ee2becc1144e4'),
    ('aebaf57c-8015-4dd1-b628-f3f90f2b0d56', 120, 173, '2e5cf0c7959279825d429732da782299'),
    ('4508b087-5e3e-4eb5-b689-3e9de1f637dc', 121, 177, '6ede02ec1988e8378aedc0073aa23b42'),
    ('68829a22-5eac-445e-bee5-962bb1569be6', 126, 182, 'ca85ec75f3c9036b581524db31c10f2e'),
    ('b4c22219-984a-4277-8a84-c0b5d9c15412', 127, 183, '95d8a97e15bf105f64dad31b57a299a7'),
    ('4721376b-b374-4c5b-95c7-3be81d9af382', 132, 189, '8d981625c2bac9394713bdcd3b9d1984'),
    ('175afc74-70c9-4938-8c5a-8dfc011e9279', 133, 190, '741975708c95a1a99def079cebdddbc3'),
    ('b0d7619a-acee-4779-adda-178f66d1abbb', 136, 193, '35339b1eb9fe3a2cd37d348bbf6434ee'),
    ('bf5ce3ce-8117-4baa-8c17-dd3042bb6bec', 138, 195, '78de34c3c5a6e4deee506a57336a12f6'),
    ('dc8e084a-1129-4c61-88a7-804e3f7eb1f0', 139, 196, 'bfde2faf57433824d3ae3af0228a0c57'),
    ('56687028-f833-48cb-a13a-96c55500a418', 148, 205, '244fa265d110c4356794bfdd64dd6de0'),
    ('49ed3da4-5986-4963-97f2-c4a9e29bcbe6', 149, 207, 'be5a799fef63706bb11785b149839624'),
    ('71b47609-aa89-4c83-bc91-72dd4bc06e94', 150, 212, '252649ef2ed6e75c3c97e33c84c891ac'),
    ('fe594180-9d2e-42ea-bc60-098b9d36b061', 152, 214, 'a997cdb71d1fcafd775118579fa40aa7'),
    ('6db793e9-e6dd-4560-b44c-8e298d800cd0', 153, 215, '1eac9dcf3205b00135cb3d890c38d051'),
    ('cbe548fb-2676-4d55-9d08-d553ae6997c3', 154, 216, '274c50ddd8fea3ece928b892d100692c'),
    ('10a62eaf-e5d4-4ba8-a45c-9f6ac0baad8b', 155, 217, '0025be5c0e10da0ad133a176a5c47fcd'),
    ('19b6d2b6-dd26-485e-b581-ec07178c2c1d', 156, 218, 'e854b555ee3bc78ecfc634d96e2bbc06'),
    ('79722edb-bb26-4501-aa7e-9b814b1f1a7e', 157, 219, '341362b6b1f72a62c7568ce39a364e67'),
    ('8ef94cf3-8b0b-4229-9acb-735362a02737', 158, 220, '16fc71181ee0fdae473335be6a972229'),
    ('ad876ef4-e5d9-4545-9a35-85ab580089e5', 159, 221, 'd74e379499fcf42f293f916524561034'),
    ('28c766e1-d115-456e-8851-32e49d21922c', 160, 222, '012b67ebe0dba9e062856dcf1484a845'),
    ('6a786878-2d6f-4023-a4ab-d24acb2428ad', 161, 223, '1bc0f1d605d4b8c2fc84b06f1b589a6e'),
    ('314c4361-4759-4975-8657-e15c7f7eba5e', 162, 224, '332652dd0bf55355e7aa8cbbfb70410c'),
    ('278bc1ee-e958-4d9d-add3-9055f8c836ea', 163, 225, 'f88013d33338ee2222f01dae7650d4a5'),
    ('e4552c0e-88a3-4dc8-af70-67a35c93432f', 164, 226, 'e748df3ad81c4579f44c4712a8272077'),
    ('3849869b-7f44-4937-8040-41ac10cc008b', 165, 227, '4225ed9ceef95feb7993ac8657edb0d7'),
    ('249cf35a-cc8d-4f0e-a6ee-655992189f33', 166, 232, '27ed1a4aae15eee74dad216b2d290187'),
    ('9a2d71bc-fce2-43fa-ab0d-602d89c2472f', 167, 234, '6e15727a5639abcb5b970d89d486a7c0'),
    ('9ac3747d-063b-455e-8e8b-bf5d9f12a90e', 168, 235, '1cc002942126b04489a1c3c61ae81a3a'),
    ('0694f1dd-4870-4151-a9b5-0d68970eff76', 169, 236, '0a56478bdcb792f7cce1c82b2afee45b'),
    ('ff7eeca8-b65d-40f8-bc1e-4ec0223ed3f3', 170, 237, 'c00025b8a4d0fef542fe88a64fb19606'),
    ('a3fe1954-620d-45d0-8f60-913e0e137026', 171, 238, '5c5cd3ae506bdf3f3ae7fe676e7202ac'),
    ('f3d8fe63-c5c0-4d52-9b6d-5e9b4b79b5d6', 172, 240, 'acda9bf40afb8649f918761405effe6e'),
    ('5c2b0fab-6992-4f56-909f-65624f6a15c4', 173, 241, '7c5ff3ac47a8d1e0e71ed5a841763931'),
    ('efab72cd-7f2d-4d94-8b23-c2dfa49610fa', 174, 242, 'e337eb3900ec295419b084289b1d9d2a'),
    ('df993dff-8d50-4ae4-974f-d99bc9d3c68f', 175, 243, '1c9bc38f9ea26cd3c30fb7d2bb21c3a1'),
    ('763de939-4ef5-41ed-8957-d4cee649ba00', 176, 245, '4504e1303e331fdcbc0f3a623ca8c394'),
    ('8f5fa911-ee12-4bcb-a056-24e02310abd1', 177, 246, '66d347698115b59546572fb8cf672f1a'),
    ('c0816a81-d180-47df-abc2-4b3406a40fa4', 178, 247, 'f8178e74717a6cd9e18d2382963a43c4'),
    ('5d0ee40d-0820-4e17-a3df-8bb443868b7a', 179, 248, '7634b7cde17d7713dd9726174fcb801f'),
    ('9f9ba5e7-03c3-4e46-a205-b6b2905c1332', 180, 249, 'a30374d0755a9248ef5080f07486cfb8'),
    ('19b42aa6-daae-40b9-8daa-54730e2aa25a', 181, 251, '58458d97db6609440d5ad7dc719acbfe'),
    ('9d53920d-bf25-4ec4-bef8-41a4ed6d0a3f', 182, 252, 'd81aec1a410b308830ccbe70050a0af3'),
    ('f7b2121a-aadf-4f0f-8518-800d20f854dd', 183, 253, '89f5a5362fc3b18558bc818cc77e4816'),
    ('462042cc-81bb-495d-8b22-ae8319a047b1', 184, 254, '9d3a9cbbb4d5545a478e15a13adebfe9'),
    ('f427eed4-9008-464c-8472-89122ebbe170', 185, 255, 'f611dc91aad37fec7b459700c44c8924'),
    ('fedf2c5b-2767-4bdd-9575-a7719e5937de', 186, 256, 'f34079173350a1765b34fbb74d296aa5'),
    ('97f22c71-6e3e-4e04-a1e5-7c050477efd1', 187, 257, '6cd20c3519c3339a115c1bded9b3e59f'),
    ('e5fc374a-e29d-43e9-87e8-6bae385e6556', 188, 258, '36f07fceadc83a0db894bc3b2e0af401'),
    ('ea0a31f1-be7a-468f-b74a-00a475b3856c', 189, 259, '49e720e4e8092d4f61c562e687e64f61'),
    ('6337d6a6-38cf-49e6-92b2-f3b15602ec52', 190, 260, '744d91ac73d003783152febaeaf072d6'),
    ('5c62d117-a7a0-453c-9d35-f24ab0d2680b', 191, 261, '6add2b13d4a14423e1bd86bce4732b45'),
    ('b622102f-c894-4750-b509-6ff2cd580fe7', 192, 263, 'd820cda1be684ea43be04ebbfb93fa57'),
    ('77a0d2d9-c85f-4fd5-9429-633a953d61a2', 193, 264, '2ded5a35fa7c3f7159386de5900ecad5'),
    ('936d200b-b9f0-46ff-9e7e-d629a516af1a', 194, 265, '965cfd41812035fa3fc0753c02962361'),
    ('3a92bf2d-21d6-46f2-a1d3-39fc29790e94', 195, 266, '946ee4c8278a1ec769ecc0ad2d2c4220'),
    ('3b2f1d2a-3374-4a03-adf0-ec2eeb209a0a', 196, 267, 'db6c687e37fedfb011702abab8602b32'),
    ('06f8f3ca-6b15-4ad1-85d6-c41adc6351a0', 197, 269, '2d432f82a6af413f8cad3c18ebf837b0'),
    ('c68a4f54-7386-49d5-a456-e28183dd73a7', 198, 270, '8fbf36e7fcadd4f83d9ae9ce19cea643'),
    ('a77e67ef-e53a-4bfa-986c-6a58456ec5e0', 199, 271, '71656f502959253f840beb4914d56592'),
    ('0dfdda4a-8d84-488a-b849-0644274d90a6', 200, 272, '3e2e377ecf781c6710fabb0c984d1d54'),
    ('ff66c414-5f52-47c4-a855-8ef1e3044fdb', 201, 273, '3320a451e447e524a9aad84f291fc9ae'),
    ('266e79cd-d99c-4ce5-b262-baa0bb60b5e4', 20101, 274, 'ce4eb87cff45a63726ba562c47d78bbe'),
    ('f1fcd015-b5bf-4d39-b3be-a7a9f566a24f', 20102, 275, 'e3d0d58b64be6e8fa56c9d00c8d8a598'),
    ('d4a4080c-db64-4939-8050-027202419f1c', 202, 276, 'dc3bd4d8c64c4d5b737bcc0f1433986b'),
    ('68017fc4-41b4-4ab1-9aa6-50c948e55b38', 203, 277, '2fb8a5a6065346c925754407c8277e19'),
    ('83483eca-f430-4ed7-b78f-b3f1730250ac', 204, 278, '28d5e62840c90d29145ff96963cda8bb'),
    ('466cb0e0-d14f-4256-820b-769fa5701eda', 205, 279, '8149389f3d9e60431670d022b4798564'),
    ('665b884c-503b-44c3-9f8d-86014387fe33', 206, 280, '1eb3a92d64564ffab2190e90e6f1a9c9'),
    ('03686f5e-b3f9-4aab-bb64-6d22b996901e', 20601, 281, '4e7f72800b63719df4bb7ab3ca98d66d'),
    ('ce2f840c-ea9d-4d42-8c92-f2cdba21efec', 20602, 282, 'c01117465a8963a4180b061bcf16f867'),
    ('cce9debe-31bc-4280-9941-47fd5c00258e', 207, 283, 'f2bc627677d2f7a0da6f12c854df3faa'),
    ('e4794cdf-99a3-4f37-adbb-34c148a94aca', 208, 284, '6ed9da53aad033582e43d4dec54e5959'),
    ('07b265d4-d4f1-48cf-a5f6-0b5340596135', 209, 285, '7ffb7202b91217a282625b1bc53eab7c'),
    ('38f021da-6942-4511-a931-8e1f93d6f1c2', 210, 286, 'ee0229dda4937f543c85f6fbb5e29807'),
    ('68e20228-0261-4b8b-9689-fd1bff80ce13', 211, 287, 'bbaa7d97a0af2e0df2649fca705af184'),
    ('2747a628-4f2d-4d48-886b-dc40dd7274ad', 212, 288, '152670f1f365bd91b7c2567896e2e19d'),
    ('fa22c9e1-1d60-4055-be62-1c541b483ca0', 213, 289, '77bd22584e5656fa02c73dc23b9239b5'),
    ('7ac7d841-d32f-4347-b103-f0a5f3de20d8', 214, 290, 'e464d642406444b2fc1a9928605d715c'),
    ('a0cb4255-70cc-4950-928b-ae3c4c0fe8bd', 215, 291, 'd03a91c292c664d86bf1c5247d28f61d'),
    ('ae13178b-4e9d-434c-9b42-c5e9796c02db', 216, 292, 'f6a37ebb6fedba5cf8894eeb16cb8e7d'),
    ('42cc4dca-c693-4664-a05e-89e2cbfc2ff3', 217, 293, '54d40003d77415a1fb112ecc045e3c4a'),
    ('0a064612-6d87-4f1a-ac7f-45d093500f3e', 218, 294, '45208fd0c246df3b885b6231a8d604af'),
    ('6840d829-291f-41aa-b74f-8b29cf1c3b4e', 21801, 295, '4c99be2adf60ba0cb809a6cbfcfdb2c3'),
    ('df8f77a6-4580-4c97-a9bc-9ffa0993defd', 219, 296, '764b53c654e39f08e6a9e26d1e4a569a'),
    ('399b1e76-4cec-4361-a595-a73c2b7179c6', 220, 297, '2696d298514cb876bdfc9e385f44fe33'),
    ('21deec2a-480e-481f-b09f-eb0e588085c5', 221, 298, 'e29e652d36f98e40734a2ca7e2f6466a'),
    ('e65cab9d-4b7c-4832-b9c8-8507c1b56f48', 222, 299, '3fc5bf16e60b535a6e67bc2485a92b0f'),
    ('0bc7dc52-7384-4a20-8637-3cebf661e6d1', 223, 300, '2f9c360fa8c23c50fed9ec4a31d8bbe4'),
    ('d60dfffd-9e47-490d-a512-4302fdf8bba5', 224, 301, '6563380c1ff0d5e543ca961cad16b92c'),
    ('69f1d418-d8f4-421f-8973-c2c7376972d5', 225, 302, '6b9cb94fedfb4afc8a5970c8ab2287b5'),
    ('ad2f086c-68e3-464e-9750-3433582a21f3', 226, 303, 'fdcf8be52ffb7cc118b8df4f2f556162'),
    ('c842b32c-3122-499e-8b45-58a2fc86d6ca', 227, 304, 'c37f671310bf3e5e30cf5c542caf6d8e'),
    ('d6eca2e9-1308-4828-b88c-fe7d7db3ceb9', 228, 305, 'fac0a5715277846b214957e7ad91b398'),
    ('e08f4a2e-23b4-4a30-b3ea-d4fa8bd05f54', 229, 306, 'f65ffbc27a2bef499ff88af5cf30b460'),
    ('ea395dfe-9621-43c3-84cf-153feb98bac7', 230, 307, 'aedd3f1422dc9c09b1fb65114fcbc094'),
    ('2600970f-110e-4045-8b18-100321e605cc', 231, 308, '9207e2974d7deb59ed2971e6b37337b0'),
    ('d0e3dc2c-8c20-4123-85ee-2b6458b765c9', 232, 309, 'b5e3171df53af7ff40f2bc9d3863628a'),
    ('d539be6b-e2a1-4306-9cdb-29bea6c5b7bc', 233, 310, 'd078203f0fe9706555de14b58685bfea'),
    ('5111a341-f4f7-497c-9481-eea733123de7', 9001, 311, 'e28f7c8625a4ddaf911197fae49bb613'),
    ('a9c21b9e-1a38-437d-8ac6-3cfce5e5a6d4', 9002, 312, '4f065f5b52a2e04c3f37e5574748f8d3'),
    ('2a12929e-a752-4470-9d43-06cb08fb7035', 9003, 313, '4eb91a3366653a7d5f0a79c4824570bc'),
    ('e44acab1-03cc-4db4-b28a-3b17b2149b03', 9004, 314, '71657e274ce7f15efc70671adfea2599'),
    ('d1095633-5623-4afc-a6c1-91c7b151eca7', 9005, 315, '6ffbae9012104724d3749ac07ff10aff'),
    ('59b36bd4-2e18-4e43-9d52-c02d3c2162b3', 9006, 316, '3d98fe58b46b3863096454f81912981f'),
    ('9b18ea81-6c94-4f40-8839-93016e8e5af4', 9007, 317, '00f01246ba314ac286939a2902dbe555'),
    ('444079c0-b2bf-4763-9d36-3ee58472dd8f', 9008, 318, 'b3cd7a97ad249818f5ee762ae5a9d390'),
    ('71ecd3a4-f64b-430c-b1a0-6bfcaff9b0a4', 9009, 319, '21c99117a973a09cd806df0002d5c50c'),
    ('bdb132b5-ecaf-4304-abc6-f5688f1a6b1b', 9010, 320, 'e51ce30ee8c80e2ef0a96a69c5bc9b51'),
    ('d6282463-64bc-4ee0-9600-e922974e2a00', 9011, 321, '0e7e7ee8a73257884f7a6a1d43ea80d3'),
    ('38ea801a-4260-41dc-b223-fdee0869e4b8', 9012, 322, 'b468ad1ed3ec3e0e8de979949239b308'),
    ('768849c1-1fb3-474e-985d-cb11acc6cfc4', 9013, 323, '4d7cc5b4a052085aba94ed3b60cc9f04'),
    ('e3d5eff8-89c0-4e52-b6b3-4c2e64126728', 9014, 324, '4f0e25b99ea5af8df792efda03173452'),
    ('4f78d812-108c-4255-a881-3933cae3df2e', 9015, 325, '9e8e187c4f8a20a63af68d0507904837'),
    ('560f9a93-0a3a-43d4-acb8-7a1b5c26e19a', 9016, 326, 'f2ceead7667a32369ae2a9326e379289'),
    ('716ad937-b3f0-5ed3-beab-8b9bc8d4541b', 1701, 17, '3a19cfeb58101e6aad67c9779b248022'),
    ('4a7e4b76-d8bd-548e-b9ab-449de6b27ba0', 1702, 18, 'd733025e8d02eeceb356c1d4ac7da2bd'),
    ('4ebc383f-faa9-556a-a734-6c84a5af2694', 7901, 119, 'e38d35c5b7dcc4502e690b07be37a4dd'),
    ('7a0f5cf0-94c1-5614-8185-4c77fc5ff3b2', 10701, 158, 'd6ef4c49d517f77cd88a0e782bb6ff85'),
    ('6f477f33-9f37-54af-82c4-886b105b82fc', 10901, 161, 'e219a71c55fdb8095d8862a8aad081ca'),
    ('54715d74-709c-5782-bd66-f4a79f2d76b4', 10902, 162, '4d399efb86d22e962195a2367f81e92c'),
    ('16db4cf2-e763-509f-b955-be80d627ad4b', 13101, 188, '790f06372086f4a8432113fbefe68241'),
    ('94d26db4-ffc9-5cd5-9074-90b98fa0b341', 14801, 206, '5fa32630bed5714978dc5d8746ea206c'),
    ('19b0fc71-e6f6-5d1d-92e6-c636639fea6e', 14901, 208, '2d495e9ff2e101255c6bd636c9aaa331'),
    ('00dd6fb2-9993-5c36-859b-89234f211fe1', 14902, 209, '34187479dad83d93ebce82c6fe15ab02'),
    ('e1cc74e5-2007-5d23-b3b5-13bd19a38318', 14903, 210, '0e270ff34c5f3a9f9c8357ffb1e252d1'),
    ('d75905e1-44b4-54f4-b39f-7ecbcb4313f4', 14904, 211, '07e55f3ed09393e1a4db407d0700a2b2'),
    ('b9165be2-cf20-55c0-b0e0-567ff240d83d', 16501, 228, 'e9b510b43896e2604a81e989c01132be'),
    ('dde4e8e6-d738-537c-8953-ab7f715b6bcc', 16502, 229, '3f42e70f35faa4993f78290d5f9ead5f'),
    ('849cecef-875f-52d3-8fe4-45e0ca1c3674', 16503, 230, '3f97d722047fcf4b9c9d60e5a8935b5f'),
    ('e1990540-eebf-5703-9a66-cf92b816d1d9', 16504, 231, '8746d65c88997860a3b56a6164f959c9'),
    ('f7bd9046-64b6-5d82-9064-5ea3cad56a44', 16601, 233, 'a5a84ad32973209d153d910f8f40eb80'),
    ('14efc2c5-02bf-56dd-9955-9a0b1e7c8ceb', 17101, 239, '83069a35943936ebd6e82810e76351e9'),
    ('14549fb4-011d-542c-9700-3595d24a055c', 17501, 244, '228b42f9a8fda47646bbb14d08bc119d'),
    ('bbe07f2b-17a1-5c27-a924-15401adee7ba', 18001, 250, 'c872b520f7191f03fd7e4d9204cb7346'),
    ('62d66271-846e-574e-8e13-c3809108ea4e', 19101, 262, 'c8a2c09105d5c2f96d2ca81d8c1a3d1a'),
    ('e881f002-8e68-5ebf-84be-1f376956ee18', 19601, 268, '5f31aaf2f31a9256d8c0d1fa255d9eb5')
  ) as esperado(id, numero, ordem, hash_texto)
  left join public.lei_organica_artigos a on a.id = esperado.id::uuid
  where a.id is null
     or a.artigo_numero is distinct from esperado.numero
     or a.ordem <> esperado.ordem
     or md5(a.artigo_texto) <> esperado.hash_texto
  limit 1;

  if found then
    raise exception 'Lei Orgânica: artigo % ausente ou divergente antes da reversão.', divergente;
  end if;
end;
$guarda$;

-- Exclui apenas os artigos inseridos por esta migration.
delete from public.lei_organica_artigos
where id in (
  '716ad937-b3f0-5ed3-beab-8b9bc8d4541b',
  '4a7e4b76-d8bd-548e-b9ab-449de6b27ba0',
  '4ebc383f-faa9-556a-a734-6c84a5af2694',
  '7a0f5cf0-94c1-5614-8185-4c77fc5ff3b2',
  '6f477f33-9f37-54af-82c4-886b105b82fc',
  '54715d74-709c-5782-bd66-f4a79f2d76b4',
  '16db4cf2-e763-509f-b955-be80d627ad4b',
  '94d26db4-ffc9-5cd5-9074-90b98fa0b341',
  '19b0fc71-e6f6-5d1d-92e6-c636639fea6e',
  '00dd6fb2-9993-5c36-859b-89234f211fe1',
  'e1cc74e5-2007-5d23-b3b5-13bd19a38318',
  'd75905e1-44b4-54f4-b39f-7ecbcb4313f4',
  'b9165be2-cf20-55c0-b0e0-567ff240d83d',
  'dde4e8e6-d738-537c-8953-ab7f715b6bcc',
  '849cecef-875f-52d3-8fe4-45e0ca1c3674',
  'e1990540-eebf-5703-9a66-cf92b816d1d9',
  'f7bd9046-64b6-5d82-9064-5ea3cad56a44',
  '14efc2c5-02bf-56dd-9955-9a0b1e7c8ceb',
  '14549fb4-011d-542c-9700-3595d24a055c',
  'bbe07f2b-17a1-5c27-a924-15401adee7ba',
  '62d66271-846e-574e-8e13-c3809108ea4e',
  'e881f002-8e68-5ebf-84be-1f376956ee18'
);

-- Restaura os textos, as ordens e os instantes de atualização do backup.
update public.lei_organica_artigos as a
set artigo_texto = coalesce(dados.texto, a.artigo_texto),
    ordem = dados.ordem,
    updated_at = dados.atualizacao::timestamptz
from (values
    ('32c43fde-776d-4f97-b82c-70566b76ec5d', 10, '2026-03-01T03:53:03.927495+00:00', U&'Art. 11. Cabe privativamente ao Município as seguintes atribuições:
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
Dispositivo revogado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020: a) - para aprovação de loteamento urbano deverá ser exigida prévia instalação de rede de iluminação pública.
X \2013 promover a proteção do patrimônio histórico, cultural, artístico, turístico e paisagístico local, observada a legislação e a ação fiscalizadora federal e estadual;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: X \2013 promover a proteção do patrimônio histórico-cultural local, observada a legislação e a ação fiscalizadora federal e estadual;
XI \2013 dispor sobre administração, utilização e alienação dos bens públicos;
XII \2013 atuar prioritariamente no ensino fundamental e pré-escolar;
XIII \2013 recensear os educandos no ensino, fazer-lhes a chamada e zelar, junto aos pais ou responsáveis, pela frequência à escola;
XIV \2013 aplicar, anualmente, nunca menos de 25% (vinte e cinco por cento) da receita resultante de impostos, compreendida a proveniente de transferências, na manutenção e desenvolvimento do ensino, atendidos os princípios estabelecidos nas Constituições Federal e Estadual;
XV - executar obras de:
a) abertura, pavimentação e conservação de vias;
b) drenagem pluvial;
c) construção e conservação de pontes, estradas, parques, jardins e hortos florestais;
d) construção e conservação de estradas vicinais;
e) edificação e conservação de prédios públicos municipais.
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
    ('69ac4405-e0bd-4c84-8aab-55df13f9b9cf', 19, '2026-03-01T03:53:03.927495+00:00', U&'Art. 18. Cabe à Câmara Municipal, com a sanção do Prefeito, dispor sobre as matérias de competência ao Município e especialmente:
I \2013 legislar sobre os assuntos de interesse local, inclusive suplementando a legislação federal e estadual;
II \2013 legislar sobre tributos municipais, seu lançamento, arrecadação e normatização da receita não tributárias, bem como autorizar isenções e anistias fiscais e a remissão de dívidas;
A expressão “seu lançamento, arrecadação e normatização da receita não tributária” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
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
XVIII \2013 criar órgãos permanentes necessários à execução dos serviços públicos locais, inclusive autarquias, fundações e constituição de empresas públicas e sociedade de economia mista;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
XIX \2013 exercer, com auxílio do Tribunal de Contas dos Municípios, a fiscalização financeira, orçamentária, operacional e patrimonial do Município.
XX \2013 instituição de feriados municipais nos termos da legislação federal.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('8cf515ab-f9f6-4876-b490-bd0ea5f06200', 20, '2026-03-01T03:53:03.927495+00:00', U&'Art. 19. À Câmara Municipal compete, privativamente, as seguintes atribuições:
I \2013 eleger sua Mesa e suas Comissões, bem como destituí-las na forma regimental;
A expressão “e suas Comissões” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
II \2013 elaborar o Regimento Interno;
III \2013 dispor sobre sua organização, funcionamento e polícia, respeitadas as Constituições Federal e Estadual e esta Lei Orgânica, criação, extinção e provimento dos cargos e funções de sua estrutura organizacional, respeitadas as regras concernentes a remuneração ou subsídio e limites de dispêndios com pessoal, expressas no art. 37, incisos X e XI, e art. 169, da Constituição Federal;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: III \2013 organizar seus serviços administrativos;
IV \2013 receber o compromisso dos Vereadores, do Prefeito e do Vice-Prefeito e dar lhes posse;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: IV \2013 dar posse ao Prefeito e ao Vice-Prefeito, conhecer de sua renúncia e afastá-los definitivamente do exercício do cargo;
V - conceder licenças:
a) ao Prefeito e ao Vice-Prefeito, para se afastarem temporariamente dos respectivos cargos;
b) aos Vereadores, nos casos permitidos;
c) ao Prefeito, para se ausentar do Município por tempo superior a quinze dias ou para o exterior em qualquer prazo;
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
a) a autoridade convocada enviará, até três dias úteis antes do seu comparecimento, exposição sobre as informações pretendidas;
b) o Secretário Municipal ou Autoridade equivalente poderá comparecer à Câmara Municipal ou perante suas Comissões, por sua iniciativa ou mediante entendimento com a presidência respectiva, para expor assunto relevante de suas atribuições.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XI \2013 convocar os Secretários Municipais para prestarem informações sobre matéria de sua competência;
XII \2013 representar ao Procurador Geral da Justiça, mediante aprovação da maioria simples de seus membros, contra o Prefeito, o Vice-Prefeito e Secretários Municipais, pela prática de crime contra a Administração Pública, que tiver conhecimento;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: XII \2013 autorizar referendo e plebiscito;
XIII \2013 requerer a intervenção estadual no Município, nos casos previstos no art. 61, da Constituição Estadual;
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
    ('375a65b8-b04f-45ee-99ef-3c01433e1755', 21, '2026-03-01T03:53:03.927495+00:00', 'Art. 20. Compete, exclusivamente, à Câmara Municipal conceder título de cidadão honorário, ou conferir homenagem a pessoas que comprovadamente tenham prestado relevantes serviços ao Município, ou nele se destacado pela atuação exemplar na vida pública e particular, mediante decreto legislativo, aprovado pelo voto de, no mínimo, dois terços de seus membros
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 20. Cabe, ainda, à Câmara, conceder título de cidadão honorário a pessoas que reconhecidamente tenham prestado serviços ao Município, mediante decreto legislativo, aprovado pelo voto de no mínimo, dois terços de seus membros.'),
    ('823acb8b-e9da-4600-9a3e-ba3379cd243b', 22, '2026-03-01T03:53:03.927495+00:00', 'Art. 21. A Câmara Municipal reunir-se-á em sessões preparatórias, a partir das 19:00h., do dia 1º de janeiro, no primeiro ano da legislatura, para a posse de seus membros e eleição da Mesa.
§ 1º. A posse ocorrerá em sessão solene, que se iniciará independentemente de número, sob a Presidência do Vereador com maior grau de instrução escolar e, em havendo empate neste critério, sob a Presidência do mais idoso dentre esses.
§ 2º. O Vereador que não tomar posse na sessão prevista, no parágrafo anterior, deverá fazê-lo dentro do prazo de quinze dias do início do funcionamento normal da Câmara, sob pena de perda do mandato, salvo motivo justo, aceito pela maioria absoluta dos membros da Casa.
§ 3º. No ato da posse e ao término do mandato, os Vereadores deverão fazer declaração de seus bens, as quais ficarão arquivadas na Câmara, constando das respectivas atas o seu resumo.
§ 4º. Imediatamente à posse, os Vereadores se reunirão sob a Presidência daquele escolhido, conforme regramento anterior, e havendo maioria absoluta dos membros da Câmara, elegerão os componentes da Mesa, que serão automaticamente empossados.
§ 5º. Na eleição da Mesa, será considerado eleito o candidato, a qualquer dos cargos, que obtiver a maioria dos sufrágios. Os candidatos a um mesmo cargo, que obtiverem igual número de votos, concorrerão a um segundo escrutínio e se persistir o empate, será empossado o mais idoso.
§ 6º. Observado as determinações deste artigo, inexistindo número legal, o Vereador escolarmente mais instruído, dentre os presentes, ou mais idoso, numa segunda opção, permanecerá na Presidência e convocará sessões diárias até que seja eleita a Mesa.
§ 7º. O mandato da Mesa Diretora terá a duração de dois anos, facultada a recondução para o mesmo cargo, ainda, que na mesma legislatura.
§ 8º. A eleição para renovação da Mesa Diretora será realizada na última sessão ordinária do segundo ano da legislatura, e a Mesa eleita será automaticamente empossada no dia 1º de janeiro do ano subsequente ao da eleição.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 21. No primeiro ano de cada legislatura, no dia 1º de janeiro, às dezenove horas, em sessão solene de instalação, independentemente do número, sob a presidência do Vereador mais votado dentre os presentes, os Vereadores prestarão compromisso e tomarão posse.
§1º - O Vereador que não tomar posse, na sessão prevista neste artigo, deverá fazê-lo no prazo de quinze dias, salvo motivo justo aceito pela Câmara.
§2º - No ato da posse, os Vereadores desincompatibilizar-se-ão. Na mesma ocasião, e ao término do mandato, deverão fazer declaração de seus bens, a qual será transcrita em livro próprio, constando de ata o seu resumo.'),
    ('f73fa6d7-7321-4b80-9d92-0fa62d415268', 24, '2026-03-01T03:53:03.927495+00:00', 'Art. 23. A Câmara fixará, através de lei de sua iniciativa, até trinta dias antes da eleição municipal, os subsídios do Prefeito, do Vice-Prefeito, dos Secretários Municipais, do seu Presidente e de seus membros, para vigorar na legislatura subsequente, observado o que dispõem as Constituições Federal e Estadual e esta Lei Orgânica.
§ 1º. A remuneração do Prefeito Municipal não poderá ultrapassar, anualmente, vinte por cento da média da receita do Município nos dois últimos anos, excluídas desta as resultantes de operações de crédito a qualquer título e as auferidas pela administração indireta, inclusive pelas fundações e pelas autarquias.
§ 2º. Em nenhuma hipótese a remuneração do Prefeito poderá ser fixada em valor inferior a dez por cento da dos Deputados Estaduais, caso em que poderá ultrapassar o limite do parágrafo anterior.
§ 3º. O valor do subsídio dos Vereadores será fixado na forma desta lei e com observância aos limites estabelecidos na Constituição Federal.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 23. O mandato de Vereador será remunerado, na forma fixada pela Câmara Municipal, em cada legislatura, para a subsequente, estabelecido como limite máximo o valor percebido como remuneração, em espécie, pelo Prefeito, na forma do art. 29, inciso V, da Constituição Federal.
§ 1º - Fica assegurado aos Agentes Políticos do Município de Piracanjuba, o direito à percepção do décimo terceiro salário no mesmo valor do subsídio do mês de dezembro de cada ano. (Declarado Inconstitucional pela Adin Nº200904233299.)
§ 2º. O Vereador que se ausentar, injustificadamente, a 2/5 (dois quinto) das sessões ordinárias mensais, terá sua remuneração reduzida a 50% (cinquenta por cento).'),
    ('c8e679de-72b4-448c-91c5-ddd89c5b17c1', 28, '2026-03-01T03:53:03.927495+00:00', U&'Art. 27. Perderá o mandato o Vereador:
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
§ 5º. Extingue-se o mandato e assim será declarado pelo Presidente da Câmara, quando ocorrer falecimento ou renúncia, por escrito, do Vereador e nos casos de infração ao disposto no artigo anterior.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('24635ffe-a20e-45fe-8415-49eb581af9a1', 54, '2026-03-01T03:54:11.961087+00:00', 'Art. 35. A Câmara Municipal reunir-se-á, anualmente, na sede do Município, de 1º de fevereiro a 30 de junho e de 1º de agosto a 15 de dezembro.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 35. Independentemente da convocação, a sessão legislativa anual desenvolve se de 1º de fevereiro a 30 de junho e de 1º de agosto a 31 de dezembro.'),
    ('7c11b73d-f771-4281-a13b-ddb514c95cf2', 58, '2026-03-01T03:54:11.961087+00:00', U&'Art. 39. A Câmara terá comissões permanentes e temporárias, constituídas na forma e com as atribuições previstas no respectivo Regimento Interno ou no ato de que resultar a sua criação.
§1°. Em cada comissão será assegurada, tanto quanto possível, a representação proporcional dos partidos ou dos blocos parlamentares que participam da Câmara.
§2º. Às comissões, em razão da matéria de sua competência, cabem:
I \2013 realizar audiências públicas com entidades da sociedade civil;
II convocar Secretários Municipais ou ocupantes de cargos da mesma natureza, para prestarem informações sobre assuntos inerentes às suas atribuições;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: II convocar Secretários Municipais para prestarem informações sobre assuntos inerentes às suas atribuições;
III Exercer, no âmbito de sua competência, a fiscalização dos atos do Poder Executivo e da administração indireta.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Iacompanhar, junto ao Governo, os atos de regulamentação, velando por sua completa adequação;
IV \2013 receber petições, reclamações, representações ou queixas de qualquer pessoa contra atos ou omissões das autoridades ou entidades públicas;
V - emitir parecer sobre projeto de lei, cujas matérias sejam de sua competência.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Vacompanhar junto à Prefeitura a elaboração da proposta orçamentária, bem como a sua posterior execução;
VI - solicitar depoimento de qualquer autoridade ou cidadão;
VII \2013 discutir e votar projeto de lei que dispensar, na forma do Regimento Interno, a competência do Plenário, salvo se houver recurso de um terço dos membros da Câmara.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: VII apreciar programas de obras, planos nacionais, regionais e setoriais de desenvolvimento e sobre eles emitir parecer.
§ 3º. As Comissões Temporárias, criadas por deliberação do Plenário, serão destinadas ao estudo de assuntos específicos, investigação de possíveis irregularidades, na administração pública, e a representação da Câmara em congressos, solenidades ou outros atos públicos.'),
    ('333362a2-0db5-4605-94a9-273f09347e05', 59, '2026-03-01T03:54:11.961087+00:00', U&'Art. 40. As Comissões Parlamentares de Inquérito, que terão poderes de investigação próprios das autoridades judiciais, além de outros previstos no Regimento Interno, serão criadas pela Câmara, mediante requerimento de um terço de seus membros, para apuração de fato determinado, e por prazo certo, sendo suas conclusões, se for o caso, encaminhadas ao Ministério Público, para que este promova a responsabilidade civil ou criminal dos infratores.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 40. As Comissões Especiais de Inquérito terão poderes de investigação próprios das autoridades judiciais, além de outros previstos no Regimento da Casa, e serão criadas pela Câmara, com aprovação da maioria absoluta dos Vereadores, e mediante requerimento de um terço dos seus membros, para apuração de fato determinado e por prazo certo, sendo suas conclusões, se for o easo, encaminhadas ao Ministério Público para que promova a responsabilidade civil ou criminal dos infratores.
§1°. As Comissões Parlamentares de Inquérito, no interesse da investigação poderão:
A expressão “Especiais” foi substituída por “Parlamentares” pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
I proceder a vistoria e levantamentos nas repartições públicas municipais e entidades descentralizadas, onde terão livre ingresso e permanência e requisitar de seus responsáveis a exibição de documentos e a prestação dos esclarecimentos necessários;
A expressão “e requisitar de seus responsáveis a exibição de documentos e a prestação dos esclarecimentos necessários” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
II - transportar-se aos lugares onde se fizer mister a sua presença, ali realizando os atos que lhes competirem.
§2º. No exercício de suas atribuições poderão, ainda, as Comissões Parlamentares de Inquérito, por intermédio de seu Presidente:
A expressão “Especiais” foi substituída por “Parlamentares" pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
I \2013 determinar as diligências que reputarem necessárias;
II requerer a convocação de Secretário Municipal ou autoridades equivalentes;
A expressão “autoridades equivalentes” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
III \2013 tomar o depoimento de quaisquer autoridades, intimar testemunhas e inquiri-las, sob compromisso;
IV - proceder às verificações contábeis em livros, papéis e documentos dos órgãos da administração direta e indireta.
§ 3º. Nos termos do art. 3º, da Lei Federal nº 1.579, de 18 de março de 1952, as testemunhas serão intimadas na forma da legislação penal e, em caso de não comparecimento sem'),
    ('df63592c-3627-4556-88e3-6a104225c0a8', 64, '2026-03-01T03:54:11.961087+00:00', 'Art. 45. As leis delegadas serão elaboradas pelo Prefeito, que deverá solicitar a delegação à Câmara Municipal.
§ 1º. Os atos de competência privativa da Câmara, a matéria reservada à lei complementar e as leis orçamentárias não serão objeto de delegação.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: § 1º. Não serão objeto de delegação os atos de competência exclusiva da Câmara Municipal, a matéria reservada à Lei Complementar e a legislação sobre planos plurianuais, diretrizes orçamentárias e orçamentos.
§2º. A delegação ao Prefeito terá a forma de resolução da Câmara Municipal, que especificará seu conteúdo e os termos de seu exercício.'),
    ('30812110-eeab-4721-a596-638b4af954b8', 67, '2026-03-01T03:54:11.961087+00:00', U&'Art. 48. Compete privativamente ao Prefeito a iniciativa dos projetos de lei que disponham sobre:
I \2013 criação, extinção ou transformação de cargos, funções ou empregos públicos na administração direta e autárquica;
II \2013 fixação ou aumento de remuneração dos servidores;
III - servidores públicos, seu regime jurídico, provimento de cargos, estabilidade e aposentadoria;
Redação dada pela Emenda à Lei Orgânica nº18, de 10 de dezembro de 2020. Redação original: III regime jurídico, provimento de cargos, estabilidade e aposentadoria dos servidores;
IV - matéria orçamentária e a que autorize a abertura de créditos ou conceda auxílios, prêmios e subvenções.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: V organização administrativa, matéria tributária, orçamentária e pessoal da administração;
V criação, estruturação e atribuições das secretarias e dos órgãos da administração pública.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Veriação, estruturação e atribuições dos órgãos da administração pública municipal;'),
    ('75213474-e15b-43c2-929e-d719ec2ef108', 69, '2026-03-01T03:54:11.961087+00:00', 'Art. 50. Não será admitido aumento da despesa prevista:
I nos projetos de iniciativa popular, e nos de iniciativa exclusiva do Prefeito Municipal, ressalvados, neste caso, os projetos de leis orçamentárias;
II nos projetos sobre organização dos serviços administrativos da Câmara Municipal.
Redação dada pela Emenda à Lei Orgânica n°18, de 10 de dezembro de 2020. Redação original: Art. 50. Não será admitido aumento da despesa prevista nos projetos sobre organização dos serviços administrativos da Câmara Municipal.'),
    ('98492896-abe3-46dd-8cfe-6a6f3f27701b', 102, '2026-03-01T03:56:09.964409+00:00', 'Art. 63. O Prefeito e o Vice-Prefeito prestarão compromisso, tomarão posse e assumirão o exercício na sessão solene de instalação da Câmara Municipal, no dia 1º de janeiro do ano subsequente ao da eleição.
§ 1º. Se, decorridos dez dias da data fixada para a posse, o Prefeito ou o Vice Prefeito, salvo motivo de força maior, não tiver assumido o cargo, este será declarado vago.
§ 2º. Enquanto não ocorrer a posse do Prefeito, assumirá o Vice-Prefeito, e, na falta ou impedimento deste, o Presidente da Câmara.
§ 3º. No ato da posse e ao término do mandato, o Prefeito e o Vice-Prefeito farão declaração pública de seus bens, as quais serão transcritas em livro próprio, constando de ata o seu resumo.
§ 4º. REVOGADO.'),
    ('b7eb9727-02eb-4cec-a658-2ce5b591a5c7', 122, '2026-03-01T03:56:09.964409+00:00', 'Art. 82. São infrações político-administrativas do Prefeito as previstas em lei federal.
Parágrafo único. O Prefeito será julgado pela prática de infrações político administrativas, perante a Câmara Municipal.'),
    ('0f2c22df-6b94-4f16-99da-c9ab932b9a66', 123, '2026-03-01T03:56:09.964409+00:00', U&'Art. 83. São condições essenciais para a investidura no cargo de Secretário Municipal:
I - ser brasileiro;
II \2013 maior de vinte e um anos;
III - estar no exercício dos direitos políticos;
IV - ser eleitor no Município, pelo menos há três anos.'),
    ('b94171c1-9daa-4af5-8812-911340dcf3a9', 133, '2026-03-01T03:56:09.964409+00:00', U&'Art. 93. A delimitação da zona urbana será definida por lei, observando-se o estabelecido no Plano Diretor.
§ 1º. O Plano Diretor incluirá necessariamente:
I \2013 programa de expansão urbana;
II \2013 programa de uso do solo urbano;
III \2013 programa de dotação urbana, equipamentos urbanos e comunitários;
IV \2013 instrumentos e suporte jurídico de ação do Poder Público, especialmente os Códigos de Posturas Municipais e o de Obras e Edificações, além de normas de preservação do meio ambiente natural e construído.
§2º. O Prefeito Municipal responderá, pessoalmente, pelas distorções na aplicação do Plano Diretor, na forma das leis penal e civil, inclusive por crime de responsabilidade.'),
    ('e4e18bdb-0f00-4f51-b4c4-e8930e015cf4', 138, '2026-03-01T03:56:09.964409+00:00', U&'Art. 98. A Administração Pública direta e indireta autárquica e fundacional de qualquer dos Poderes do Município obedecerá aos princípios da legalidade, impessoalidade, moralidade, publicidade e eficiência e, também, ao seguinte:
I \2013 os cargos, empregos e funções públicas são acessíveis aos brasileiros que preencham os requisitos estabelecidos em lei, assim como aos estrangeiros, na forma da lei;
II \2013 a investidura em cargo ou emprego público depende de aprovação prévia em concurso público de provas ou de provas e títulos, de acordo com a natureza e a complexidade do cargo ou emprego, na forma prevista em lei, ressalvadas nomeações para cargo em comissão, declarado em lei de livre nomeação e exoneração;
III \2013 o prazo de validade do concurso público será de até dois anos, prorrogável uma vez, por igual período;
IV \2013 durante o prazo improrrogável previsto no edital de convocação, aquele aprovado em concurso público de provas ou de provas e títulos será convocado, com prioridade sobre novos concursados, para assumir cargo ou emprego na carreira;
V - as funções de confiança, exercidas exclusivamente por servidores ocupantes de cargo efetivo, e os cargos emissão, a serem preenchidos por servidores de carreira nos casos, condições e percentuais mínimos previstos em lei, destinam-se apenas às atribuições de direção, chefia e assessoramento;
VI \2013 é garantido ao servidor público civil o direito à livre associação sindical;
VII \2013 o direito de greve será exercido nos termos e nos limites definidos em lei complementar federal;
VIII \2013 a lei reservará percentual dos cargos e empregos públicos para pessoas portadoras de deficiência e definirá os critérios de sua admissão;
IX \2013 a lei estabelecerá os casos de contratação por tempo determinado para atender à necessidade temporária de excepcional interesse público;
X - a remuneração dos servidores públicos e o subsídio de que trata o § 4º, do art. 39, da Constituição Federal, somente poderão ser fixados ou alterados por lei específica, observada a iniciativa privativa em cada caso, assegurada revisão geral anual, sempre na mesma data e sem distinção de índices;
XI - a remuneração e o subsídio dos ocupantes de cargos, funções e empregos públicos da administração direta, autárquica e fundacional, dos membros de qualquer dos Poderes do Município, dos detentores de mandato eletivo e dos demais agentes políticos e os proventos, pensões ou outra espécie remuneratória, percebidos cumulativamente ou não, incluídas as vantagens pessoais ou de qualquer outra natureza, não poderão exceder o subsídio mensal, em espécie, dos Ministros do Supremo Tribunal Federal, aplicando-se como limite o subsídio do Prefeito Municipal;
XII \2013 os vencimentos dos cargos do Poder Legislativo não poderão ser superiores aos pagos pelo Poder Executivo;
XIII - é vedada a vinculação ou equiparação de quaisquer espécies remuneratórias para o efeito de remuneração de pessoal do serviço público;
XIV \2013 os acréscimos pecuniários percebidos por servidor público não serão computados nem acumulados, para fins de concessão de acréscimos ulteriores, sob o mesmo título ou idêntico fundamento;
XV - o subsídio e os vencimentos dos ocupantes de cargos e empregos públicos são irredutíveis, ressalvado o disposto nos incisos XI e XIV, deste artigo, e nos arts. 39, § 4º, 150, II; 153, III e 153, § 2º, I, da Constituição Federal;
XVI - é vedada a acumulação remunerada de cargos públicos, exceto, quando houver compatibilidade de horários, observado em qualquer caso o disposto no inciso XII:
a) a de dois cargos de professor;
b) a de um cargo de professor com outro técnico ou científico;
c) a de dois cargos ou empregos privativos de profissionais de saúde, com profissões regulamentadas.
XVII \2013 a proibição de acumular estende-se a empregos e funções, e abrange autarquias, empresas públicas, sociedades de economia mista e fundações mantidas pelo Poder Público;
XVIII \2013 a administração fazendária e seus servidores fiscais terão, dentro de suas áreas de competência e jurisdição, precedência sobre os demais setores administrativos, na forma da lei;
XIX - somente por lei específica poderá ser criada autarquia e autorizada a instituição de empresa pública, de sociedade de economia mista e de fundação, cabendo à lei complementar, neste último caso, definir as áreas de sua atuação;
XX \2013 depende de autorização legislativa, em cada caso, a criação de subsidiária das entidades mencionadas no inciso anterior, assim como a participação de qualquer delas em empresa privada;
XXI \2013 ressalvados os casos especificados na legislação, as obras, serviços, compras e alienações serão contratados mediante processo de licitação pública, que assegure igualdade de condições a todos os concorrentes, com cláusulas que estabeleçam obrigações de pagamento, mantidas as condições efetivas da proposta, nos termos da lei, exigindo-se a qualificação técnico-econômica indispensável à garantia do cumprimento das obrigações;
XXII \2013 é vedada a estipulação de limite de idade para ingresso por concurso público na administração direta, empresa pública, sociedade de economia mista, autarquia e fundações instituídas ou mantidas pelo Poder Público, respeitando-se apenas o limite constitucional para aposentadoria compulsória;
XXIII \2013 a administração tributária do Município, exercida por servidores de carreiras específicas, terá recursos prioritários para a realização de suas atividades e atuará de forma integrada, inclusive com o compartilhamento de cadastros e de informações fiscais, na forma da lei ou convênio.
XXIV \2013 é vedado a membro de Poder, ou a quem couber a prática dos atos de provimento em qualquer dos Poderes do Município, nomear ou admitir cônjuge, companheiro ou parente por consanguinidade, adoção ou afinidade até o terceiro grau civil em linha reta ou colateral, para exercer cargo em comissão no âmbito de cada Poder do Município ou permitir a permanência de servidores em desacordo com o disposto nesta lei.
§ 1º. A publicidade dos atos, programas, obras, serviços e campanhas dos órgãos públicos deverá ter caráter educativo, informativo ou de orientação social, dela não podendo constar nomes, símbolos ou imagens que caracterizem promoção pessoal de autoridades ou servidores públicos.
§ 2º. A não observância do disposto nos incisos II e III importará na nulidade do ato e a punição da autoridade responsável, nos termos da lei.
§ 3º. A lei disciplinará as formas de participação do usuário na administração pública direta e indireta, regulando especialmente:
I - as reclamações relativas à prestação dos serviços públicos em geral, asseguradas a manutenção de serviços de atendimento ao usuário e a avaliação periódica, externa e interna, da qualidade dos serviços;
II - o acesso dos usuários a registros administrativos e a informações sobre atos de governo;
III - a disciplina da representação contra o exercício negligente ou abusivo de cargo, emprego ou função na administração pública.
§ 4º. Os atos de improbidade administrativa implicarão a suspensão dos direitos públicos, a perda da função pública, a disponibilidade dos bens e o ressarcimento ao erário, na forma e gradação prevista em lei, sem prejuízo da ação penal cabível.
§ 5º. A lei federal estabelecerá os prazos de prescrição para ilícitos praticados por qualquer agente, servidor ou não, que causem prejuízos ao erário, ressalvadas as respectivas ações de ressarcimento.
§ 6º. As pessoas jurídicas de direito púbico e as de direito privado prestadoras de serviços públicos responderão pelos danos que seus agentes, nessa qualidade, causarem a terceiros, assegurado o direito de regressão contra o responsável nos casos de dolo ou culpa.
§ 7º. A lei disporá sobre os requisitos e as restrições ao ocupante de cargo ou emprego da administração direta e indireta, que possibilite o acesso a informações privilegiadas.
§ 8º. A autonomia gerencial, orçamentária e financeira dos órgãos e entidades da administração direta e indireta poderá ser ampliada mediante contrato, a ser firmado entre seus administradores e o Poder Público, que tenha por objeto a fixação de metas de desempenho para o órgão ou entidade, cabendo à lei dispor sobre:
I - o prazo de duração do contrato;
II - os controles e critérios de avaliação de desempenho, direitos, obrigações e responsabilidade dos dirigentes;
III - a remuneração do pessoal.
§ 9º. O disposto no inciso XI aplica-se às empresas públicas e às sociedades de economia mista e suas subsidiárias, que receberem recursos da União, dos Estados, do Distrito Federal ou do Município para pagamento de despesas de pessoal ou de custeio em geral.
§ 10. É vedada a percepção simultânea de proventos de aposentaria, ressalvados os cargos acumuláveis na forma desta lei, os cargos eletivos e os cargos em comissão declarados em lei de livre nomeação e exoneração.
§ 11. Não serão computadas, para efeito dos limites remuneratórios, de que trata o inciso XI do caput deste artigo, as parcelas de caráter indenizatório previstas em lei federal.'),
    ('c5c56a92-aec2-4e18-a25b-07bb4449db24', 150, '2026-03-01T03:57:39.140252+00:00', 'Art. 100. O Município poderá constituir nos termos de lei complementar:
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
§ 5º. A Guarda Municipal poderá, ainda, participar dos sistemas de segurança pública e de defesa civil mediante convênio com a Polícia Militar e Corpo de Bombeiro Militar,'),
    ('fe9ccd2c-b9f3-4398-a30c-d046092c5dbc', 154, '2026-03-01T03:57:39.140252+00:00', 'Art. 104. Nenhum empreendimento de obras e serviços do Município poderá ter início sem prévia elaboração do plano respectivo, no qual, obrigatoriamente, conste:
I - a viabilidade do empreendimento, sua conveniência e oportunidade para o interesse comum;
II - projeto segundo as normas técnicas, contendo pormenores para sua execução;'),
    ('8ed5efdd-70d8-4f95-9a3f-37e409d6724f', 160, '2026-03-01T03:57:39.140252+00:00', 'Art. 109. São bens do Município:
I - os que atualmente lhe pertencem e os que vierem a ser-lhe atribuídos;
II - os direitos e ações e os bens móveis e imóveis situados no seu território e que não pertencerem à União, ao Estado e aos particulares;
III - o produto da arrecadação dos tributos municipais;
IV os rendimentos provenientes dos seus bens, de execução de obras e prestação de serviços.
Parágrafo único. É assegurada ao Município, nos termos da lei, a participação no resultado da exploração de recursos hídricos, para fins de geração de energia elétrica, e de outros recursos minerais ou de eventual zona econômica, no seu território, ou compensação financeira por essa exploração.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 109. Constituem bens municipais todas as coisas móveis e imóveis, direitos e ações que, a qualquer título, pertençam ao Município.'),
    ('f85a2520-bbbe-4bcd-bd20-c11874166bab', 164, '2026-03-01T03:57:39.140252+00:00', 'Art. 111. A alienação de bens municipais, subordinada à existência de interesse público, devidamente justificado, será sempre precedida de avaliação e obedecerá às seguintes normas:
I quando imóveis, dependerá de autorização legislativa para órgãos da administração direta e entidades autárquicas e fundacionais, e, para todos, inclusive as entidades paraestatais, dependerá de avaliação e de licitação na modalidade de concorrência, dispensada esta nos casos previstos em lei federal;
Redação dada pela Emenda à Lei Orgânica nº18, de 10 de dezembro de 2020. Redação original: quando imóveis, dependerá de autorização legislativa e concorrência pública, dispensada esta nos casos de doação e permuta;
nos casos previstos em lei federal;
II - quando móveis, dependerá de avaliação prévia e de licitação, dispensada esta
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Iquando móveis, dependerá de autorização legislativa e concorrência pública, dispensada esta nos casos de doação, que será permitida exclusivamente para fins assistenciais ou quando houver interesse público relevante, justificado pelo Poder Executivo.
III os bens doados não poderão ser vendidos ou negociados pelo período de dez anos, sob pena de ser revertido ao Município.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('2240dd51-ebef-478e-95bf-6a6c8b269559', 168, '2026-03-01T03:57:39.140252+00:00', 'Art. 115. Toda a frota motorizada do Município deverá ser recolhida à garagem municipal, após o expediente, exceto caminhões, máquinas pesadas, em efetiva atividade ou em situações de emergência, ambulâncias e o carro de representação do Prefeito e do Presidente da Câmara Municipal.
§1°. Qualquer munícipe poderá requerer, verbalmente ou por escrito, à autoridade competente a apreensão de veículos municipais, que estiverem sendo usados indevidamente, implicando crime de responsabilidade ao infrator.
§2º. É obrigatória a identificação de todos os veículos de propriedade do Município, bem como dos que ao mesmo estejam prestando serviços.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 115. Os veículos do Poder Público Municipal deverão ser utilizados somente a'),
    ('aebaf57c-8015-4dd1-b628-f3f90f2b0d56', 173, '2026-03-01T03:57:39.140252+00:00', 'Art. 120. O Município instituirá conselho de política de administração e remuneração de pessoal, integrado por servidores designados pelos respectivos Poderes.
§ 1º. a fixação dos padrões de vencimento e dos demais componentes do sistema remuneratório observará:
I a natureza, o grau de responsabilidade e a complexidade dos cargos componentes de cada carreira;
II - os requisitos para a investidura;
III - as peculiaridades dos cargos;
§ 2º. Aplica-se aos servidores ocupantes de cargo público o disposto no art. 7º, IV, VII, VIII, IX, XII, XIII, XV, XVI, XVII, XVIII, XIX, XX, XXII e XXX, da Constituição Federal, podendo a lei estabelecer requisitos diferenciados de admissão quando a natureza do cargo o exigir.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 120. O Estado e os Municípios instituirão, no âmbito de sua competência, regime'),
    ('4508b087-5e3e-4eb5-b689-3e9de1f637dc', 177, '2026-03-01T03:57:39.140252+00:00', U&'Art. 121. São direitos dos servidores públicos do Município, além de outros que visem a melhoria de sua condição social:
I - percepção de vencimento básico nunca inferior ao salário mínimo fixado em lei, nos termos do art. 7º, da Constituição da República, mesmo para os que percebem remuneração variável;
II \2013 irredutibilidade dos vencimentos ou dos proventos;
III décimo terceiro salário com base na remuneração integral ou no valor da aposentadoria;
IV \2013 remuneração do trabalho noturno superior a do diurno;
V \2013 salário-família para os seus dependentes;
VI \2013 duração do trabalho normal não superior a oito horas diárias e a quarenta e quatro semanais;
VII \2013 repouso semanal remunerado, preferencialmente aos domingos;
VIII remuneração do serviço extraordinário superior, no mínimo em 50% (cinquenta por cento) à do normal;
IX gozo de férias anuais remuneradas com um terço a mais do que a remuneração do mês, e com o pagamento no ato de sua liberação para férias;
X \2013 licença à gestante, sem prejuízo do emprego e da remuneração, com a duração de cento e vinte dias;'),
    ('68829a22-5eac-445e-bee5-962bb1569be6', 182, '2026-03-01T03:57:39.140252+00:00', 'Art. 126. O servidor será aposentado:
I por invalidez permanente, sendo os proventos integrais quando decorrente de acidente em serviço, moléstia profissional ou doença grave, contagiosa ou incurável, especificada em lei, e proporcionais nos demais casos;
II - compulsoriamente, aos setenta anos de idade, com proventos proporcionais ao tempo de serviço;
III - voluntariamente:
a) aos trinta e cinco anos de serviços, se homem, e aos trinta, se mulher, com proventos integrais;
b) aos trinta anos de efetivo exercício em funções de magistério, se professor, e aos vinte e cinco, se professora, com proventos integrais;
c) aos trinta anos de serviço, se homem, e aos vinte e cinco, se mulher, com proventos proporcionais a esse tempo;
d) e aos sessenta e cinco anos de idade, se homem, e aos sessenta, se mulher, com proventos proporcionais ao tempo de serviço.
§ 1º. Lei complementar poderá estabelecer exceções ao disposto no inciso III, alíneas “a” e “c” deste artigo, no caso de exercício de atividades consideradas penosas, insalubres ou perigosas.'),
    ('b4c22219-984a-4277-8a84-c0b5d9c15412', 183, '2026-03-01T03:57:39.140252+00:00', 'Art. 127. O servidor que satisfizer as exigências do art. 126 será aposentado com vencimentos ou salário do cargo ou emprego efetivo, acrescido das vantagens previstas em lei ou resolução, fazendo jus, ainda, à gratificação de função ou de representação percebida em qualquer época, durante, no mínimo, cinco anos consecutivos ou dez anos intercalados, mesmo que, ao aposentar-se, já estiver fora daquele exercício.
§ 1º. Para a incorporação de gratificação de função ou de representação, a que se refere este artigo, quando o servidor houver exercido mais de um cargo ou função, ser-lhe-á atribuída, se assim o preferir o interessado, a de maior valor, desde que a tenha percebido por período não inferior a seis meses e, nos demais casos, atribuir-se-á a do cargo ou função ou gratificação imediatamente inferior, ou ainda, a que estiver sendo percebida na data da aposentadoria.
§ 2º. No caso de extinção, posterior à aposentadoria, da vantagem pela qual o servidor haja manifestado preferência, quando do ingresso na inatividade, aplicar-se-á, no que couber, o disposto no parágrafo anterior.
§ 3º. As vantagens previstas nos parágrafos anteriores serão reajustadas, na mesma proporção, sempre que forem majoradas para o servidor em atividade.
§ 4º. O Poder Público Municipal garantirá maior agilização nos processos de aposentadoria, pensões, indenizações e acertos trabalhistas devidos aos servidores municipais.'),
    ('4721376b-b374-4c5b-95c7-3be81d9af382', 189, '2026-03-01T03:57:39.140252+00:00', U&'Art. 132. O Município manterá os livros que forem necessários ao registro de seus serviços.
§ 1º - Os livros serão abertos, rubricados e encerrados pelo Prefeito ou pelo Presidente da Câmara, conforme o caso, ou por funcionário designado para tal fim.
§ 2º - Os livros referidos neste artigo poderão ser substituídos por fichas ou outro sistema, convenientemente autenticado.
§3º. Os livros deverão ficar livres para consulta a quem o requerer por escrito, sem direito de retirada da repartição a que pertence, para registro de:
I \2013 termo de compromisso e posse;
II \2013 declaração de bens;
III \2013 atas das sessões da Câmara;
IV \2013 leis, decretos, resoluções, regulamentos, instruções e portarias;
V \2013 protocolo, índice de papéis e livros arquivados;
VI \2013 licitação e contratos para obras e serviços;
VII \2013 contratos de servidores;
VIII \2013 contratos em geral;
IX \2013 concessões e permissões de uso de seus imóveis e serviços;
X \2013 tombamento de seus imóveis;
XI \2013 registro de loteamento aprovado.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 4º. Os documentos antigos da Prefeitura e da Câmara Municipal deverão ser microfilmados ou devidamente arquivados, conforme a conveniência administrativa.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 5º. Será fornecida aos interessados cópia de documentos solicitados, no prazo de quinze dias, podendo esse prazo ser prorrogado por uma única vez.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 6º. Os documentos considerados inservíveis, para atenderem a interesse público, deverão ser arquivados e acondicionados, como material histórico do Município, e a'),
    ('175afc74-70c9-4938-8c5a-8dfc011e9279', 190, '2026-03-01T03:57:39.140252+00:00', 'Art. 133. Os atos administrativos de competência do Prefeito devem ser expedidos obedecidos as seguintes normas:
I-decreto numerado em ordem cronológica, nos seguintes casos:
a) regulamentação de lei;
b) instituição, modificação ou extinção de atribuições não constantes em lei;
c) regulamentação interna dos órgãos que forem criados na Administração Municipal;
d) abertura de créditos especiais e suplementares, até o limite autorizado por lei, assim como de créditos extraordinários;
e) declaração de utilidade pública ou necessidade social, para fins de desapropriação ou por servidão administrativa;
f) aprovação de regulamento ou de regimento das entidades que compõem a Administração Municipal;
g) permissão para exploração de serviços e uso de bens municipais:
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: g) permissão de uso dos bens municipais;
h) medidas executórias do Plano Diretor de Desenvolvimento Integrado;
A expressão “de Desenvolvimento Integrado” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
i) normas de efeitos externos não privativos da lei;
j) fixação e alteração de preços;
II-portaria, numerada em ordem cronológica, nos seguintes casos:
a) provimento a vacância dos cargos públicos e demais atos de efeitos individuais;
b) lotação e relotação nos quadros de pessoal;'),
    ('b0d7619a-acee-4779-adda-178f66d1abbb', 193, '2026-03-01T03:57:39.140252+00:00', 'Art. 136. A Prefeitura e a Câmara são obrigadas a fornecer, a qualquer interessado, no prazo máximo de quinze dias, certidões dos atos, contratos e decisões, desde que requeridos para fim de direito determinado, sob pena de responsabilidade de autoridade ou do servidor que negar ou'),
    ('bf5ce3ce-8117-4baa-8c17-dd3042bb6bec', 195, '2026-03-01T03:57:39.140252+00:00', U&'Art. 138. Compete ao Município instituir os seguintes tributos:
I \2013 imposto sobre a Propriedade Predial e Territorial Urbana;
II \2013 imposto sobre a transmissão inter vivos, a qualquer título, por ato oneroso, de bens imóveis, por natureza ou acessão física, e de direitos reais sobre imóveis, exceto os de garantia, bem como cessão de direitos a sua aquisição;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Himposto sobre a transmissão inter vivos, a qualquer título por ato oneroso;
a) de bens imóveis por natureza ou acessão física;
b) de direitos reais sobre imóveis exceto os de garantia;
e) cessão de direitos à aquisição de imóvel.
III \2013 REVOGADO.
Dispositivo revogado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020: I imposto sobre vendas a varejo de combustíveis líquidos e gasosos, exceto óleo diesel;
IV imposto sobre serviços de qualquer natureza, não compreendidos na competência do Estado, definidos na lei complementar prevista no art. 155, I, “b”, da Constituição Federal;'),
    ('dc8e084a-1129-4c61-88a7-804e3f7eb1f0', 196, '2026-03-01T03:57:39.140252+00:00', U&'Art. 139. É vedado ao Município:
I \2013 exigir ou aumentar tributo sem que a lei previamente o estabeleça;
II \2013 instituir tratamento desigual entre contribuintes que se encontrem em situação equivalente, proibida qualquer distinção em razão de ocupação profissional ou função por ele exercida, independentemente da denominação jurídica dos rendimentos, títulos ou direitos;
III - cobrar tributos:
a) relativamente a fatos geradores ocorridos antes do início da vigência da lei que os houver instituído ou aumentado;
b) no mesmo exercício financeiro em que haja sido publicada a lei que os instituiu ou aumentou;
c) antes de decorridos noventa dias da data em que haja sido publicada a lei que os instituiu ou aumentou, observado o disposto na alínea b.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
IV \2013 utilizar tributo com efeito de confisco;
conceder qualquer anistia ou remissão que envolva matéria tributária ou
V previdenciária, senão mediante a edição de lei municipal específica;
VI \2013 estabelecer diferença tributária entre bens e serviços de qualquer natureza, em razão de sua procedência ou destino;'),
    ('56687028-f833-48cb-a13a-96c55500a418', 205, '2026-03-01T03:57:39.3868+00:00', U&'Art. 148. A lei orçamentária anual compreenderá:
I \2013 o orçamento fiscal referente aos Poderes do Município, fundos, órgãos e entidades da administração direta e indireta, inclusive fundações instituídas e mantidas pelo Poder Público;
II o orçamento de investimentos das empresas em que o Município, direta ou indiretamente, detenha a maioria do capital social com direito a voto;
III o orçamento da seguridade social, abrangendo todas as entidades e órgãos a eles vinculados, da administração direta ou indireta, bem como fundos e fundações instituídas e mantidas pelo Poder Público.
§ 1º. O projeto de lei orçamentária será instruído com demonstrativo setorizado do efeito sobre as receitas e despesas decorrentes de isenções, anistias, remissões, subsídios e benefícios de natureza financeira, tributária e creditícia.
§ 2º. A lei orçamentária anual não conterá dispositivo estranho à previsão da receita e à fixação da despesa, não se incluindo na proibição a autorização para abertura de créditos suplementares e contratação de operações de créditos, inclusive por antecipação de receita, nos termos da lei.'),
    ('49ed3da4-5986-4963-97f2-c4a9e29bcbe6', 207, '2026-03-01T03:57:39.3868+00:00', U&'Art. 149. Os projetos de lei relativos ao plano plurianual, às diretrizes orçamentárias, ao orçamento anual e aos créditos adicionais serão elaborados pelo Poder Executivo e apreciados pela Câmara Municipal, com obediência à lei complementar a que se refere o art. 165, da Constituição Federal.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 149. Os projetos de lei relativos ao orçamento anual, ao plano plurianual, às diretrizes orçamentárias e aos créditos adicionais serão apreciados pela Câmara Municipal, na forma de seu regimento.
§ 1º - Caberá à Comissão de Finanças e Orçamentos da Câmara Municipal:
I \2013 examinar e emitir parecer sobre projetos, planos e programas, bem como sobre as contas apresentadas pelo Prefeito;
II - examinar e emitir parecer sobre os planos e programas de investimentos e exercer o acompanhamento e fiscalização orçamentária, sem prejuízo da atuação das demais Comissões da Câmara.
Redação dada pela Emenda à Lei Orgânica nº18, de 10 de dezembro de 2020. Redação original: II-exercer o acompanhamento e a fiscalização orçamentária.
§ 2º - As emendas serão apresentadas à Comissão que sobre as mesmas emitirá parecer e serão apreciadas, na forma regimental, pelo Plenário.
A expressão “que sobre as mesmas emitirá parecer e serão apreciadas, na forma regimental, pelo Plenário” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 3º. As emendas ao projeto de lei do orçamento anual ou de créditos adicionais somente poderão ser aprovadas quando:
I \2013 compatíveis com o plano plurianual e com a lei das diretrizes orçamentárias;
II indiquem os recursos necessários, admitidos apenas os provenientes de anulações de despesas, excluídos os que incidam sobre:
a) dotação para pessoal e seus encargos;
b) serviços da dívida.
III - relacionados com a correção de erros ou omissões;
relacionadas com os dispositivos do texto do projeto de lei de diretrizes orçamentárias, e somente poderão ser aprovadas quando compatíveis com o plano plurianual.
IV
§ 4º. O Poder Executivo poderá enviar mensagem à Câmara Municipal para propor modificação nos projetos, a que se refere este artigo, enquanto não iniciada a votação, na Comissão, da parte cuja alteração é proposta.'),
    ('71b47609-aa89-4c83-bc91-72dd4bc06e94', 212, '2026-03-01T03:57:39.3868+00:00', U&'Art. 150. São vedados:
I \2013 o início de programas ou projetos não incluídos na lei orçamentária anual;'),
    ('fe594180-9d2e-42ea-bc60-098b9d36b061', 214, '2026-03-01T03:57:39.3868+00:00', 'Art. 152. A despesa com pessoal ativo e inativo do Município não poderá exceder os limites estabelecidos em lei complementar federal.
§ 1º. A concessão de qualquer vantagem ou aumento de remuneração, a criação de cargos, empregos e funções ou alteração de estrutura de carreiras, bem como a admissão ou contratação de pessoal, a qualquer título, pelos órgãos e entidades da administração direta ou indireta, inclusive fundações instituídas e mantidas pelo Poder Público, só poderão ser feitas:
I - se houver prévia dotação orçamentária suficiente para atender às projeções de despesa de pessoal e aos acréscimos dela decorrentes;
II se houver autorização específica na lei de diretrizes orçamentárias, ressalvadas as empresas públicas e as sociedades de economia mista.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 152. A despesa com pessoal ativo e inativo do Município não poderá exceder aos limites estabelecidos em lei complementar.
Parágrafo único. A concessão de qualquer vantagem ou aumento de remuneração, a criação de cargos ou alterações de estrutura de carreira, bem como a admissão de pessoal, a qualquer título, pelos órgãos entidades da administração direta ou indireta, inclusive fundações instituídas e mantidas pelo Poder Público, só poderão ser feitas:
I se houver prévia dotação orçamentária suficiente para atender às projeções de despesa de pessoal e aos acréscimos dela decorrentes;
II se houver autorização específica na lei de diretrizes orçamentárias, ressalvadas as empresas públicas e as sociedades de economia mista.
§ 2º. Para o cumprimento dos limites estabelecidos com base neste artigo, durante o prazo fixado na lei complementar referida no caput, o Município adotará as seguintes providências:
I - redução em pelo menos vinte por cento das despesas com cargos em comissão e funções de confiança;
II - exoneração dos servidores não estáveis.
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
§ 3º. Se as medidas adotadas com base no parágrafo anterior não forem suficientes para assegurar o cumprimento da determinação da lei complementar referida neste artigo, o servidor'),
    ('6db793e9-e6dd-4560-b44c-8e298d800cd0', 200, '2026-03-01T03:59:39.920839+00:00', null),
    ('cbe548fb-2676-4d55-9d08-d553ae6997c3', 201, '2026-03-01T03:59:39.920839+00:00', null),
    ('10a62eaf-e5d4-4ba8-a45c-9f6ac0baad8b', 202, '2026-03-01T03:59:39.920839+00:00', null),
    ('19b6d2b6-dd26-485e-b581-ec07178c2c1d', 203, '2026-03-01T03:59:39.920839+00:00', null),
    ('79722edb-bb26-4501-aa7e-9b814b1f1a7e', 204, '2026-03-01T03:59:39.920839+00:00', U&'Art. 157. O Município intervirá no domínio econômico, com o objetivo de estimular e orientar a produção, defender os interesses do povo e promover a justiça e solidariedade social e, para tanto, deverá:
A expressão “e, para tanto, deverá: ” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
I \2013 fortalecer a livre iniciativa;
II \2013 privilegiar a geração de emprego;
III \2013 utilizar tecnologia de uso intensivo da mão-de-obra;
IV \2013 racionalizar a utilização dos recursos naturais;
V \2013 proteger o meio ambiente;
VI \2013 proteger os direitos dos usuários dos serviços e dos consumidores;
VII \2013 dar tratamento diferenciado a pequena produção artesanal, ou mercantil, as microempresas e as pequenas empresas locais, considerando sua contribuição para a democratização de oportunidades econômicas, inclusive para os grupos sociais mais carentes;
VIII - estimular o associativismo, o cooperativismo e as microempresas;
IX \2013 eliminar entraves burocráticos que possam limitar o exercício da atividade econômica;
X \2013 desenvolver ação direta, ou reivindicativa, junto a outras esferas de Governo, de modo que sejam, entre outros, efetivados:
a) assistência técnica;
b) crédito especializado ou subsidiado;
c) estímulos fiscais e financeiros;
d) serviços de suporte informativo ou de mercado.
Incisos acrescentados pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.'),
    ('8ef94cf3-8b0b-4229-9acb-735362a02737', 205, '2026-03-01T03:59:39.920839+00:00', null),
    ('ad876ef4-e5d9-4545-9a35-85ab580089e5', 206, '2026-03-01T03:59:39.920839+00:00', null),
    ('28c766e1-d115-456e-8851-32e49d21922c', 207, '2026-03-01T03:59:39.920839+00:00', null),
    ('6a786878-2d6f-4023-a4ab-d24acb2428ad', 208, '2026-03-01T03:59:39.920839+00:00', null),
    ('314c4361-4759-4975-8657-e15c7f7eba5e', 209, '2026-03-01T03:59:39.920839+00:00', null),
    ('278bc1ee-e958-4d9d-add3-9055f8c836ea', 210, '2026-03-01T03:59:39.920839+00:00', null),
    ('e4552c0e-88a3-4dc8-af70-67a35c93432f', 211, '2026-03-01T03:59:39.920839+00:00', null),
    ('3849869b-7f44-4937-8040-41ac10cc008b', 212, '2026-03-01T03:59:39.920839+00:00', null),
    ('249cf35a-cc8d-4f0e-a6ee-655992189f33', 217, '2026-03-01T03:59:39.920839+00:00', null),
    ('9a2d71bc-fce2-43fa-ab0d-602d89c2472f', 219, '2026-03-01T03:59:39.920839+00:00', null),
    ('9ac3747d-063b-455e-8e8b-bf5d9f12a90e', 220, '2026-03-01T03:59:39.920839+00:00', null),
    ('0694f1dd-4870-4151-a9b5-0d68970eff76', 221, '2026-03-01T03:59:39.920839+00:00', null),
    ('ff7eeca8-b65d-40f8-bc1e-4ec0223ed3f3', 222, '2026-03-01T03:59:39.920839+00:00', null),
    ('a3fe1954-620d-45d0-8f60-913e0e137026', 223, '2026-03-01T03:59:39.920839+00:00', null),
    ('f3d8fe63-c5c0-4d52-9b6d-5e9b4b79b5d6', 225, '2026-03-01T03:59:39.920839+00:00', 'Art. 172. A política de desenvolvimento urbano, executada pelo Poder Público, conforme diretrizes gerais fixadas em lei, tem por objetivo ordenar o pleno desenvolvimento das funções sociais da cidade e garantir o bem-estar de seus habitantes.
§ 1º. O Plano Diretor, aprovado pela Câmara Municipal, é o instrumento básico da política de desenvolvimento e de expansão urbana.
§ 2º. A propriedade urbana cumpre sua função social quando atende às exigências fundamentais de ordenação da cidade, expressas no Plano Diretor.
A expressão “social” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 11 de dezembro de 2020.
§ 3º. As desapropriações de imóveis urbanos serão feitas com prévia e justa indenização em dinheiro, nos termos da Lei Civil Brasileira.
§ 4º. A lei disporá sobre normas de construção dos logradouros e dos edifícios de uso público e facilidade de acesso nos transportes coletivos aos idosos e portadores de necessidades especiais.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: § 4º. Serão obrigatórios, nos edifícios, mecanismos que facilitem o acesso de deficientes físicos e pessoas idosas.'),
    ('5c2b0fab-6992-4f56-909f-65624f6a15c4', 226, '2026-03-01T03:59:39.920839+00:00', null),
    ('efab72cd-7f2d-4d94-8b23-c2dfa49610fa', 227, '2026-03-01T03:59:39.920839+00:00', null),
    ('df993dff-8d50-4ae4-974f-d99bc9d3c68f', 228, '2026-03-01T03:59:39.920839+00:00', null),
    ('763de939-4ef5-41ed-8957-d4cee649ba00', 230, '2026-03-01T03:59:39.920839+00:00', null),
    ('8f5fa911-ee12-4bcb-a056-24e02310abd1', 231, '2026-03-01T03:59:39.920839+00:00', null),
    ('c0816a81-d180-47df-abc2-4b3406a40fa4', 232, '2026-03-01T03:59:39.920839+00:00', null),
    ('5d0ee40d-0820-4e17-a3df-8bb443868b7a', 233, '2026-03-01T03:59:39.920839+00:00', null),
    ('9f9ba5e7-03c3-4e46-a205-b6b2905c1332', 234, '2026-03-01T03:59:39.920839+00:00', null),
    ('19b42aa6-daae-40b9-8daa-54730e2aa25a', 236, '2026-03-01T03:59:39.920839+00:00', U&'Art. 181. Todos têm direito ao meio ambiente ecologicamente equilibrado, bem de uso comum do povo e essencial à sadia qualidade de vida, impondo-se ao Poder Público e à coletividade o dever de defendê-lo e preservá-lo para as presentes e futuras gerações.
§ 1º. Para assegurar a efetividade desse direito, incumbe ao Poder Público:
I \2013 preservar e restaurar os processos ecológicos essenciais e prover o manejo ecológico das espécies e ecossistemas;
II \2013 preservar a diversidade e a integridade do patrimônio genético do país e fiscalizar as entidades dedicadas à pesquisa e manipulação de material genético;
Dispositivo acrescentado pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
III \2013 definir espaços territoriais e seus componentes a serem especialmente protegidos, sendo a alteração e a supressão permitidas somente através de lei, vedada qualquer utilização que comprometa a integridade dos atributos que justifiquem sua proteção;
IV \2013 controlar a produção, a comercialização e o emprego de técnicas, métodos e substâncias que comportem risco para a vida, a qualidade de vida e o meio ambiente;
V \2013 promover a educação ambiental em todos os níveis de ensino e a conscientização pública para preservação e respeito ao meio ambiente;
VI - proteger a fauna e a flora, em especial as espécies em risco de extinção, as vulneráveis e raras, preservando e assegurando as condições para a sua reprodução, reprimindo a caça, a captura, a matança, a coleção, a comercialização de animais capturados na natureza e consumo, seus espécimes e subprodutos, e vedadas às práticas que submetem os animais, nestes compreendidos também os exóticos e domésticos, a tratamento desnaturado;
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: VI \2013 proteger a fauna e a flora, vedadas, na forma da lei, às práticas que coloquem em risco sua função ecológica, provoquem a extinção de espécie ou submetam os animais à crueldade.
VII - manter programas de incentivo à preservação de reservas florestais.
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
    ('9d53920d-bf25-4ec4-bef8-41a4ed6d0a3f', 237, '2026-03-01T03:59:39.920839+00:00', null),
    ('f7b2121a-aadf-4f0f-8518-800d20f854dd', 238, '2026-03-01T03:59:39.920839+00:00', null),
    ('462042cc-81bb-495d-8b22-ae8319a047b1', 239, '2026-03-01T03:59:39.920839+00:00', null),
    ('f427eed4-9008-464c-8472-89122ebbe170', 240, '2026-03-01T03:59:39.920839+00:00', null),
    ('fedf2c5b-2767-4bdd-9575-a7719e5937de', 241, '2026-03-01T03:59:39.920839+00:00', 'Art. 186. No desempenho do dever de proteção ao meio ambiente e combate à poluição, o Município deverá agir em colaboração com a Secretaria Estadual de Agricultura, o IBAMA e outros órgãos que atuem na área do meio ambiente, podendo fornecer transporte e combustível a estes órgãos.
A expressão “e outros órgãos que atuem na área do meio ambiente” foi acrescentada pela Emenda à Lei Orgânica nº 18, de 11 de dezembro de 2020.'),
    ('97f22c71-6e3e-4e04-a1e5-7c050477efd1', 242, '2026-03-01T03:59:39.920839+00:00', null),
    ('e5fc374a-e29d-43e9-87e8-6bae385e6556', 243, '2026-03-01T03:59:39.920839+00:00', null),
    ('ea0a31f1-be7a-468f-b74a-00a475b3856c', 244, '2026-03-01T03:59:39.920839+00:00', null),
    ('6337d6a6-38cf-49e6-92b2-f3b15602ec52', 245, '2026-03-01T03:59:39.920839+00:00', null),
    ('5c62d117-a7a0-453c-9d35-f24ab0d2680b', 246, '2026-03-01T03:59:39.920839+00:00', null),
    ('b622102f-c894-4750-b509-6ff2cd580fe7', 248, '2026-03-01T03:59:39.920839+00:00', null),
    ('77a0d2d9-c85f-4fd5-9429-633a953d61a2', 249, '2026-03-01T03:59:39.920839+00:00', null),
    ('936d200b-b9f0-46ff-9e7e-d629a516af1a', 250, '2026-03-01T03:59:40.136525+00:00', null),
    ('3a92bf2d-21d6-46f2-a1d3-39fc29790e94', 251, '2026-03-01T03:59:40.136525+00:00', null),
    ('3b2f1d2a-3374-4a03-adf0-ec2eeb209a0a', 252, '2026-03-01T03:59:40.136525+00:00', null),
    ('06f8f3ca-6b15-4ad1-85d6-c41adc6351a0', 254, '2026-03-01T03:59:40.136525+00:00', null),
    ('c68a4f54-7386-49d5-a456-e28183dd73a7', 255, '2026-03-01T03:59:40.136525+00:00', null),
    ('a77e67ef-e53a-4bfa-986c-6a58456ec5e0', 256, '2026-03-01T03:59:40.136525+00:00', null),
    ('0dfdda4a-8d84-488a-b849-0644274d90a6', 257, '2026-03-01T03:59:40.136525+00:00', null),
    ('ff66c414-5f52-47c4-a855-8ef1e3044fdb', 250, '2026-03-01T04:01:13.289014+00:00', U&'Art. 201. Compete ao Sistema Municipal de Saúde, nos termos da lei, além de outras atribuições:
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
VIII \2013 garantir aos usuários o acesso ao conjunto das informações referentes às atividades desenvolvidas pelo sistema, assim como sobre os agravos individuais ou coletivos identificados;'),
    ('266e79cd-d99c-4ce5-b262-baa0bb60b5e4', 251, '2026-03-01T04:01:13.289014+00:00', null),
    ('f1fcd015-b5bf-4d39-b3be-a7a9f566a24f', 252, '2026-03-01T04:01:13.289014+00:00', null),
    ('d4a4080c-db64-4939-8050-027202419f1c', 253, '2026-03-01T04:01:13.289014+00:00', null),
    ('68017fc4-41b4-4ab1-9aa6-50c948e55b38', 254, '2026-03-01T04:01:13.289014+00:00', null),
    ('83483eca-f430-4ed7-b78f-b3f1730250ac', 255, '2026-03-01T04:01:13.289014+00:00', null),
    ('466cb0e0-d14f-4256-820b-769fa5701eda', 256, '2026-03-01T04:01:13.289014+00:00', null),
    ('665b884c-503b-44c3-9f8d-86014387fe33', 257, '2026-03-01T04:01:13.289014+00:00', null),
    ('03686f5e-b3f9-4aab-bb64-6d22b996901e', 258, '2026-03-01T04:01:13.289014+00:00', 'Art. 206-A. A assistência social será prestada a quem dela necessitar, tendo por finalidade:
I - proteção à maternidade;
II - apoio à instituição familiar em penúria;
III - promoção de programas de apoio à menoridade desassistida ou carente;
IV - amparo à pessoa idosa;'),
    ('ce2f840c-ea9d-4d42-8c92-f2cdba21efec', 259, '2026-03-01T04:01:13.289014+00:00', null),
    ('cce9debe-31bc-4280-9941-47fd5c00258e', 260, '2026-03-01T04:01:13.289014+00:00', null),
    ('e4794cdf-99a3-4f37-adbb-34c148a94aca', 261, '2026-03-01T04:01:13.289014+00:00', null),
    ('07b265d4-d4f1-48cf-a5f6-0b5340596135', 262, '2026-03-01T04:01:13.289014+00:00', null),
    ('38f021da-6942-4511-a931-8e1f93d6f1c2', 263, '2026-03-01T04:01:13.289014+00:00', U&'Art. 210. O dever do Município com a educação será efetivado mediante a garantia de:
I \2013 ensino fundamental, obrigatório e gratuito, inclusive para os que ao mesmo não tiverem acesso na idade própria;
II \2013 atendimento escolar especializado e gratuito às crianças e adolescentes portadores de necessidades especiais;
A expressão “deficientes” foi substituída por “de necessidades especiais” pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020.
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
§ 2º. O não oferecimento do ensino obrigatório pelo Município ou sua oferta irregular, importa em responsabilidade da autoridade competente.'),
    ('68e20228-0261-4b8b-9689-fd1bff80ce13', 264, '2026-03-01T04:01:13.289014+00:00', null),
    ('2747a628-4f2d-4d48-886b-dc40dd7274ad', 265, '2026-03-01T04:01:13.289014+00:00', null),
    ('fa22c9e1-1d60-4055-be62-1c541b483ca0', 266, '2026-03-01T04:01:13.289014+00:00', null),
    ('7ac7d841-d32f-4347-b103-f0a5f3de20d8', 267, '2026-03-01T04:01:13.289014+00:00', null),
    ('a0cb4255-70cc-4950-928b-ae3c4c0fe8bd', 268, '2026-03-01T04:01:13.289014+00:00', null),
    ('ae13178b-4e9d-434c-9b42-c5e9796c02db', 269, '2026-03-01T04:01:13.289014+00:00', null),
    ('42cc4dca-c693-4664-a05e-89e2cbfc2ff3', 270, '2026-03-01T04:01:13.289014+00:00', null),
    ('0a064612-6d87-4f1a-ac7f-45d093500f3e', 271, '2026-03-01T04:01:13.289014+00:00', null),
    ('6840d829-291f-41aa-b74f-8b29cf1c3b4e', 272, '2026-03-01T04:01:13.289014+00:00', null),
    ('df8f77a6-4580-4c97-a9bc-9ffa0993defd', 273, '2026-03-01T04:01:13.289014+00:00', 'Art. 219. O Município estimulará as atividades culturais, promovendo e zelando principalmente por aquelas que forem consideradas tradições, usos e costumes de seus habitantes.
§ 1º. Ao Município compete suplementar, quando necessário, a legislação federal e estadual dispondo sobre a cultura.
§ 2º. Compete ao Município proteger os documentos, as obras e outros bens de valor histórico, artístico e cultural, os monumentos, as paisagens naturais notáveis e os sítios arqueológicos.
§ 3°. O Município estimulará o estudo de sua história, levando em conta a contribuição das diferentes culturas e etnias para a formação de seu povo.
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: § 3º. O Poder Público Municipal poderá considerar de valor histórico, ou seja, dos valores históricos de nossa cidade, impedindo assim a destruição desses verdadeiros monumentos.'),
    ('399b1e76-4cec-4361-a595-a73c2b7179c6', 274, '2026-03-01T04:01:13.289014+00:00', null),
    ('21deec2a-480e-481f-b09f-eb0e588085c5', 275, '2026-03-01T04:01:13.289014+00:00', null),
    ('e65cab9d-4b7c-4832-b9c8-8507c1b56f48', 276, '2026-03-01T04:01:13.289014+00:00', null),
    ('0bc7dc52-7384-4a20-8637-3cebf661e6d1', 277, '2026-03-01T04:01:13.289014+00:00', U&'Art. 223. É dever do Município e da sociedade promover, garantir e proteger toda manifestação cultural, assegurar plena liberdade de expressão e criação, incentivar e valorizar a produção e a difusão cultural por meio de:
Redação dada pela Emenda à Lei Orgânica nº 18, de 10 de dezembro de 2020. Redação original: Art. 223. É dever do Município:
I \2013 desapropriar edificações de valor histórico e arquitetônico, além do uso de outras formas de acautelamento e preservação do patrimônio cultural do Município;
II \2013 criar e manter com recursos próprios ou em cooperação com outras entidades, estados e União, bibliotecas públicas no Município, mantendo atualizado o seu acervo;'),
    ('d60dfffd-9e47-490d-a512-4302fdf8bba5', 278, '2026-03-01T04:01:13.289014+00:00', null),
    ('69f1d418-d8f4-421f-8973-c2c7376972d5', 279, '2026-03-01T04:01:13.289014+00:00', U&'Art. 225. O Município desenvolverá atividades físicas, através da realização de torneios esportivos e recreação, que visem a atender a todos, cultivando assim a prática saudável do convívio social.
§ 1º. O fomento às práticas desportivas formais e não formais será realizado por meio de:
I \2013 respeito à integridade física e mental do desportista;
II \2013 promoção de torneios esportivos, principalmente aqueles que são de nível educacional;
III \2013 criação das condições necessárias para garantir ao portador de necessidades especiais à prática desportiva terapêutica ou competitiva;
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
    ('ad2f086c-68e3-464e-9750-3433582a21f3', 280, '2026-03-01T04:01:13.289014+00:00', null),
    ('c842b32c-3122-499e-8b45-58a2fc86d6ca', 281, '2026-03-01T04:01:13.289014+00:00', null),
    ('d6eca2e9-1308-4828-b88c-fe7d7db3ceb9', 282, '2026-03-01T04:01:13.289014+00:00', null),
    ('e08f4a2e-23b4-4a30-b3ea-d4fa8bd05f54', 283, '2026-03-01T04:01:13.289014+00:00', null),
    ('ea395dfe-9621-43c3-84cf-153feb98bac7', 284, '2026-03-01T04:01:13.289014+00:00', null),
    ('2600970f-110e-4045-8b18-100321e605cc', 285, '2026-03-01T04:01:13.289014+00:00', null),
    ('d0e3dc2c-8c20-4123-85ee-2b6458b765c9', 286, '2026-03-01T04:01:13.289014+00:00', null),
    ('d539be6b-e2a1-4306-9cdb-29bea6c5b7bc', 287, '2026-03-01T04:01:13.289014+00:00', null),
    ('5111a341-f4f7-497c-9481-eea733123de7', 288, '2026-03-01T04:01:13.289014+00:00', null),
    ('a9c21b9e-1a38-437d-8ac6-3cfce5e5a6d4', 289, '2026-03-01T04:01:13.289014+00:00', null),
    ('2a12929e-a752-4470-9d43-06cb08fb7035', 290, '2026-03-01T04:01:13.289014+00:00', null),
    ('e44acab1-03cc-4db4-b28a-3b17b2149b03', 291, '2026-03-01T04:01:13.289014+00:00', null),
    ('d1095633-5623-4afc-a6c1-91c7b151eca7', 292, '2026-03-01T04:01:13.289014+00:00', null),
    ('59b36bd4-2e18-4e43-9d52-c02d3c2162b3', 293, '2026-03-01T04:01:13.289014+00:00', null),
    ('9b18ea81-6c94-4f40-8839-93016e8e5af4', 294, '2026-03-01T04:01:13.289014+00:00', null),
    ('444079c0-b2bf-4763-9d36-3ee58472dd8f', 295, '2026-03-01T04:01:13.289014+00:00', null),
    ('71ecd3a4-f64b-430c-b1a0-6bfcaff9b0a4', 296, '2026-03-01T04:01:13.289014+00:00', null),
    ('bdb132b5-ecaf-4304-abc6-f5688f1a6b1b', 297, '2026-03-01T04:01:13.289014+00:00', null),
    ('d6282463-64bc-4ee0-9600-e922974e2a00', 298, '2026-03-01T04:01:13.289014+00:00', null),
    ('38ea801a-4260-41dc-b223-fdee0869e4b8', 299, '2026-03-01T04:01:13.289014+00:00', null),
    ('768849c1-1fb3-474e-985d-cb11acc6cfc4', 300, '2026-03-01T04:01:13.502259+00:00', null),
    ('e3d5eff8-89c0-4e52-b6b3-4c2e64126728', 301, '2026-03-01T04:01:13.502259+00:00', null),
    ('4f78d812-108c-4255-a881-3933cae3df2e', 302, '2026-03-01T04:01:13.502259+00:00', null),
    ('560f9a93-0a3a-43d4-acb8-7a1b5c26e19a', 303, '2026-03-01T04:01:13.502259+00:00', null)
) as dados(id, ordem, atualizacao, texto)
where a.id = dados.id::uuid;

commit;
