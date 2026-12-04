# Cascos WR em /zap-pba/cascos-wr

A landing da Cascos WR, empresa de podologia bovina de Piracanjuba, fica em `/zap-pba/cascos-wr`, o mesmo endereço da antiga ficha do guia. O operador pediu a página em 2026-12-04, primeiro em `/casqueamento`, e no mesmo dia decidiu manter o endereço da ficha, que, segundo ele, já está na primeira página do Google. A página é uma rota fixa em `src/app/zap-pba/cascos-wr/`, como a do Wennder Trindade: por estar em `ROTAS_ESTATICAS`, a ficha sai da rota dinâmica `[slug]` e continua listada no guia. Os atalhos `/casqueamento`, `/cascos-wr` e `/cascoswr` respondem com 308 para a landing.

## Palavras-chave

A pesquisa no DataForSEO (Google Ads, Brasil, média de 2025-11 a 2026-10) escolheu o termo principal:

| Termo | Buscas por mês |
| --- | --- |
| casqueamento bovino / em bovinos | 260 |
| casqueamento | 720, com resultados dominados por cavalos |
| casqueador | 170 |
| podologia bovina / podólogo bovino | 110 |
| laminite bovina | 590 |
| manqueira em bovinos | 390 |

"Casco bovino" (880) e "casco de boi" (1.300) são buscas por petisco para cachorro e ficaram de fora. Em 2026-12-04, a busca "casqueamento bovino piracanjuba" não trazia página de serviço da região nos resultados do Google. Relatório completo no M5: `~/dev/claude-code/output/cascos-wr-keywords-20261204/relatorio.md`.

## Dados da empresa

| Fonte | O que confirma |
| --- | --- |
| [Instagram @wiltoncascoswr](https://www.instagram.com/wiltoncascoswr/) | Nome "Cascos WR / Conforto Animal", "Desde 2015", "Atuamos em Piracanjuba GO e toda região", WhatsApp (64) 99264-2081, casqueamento preventivo, lema "A saúde do rebanho começa pelos cascos" (posts de 2026-08-28 a 2026-11-19) |
| [Perfil no Google Maps](https://www.google.com/maps?cid=15516597587999668848) | Endereço da base (Rua Elesbão Dias Pinheiro, 100, Centro, CEP 75640-132), coordenadas, segunda a sábado das 7h às 17h, descrição "Serviços de casqueamento bovino" |
| Cadastro do CNPJ 44.515.491/0001-89 | MEI de Wilton Rodrigues da Silva, nome fantasia Cascos WR, aberto em 2021-12-07 |

O post do Instagram cita o "Método APIMA". A página não o menciona, porque a descrição do método não foi encontrada em fonte pública.

## Fontes técnicas

- [SENAR-PR, Bovinocultura: casqueamento (PR.0132)](https://www.sistemafaep.org.br/wp-content/uploads/2026/02/PR.0132-Casqueamento-Bovinos_web.pdf): casqueamento e pedilúvio como formas mais viáveis de controle; quatro fatores (nutricional, ambiental, infeccioso e genético); mais da metade dos problemas ligada à nutrição; laminite por pouca fibra e excesso de energia e carboidratos; exame ao menor sinal de claudicação; preventivo de preferência no início do período seco da vaca.
- [Manual MSD de Veterinária, Componentes de um programa de casqueamento em bovinos](https://www.msdvetmanual.com/pt/musculoskeletal-system/claudica%C3%A7%C3%A3o-em-bovinos/componentes-de-um-programa-de-casqueamento-em-bovinos) (Gerard Cramer e Laura Solano, atualizado em abr. 2025): parede do casco cresce cerca de 7 mm por mês e sola cerca de 3 mm; vacas de leite examinadas a cada 4 a 6 meses; 3 a 4 meses com histórico de lesão; antes do primeiro parto, entre 60 e 150 dias de lactação e antes da secagem; no gado de corte, uso principal para tratamento.

## Cidades

Em 2026-12-04, o operador listou as cidades atendidas: Piracanjuba, a zona rural e Trevo Floresta, povoado de Piracanjuba, além de Bela Vista de Goiás, Morrinhos, Pontalina, Mairipotaba, Professor Jamil, Cristianópolis, Orizona, Caldas Novas, Rio Quente, Santa Cruz de Goiás, Pires do Rio, Hidrolândia e "Aguas Lindas". O primeiro pedido falava em 100 km, mas o operador esclareceu que era uma média e que valem as cidades citadas. A página não menciona raio em quilômetros.

"Aguas Lindas" é Água Limpa, a 90 km, vizinha de Caldas Novas e Rio Quente, e não Águas Lindas de Goiás, a 188 km, no entorno de Brasília. O operador confirmou em 2026-12-04.

O mapa posiciona a sede de cada município pelas coordenadas do IBGE, compiladas no repositório [kelvins/municipios-brasileiros](https://github.com/kelvins/municipios-brasileiros).

## Imagens

As fotos e o logo vêm do acervo tratado pelo Codex em `~/dev/codex/cascos-wr` (commit `1c45ac1`, cópia no Desktop do M5). Em `public/empresas/casqueamento/` ficam o logo em WebP (720 px) e em PNG (512 px, para o schema), e as cinco fotos em WebP. O cartão de compartilhamento (1200 × 630), montado com Pillow e as fontes Barlow do portal, substituiu o antigo da ficha em `public/marcas-zap/compartilhar/cascos-wr.jpg`, que o catálogo do guia exige; a landing o cita com `?v=2` para furar o cache das redes, como a página do Wennder.
