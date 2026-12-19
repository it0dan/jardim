# Histórico das sessões até dezembro de 2026

> Era o `HANDOFF.md` da raiz. Os caminhos são os de antes da [ADR 0025](adr/0025-estrutura-em-hexagono.md). O estado atual está em [`estado.md`](estado.md).

Estado do projeto ao fim da sessão de 13/12/2026 (passos 6, 8 e 9, prévia na estufa e textos da home). Último commit: `b4a408f`, já no GitHub e publicado na estufa. Leia junto com `CLAUDE.md` e `AGENTS.md`.

## Como retomar (prévia na estufa, 13/12/2026)

Os passos 0 a 9 de `spdd/prompt/servidor-jardim.md` estão feitos. Depois deles veio a **prévia privada** (pedido do Dan, ADR 0024): repositório público `it0dan/jardim` e o workflow `previa.yml`, que testa e publica no Cloudflare Pages `arq-previa`, servido em `estufa.daniloamaral.me` atrás do Access.

1. Confira o ambiente: `source ~/.nvm/nvm.sh && nvm use && pnpm build && pnpm test` (esperado: 284 passed, 0 failed, 286 skipped).
2. **Estado da prévia:** no ar e conferida pelo Dan. Detalhes na seção "Prévia" abaixo. Todo push para `main` publica de novo; push só com o ok do Dan.
3. **Para pôr a produção no ar**, na ordem do `docs/runbook.md`, seção 1: configurar o GitHub (`docs/seguranca/configuracao-github.md`), preparar a VM (`deploy/README.md`), só então criar `JARDIM_PUBLICAR=sim` e acompanhar o primeiro `publicar`, e, se quiser, o áudio (`scripts/audio/README.md`).
4. **Depois que o servidor estiver no ar e a CLI publicada no npm** (o Dan pede): acrescentar `api/v1`, `mcp` e `arq` ao `man jardim` (pt e es), trocar o código inline do `llms.txt` por links e ajustar `tests/descoberta.spec.ts`. **Mostrar o texto ao Dan antes.**
5. As pendências de conteúdo do Dan continuam na lista do fim deste arquivo.

**Fim da sessão (13/12/2026, noite):** nada ficou rodando (nenhum container, servidor HTTP nem teste) e a única mudança fora do git é esta atualização do HANDOFF (sem commit, até o Dan pedir). Fora isso, `main` local = `origin/main`. O `previa` da última mudança passou (284 testes) e publicou.

**Textos da home (decisão do Dan, 13/12/2026, commit `b4a408f`):**
- Linha do `whoami` (decisão do Dan, 19/12/2026): "Arquitetura de Soluções · Arquitetura Agêntica" (es: "Arquitectura de Soluciones · Arquitectura Agéntica"). O texto está fixo em `tests/jardim.spec.ts`: mudou um, mude o outro.
- Título (decisão do Dan, 19/12/2026): "Reflexões e conteúdos sobre tecnologia, filosofia e vida." (es: "Reflexiones y contenidos sobre tecnología, filosofía y vida.").
- Pilares (decisão do Dan, 19/12/2026): raiz = arquitetura, agentes, engenharia; tronco = carreira, liderança, tendências; broto = leituras, filosofia, reflexões. Música, finanças e poesia deixaram de ser pasta e entram em `reflexoes/`. Mudou o `enum` `ChavePilar` do OpenAPI antes de a API ir ao ar, por isso segue v1.
- **`git log` virou a página de atualizações** (decisão do Dan, 19/12/2026): `/pt/history/` e `/es/history/` (pasta `history/`, comando `git log`), no menu. Linhas do campo `historico` da nota (`data`, `gesto`: regou, podou, merge ou fix, `resumo`), mais o plantio automático. `regado` precisa bater com a última linha regou, podou ou merge, senão o build falha (`regaCoerente`). `mv` entra quando a pasta `arquivo/` existir.
- **Metáfora (decisão do Dan, 19/12/2026): é jardim, não árvore.** Textos, títulos e `man jardim` falam de jardim e das suas três partes (raiz, tronco, broto). "Árvore" só em nome interno de código (`Arvore.astro`, saída do `tree`).
- **Autoria (pedido do Dan, 19/12/2026; aprovada por ele):** cada autoria tem cor e traço, como num desenho de arquitetura, e toda nota abre com uma legenda (`components/jardim/Legenda.astro`). Dan [pessoa]: fundo marrom e traço cheio, inclusive o que a IA revisou ou complementou. IA [sistema]: fundo verde e caixa tracejada, para o que só ela escreveu. Na nota, o trecho da IA vai em `> [!ia]` (`src/lib/jardim/autoria.mjs`, cores em `styles/base.css`); no Markdown público vira `> **Escrito por IA:**`. Marca errada (`[!xx]`) para o build.
- **Nomes das pastas (19/12/2026):** `dan/` (`whoami`), `textos/` (`ls textos/`), `history/` (`git log`) e `contato/` (`ping dan`), no site e na CLI. Aprovados pelo Dan. Saíram jardineiro, canteiro, colheita e pólen. O endereço do Sobre segue `/pt/sobre/`.
- **Palestras saíram do projeto (decisão do Dan, 19/12/2026):** site, índice público, API (`/api/v1/palestras`), MCP (`listar_palestras`), CLI (`git log --colheita`) e testes. Mudou o contrato v1 antes de ir ao ar. Trechos mais antigos deste arquivo e das ADRs que citam palestras são histórico.
- **Pendente:** CLI, API, MCP e feed não trazem o `historico` (o `git log` da CLI depende disso). Alinhar antes de pôr o servidor no ar.
- Redes reais em `src/lib/redes.ts` (19/12/2026). O Instagram `@jardimdodan` **ainda não existe**: criar antes de abrir o site ao público.
- Datas (19/12/2026): `regado` só aparece quando é diferente de `plantado`.
- "Uma árvore, três partes" (19/12/2026): fica fora da home até raiz, tronco e broto terem uma nota cada; volta sozinha.
- Subtítulo: "Cultivando aprendizados no meu jardim digital." (es: "Cultivando aprendizajes en mi jardín digital.").
- Layout: com o título longo, o `h1` do herói ficou em `--passo-4` no celular (base, mobile-first) e em até 20ch a partir de 64rem, para "Ler os textos" seguir na primeira tela (`tests/mobile.spec.ts` a 360×740 e 390×844; conferido também a 768, 1366×768 e 1440). Título mais longo que isso: confira de novo nesses tamanhos.

