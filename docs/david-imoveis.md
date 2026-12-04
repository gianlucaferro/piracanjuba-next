# David Imóveis em /imobiliaria

A landing da David Imóveis, imobiliária do Centro de Piracanjuba, fica em `/imobiliaria`. O operador pediu a página em 2026-12-04 para as buscas "imobiliária em Piracanjuba", "financiamento de casa em Piracanjuba" e "Minha Casa Minha Vida em Piracanjuba", com a identidade azul e branca da fachada do escritório. A antiga ficha do guia, `/zap-pba/david-imoveis`, e os atalhos `/david-imoveis` e `/davidimoveis` respondem com 308 para a landing. A ficha teve 6 impressões e nenhum clique no Search Console de 2026-09-01 a 2026-12-03, então não havia tráfego a preservar no endereço antigo.

## Palavras-chave

DataForSEO (Google Ads, Brasil, média de 2025-11 a 2026-10):

| Termo | Buscas por mês |
| --- | --- |
| fazenda em piracanjuba | 90 |
| fazenda a venda em piracanjuba | 70 |
| casa para alugar em piracanjuba | 40 |
| imobiliária piracanjuba | 30 |
| david imoveis piracanjuba | 30 |
| casas em piracanjuba | 20 |
| chácara piracanjuba | 20 |
| financiamento de casa / minha casa minha vida em piracanjuba | sem volume medido |

O Google Ads esconde volume baixo, por isso financiamento e Minha Casa Minha Vida aparecem sem número; eles entram em seções próprias por serem o pedido do operador e a conversão mais forte do negócio. Relatório completo no M5: `~/dev/claude-code/output/david-imoveis-20261204/palavras-chave.md`.

## Dados da empresa

| Fonte | O que confirma |
| --- | --- |
| [davidimoveis.com](https://davidimoveis.com/) | Mais de 18 anos no mercado; imóveis em Goiânia, Piracanjuba, Caldas Novas e região; endereço e horário (segunda a sexta, 8h às 17h); Correspondente Caixa Aqui com crédito imobiliário SBPE e FGTS, Crédito Real Fácil, consórcio imobiliário, seguro residencial e consignado; loteamento Jardim Europa com lotes a partir de 250 m² (Jardim Goiás 2 e Pouso Alto marcados como 100% vendidos) |
| [Instagram @imobiliariadavidimoveis](https://www.instagram.com/imobiliariadavidimoveis/) | Bio "Compra e Venda de Imóveis, Correspondente Caixa Aqui, (64) 9 9213-0208"; posts de Minha Casa Minha Vida (feirão de 26 a 30 de outubro), venda de imóveis, lotes e o checklist "O barato pode sair caro" |
| [Facebook](https://www.facebook.com/davidbastosimoveis/) | Compra, venda e locação de imóveis residenciais, comerciais e rurais em Piracanjuba, Goiânia, Caldas Novas e região |
| [Google Maps](https://www.google.com/maps?cid=9788447027475331913) | Endereço, telefone (64) 99213-0208, horário e coordenadas |

O cadastro do guia (`zap_establishments`, id `fe052aa6-ca3a-44c6-8e17-f10820df1561`) estava com outro WhatsApp, (64) 99220-7219. A landing usa o número do site, do Instagram e do Google Maps.

## Minha Casa Minha Vida

Faixas urbanas da Portaria MCID nº 333, de 30 de março de 2026, e tetos das Faixas 3 e 4 aprovados pelo Conselho Curador do FGTS em 24 de março de 2026, conferidos em 2026-12-04 na [página do programa](https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/habitacao/programa-minha-casa-minha-vida/sobre-o-minha-casa-minha-vida-1) e na [notícia do Ministério das Cidades](https://www.gov.br/cidades/pt-br/assuntos/noticias-1/noticia-mcid-n-2037). Quando o governo mudar as faixas, atualizar a tabela, as perguntas frequentes e o `llms.ts`.

## Imagens

Em `public/empresas/david-imoveis/`: logo refinado em 2026-12-04, recortado do arquivo enviado pelo operador (WebP de 960 px e PNG de 600 px para o schema), versão clara para fundo azul, a foto da fachada enviada pelo operador em 2026-12-04 (416 x 738, a maior disponível) e o cartão de compartilhamento (1200 x 630, Pillow com as fontes Outfit e Figtree). O cartão substitui o antigo da ficha em `public/marcas-zap/compartilhar/david-imoveis.jpg`, que passa a rewrite para o novo. Script: `~/dev/claude-code/output/david-imoveis-20261204/preparar_imagens.py`.
