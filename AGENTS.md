<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## CodeRabbit nas landing pages empresariais

Ao abrir um PR dedicado a criar, atualizar ou retirar landing pages de empresas, inclua `@coderabbitai ignore` em uma linha da descrição inicial. Isso vale também para os cadastros e testes necessários àquelas páginas, como a entrada no guia, no sitemap e no IndexNow. Mantenha o marcador nos próximos pushes e prossiga com o merge quando os demais checks passarem, sem aguardar o CodeRabbit.

Se o PR também alterar o comportamento compartilhado do portal, mantenha a revisão automática. Se o escopo crescer depois da abertura, remova o marcador e solicite a revisão. Os filtros em `.coderabbit.yaml` excluem arquivos exclusivos de cada empresa. Atualize esses caminhos ao criar, renomear ou retirar uma landing com rota própria.

## IndexNow no Piracanjuba.ai

Sempre que adicionar ou atualizar uma página no Piracanjuba.ai, envie a URL canônica ao IndexNow logo após a publicação em produção. Acompanhe o job `indexnow` do workflow `Production smoke` e confira no log a URL e a resposta HTTP 200 ou 202. Se o envio falhar, recupere a execução da implantação conforme [o procedimento do IndexNow](scripts/indexnow/README.md). Se alguma URL ficar pendente, use o disparo manual apenas para as URLs ainda sem aceite.

## Cadastro no Zap PBA para toda landing

Toda landing de empresa precisa ter cadastro aprovado no Zap PBA, na tabela `zap_establishments` do Supabase `oinweocqcptwxqsztlcl`, e o vínculo `id do cadastro -> caminho da landing` em `src/data/zap-pba-paginas.json`. Assim a empresa aparece na lista do guia `/zap-pba` apontando para a página, e os cliques no WhatsApp contam no cadastro. Ao criar uma landing, procure o cadastro pelos últimos 11 dígitos do WhatsApp e pelo nome. Se não houver, grave um com `status = 'approved'`, o nome comercial, o WhatsApp da landing sem o 55 e uma categoria que o guia já usa; guarde o id e o SQL de rollback em `output/`. A gravação no banco de produção segue a regra de produção: confirmar com o operador antes. Landing sem WhatsApp próprio fica sem cadastro. O guia é só de Piracanjuba: landing de empresa de outra cidade fica sem cadastro (o Supermercado Floresta, de Cristianópolis, saiu do guia em 2026-12-04, com a landing mantida). Regra do operador em 2026-12-04.

## Empresa recusou landing page

Quando o operador escrever "Empresa X recusou landing page", ou disser que a empresa não pagou a landing, rebaixe a página de marca para a ficha neutra do guia em `/zap-pba/<slug>`, só com dados públicos do negócio, sem logo, cor ou fotos da empresa. Desde 2026-12-04 o WhatsApp da ficha, rebaixada ou não, fica clicável e abre com "Olá, <empresa>! Vim pelo www.piracanjuba.ai/<endereço da ficha>. Meu nome é " (`src/lib/mensagem-guia.ts`): o dono toca no endereço e cai na própria ficha. A lista do guia `/zap-pba` usa a mesma mensagem. Faça isso sem perguntar de novo, seguindo [o procedimento](docs/empresa-recusou-landing.md). Se a empresa pagar depois, o operador avisa e a landing volta. Nunca ponha anúncio de concorrente na ficha nem redirecione o tráfego da marca para outra empresa. Se a empresa pedir remoção, retire a ficha conforme [as prévias do Zap PBA](docs/previas-zap.md).