## Prévia (estufa)

**Feito (13/12/2026):**
- **Identidade:** os 66 commits trocaram o e-mail do trabalho pelo noreply `83954607+it0dan@users.noreply.github.com` (`git filter-repo --mailmap`). O conteúdo e as datas ficaram idênticos (conferido). O e-mail está configurado só neste repositório; o `~/.gitconfig` global continua com o do trabalho. Backup do histórico antigo: `/home/daniloamaral/backup-jardim-antes-da-identidade.bundle` (apagar quando estiver tudo certo). Os hashes dos commits mudaram, e o ponteiro do repositório de fora (`~/2027`) aponta para um hash antigo.
- gitleaks limpo no histórico. As únicas notas que já passaram pelo git são as 4 de exemplo, todas públicas.
- `previa.yml`: `construir` (sem segredo: lockfile congelado, build, testes, `_headers` com `noindex` e os cabeçalhos do Caddy) → `publicar` (ambiente `previa`, único com o token, wrangler 4.171.0 por `deploy/previa/package-lock.json`, `npm ci --ignore-scripts`, só `arq-previa`). zizmor limpo nos modos normal e pedante; osv-scanner lê o lockfile novo.
- `publicar.yml` só roda com a variável `JARDIM_PUBLICAR=sim` (nada vai ao GHCR nem ao Sigstore antes da VM).
- Repositório público: rascunho privado é `_<slug>.md` (`.gitignore`), e `tests/governanca.spec.ts` recusa nota rastreada sem `publicar: true` (ALL-I5).
- Modelo de ameaças: ALL-I5, SITE-I3, SUP-I2; controles C38 e C39; runbook (token da prévia, nota no GitHub); configuração do GitHub (ambiente `previa`, `JARDIM_PUBLICAR`).
- `curl` anônimo em `estufa.daniloamaral.me` recebe `302` para o login do Access.

**No ar desde 13/12/2026 (noite):**
- Ambiente `previa` no GitHub: só o ramo `main`, variável `CLOUDFLARE_ACCOUNT_ID` e segredo `CLOUDFLARE_API_TOKEN` (token criado pelo Dan: só *Account → Cloudflare Pages → Edit*, 90 dias, sem filtro de IP). **Trocar antes de vencer** (runbook, seção 4).
- Push feito; o `previa` passou de primeira (284 testes, 221 arquivos e o `_headers` enviados). O `publicar` pula os dois jobs (sem `JARDIM_PUBLICAR`).
- O Dan entrou pelo Access e navegou. `estufa.daniloamaral.me`, `arq-previa.pages.dev` e os endereços por deploy (`<hash>.arq-previa.pages.dev`) redirecionam para o login. Na estufa chegam o `X-Robots-Tag: noindex, nofollow` e os cabeçalhos de segurança.
- Erros do console corrigidos:
  - o manifest sem cookie caía no login do Access: agora o `<link rel="manifest">` tem `crossorigin="use-credentials"`;
  - o Cloudflare Web Analytics (*automatic setup* do site `daniloamaral.me` na conta) injetava um beacon que a CSP bloqueava: desligado (*Disable*), com o ok do Dan, para a zona toda, inclusive o `arq-em-breve`. Tinha 6 visualizações, provavelmente do `arq-em-breve`.
- **Decisão do Dan:** a ofuscação de e-mail da Cloudflare (Scrape Shield) fica ligada. Ela troca o `mailto:` por `/cdn-cgi/l/email-protection#…` e carrega o `email-decode.min.js` (mesma origem, aceito pela CSP). O HTML servido difere do gerado só nesse ponto. Hoje ela esconde o `jardim@daniloamaral.me`.
- Os avisos `MaxListenersExceededWarning` e `ObjectMultiplex` no console são de uma extensão do Chrome do Dan, não do site.

**Próximos passos opcionais (do Dan):** ligar a proteção do `main` (`docs/seguranca/configuracao-github.md`, seção 1; com "Require a pull request", cada mudança passa a precisar de PR para chegar à prévia) e apagar o backup `/home/daniloamaral/backup-jardim-antes-da-identidade.bundle`.

## Onde está

- **Site** (`daniloamaral.me/`, branch `main`):
  - Build e testes passam: `pnpm build && pnpm test` → 284 passed, 0 failed, 286 skipped (o normal: vários testes rodam só no projeto desktop).
  - Sem remote configurado, nada foi enviado. Para publicar: `git remote add origin <url> && git push -u origin main`.
- **Marca** (`../arq/`, branch `main`): repositório git próprio, também sem remote. É a fonte dos tokens e dos logos; o site copia com `pnpm sync:marca`.

## Projeto em andamento: arq como servidor

Spec: `spdd/prompt/servidor-jardim.md` (REASONS Canvas). Um passo de Operations por sessão, um commit por passo, push só quando o Dan pedir.

**Ordem aprovada:** 0 → 1 → 2 → 3 → 4 → 5 → 7 → 8 → 6 → 9.

