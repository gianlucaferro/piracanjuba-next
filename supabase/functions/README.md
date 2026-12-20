# Edge Functions — Piracanjuba.ai (migrado para Supabase próprio)

## De onde sai a IA

As functions saíram do gateway Lovable (`ai.gateway.lovable.dev`). Toda chamada paga de IA passa por uma de três
saídas, que reservam o gasto antes: veja "Quem pode chamar e quanto pode gastar". `_shared/ai.ts` só guarda as peças
comuns do chat e da transcrição (`corsHeaders`, `openrouterChat` e o mapeamento de erros).

## Secrets necessários

Configurar no Supabase (`oinweocqcptwxqsztlcl`) via Dashboard → Project Settings → Edge Functions → Secrets, ou via CLI:

```bash
supabase secrets set GEMINI_API_KEY="$(op read 'op://Dev/Gemini API Key/credential')" --project-ref oinweocqcptwxqsztlcl
```

| Secret | Origem | Usado em |
|---|---|---|
| `GEMINI_API_KEY` | Google AI Studio (https://aistudio.google.com/apikey) | `fetchGemini`, nas functions da tabela abaixo |
| `SUPABASE_URL` | auto-injetado pelo Supabase | functions que escrevem no DB (ex: `ai-search`) |
| `SUPABASE_SERVICE_ROLE_KEY` | auto-injetado pelo Supabase | idem |

A env var antiga `LOVABLE_API_KEY` **não é mais usada** — pode ser removida do projeto novo.

## Functions que chamam o Gemini direto

Modelo e preço ficam em `GEMINI_USD`, de `_shared/orcamento-ia.ts`, e modelo fora dessa lista é recusado. Desde
2026-12-01 o Google atende o `gemini-2.5-flash` com o `gemini-3.5-flash-lite`, pelo preço dele.

| Function | Modelo | Notas |
|---|---|---|
| `ai-search` | `gemini-3-flash-preview` | rotina, streaming SSE; nenhuma tela do site chama |
| `analyze-contrato-risco` | `gemini-2.5-flash` | rotina; reserva da Claude e do OpenRouter |
| `batch-categorize-leis` | `gemini-2.5-flash-lite` | rotina |
| `chatbot` | `gemini-2.5-flash-lite` | só sem Claude e sem OpenRouter |
| `enrich-processo-ia` | `gemini-2.5-flash-lite` | rotina, formato nativo |
| `extract-lei-organica-pdf` | `gemini-2.5-flash` | rotina, PDF |
| `optimize-description` | `gemini-2.5-flash-lite` | classificados |
| `suggest-category` | `gemini-2.5-flash-lite` | rotina |
| `summarize-artigo` | `gemini-2.5-flash` | |
| `summarize-atuacao` | `gemini-2.5-flash` | |
| `summarize-camara-contrato` | `gemini-2.5-flash-lite` | reserva da Claude e do OpenRouter |
| `summarize-contrato` | `gemini-2.5-flash` e `gemini-2.5-flash-lite` | reserva da Claude e do OpenRouter |
| `summarize-decreto` | `gemini-2.5-flash` e `gemini-2.5-flash-lite` | reserva da Claude e do OpenRouter |
| `summarize-generic` | `gemini-2.5-flash` e `gemini-2.5-flash-lite` | reserva da Claude e do OpenRouter |
| `summarize-imposto` | `gemini-2.5-flash-lite` | |
| `summarize-lei-municipal` | `gemini-2.5-flash-lite` | |
| `summarize-lei-organica` | `gemini-2.5-flash` | |
| `summarize-licitacao` | `gemini-2.5-flash` | |
| `summarize-obra` | `gemini-2.5-flash` | |
| `summarize-portaria` | `gemini-2.5-flash-lite` | |
| `summarize-secretario` | `gemini-2.5-flash` | |
| `sync-presenca-atas` | `gemini-2.5-flash` | teto da rotina no cron, do público no painel |
| `transcribe-audio` | `gemini-2.5-flash` | voz de Classificados; formato nativo, com o áudio contado antes |

## Functions ainda no Supabase do Lovable (não migradas aqui)

Estas 62 functions não tinham lock-in com `ai.gateway.lovable.dev` e ficam para a fase de cutover do Supabase:

- Sync jobs (~50): `sync-vereadores`, `sync-contratos-aditivos`, `sync-emendas`, `sync-saude-*`, `sync-camara-*`, etc.
- Admin: `admin-classificados`, `admin-login`, `admin-zap-read`, `admin-zap-update`
- Auth/email: `auth-email-hook` (precisa migração à parte — usa `@lovable.dev/webhooks-js` + `@lovable.dev/email-js`)
- Pagamentos: `create-donation`, `notify-expiring-ads`, `unsubscribe-push`, `send-push`, `send-weekly-digest`
- Outros: `consulta-placa`, `import-folha-*`, `parse-folha-md`, `parse-lei-organica`, `sitemap-classificados`, `backup-zap-pba`

Bloqueios remanescentes Lovable nas 62: `auth-email-hook` (3 imports `@lovable.dev/*`), `create-donation` e `send-weekly-digest` (referência cosmética a Lovable, sem dependência de runtime).

## Deploy

```bash
supabase functions deploy <nome-da-função> --project-ref oinweocqcptwxqsztlcl
```

Publicar uma função por vez, sem `--no-verify-jwt`: quem decide isso é o `supabase/config.toml`.

Ordem quando a mudança traz banco, funções e site, como a de 2026-12-19:

1. as migrations, menos a `20261219230500`;
2. as funções, menos `sync-lei-organica`, `sync-decretos` e `sync-portarias`;
3. o site;
4. as três funções que faltaram;
5. a `20261219230500`, que fecha o que o site anterior ainda gravava.

O merge na `main` já publica o site pela Vercel: ele é o passo 3, e os passos 1 e 2 saem da branch do PR, antes dele.

Antes do passo 1, conferir em produção, só com leitura, o que pode travar ou sumir:

- **Emendas:** se algum dia tiver mais do dobro das emendas que a fonte traz, é sobra de coletas antigas, e
  `sync-emendas` recusa toda carga nova até ela sair.

  ```sql
  select atualizado_em::date as dia, count(*) as linhas, count(distinct (parlamentar_nome, ano, objeto)) as emendas
    from public.emendas_parlamentares
   where parlamentar_esfera = 'estadual'
     and (fonte_url like '%dadosabertos.go.gov.br%' or fonte_url like '%sislog.go.gov.br%')
   group by 1 order by 1;
  ```

- **Imagens:** o site novo só mostra imagem do próprio site ou do Storage deste projeto. O banner ou anúncio que
  aparecer aqui perde a imagem no passo 3, e o banner que também não tem link nem WhatsApp some da página.

  ```sql
  select * from (
    select 'anuncios' as tabela, id, ativo::text as situacao, imagem_url as imagem from public.anuncios
    union all
    select 'classificados', id, status, unnest(fotos || foto_perfil) from public.classificados
  ) publicadas
   where imagem !~ '^(/[^/]|https://(www\.)?piracanjuba\.ai/|https://oinweocqcptwxqsztlcl\.supabase\.co/storage/v1/object/public/)';
  ```

As três funções do passo 4 esperam o site porque o anterior tem em `/prefeitura` um botão Atualizar para cada uma, que
usa só a chave anon: com a versão nova delas, ele responde 401. O site novo não tem esses botões.

## Quem pode chamar e quanto pode gastar

A chave anon vai no JavaScript do site, então qualquer pessoa a tem. `verify_jwt` não protege nada sozinho.

- **Rotina ou coleta:** `exigirRotina(req, corsHeaders)` de `_shared/service-role-auth.ts` na primeira linha do
  handler. O cron manda o segredo pelos helpers `invoke_edge_function_secure` (lista própria) e
  `invoke_edge_function` (lista na migration mais recente que recria o helper, hoje `20261219230300`). Para incluir
  uma rotina, copie essa lista: partir de uma antiga deixa as outras coletas sem o segredo.
- **Coleta que troca ou completa uma carga:** grava pela RPC `gravar_carga`, da migration `20261219230400`, que trava a
  tabela, decide o que sai e o que entra e desfaz o pedido inteiro se algo falhar. O que só vale junto vai num pedido só;
  linhas independentes, como as votações, vão uma por pedido, para uma ruim não derrubar as outras. Ler e gravar em
  pedidos separados deixa duas coletas ao mesmo tempo misturarem ou dobrarem as cargas. `sync-emendas` usa a
  `trocar_emendas_estaduais`, do mesmo arquivo.
- **Função pública com custo:** recebe só o id do registro, nunca texto, URL ou valor para o prompt. O corpo é lido
  com `readAdminActionBody`/`readLimitedBody`, e o `aiGuard` vem antes de qualquer download ou geração.
- **IA paga:** só por uma destas três saídas. Cada uma reserva em dólar o máximo que a chamada pode custar, não chama
  com o teto atingido e troca a reserva pelo gasto real da resposta:
  - Anthropic: `_shared/claude.ts`;
  - OpenRouter: `fetchOpenRouter`, de `_shared/orcamento-ia.ts`;
  - Gemini: `fetchGemini`, de `_shared/orcamento-ia.ts`. Devolve 402 com o teto atingido, 413 com texto ou áudio
    demais e 400 com modelo sem preço. `rotina: true` só em função que exige o segredo do cron.
- **Consulta de placa:** paga por consulta, chama `reservarGasto` antes do fornecedor.

Tetos em dólar, por escopo. O público e a rotina são separados para um abuso no site não parar as coletas:

| Escopo | Dia | Mês |
|---|---|---|
| `anthropic:publico` | 2 | 20 |
| `anthropic:rotina` | 5 | 60 |
| `openrouter:publico` | 1 | 10 |
| `openrouter:rotina` | 1 | 15 |
| `gemini:publico` | 0,50 | 5 |
| `gemini:rotina` | 1 | 15 |
| `placas:publico` | 3 | 30 |

Onde fica cada coisa no banco:

- `ai_gasto_tetos`: os tetos acima. Muda por `UPDATE`, sem deploy; o valor do banco é o que vale.
- `ai_gasto_diario`: gasto, pedidos e bloqueios por dia, escopo e função.
- `ai_gasto_reservas`: reservas ainda sem o gasto real. O acerto apaga a linha. Erro HTTP do provedor acerta em zero;
  em prazo estourado ou queda de rede a linha fica, porque a chamada pode ter sido cobrada.
- `ai_gasto_avisos`: avisos já enviados ao operador, um de teto perto e um de bloqueio por dia e escopo.

O teste `tests/funcoes-protegidas.test.ts` cobra essas regras e falha quando aparece função nova sem dono.

## Rollback

Mudança só de função: republicar a partir do commit anterior.

Mudança com banco, funções e site: a ordem do Deploy de baixo para cima, com o arquivo de mesmo nome em
`supabase/rollbacks/` no lugar de cada migration. A volta começa pela `20261219230500`, porque o site anterior ainda
grava o que ela fecha, e as outras migrations ficam para o fim, porque as funções novas param sem elas e o site novo
chama o contador do WhatsApp, que só sai com a volta da `20261219230400`.

O site volta com a reversão do commit na `main`. Só promover a implantação anterior na Vercel não basta: com a `main` na
versão nova, o próximo merge, de qualquer landing, publica o site novo outra vez.
