# HANDOFF

Estado do projeto ao fim da sessão de 13/12/2026. Leia junto com `CLAUDE.md` e `AGENTS.md`.

## Como retomar (próxima sessão: passo 8, CI/CD com portões de segurança)

1. Leia este arquivo, `CLAUDE.md`, `AGENTS.md` e, no spec `spdd/prompt/servidor-jardim.md`, o passo **8** de Operations, as Norms e os **Safeguards**. **Só escreva arquivos** (`.github/workflows/`, configuração do Dependabot ou Renovate): não crie repositório, não configure nada no GitHub nem no registro, não faça push.
2. Confira o ambiente: `source ~/.nvm/nvm.sh && nvm use && pnpm build && pnpm test` (esperado: 261 passed, 0 failed, 240 skipped; o teste ao vivo de `tests/deploy.spec.ts` é pulado sem `JARDIM_TESTE_ORIGEM`). Último commit: o do passo 7. Nada foi enviado para remote.
3. O que o passo 8 entrega (spec), já amarrado ao que o 7 deixou:
   - Actions fixadas por SHA, permissões mínimas por job, OIDC; `pnpm install --frozen-lockfile`.
   - Portões: `pnpm build`, `pnpm test` (inclui o vazamento), auditoria de dependências (osv-scanner ou equivalente), varredura de segredos (gitleaks ou equivalente), análise estática (CodeQL ou Semgrep).
   - Construir as duas imagens de `deploy/Containerfile` (`--target servidor` e `--target site`), subir a pilha do compose com a sobreposição de teste (veja `deploy/README.md`) e rodar `tests/deploy.spec.ts` com `JARDIM_TESTE_ORIGEM`; listar os arquivos da imagem do servidor e falhar se aparecer `src/content` ou nota de teste (BUILD-I1).
   - SBOM, assinatura cosign keyless e atestado de proveniência SLSA das duas imagens, publicadas como `<REGISTRO>/servidor:<ramo>` e `<REGISTRO>/site:<ramo>`. A identidade do workflow tem que bater com o que `deploy/vm/atualizar.sh` exige: `https://github.com/<REPO_GITHUB>/<WORKFLOW>@refs/heads/<RAMO>` (sugestão: `.github/workflows/publicar.yml`) e `cosign verify-attestation --type slsaprovenance1`.
   - Dependabot ou Renovate para npm, actions e as bases do Containerfile (fixadas por digest), respeitando os 7 dias da ADR 0014.
4. Antes de escrever: conferir na fonte as versões e os SHAs atuais das actions e das ferramentas, e **perguntar ao Dan** quais ferramentas adotar (osv-scanner, gitleaks, CodeQL ou Semgrep, Dependabot ou Renovate) e qual registro usar (GHCR sugerido).
5. Fechar o passo como nos anteriores: modelo de ameaças (linhas `SUP-*`), este HANDOFF, `CLAUDE.md` se algo mudar, ADR se houver decisão nova, um commit, sem push.
6. Depois do 8, a ordem segue: 6 (áudio), 9 (docs finais, privacidade, licenças). Um passo por sessão.

**Serviços desta sessão (13/12/2026):** o `astro dev` (porta 4323, daemon, pare com `pnpm exec astro dev stop`) e o `python3 -m http.server 4322` (servindo `dist/`, já com a CSP do passo 7) ficaram no ar para o Dan testar pelo celular e pelo navegador. O `astro preview` na porta 4321 não é desta sessão: os testes do Playwright o reaproveitam, não pare. Nenhum container do jardim ficou rodando.

## Onde está

- **Site** (`daniloamaral.me/`, branch `main`):
  - Build e testes passam: `pnpm build && pnpm test` → 261 passed, 0 failed, 240 skipped (o normal: vários testes rodam só no projeto desktop).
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
| 8 · CI/CD | próximo (só arquivos; nada é configurado no GitHub) |
| 6, 9 | não começados |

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