| Passo | Estado |
|---|---|
| 0 · Desenho (docs, ADRs, ameaças) | feito em 12/12/2026 |
| 1 · Índice público | feito em 12/12/2026 |
| 2 · Arquivos para agentes e descoberta | feito em 12/12/2026; texto do `man jardim` aprovado pelo Dan |
| 3 · API v1 | feito em 12/12/2026; contrato OpenAPI 3.2 e dependências aprovados pelo Dan |
| 4 · Servidor MCP | feito em 12/12/2026; revisão `2026-07-28` estrita, `@modelcontextprotocol/server@2.4.0` e SEP-2127 aprovados pelo Dan |
| 5 · CLI `arq` | feito em 12/12/2026; comandos com as pastas do jardim, a pedido do Dan |
| 7 · Empacotamento e endurecimento | **feito em 13/12/2026**; imagens, CSP por `style-src-attr` e JWT com Hono aprovados pelo Dan |
| 8 · CI/CD com portões | **feito em 13/12/2026**; CodeQL, Renovate, GHCR, osv-scanner e gitleaks escolhidos pelo Dan |
| 6 · Áudio | **feito em 13/12/2026**; vozes escolhidas pelo Dan ouvindo amostras, Magalu e `boto3` aprovados |
| 9 · Governança e docs finais | **feito em 13/12/2026**; texto de privacidade, prazos, dono e decisões de log e HSTS aprovados pelo Dan |

**Feito no passo 0** (sem código):
- `docs/arquitetura.md`: contexto, contêineres, fluxo de leitura e de publicação, fronteiras de confiança (F1 a F7) e classificação dos dados, com diagramas em Mermaid.
- `docs/adr/0001` a `0009`, uma ADR por decisão (índice em `docs/adr/README.md`).
- `docs/seguranca/modelo-de-ameacas.md`: STRIDE por interface, 47 ameaças, cada uma com controle, referência OWASP e teste (existente ou passo em que nasce). Versões dos padrões conferidas em 12/12/2026; a OWASP MCP Top 10 ainda está em beta (v0.1).
- O spec ganhou os ajustes do plano aprovado: o índice sai de um endpoint estático (`src/pages/jardim.v1.json.ts`) e não de `scripts/indice.mjs`, porque `textosEm` depende de `astro:content`; o `conteudo` passa por `resolverConexoesMd`, para `[[slug]]` privado não vazar no Markdown público.

**Decisões do Dan (12/12/2026):**
- Robots: buscadores, busca de IA e leitura a pedido liberados; treino recusado (ADR 0010). Entra no passo 2.
- Licença: MIT no código, CC BY 4.0 no conteúdo, marca reservada (ADR 0011). `LICENSE` e `LICENSE-conteudo.md` no passo 9; a indicação no rodapé, no `llms.txt`, nos feeds e no JSON-LD entra no passo 2.
- Regra nova no `AGENTS.md`: decisão que vale registro vira ADR em `docs/adr/`.

**Feito no passo 1:**
- `/jardim.v1.json`: endpoint `src/pages/jardim.v1.json.ts`, montagem em `src/lib/indice-publico.ts` (só `textosEm`/`citadoPor`), contrato zod estrito em `src/lib/jardim/esquema-indice.ts` (validado no build; campo fora do contrato derruba) e hash SHA-256 canônico do conteúdo público.
- `conexoes.mjs`: regra única `destinoDaConexao` para HTML e Markdown; `resolverConexoesMd` para o Markdown público (ADR 0012).
- **Vazamento corrigido:** comentários HTML (`<!-- -->`) de nota pública saíam no HTML do site. Nenhuma nota real tinha comentário. Agora o plugin os remove, e o teste de vazamento procura um comentário marcado (`pt/aberta.md`) em todas as saídas.
- Testes novos: `tests/indice-esquema.spec.ts` (esquema e hash), `tests/indice-publico.spec.ts` (índice real contra o da paleta), unidade de `resolverConexoesMd` e do visitor de comentários, e um segundo teste em `tests/vazamento.spec.ts` que varre o índice gerado com as notas de teste.
- Verificação do spec feita: nota temporária privada com título único não apareceu em `dist/` (texto, índice, Pagefind descomprimido); com o `visivel` quebrado e com a remoção de comentários quebrada, os testes de vazamento falharam; tudo restaurado e a nota apagada.

**Feito no passo 2:**
- Saídas a partir do índice (funções puras em `src/lib/saidas.ts`, endpoints finos): `/llms.txt` (bilíngue, llmstxt.org), `/pt|es/llms-full.txt`, `/pt|es/textos/<slug>.md` (com `<link rel="alternate" type="text/markdown">` na página), `/pt|es/feed.xml` (Atom, só resumo e links), `robots.txt` (ADR 0010).
- `/.well-known/security.txt` (RFC 9116) com `Contact: mailto:jardim@daniloamaral.me` (definido pelo Dan em 12/12/2026, `contatoSeguranca` em `src/lib/redes.ts`). Se o contato voltar a ser TODO, o arquivo deixa de ser gerado.
- JSON-LD `Person` (home e Sobre) e `Article` (notas) em `src/lib/jsonld.ts`, via slot `head` do `Base.astro`. `rel="me"` só em link real de rede (hoje nenhum).
- Página `man jardim` (`/pt/jardim/`, `/es/jardin/`), rota `jardim`, no rodapé (`man jardim`) e na paleta (`man`, e no `help`). Rodapé também mostra "textos em CC BY 4.0".
- Testes novos: `tests/saidas-unidade.spec.ts`, `tests/descoberta.spec.ts`; manual incluído no axe, no responsivo e no alvo de toque; vazamento exige que as saídas novas existam antes de varrer.
- Verificação do spec feita de novo: nota privada temporária não apareceu em nenhuma saída; com o `visivel` quebrado, o teste pegou o vazamento em `llms.txt`, `feed.xml`, `.md` e `llms-full.txt`.

**Feito no passo 3:**
- Contrato `openapi/jardim.v1.yaml` em **OpenAPI 3.2.0** (pedido do Dan: versão vigente e melhores práticas). Convenções na ADR 0013: envelope `{ dados }`, cursor opaco com `paginacao.proximo` e `Link: rel="next"`, ETag forte e `304`, `RateLimit-Policy`/`RateLimit` e `Retry-After`, `about:blank` nos erros que são só HTTP, `414` acima de 2 KiB, `Deprecation`/`Sunset` para o futuro. O spec foi atualizado de 3.1 para 3.2 antes do código.
- Servidor em `servidor/` (Node 26 roda o TypeScript direto, sem build): `nucleo.ts` (listar, ler, buscar, projeção campo a campo; será reaproveitado pelo MCP), `entrada.ts` (entrada estrita e cursor), `limites.ts` (balde de fichas por IP, memória limitada), `api.ts` (Hono), `indice.ts` (carrega e confere esquema e hash) e `principal.ts`. Rodar: `pnpm servidor` (padrão `127.0.0.1:8787`, lê `dist/jardim.v1.json`; variáveis no topo de `principal.ts`).
- Rotas além das do spec, aprovadas: `/api/v1/openapi.yaml`, `/api/v1/problemas/parametro-invalido` e, no site, `/.well-known/api-catalog` (RFC 9727).
- Dependências (aprovadas, versão exata, todas com 7+ dias de publicação, `pnpm audit --prod` limpo): `hono` 4.13.23 (a 5.0 saiu em 8/12/2026; esperar amadurecer), `@hono/node-server` 2.1.11, `zod` 4.6.7; dev: `ajv` 8.20.0, `fast-check` 4.11.0. `astro` e `@astrojs/sitemap` foram para `devDependencies`. `esquema-indice.ts` usa `zod` direto e caminhos relativos com `.ts`, para o servidor importar.
- Sem pacote `yaml` direto: os testes leem o contrato com `parseFrontmatter` do Astro (conferido igual ao PyYAML). O esquema oficial da OpenAPI 3.2 (2025-11-23) está em `tests/fixtures/openapi-3.2.schema.json`; o teste troca o único `$dynamicRef` pelo `$ref` equivalente, porque o ajv não resolve `$dynamicRef` direito.
- Log: só eventos de segurança, em JSON, sem IP e sem valor recebido. O IP vive só na memória do limitador.
- Testes novos: `tests/api.spec.ts` (contrato com ajv sobre o índice real e o de teste, métodos, CORS, cache, paginação, cursor, entrada, busca, limite, 500, índice adulterado, rotas = contrato, tempo da busca), `tests/api-fuzz.spec.ts` (fast-check) e um terceiro teste em `tests/vazamento.spec.ts` (API sobre as notas de teste: lista, cada nota, busca e etiqueta de cada privada, 404 idêntico ao de slug inventado, log).
- Verificação do spec: nota privada temporária com título único não apareceu em `dist/`, em nenhuma resposta da API real (`pnpm servidor`) nem no log; com o `visivel` quebrado e com o 404 ecoando o slug, os testes de vazamento falharam; tudo restaurado e a nota apagada.