**Para os próximos passos, lembrar:**
- Links clicáveis `[...](https://daniloamaral.me/...)` dentro do `/llms.txt` são verificados por `tests/descoberta.spec.ts` contra o `astro preview` (que só enxerga `dist/`, sem o processo `servidor/`): enquanto os testes rodarem contra o `astro preview`, links Markdown em `llms.txt` devem apontar só para arquivos estáticos de `dist/` (como `/.well-known/ai-catalog.json`), citando rotas do servidor (`/api/v1/*`, `/mcp*`) em código inline.
- Passo 8 e 9 (licenças de dependências; os `LICENSE` já estão na imagem do servidor, conferido no passo 7): `@modelcontextprotocol/server` e `@modelcontextprotocol/core` usam licença **Apache-2.0** (as demais dependências diretas de produção são MIT). Preservar os arquivos `LICENSE`/`NOTICE` de `node_modules` intactos no `Containerfile` e no SBOM.
- Acompanhar SEP-2127 (*MCP Server Cards*, ADR 0016): a extensão ainda está em estágio Beta e a URL oficial do campo `$schema` (`https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json`) ainda respondia `404` em 12/12/2026; revalidar quando a extensão passar para Stable.
- Passo 8: os scripts de `deploy/vm/` só passaram por `bash -n`. O shellcheck não rodou (não há ferramenta aprovada nesta máquina, e rodar os scripts da VM aqui, mesmo em simulação, não é permitido). Incluir shellcheck no CI, como ferramenta a aprovar junto com as outras.
- Passo 9: o runbook precisa dizer que o `security.txt` vence 180 dias depois do último build.
- Passo 9: HSTS está sem `preload` (entrar na lista de preload é difícil de desfazer); decidir com o Dan. O runbook detalha `deploy/README.md` (VM, túnel, Access, rotação da credencial do túnel, volta de versão) e a página de privacidade precisa citar o log de acesso do Caddy (IP mascarado /24 e /48, sem cookie nem token).
- Passo 9 (pedido do Dan, 12/12/2026): hoje a API, o MCP e a CLI não aparecem em nenhuma página do site. Só o `llms.txt` (em código inline) e os `/.well-known/*` os citam. Quando o servidor estiver no ar (passo 7) e a CLI publicada, acrescentar à seção "Outras formas de ler" do `man jardim` (`src/views/Jardim.astro`, chaves `jardim.outras.*` em `src/i18n/ui.ts`), em pt e es: `api/v1` (link para `/api/v1/openapi.yaml`), `mcp` (endereço `https://daniloamaral.me/mcp` para configurar em cliente de IA) e `arq` (`npx @daniloamaral/arq man jardim`, só depois de publicar). Nesse momento, trocar no `llms.txt` o código inline por links e ajustar `tests/descoberta.spec.ts`. **Mostrar o texto ao Dan antes**, como no `man jardim`.
- Shell desta máquina: `grep` é o `ugrep`; padrão que começa com `-` precisa de `--`. Não encadeie `pnpm build | grep`: se o grep falhar, o build morre no meio.
- O `whoami.links` do índice está vazio enquanto `src/lib/redes.ts` tiver `TODO`; o mesmo vale para `rel="me"` e o JSON-LD `Person` no passo 2.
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

- [ ] `src/lib/redes.ts`: links reais de LinkedIn, GitHub, Instagram e e-mail (hoje `TODO`). O contato de segurança já está definido. As páginas de contato, privacidade e acessibilidade dependem disso para o "Falar comigo".
- [ ] Bio real em `src/pages/pt/sobre.astro` e `src/pages/es/sobre-mi.astro` (TODO no arquivo).
- [ ] Revisar os textos de privacidade e acessibilidade (`privacidade.*` e `acessibilidade.*` em `src/i18n/ui.ts`). São um rascunho, não um parecer jurídico.
- [ ] Escolher a hospedagem e citar o provedor em "O servidor" (TODO em `src/views/Privacidade.astro`).
- [ ] Ao revisar as políticas, atualizar a data fixa `atualizado` (11/12/2026) nas duas views.
- [ ] As notas de exemplo (`man-mcp`, `toda-arquitetura-e-uma-decisao`) e a palestra de exemplo ainda estão no ar; trocar pelo conteúdo real.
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