**Feito no passo 4:**
- Conferidas na fonte oficial a especificação MCP **2026-07-28** (núcleo sem estado, `_meta` por requisição, cabeçalhos espelhados `MCP-Protocol-Version`, `Mcp-Method` e `Mcp-Name`, `server/discover`, `Origin` `403` contra DNS rebinding e OAuth 2.1 com CIMD/RFC 9728 opcional), a extensão **SEP-2127** (*MCP Server Cards*, Beta) e os padrões OWASP MCP Top 10 (beta v0.1) e Agentic Top 10 2026. Decisões registradas na ADR 0015 e ADR 0009 atualizada.
- Dependência aprovada pelo Dan: `@modelcontextprotocol/server` **`2.4.0`** (versão exata, publicada há 50 dias, licença `Apache-2.0`; a `2.5.0` tinha 4 dias e ficou fora pela quarentena de 7 dias da ADR 0014). Trouxe apenas 2 pacotes (`server` + `core`), sem `@modelcontextprotocol/hono` e com `pnpm audit --prod` limpo.
- Servidor MCP em `servidor/mcp.ts` e composição unificada em `servidor/servidor.ts` (usada por `servidor/principal.ts`): `POST /mcp` em modo `2026-07-28` estrito (`legacy: 'reject'`), recusando `2025-11-25` com `-32022` e `subscriptions/listen` com `404` `-32601` (zero streams SSE abertos); validação de `Host`/`Origin` (`403`), corpo ≤ 16 KiB (`413`), URL ≤ 2 KiB (`414`), `GET`/`PUT`/`DELETE` → `405` e rate limit por IP compartilhado com a API.
- Seis ferramentas somente leitura e idempotentes (`readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, `openWorldHint: false`) sobre `servidor/nucleo.ts` (estendido com `conexoes` e filtros completos em `buscar`): `buscar_notas`, `ler_nota`, `conexoes_da_nota`, `listar_pilares`, `listar_palestras` e `quem_sou`. Todas com `inputSchema` e `outputSchema` estritos (sem ecoar chaves ou valores desconhecidos), saída limitada a 64 KiB (truncamento seguro em UTF-8) e falha fechada.
- Descoberta SEP-2127: `GET /mcp/server-card` (`application/mcp-server-card+json`, com ETag/`304`, CORS e sem listar primitivas) e `/.well-known/ai-catalog.json` estático no site (referenciado também no `/llms.txt`).
- Testes novos: `tests/mcp.spec.ts` (conformidade `2026-07-28`, validação de toda ferramenta contra o `outputSchema` no ajv sobre o índice real e o de teste, snapshot literal das descrições `MCP-T2`, auditoria estática de imports `MCP-E1`, `SITE-I2` do `sw.js`, rate limit compartilhado, teto de 64 KiB e Server Card), `tests/mcp-fuzz.spec.ts` (fast-check) e um quarto teste em `tests/vazamento.spec.ts` (MCP sobre as notas de teste), além da verificação manual com nota privada temporária e quebra intencional do filtro.

**Feito no passo 5** (começado numa sessão com o Gemini, terminado com o Claude):
- CLI em `cli/` (`@daniloamaral/arq`, bin `arq`, `.mjs` puro, zero dependências, **não publicada**): `bin/arq.mjs`, `lib/cliente.mjs` (só `https://daniloamaral.me`, sem redirecionamento, recusa `NODE_TLS_REJECT_UNAUTHORIZED=0`, timeout de 8 s, resposta até 2 MiB, até 50 páginas), `lib/texto.mjs` (`limpaTerminal` contra ANSI/OSC/DCS/CR/C0/C1/BiDi e textos pt/es), `lib/manual.mjs` (`man jardim` sem rede, espelhando `/pt/jardim/`) e `lib/cli.mjs` (comandos). Rodar local: `pnpm arq <comando>`; contra um servidor local, `ARQ_TESTE_LOCAL_URL=http://127.0.0.1:8787 pnpm arq ls`.
- **Pedido do Dan:** os comandos refletem as pastas do jardim como o site mostra: `arq whoami --jardineiro`, `arq ls canteiro/[galho|pilar]` (cabeçalho com o caminho inteiro, por exemplo `canteiro/raiz/agentes/`), `arq git log --colheita`, `arq ping polen` (novo: página de contato e links públicos do `whoami`) e `arq man jardim`; em espanhol, `--jardinero`, `cantero/`, `--cosecha` e `man jardín`. `cat` e `grep` aceitam o caminho do canteiro. As formas curtas (`whoami`, `ls agentes`, `log`) continuam como atalho. A ajuda (`arq --help`) é organizada pelas pastas. Spec atualizado.
- `ARQ_TESTE_LOCAL_URL` (só `http://127.0.0.1` ou `localhost` com porta) existe para os testes e vai junto no pacote; registrado como resíduo aceito em CLI-S1.
- **Armadilha corrigida:** o quinto teste de vazamento chamava a CLI com `execFileSync` enquanto o servidor de teste rodava no mesmo processo; o exec síncrono travava o servidor e a CLI saía por timeout já no primeiro comando, então o teste nunca chegava a procurar vazamento. Agora é assíncrono, como no `cli.spec.ts`.
- Testes: `tests/cli.spec.ts` (todos os comandos em pt e es, humano e `--json`, formas do jardim, paginação, CLI-S1, CLI-T1, CLI-T2, CLI-D1 e o binário real contra o servidor HTTP real) e o quinto teste em `tests/vazamento.spec.ts`.
- Verificação do spec: nota privada temporária com título único não apareceu em `dist/`, em nenhuma saída da CLI real contra o servidor real nem no log; com a CLI ecoando o argumento no erro, o teste de vazamento falhou em `pt/secreta-zimbro`; tudo restaurado e a nota apagada.

**Feito no passo 7** (13/12/2026; ADRs 0017, 0018 e 0019):
- `deploy/Containerfile` com duas imagens (`servidor` em distroless Node 26.14.0 nonroot; `site` em Caddy 2.11.9 como 65532), bases por digest, build completo do site dentro do container. `.dockerignore` na raiz tira segredos, `.git`, `tests/` e saídas locais.
- `deploy/compose.yaml`: site, servidor e `cloudflared` (perfil `tunel`, 2 réplicas), todos só leitura, sem capacidades, `no-new-privileges`, limites e healthcheck, nenhuma porta no host; redes `interno` e `tunel` sem saída para a internet.
- `deploy/Caddyfile`: estático, proxy de `/api/*`, `/mcp*`, `/healthz` e `/ops/*`, cabeçalhos (HSTS sem `preload`, CSP `frame-ancestors 'none'`, COOP, CORP, `Permissions-Policy`, sem `Server`), tipos de `.md`, `.txt`, feed e `/.well-known/*`, cache imutável em `/_astro/`, zstd/gzip, 404 em HTML e log de acesso sem JWT, cookie nem IP completo.
- CSP do site pelo `security.csp` do Astro (`astro.config.mjs`), com os scripts `is:inline` movidos para `src/lib/scripts-inline.mjs`; `'unsafe-inline'` só em `style-src-attr`.
- `servidor/ops.ts`: `GET /ops/saude` atrás do JWT do Cloudflare Access (`JARDIM_ACCESS_EQUIPE` e `JARDIM_ACCESS_AUD`; sem eles, 404), no mesmo limite por IP.
- `deploy/cloudflared/config.yml.exemplo`, `deploy/vm/endurecer.sh` (só aplica com `--aplicar`), `deploy/vm/atualizar.sh` e as units do timer, `deploy/README.md`. **Nada foi provisionado e os scripts da VM não foram executados** (só `bash -n`).
- Testes novos: `tests/seguranca-site.spec.ts` (CSP), `tests/ops.spec.ts` (JWT) e `tests/deploy.spec.ts` (Containerfile, compose, Caddyfile, scripts e, com `JARDIM_TESTE_ORIGEM`, os cabeçalhos ao vivo). Quebras de propósito conferidas: script sem hash no build, `aud` e `iss` sem checagem e `read_only: false` no compose fizeram os testes falharem.
- Verificado de verdade no Docker local: as duas imagens construídas, a pilha subiu saudável, cabeçalhos e tipos conferidos com curl e pelo teste ao vivo, escrita negada nos dois containers (uid 65532), arquivos de licença das dependências presentes na imagem e nenhum `src/content`. Tudo removido depois (containers, redes e imagens); o cache do BuildKit, compartilhado, ficou.
- Achados no caminho: o `hide .*` do Caddy escondia `/.well-known/`; o Docker não publica porta de container que só está em rede `internal` (por isso a sobreposição de teste); `flush ruleset` no nftables apagaria as regras do Docker; o log padrão do Caddy gravaria o JWT do Access.

**Feito no passo 8** (13/12/2026; ADR 0020):
- `.github/workflows/portoes.yml`: em PR para `main`, toda segunda às 9h17 UTC e chamado pelo `publicar.yml`. Jobs: `testes` (lockfile congelado, `pnpm build`, `pnpm test`, as duas imagens pelo compose, `deploy/ci/conferir-imagens.sh` e a pilha no ar com `tests/deploy.spec.ts` ao vivo), `dependencias` (osv-scanner), `segredos` (gitleaks no histórico, `--redact`), `estatica` (CodeQL em JS/TS e Actions, falha com qualquer achado) e `workflows-e-scripts` (zizmor e shellcheck).
- `.github/workflows/publicar.yml`: só em push para `main`. Roda os portões e depois, num job que não instala nada no runner (`packages: write` e `id-token: write` só ali), faz o seguinte: constrói, confere por dentro, gera o SBOM CycloneDX (syft), envia com a tag `sha-<commit>`, assina (cosign v3.1.6 keyless), atesta a proveniência SLSA v1 (montada com `jq`) e o SBOM, e confere tudo com os comandos da VM. Só no fim move a tag `main`.
- Ferramentas como imagem `docker://` por digest: osv-scanner 2.7.1, gitleaks 8.30.1, zizmor 1.33.1, shellcheck 0.12.0 e syft 1.57.2. Só quatro actions, por SHA: checkout 7.0.1, setup-node 7.2.0, codeql-action 4.39.5 (a 4.39.6 tinha 4 dias) e cosign-installer 4.1.4. Todas conferidas na fonte em 13/12/2026, com 7 dias ou mais.
- `.github/renovate.json`: 7 dias com data obrigatória, PR só depois da quarentena, major com aprovação no painel, sem *automerge* e sem manutenção de lockfile. Grupos: node (`.nvmrc` + imagem de build + distroless), actions e ferramentas. Regex para `pnpm@X` e para a versão do cosign. Validado contra o esquema oficial.
- `osv-scanner.toml`: as 3 falhas médias do `css-what` 7.0.0 (astro → svgo, só no build) ficam ignoradas até 27/01/2027, a pedido do Dan.
- `deploy/ci/conferir-imagens.sh` (BUILD-I1): não pode haver `src/content`, `.env` ou `.git` em lugar nenhum das imagens, nem testes fora de `node_modules`. Do `dist/`, o servidor só leva o índice. Nenhuma nota de teste pode aparecer no índice nem nas páginas.
- **Bug corrigido no `deploy/vm/atualizar.sh`** (achado pelo shellcheck, SC2337): o `grep -m1` no fim de um pipe com `pipefail` podia derrubar o `docker inspect` com SIGPIPE, e aí a VM ficava sem atualizar de vez em quando.
- `deploy/README.md`: cosign **v3** na VM (a v2 não lê as assinaturas da v3), formato do `identidade.env` (`REGISTRO` minúsculo, `REPO_GITHUB` com as maiúsculas do GitHub) e token de leitura se o pacote do GHCR for privado.
- Testes novos: `tests/ci.spec.ts` (10 testes: SHA/digest, permissões, gatilhos, `persist-credentials`, nenhum `${{ }}` em `run:`, os portões, a ordem do publicar e a identidade da VM, pnpm igual ao Containerfile, Renovate, exceções do osv com no máximo 90 dias, todo `.sh` no shellcheck).
- Verificado aqui, pelas mesmas imagens fixadas: gitleaks limpo (63 commits), osv limpo com a exceção, shellcheck limpo, zizmor limpo até no modo pedante, imagens construídas e conferidas, pilha saudável com o teste ao vivo passando, syft gerando o SBOM do servidor (~380 KB). Quebras de propósito conferidas: imagem com `src/content`, com arquivo a mais no `dist/`, com nota de teste no índice e com nota de teste nas páginas fizeram o script falhar. Action por tag e `id-token` nos portões fizeram o `ci.spec` falhar. Tudo foi removido depois.
- **Não rodou de verdade** (só arquivos, nada no GitHub): o primeiro push para `main` é o primeiro teste real. Pontos a olhar nessa hora: o GHCR aceitando assinatura e atestado da cosign v3 (o próprio workflow confere e falha se não der); o tamanho do atestado do SBOM no Rekor (se recusar, o plano B é anexar o SBOM sem atestar e registrar numa ADR); o CodeQL só é gratuito com o repositório **público**; e o Chrome do runner, que o Playwright usa (`channel: 'chrome'`).

**Feito no passo 6** (13/12/2026; ADR 0021):
- Vozes escolhidas pelo Dan ouvindo amostras ("feminina, PT-BR, bem suave, calma, que fale pausadamente"): `0.8 · pf_dora + 0.2 · af_heart` (pt) e `0.8 · ef_dora + 0.2 · af_heart` (es), velocidade 0,85, 550 ms entre frases. São as únicas femininas do Kokoro nos dois idiomas.
- `scripts/audio/`: `gerar.py` (lê só `dist/jardim.v1.json`; `--simular`, `--so-local PASTA` para ouvir antes, envio ao bucket e `--apagar-orfaos`), `texto.py` (Markdown público → frases, sem código, URL nem marcação; hash do texto), `test_texto.py`, `requirements.txt` com versão exata e hash (`kokoro-onnx` 0.6.1, `boto3` 1.44.19, compilado com `--exclude-newer 2026-12-06`) e `README.md` (preparar, bucket na Magalu, rodar, atualizar dependências, licenças).
- `audio/manifesto.json` (começa vazio): hash do texto público → `notas/<sha256 do MP3>.mp3`, SHA-256, bytes, duração, voz e receita. Sem slug. Lido por `src/lib/jardim/audio.ts` (esquema estrito, base fixa `https://audio.daniloamaral.me/`), que preenche `audio` no índice. API, MCP e CLI já projetavam o campo.
- Player `src/components/jardim/AudioNota.astro` na nota: `$ play <slug>.mp3 # ouvir esta nota · N min · voz sintética, gerada do texto com Kokoro`, `<audio controls preload="none">` nativo e textos em pt/es (`audio.*` em `ui.ts`). Conferido em celular e desktop, claro e escuro, com axe limpo, na página de teste.
- CSP: `media-src 'self' https://audio.daniloamaral.me`. CI: osv-scanner também no `scripts/audio/requirements.txt` e CodeQL também em Python.
- Testes: `tests/audio.spec.ts` (hash igual em TS e Python, testes Python, manifesto estrito, CSP, regras do script, dependências com hash, nenhum MP3 no git) e o teste de vazamento com `tests/fixtures/audio/manifesto.json`: só `pt/aberta` ganha áudio e player, e a entrada-isca não aparece em lugar nenhum. Quebra de propósito conferida: com o build ligando uma entrada qualquer do manifesto a notas sem áudio, o vazamento falhou. O arquivo foi restaurado.
- Gerado de verdade aqui, sem enviar nada: as 4 notas de exemplo viraram MP3 com `--so-local` (36 a 83 s cada). **O envio ao bucket não foi testado**, porque não há bucket nem credencial. É o primeiro teste real quando o Dan rodar.
- Se o hash de `pt/aberta` mudar (nota de teste editada), o vazamento falha com o hash novo na mensagem: atualize a chave em `tests/fixtures/audio/manifesto.json`.

**Para o Dan publicar o áudio (nada foi feito):** criar o bucket na Magalu (leitura pública dos objetos, sem listagem) e uma chave que só escreve nele; apontar `audio.daniloamaral.me` pela Cloudflare; seguir `scripts/audio/README.md`. Antes, ouvir as notas reais com `--so-local`. Siglas pronunciadas errado entram no dicionário `PRONUNCIA` de `texto.py`.

**Feito no passo 9** (13/12/2026; ADRs 0022 e 0023):
- `SECURITY.md`: reporte privado do GitHub ou `jardim@daniloamaral.me`, prazos de 3 dias úteis, 7 e 30 dias, divulgação em até 90, escopo e porto seguro. Tem um resumo em inglês.
- `.github/CODEOWNERS` (`@it0dan`), `LICENSE` (MIT) e `LICENSE-conteudo.md` (CC BY 4.0, marca reservada, voz sintética).
- `docs/runbook.md`: primeira vez, rotina, rollback (pelo git e na pressa), troca de credenciais, lembretes com data (`security.txt`, exceção do osv, HSTS), incidentes (nota vazada, segredo, dependência, VM, abuso), reconstrução e onde olhar.
- `docs/seguranca/controles.md`: 37 controles, cobrindo as 51 ameaças, com referência OWASP e teste. `docs/seguranca/configuracao-github.md`: *ruleset* do `main`, Actions, segurança do repositório, Renovate, GHCR e conta.
- **Log de acesso sem o termo de busca** (ADR 0022, decisão do Dan): `request>uri query { replace q REDACTED }` no Caddyfile, conferido no Docker (a busca virou `q=REDACTED` no log). **HSTS segue sem `preload`** (ADR 0023).
- Página de privacidade (pt e es, texto aprovado pelo Dan): servidor na Magalu atrás da Cloudflare, log com IP mascarado e sem busca, novas seções "API, MCP e CLI" e "Áudio das notas", data em 13/12/2026. O TODO do provedor saiu.
- Testes: `tests/governanca.spec.ts` (toda ameaça com controle, testes citados existem, contato e dono iguais em todo lugar, licenças, runbook com as datas certas) e o filtro do `q` em `tests/deploy.spec.ts`.
- Ficou para depois, de propósito: API, MCP e `arq` no `man jardim`, até o servidor estar no ar e a CLI publicada.

**Para o Dan configurar no GitHub (passo 9 documenta; nada foi feito):** criar o repositório; instalar o app do Renovate; ativar o code scanning; proteger o `main` (PR obrigatório com os checks de `portoes`, commits assinados, sem push forçado); em Actions, permitir só actions fixadas por SHA; e, depois do primeiro `publicar`, decidir se os pacotes `servidor` e `site` do GHCR ficam públicos.

**Para os próximos passos, lembrar:**
- Links clicáveis `[...](https://daniloamaral.me/...)` dentro do `/llms.txt` são verificados por `tests/descoberta.spec.ts` contra o `astro preview` (que só enxerga `dist/`, sem o processo `servidor/`): enquanto os testes rodarem contra o `astro preview`, links Markdown em `llms.txt` devem apontar só para arquivos estáticos de `dist/` (como `/.well-known/ai-catalog.json`), citando rotas do servidor (`/api/v1/*`, `/mcp*`) em código inline.
- Passo 8 e 9 (licenças de dependências; os `LICENSE` já estão na imagem do servidor, conferido no passo 7): `@modelcontextprotocol/server` e `@modelcontextprotocol/core` usam licença **Apache-2.0** (as demais dependências diretas de produção são MIT). Preservar os arquivos `LICENSE`/`NOTICE` de `node_modules` intactos no `Containerfile` e no SBOM.
- Acompanhar SEP-2127 (*MCP Server Cards*, ADR 0016): a extensão ainda está em estágio Beta e a URL oficial do campo `$schema` (`https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json`) ainda respondia `404` em 12/12/2026; revalidar quando a extensão passar para Stable.
- O actionlint (1.7.12, o mais recente) ainda não entende a sintaxe `uses: $/…` (julho de 2026) e por isso ficou fora do CI. Quando sair versão que entenda, vale incluir.
- `osv-scanner.toml`: a exceção do `css-what` vence em 27/01/2027. A partir daí o portão volta a falhar, de propósito.
- Passo 9: o runbook precisa dizer que o `security.txt` vence 180 dias depois do último build.
- Passo 9: HSTS está sem `preload` (entrar na lista de preload é difícil de desfazer); decidir com o Dan. O runbook detalha `deploy/README.md` (VM, túnel, Access, rotação da credencial do túnel, volta de versão) e a página de privacidade precisa citar o log de acesso do Caddy (IP mascarado /24 e /48, sem cookie nem token).
- Passo 9 (pedido do Dan, 12/12/2026): hoje a API, o MCP e a CLI não aparecem em nenhuma página do site. Só o `llms.txt` (em código inline) e os `/.well-known/*` os citam. Quando o servidor estiver no ar (passo 7) e a CLI publicada, acrescentar à seção "Outras formas de ler" do `man jardim` (`src/views/Jardim.astro`, chaves `jardim.outras.*` em `src/i18n/ui.ts`), em pt e es: `api/v1` (link para `/api/v1/openapi.yaml`), `mcp` (endereço `https://daniloamaral.me/mcp` para configurar em cliente de IA) e `arq` (`npx @daniloamaral/arq man jardim`, só depois de publicar). Nesse momento, trocar no `llms.txt` o código inline por links e ajustar `tests/descoberta.spec.ts`. **Mostrar o texto ao Dan antes**, como no `man jardim`.
- Shell desta máquina: `grep` é o `ugrep`; padrão que começa com `-` precisa de `--`. Não encadeie `pnpm build | grep`: se o grep falhar, o build morre no meio.
- O `whoami.links` do índice só traz links reais (preenchido em 19/12/2026); fica vazio se `src/lib/redes.ts` voltar a ter `TODO`; o mesmo vale para `rel="me"` e o JSON-LD `Person` no passo 2.
- No passo 2, `.md`, `llms-full.txt` e feeds devem partir do índice ou de `resolverConexoesMd`, nunca do corpo cru.
- Dependências novas entram no passo em que forem usadas, sempre perguntando antes (tabela na ADR 0008).

## Sessão anterior (11/12/2026)

### O que mudou

1. **Jardim:** o frontmatter das notas passou a ser lido como YAML pelo parser do Astro (`lerNota` em `src/lib/jardim/notas.mjs`). YAML inválido derruba o build com `[jardim] frontmatter inválido em …`. Commit `2640812`.
2. **Marca:** a cópia `arq-identidade/` foi removida e a fonte única é `../arq/00-marca` (`6adc208`).
3. **Desktop (≥ 64rem):**
   - herói na primeira tela;
   - páginas de coluna única no eixo do logo;
   - fim da nota na largura da prosa;
   - meta dos cartões balanceada.

   O celular ficou idêntico pixel a pixel (`5c53d5b`…`84da8cd`).
4. **Home e navegação:**
   - A home desce na ordem do menu: Sobre → Textos → Palestras → Contato.
   - O item do menu acende conforme a seção na tela (`src/scripts/secao-atual.ts`).
   - Foram extraídos `LinhaPalestras`, `Redes`, `lib/palestras.ts` e `lib/redes.ts`.
5. **Identidade textual "comando + jardim":**
   - As barras (topbar, rodapé, barra inferior, gaveta) mostram só o comando: `whoami · ls · git log · ping`.
   - O nome do jardim fica nas páginas e seções:
     - na dica (title) do topbar;
     - nas árvores da home e da gaveta (`jardineiro/ canteiro/ colheita/ polen/`);
     - nos botões das seções (`$ whoami --jardineiro`, `$ ls canteiro/`, `$ git log --colheita`, `$ ping polen`).
   - Em espanhol: `--jardinero`, `cantero/`, `--cosecha`, `polen`.
   - Os dados vêm de `nomesRotas` (`cmd`, `arg`, `jardim`) em `src/i18n/ui.ts`.
   - `CabecaSecao` agora quebra o botão para baixo do título no celular.
6. **Privacidade e acessibilidade:**
   - Páginas novas: `/pt/privacidade/`, `/es/privacidad/`, `/pt/acessibilidade/` e `/es/accesibilidad/`.
   - Ficam fora do menu. O rodapé tem `privacidade.md · acessibilidade.md`, e as duas também estão na paleta (Ctrl K).
   - Conclusão da análise:
     - **Privacidade:** não precisa de aviso de cookies. O site não usa cookies nem terceiros; só guarda `tema` e `idioma` no localStorage e o cache offline.
     - **Acessibilidade:** a meta declarada é a WCAG 2.2 AA, coberta pelo axe nos testes.

## Pendências (do Dan)

- [x] `src/lib/redes.ts`: links reais (19/12/2026). Falta criar o Instagram `@jardimdodan`.
- [x] Bio real em pt (texto do Dan, 19/12/2026, em `sobre.lead` e `src/pages/pt/sobre.astro`).
- [ ] Revisar a tradução da bio em es (`sobre.lead` e `src/pages/es/sobre-mi.astro`).
- [ ] Revisar os textos de privacidade e acessibilidade (`privacidade.*` e `acessibilidade.*` em `src/i18n/ui.ts`). São um rascunho, não um parecer jurídico.
- [ ] Ao revisar as políticas, atualizar a data fixa `atualizado` nas duas views (privacidade em 13/12/2026, acessibilidade em 11/12/2026).
- [x] Notas de exemplo fora do ar (19/12/2026): moraram em `src/content/textos/` e agora são `tests/fixtures/exemplos/`, usadas só pelos testes (`pnpm build:testes`, `dist-testes/`). A primeira nota do Dan é `pt/idealizando-meu-jardim-digital`. O espanhol ainda não tem nota.
- [ ] Configurar o remote dos dois repositórios e fazer o push.

## Como retomar

```sh
cd daniloamaral.me
source ~/.nvm/nvm.sh && nvm use
pnpm build && pnpm test
pnpm exec astro preview --host --port 4322   # preview na rede local (celular)
```

- **Comparação visual:** os scripts de captura e comparação de telas desta sessão ficaram numa pasta temporária, que não persiste. Se precisar de comparação pixel a pixel de novo, recrie-os.
- **Fora do escopo até agora:** os comandos da paleta (`cd sobre`…), os prompts dentro das páginas e os títulos não seguiram a identidade "comando + jardim".
