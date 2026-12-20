# Modelo de ameaças

> Estado: **desenho** (passo 0). A coluna "Teste" diz se a prova já existe ou em que passo ela nasce. Atualizado no passo 7. Este documento é atualizado a cada passo; o mapa completo controle → ameaça → teste fica em `controles.md` (passo 9).

## Como ler

**Princípio:** robusto sem overengineering. Cada controle responde à pergunta "que ameaça isso mitiga aqui?". Controle sem ameaça correspondente não entra, e ameaça sem controle aparece como **risco aceito**, com o motivo.

**STRIDE** é um jeito de não esquecer categorias de ameaça. Cada letra é uma pergunta:

| Letra | Ameaça | Pergunta | Propriedade que protege |
|---|---|---|---|
| S | *Spoofing*, falsificação | alguém pode se passar por outro? | autenticidade |
| T | *Tampering*, adulteração | alguém pode mudar dado ou código? | integridade |
| R | *Repudiation*, repúdio | alguém pode negar o que fez? | rastreabilidade |
| I | *Information disclosure*, vazamento | algo que não devia sair, sai? | confidencialidade |
| D | *Denial of service*, negação de serviço | alguém pode derrubar ou encarecer? | disponibilidade |
| E | *Elevation of privilege*, elevação | alguém pode fazer mais do que devia? | autorização |

**IDs:** `INTERFACE-LETRA número`, por exemplo `API-D1`. As fronteiras (F1 a F7) estão em [`../arquitetura.md`](../arquitetura.md#fronteiras-de-confiança).

**O que estamos protegendo, em ordem:**

1. **Notas privadas** (`publicar: false`). O maior risco do projeto: vazar um texto que eu ainda não quis mostrar.
2. **Integridade do que é publicado.** Ninguém além de mim pode pôr palavras no meu site.
3. **Segredos** (credencial do túnel, do bucket, do registro).
4. **Disponibilidade e custo.** O site no ar sem conta surpresa.

**Quem ataca, de forma realista:** scanners automáticos, bots de raspagem, alguém tentando achar rascunhos, um pacote npm malicioso na cadeia de dependências e, no MCP, conteúdo de terceiros tentando manipular um agente. Atacante estatal com zero-day fica fora do escopo, e está escrito aqui para isso ficar claro.

## Referências (versões conferidas em 12/12/2026)

| Sigla neste documento | Padrão | Observação |
|---|---|---|
| `T10:A0x` | OWASP Top 10:2025 | A03 *Software Supply Chain Failures* e A10 *Mishandling of Exceptional Conditions* são novas |
| `API0x` | OWASP API Security Top 10, edição 2023 | edição vigente; não há edição mais nova |
| `MCP0x` | OWASP MCP Top 10 (2025) | **em beta (v0.1)**: os nomes podem mudar |
| `ASI0x` | OWASP Top 10 for Agentic Applications 2026 | publicado em 9/12/2025 |
| `ASVS` | OWASP ASVS 5.0.0 | checklist de verificação; os IDs vão citados como `v5.0.0-x.y.z` no `controles.md` |
| — | Especificação MCP 2026-07-28 | núcleo sem estado, `server/discover`, cabeçalhos espelhados; conferida no passo 4 |
| — | RFC 9457, RFC 9116, RFC 9728, OAuth 2.1 | erros, `security.txt`, desenho futuro de autorização |

## Transversal: vazamento de nota privada

É a ameaça número 1 e atravessa todas as interfaces, por isso vem primeiro.

| ID | STRIDE | Ameaça | Controle | Referência | Teste |
|---|---|---|---|---|---|
| ALL-I1 | I | Nota `publicar: false` aparece em alguma saída (HTML, Pagefind, índice, API, MCP, CLI, `.md`, `llms-full.txt`, feeds, áudio, logs) | O filtro `visivel` roda só no build; tudo parte de `textosEm`/`citadoPor` ([0005](../adr/0005-indice-publico-como-unica-fonte.md)); o servidor só recebe o `dist/` | T10:A01, API03 | **existe:** `tests/entrega/vazamento.spec.ts` (HTML, Pagefind, `jardim.v1.json`; desde o passo 2, `.md`, feeds, `llms.txt`, `llms-full.txt` e `.well-known/ai-catalog.json`; desde o passo 3, a API; e, desde o passo 4, o MCP: lista, busca, leitura, conexões, erros byte a byte idênticos e log). Desde o passo 5, também a CLI (binário real contra o servidor das notas de teste). Estendido no 6 (áudio) |
| ALL-I2 | I | `[[slug]]` de nota privada no Markdown público entrega o slug ou o título | Regra única `destinoDaConexao`, usada pelo plugin (HTML) e por `resolverConexoesMd` (Markdown público), de forma conservadora ([0012](../adr/0012-markdown-publico-conservador.md)) | T10:A01 | **existe:** `tests/nucleo/jardim.spec.ts` (HTML e Markdown) + `tests/entrega/vazamento.spec.ts` (conteúdo do índice) |
| ALL-I3 | I | Existência de nota privada inferida por contagem, tamanho de lista, hash ou buraco na paginação | Contagens, cursores e o hash do índice são calculados só sobre o público. Resíduo aceito: o aviso "nota ainda não publicada" revela que *alguma* nota não publicada é citada, nunca qual | T10:A01 | **existe:** `tests/entrega/vazamento.spec.ts` (contagens dos pilares = notas públicas; hash recalculado só com o público) + API: paginação percorre exatamente as públicas, cursor só guarda posição na lista pública |
| ALL-I4 | I | Comentário HTML (rascunho) numa nota pública sai no HTML ou no Markdown. **Saía no HTML até o passo 1**; nenhuma nota real tinha comentário | Plugin remove nós de comentário; `resolverConexoesMd` remove todos ([0012](../adr/0012-markdown-publico-conservador.md)) | T10:A01 | **existe:** `tests/entrega/vazamento.spec.ts` (comentário marcado em `pt/aberta.md`, procurado em todas as saídas) + unidade |
| ALL-I5 | I | Nota privada commitada no repositório, que é público: `publicar: false` esconde do site, não do GitHub | Rascunho privado se chama `_<slug>.md` e o `.gitignore` o deixa fora do git; regra no `CLAUDE.md` ([0024](../adr/0024-previa-no-cloudflare-pages.md)). Resíduo: depois do push, apagar não basta (forks e clones); seguir o runbook | T10:A01 | **existe:** `tests/entrega/governanca.spec.ts` (toda nota no git tem `publicar: true`; o `.gitignore` esconde `_*.md`) |
| BUILD-I1 | I | Dado privado chega à imagem de produção | O `Containerfile` copia só `dist/` e `servidor/`; `.dockerignore` exclui `conteudo/` | T10:A02 | **existe:** `tests/entrega/deploy.spec.ts` (o estágio `servidor` só copia servidor, contrato e `dist/jardim.v1.json`; `.dockerignore` tira `tests/`, `.env`, `.git`) + lista de arquivos das duas imagens conferida à mão em 13/12/2026 (sem `conteudo`); lista automática: `deploy/ci/conferir-imagens.sh` nos dois workflows (nada de `conteudo`, testes ou `.env` em nenhuma imagem; do `dist/`, o servidor só leva o índice; nenhuma nota de teste no índice nem nas páginas), com quebras de propósito conferidas em 13/12/2026 |

## Site (estático, Caddy)

| ID | STRIDE | Ameaça | Controle | Referência | Teste |
|---|---|---|---|---|---|
| SITE-T1 | T | Script injetado na página (XSS) via conteúdo ou dependência | CSP estrita com hash dos scripts inline (`security.csp` do Astro); sem `unsafe-inline` em `script-src`; `'wasm-unsafe-eval'` só porque o Pagefind usa WASM | T10:A05 | **existe:** `tests/site/seguranca-site.spec.ts` (hash de todo script inline do `dist/` na CSP da página; nenhuma violação no navegador navegando, trocando tema e buscando). Resíduo aceito: `'unsafe-inline'` só em `style-src-attr` (atributos `style=`), [0017](../adr/0017-csp-do-site.md) |
| SITE-T2 | T | Clickjacking: o site num `<iframe>` alheio | `frame-ancestors 'none'` no cabeçalho (CSP em `<meta>` não aceita essa diretiva) | T10:A02 | **existe:** `tests/entrega/deploy.spec.ts` (Caddyfile; ao vivo com `JARDIM_TESTE_ORIGEM`: `frame-ancestors 'none'` e `X-Frame-Options: DENY`) |
| SITE-T3 | T | A borda muda a página no caminho (script de medição, troca de e-mail, detecção de robôs) e desmente a página de privacidade | Esses recursos desligados na zona (à mão, no runbook); depois de publicar, cada página no ar é comparada byte a byte com a do build ([0030](../adr/0030-abrir-pelo-pages.md)) | T10:A08, T10:A02 | **existe:** `tests/entrega/pages.spec.ts` (a conferência pega medição, e-mail trocado, cookie, noindex e cabeçalho perdido) |
| SITE-I1 | I | Rebaixamento para HTTP ou cookie/estado vazado entre origens | HSTS, `Referrer-Policy`, COOP, CORP, `X-Content-Type-Options` | T10:A02, T10:A04 | **existe:** `tests/entrega/deploy.spec.ts` (Caddyfile e, ao vivo, HSTS, `Referrer-Policy`, COOP, CORP, `nosniff`, `Permissions-Policy`, sem `Server`) |
| SITE-D1 | D | Pico de tráfego derruba a origem ou gera custo | Cache na borda; estático servido pelo Caddy; túnel sem porta aberta ([0003](../adr/0003-tunel-sem-porta-de-entrada.md)) | API04 | risco residual aceito; runbook no passo 9 |
| SITE-S1 | S | `security.txt` com contato falso ou de placeholder manda relatos de falha para lugar nenhum | O arquivo só é gerado com contato real (`contatoSeguranca` em `site/lib/redes.ts`); `Expires` renovado a cada build, a 180 dias | T10:A09 | **existe:** `tests/site/descoberta.spec.ts` (ausente enquanto TODO) + unidade em `tests/site/saidas.spec.ts` |
| SITE-I2 | I | O service worker guarda e serve resposta de `/api` ou `/mcp` desatualizada ou de outra origem | O `sw.js` só cacheia navegação e estáticos da mesma origem | T10:A02 | **existe:** `tests/servidor/mcp.spec.ts` (`/api` e `/mcp` passam direto pelo `sw.js`, sem cache) |
| SITE-I3 | I | Prévia em `estufa.daniloamaral.me` aberta a qualquer pessoa, ou indexada | Cloudflare Access na frente, só com o e-mail do Dan (configurado à mão por ele); `X-Robots-Tag: noindex, nofollow` em toda resposta da prévia; o workflow publica só no `arq-previa` ([0024](../adr/0024-previa-no-cloudflare-pages.md)) | T10:A01, T10:A05 | **existe:** `tests/entrega/ci.spec.ts` (noindex acrescentado e conferido antes do deploy, projeto único) + `curl` anônimo recebe `302` para o login do Access (13/12/2026) |

## API REST (`/api/v1`)

| ID | STRIDE | Ameaça | Controle | Referência | Teste |
|---|---|---|---|---|---|
| API-T1 | T | Entrada malformada (parâmetro desconhecido, enum inválido, `q` gigante, Unicode estranho) causa erro inesperado ou comportamento indefinido | Validação estrita por esquema (zod), derivada do OpenAPI; parâmetro desconhecido, repetido ou vazio rejeitado com 400; URL acima de 2 KiB, 414. Cursor sem assinatura de propósito: adulterado, só muda a posição dentro da lista pública, e fora do índice ou dos filtros dá 400 | API08, T10:A05, T10:A10 | **existe:** `tests/servidor/api.spec.ts` (entrada estrita, cursor) + `tests/servidor/api-fuzz.spec.ts` (query string, caminho e `If-None-Match` gerados; nunca 500) |
| API-T2 | T | Alguém tenta escrever (`POST`, `PUT`, `DELETE`) | Não existe rota de escrita ([0028](../adr/0028-painel-que-pede.md)); métodos fora de `GET`/`HEAD`/`OPTIONS` recebem 405 | API05 | **existe:** `tests/servidor/api.spec.ts` (todo método de escrita × rotas, inclusive inexistentes) |
| API-E1 | E | Endpoint não documentado expõe função interna | Rotas definidas só a partir do OpenAPI; teste compara as rotas registradas com o contrato | API09, API05 | **existe:** `tests/servidor/api.spec.ts` (rotas registradas = caminhos do contrato) |
| API-I1 | I | Resposta traz campo interno (caminho de arquivo, `publicar`, corpo cru) | Projeção campo a campo no núcleo (`nucleo/consultas.ts`), nunca o objeto do índice espalhado; índice validado no esquema estrito e no hash ao subir | API03 | **existe:** `tests/servidor/api.spec.ts` (toda resposta real validada no contrato com ajv; índice adulterado não sobe) + `tests/entrega/vazamento.spec.ts` (API) |
| API-I2 | I | Erro expõe stack trace, versão ou caminho interno | Erros em `application/problem+json` (RFC 9457) genéricos; detalhe só no log; falha fechada | T10:A10, API08 | **existe:** `tests/servidor/api.spec.ts` (exceção forçada vira 500 genérico) |
| API-D1 | D | Raspagem intensa ou loop de cliente esgota CPU/memória | Rate limit na borda + token bucket por IP no app; paginação por cursor com tamanho máximo; `ETag` e `Cache-Control` | API04 | **existe:** `tests/servidor/api.spec.ts` (429 com `Retry-After`, `RateLimit`, balde por IP, memória limitada) |
| API-D2 | D | Busca cara (`q` longo ou padrão patológico) trava o processo | Tamanho máximo de `q`; busca por substring normalizada, sem regex vinda do usuário | API04, T10:A05 | **existe:** `tests/servidor/api.spec.ts` (q de 100 caracteres sobre 2.000 notas, com tempo limite) + fuzz |
| API-S1 | S | Página de terceiro usa o navegador do visitante para chamar a API com credenciais | CORS liberado só para `GET`, **sem** credenciais; a API não usa cookie | T10:A01 | **existe:** `tests/servidor/api.spec.ts` (preflight e cabeçalhos em toda resposta) |
| API-R1 | R | Abuso sem rastro para investigar | Log JSON de eventos de segurança (400 com nomes de parâmetro, 405, 414, 429, 500), **sem IP e sem valor recebido**; o IP só vive em memória no limitador; o log de acesso do Caddy mascara o IP e troca o termo de busca por `REDACTED` ([0022](../adr/0022-log-sem-termo-de-busca.md)) | T10:A09 | **existe:** `tests/servidor/api.spec.ts` (eventos sem valor recebido) + vazamento (log sem nota privada) + `tests/entrega/deploy.spec.ts` (filtro do `q`, conferido também no Docker em 13/12/2026) |
| API-I3 | I | Diferença de resposta revela que uma nota privada existe (404 diferente, contagem, ETag, cursor) | 404 idêntico byte a byte ao de slug inexistente; contagens e hash só do público; ETag do corpo público; cursor guarda só posição na lista pública | API03, ALL-I3 | **existe:** `tests/entrega/vazamento.spec.ts` (API: 404 da privada = 404 de slug inventado; busca e etiqueta da privada voltam vazias) |

## MCP (`/mcp`)

| ID | STRIDE | Ameaça | Controle | Referência | Teste |
|---|---|---|---|---|---|
| MCP-S1 | S | Servidor falso se passa pelo meu (*shadow MCP*) e entrega conteúdo adulterado | Endereço único documentado (`https://daniloamaral.me/mcp`), servido só por HTTPS com HSTS; validação de `Host` e `Origin` (`403`); descoberta por `server/discover` e SEP-2127 (`/.well-known/ai-catalog.json` → `/mcp/server-card`) | MCP09 | **existe:** `tests/servidor/mcp.spec.ts` (`Host`/`Origin` `403`, consistência `server-card` = `server/discover` = `ai-catalog.json`) + `tests/site/descoberta.spec.ts`; HSTS no Caddy: `tests/entrega/deploy.spec.ts` |
| MCP-T1 | T | Ferramenta usada para alterar dado | Só ferramentas de leitura, anotadas como `readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true` e `openWorldHint: false`; `GET`/`PUT`/`DELETE` em `/mcp` dão `405`; esquemas estritos sem ecoar valores ([0028](../adr/0028-painel-que-pede.md), [0015](../adr/0015-sdk-mcp-v2-e-descoberta.md)) | ASI02, MCP02 | **existe:** `tests/servidor/mcp.spec.ts` (lista exata de 6 ferramentas, anotações, `additionalProperties: false`, métodos `405`, entrada estrita) + `tests/servidor/mcp-fuzz.spec.ts` |
| MCP-T2 | T | Descrição de ferramenta com instrução escondida para o modelo (*tool poisoning*) | Descrições curtas, revisadas, só explicando o uso; testadas por igualdade literal (*snapshot* em código) para qualquer mudança aparecer na revisão | MCP03, ASI01 | **existe:** `tests/servidor/mcp.spec.ts` (igualdade literal de títulos, descrições e `instructions`) |
| MCP-I1 | I | Nota privada sai por uma ferramenta | Ferramentas leem só o índice público em memória via `nucleo/consultas.ts`; erro de nota ausente é idêntico byte a byte ao de slug inexistente | MCP10, ALL-I1 | **existe:** `tests/entrega/vazamento.spec.ts` (quarto teste: todas as ferramentas, buscas, conexões, erros e log sobre as notas de teste) |
| MCP-I2 | I | Conteúdo de uma nota manipula o agente que o lê (*prompt injection* indireta) | Só eu escrevo as notas; o conteúdo vai como dado estruturado (`structuredContent` validado em `outputSchema`), sem texto de sistema; saída com tamanho máximo (64 KiB) | MCP06, ASI01, ASI06 | **existe:** `tests/servidor/mcp.spec.ts` (toda resposta validada no `outputSchema` com ajv; truncamento UTF-8 em 64 KiB). Risco residual documentado |
| MCP-D1 | D | Chamadas em massa ou respostas gigantes esgotam o servidor ou o contexto do agente | Rate limit por IP compartilhado com a API; corpo de entrada ≤ 16 KiB (`413`), URL ≤ 2 KiB (`414`), `maxToolInputElements: 32`, saída ≤ 64 KiB; `subscriptions/listen` recusado (`404`, zero streams SSE abertos) | API04, ASI08 | **existe:** `tests/servidor/mcp.spec.ts` (balde compartilhado API+MCP → `429`, `413` com e sem `Content-Length`, `414`, `subscriptions/listen` → `404`, teto de 64 KiB) + `tests/servidor/mcp-fuzz.spec.ts` |
| MCP-E1 | E | Ferramenta busca URL externa (SSRF), executa comando ou lê arquivo | Nenhuma ferramenta faz isso (`openWorldHint: false`); o código do servidor não importa `fetch` externo, `child_process` nem `fs` fora da leitura inicial do índice | MCP05, ASI05, API07 | **existe:** `tests/servidor/mcp.spec.ts` (auditoria estática de todos os arquivos `servidor/*.ts`) + container só leitura: `tests/entrega/deploy.spec.ts` |
| MCP-E2 | E | Token de um cliente repassado ou com escopo além do necessário | Não há tokens: servidor público sem autorização ([0009](../adr/0009-mcp-sem-autorizacao.md)); OAuth 2.1/RFC 9728 só desenhado | MCP01, MCP07, ASI03 | — (sem superfície). Revisitar se nascer uma ferramenta não pública |

## CLI `arq`

| ID | STRIDE | Ameaça | Controle | Referência | Teste |
|---|---|---|---|---|---|
| CLI-S1 | S | A CLI conversa com um servidor falso (*man-in-the-middle*) | Só HTTPS para o domínio fixo, sem seguir redirecionamento; recusa rodar com `NODE_TLS_REJECT_UNAUTHORIZED=0`. Exceção só para teste: `ARQ_TESTE_LOCAL_URL` aceita apenas `http://127.0.0.1` ou `localhost` com porta (resíduo aceito: quem controla o ambiente da CLI já controla a máquina) | T10:A04 | **existe:** `tests/cli/cli.spec.ts` (CLI-S1) |
| CLI-T1 | T | Resposta maliciosa injeta sequências de escape ANSI no terminal de quem usa | Caracteres de controle removidos antes de imprimir; `--json` sai sem interpretação | T10:A05, API10 | **existe:** `tests/cli/cli.spec.ts` (ANSI, OSC, DCS, CR, C0/C1 e BiDi removidos) |
| CLI-T2 | T | Pacote npm da CLI adulterado ou nome parecido (*typosquatting*) | Pacote com escopo (`@daniloamaral/arq`), zero dependências, publicação com proveniência do npm | T10:A03 | **existe:** `tests/cli/cli.spec.ts` (sem dependências, sem escrita nem subprocesso no código); proveniência no passo 8 |
| CLI-I1 | I | A CLI mostra nota privada | A CLI só consome a API pública | ALL-I1 | **existe:** `tests/entrega/vazamento.spec.ts` (binário real contra o servidor das notas de teste: `cat` da privada igual ao de slug inventado, `grep` por cada pedaço vazio) |
| CLI-D1 | D | Servidor lento trava o terminal | Timeout em toda requisição, resposta limitada a 2 MiB, paginação limitada, mensagem de erro no tom da marca sem ecoar valores | T10:A10 | **existe:** `tests/cli/cli.spec.ts` (CLI-D1) |

## Rotas de operação (`/ops/*`)

| ID | STRIDE | Ameaça | Controle | Referência | Teste |
|---|---|---|---|---|---|
| OPS-S1 | S | Alguém forja o cabeçalho do Access ou chega à origem sem passar pela borda | O app valida o JWT: assinatura (JWKS), `iss`, `aud`, `exp`, algoritmo fixo ([0004](../adr/0004-access-e-jwt-no-app.md)) | T10:A07, API02 | **existe:** `tests/servidor/ops.spec.ts` (JWT válido passa; `alg: none`, HS256, outra chave com o mesmo `kid`, `aud`, `iss`, `exp`, `nbf` e JWKS fora do ar dão `401` idêntico), [0019](../adr/0019-jwt-do-access-com-hono.md) |
| OPS-I1 | I | Métricas ou saúde detalhada ajudam a mapear o sistema | Só sob Access + JWT; `/healthz` público responde só `ok` | API08 | **existe:** `tests/servidor/ops.spec.ts` (`/ops/saude` só com JWT; sem configuração, `404`; `/healthz` só `ok`) |
| OPS-E1 | E | Falha na regra do Access abre as rotas de operação | Defesa em profundidade: sem JWT válido, o app nega mesmo assim | T10:A01 | **existe:** `tests/servidor/ops.spec.ts` (servidor completo: sem JWT, `401` mesmo com a rota ligada; mesmo limite por IP da API) |

## Pipeline e cadeia de suprimentos

| ID | STRIDE | Ameaça | Controle | Referência | Teste |
|---|---|---|---|---|---|
| SUP-T1 | T | Imagem adulterada entre o CI e a VM (registro comprometido) | Assinatura cosign keyless + atestado SLSA v1 feitos pelo `publicar.yml`; verificação na VM antes de trocar; imagens por digest; a tag `main` só se move depois de a imagem estar assinada e conferida ([0007](../adr/0007-deploy-pull-com-assinatura.md), [0020](../adr/0020-ci-cd-com-portoes.md)) | T10:A03, T10:A08 | **existe:** `.github/workflows/publicar.yml` assina, atesta e roda a mesma conferência da VM antes de mover a tag; `tests/entrega/ci.spec.ts` (ordem enviar por digest → assinar → atestar → conferir → mover a tag, identidade igual à do `deploy/vm/atualizar.sh`); `tests/entrega/deploy.spec.ts` (conferência na VM). Primeiro teste real: o primeiro push para `main` |
| SUP-T2 | T | Dependência maliciosa ou recém-sequestrada entra no build | Lockfile congelado no CI; osv-scanner como portão (exceção só com motivo e validade em `osv-scanner.toml`); versão exata e 7 dias de quarentena ([0014](../adr/0014-dependencias-versao-exata-e-quarentena.md)); Renovate com `minimumReleaseAge` de 7 dias e data obrigatória, major só com aprovação, sem *automerge*; dependência nova só com justificativa | T10:A03, MCP04, ASI04 | **existe:** job `dependencias` em `portoes.yml`; `tests/entrega/ci.spec.ts` (`--frozen-lockfile`, regras do Renovate, exceções com no máximo 90 dias) |
| SUP-S1 | S | Workflow alheio ou *fork* se passa pelo meu CI | Identidade OIDC exigida na verificação (repo + `publicar.yml` + `refs/heads/main`); `publicar.yml` só em push para `main`; actions por SHA e ferramentas por digest; workflow interno pela sintaxe `$/`; permissões mínimas por job ([0020](../adr/0020-ci-cd-com-portoes.md)) | T10:A03, T10:A08 | **existe:** `tests/entrega/ci.spec.ts` (SHA/digest em todo `uses`, permissões, gatilhos) + zizmor no job `workflows-e-scripts` (inclui commit impostor) |
| SUP-I1 | I | Segredo vaza em log do CI ou no histórico do git | gitleaks no histórico inteiro, com `--redact`, como portão; OIDC e `GITHUB_TOKEN` no lugar de segredo guardado; login no registro por stdin; checkout sem credencial persistida | T10:A04, MCP01 | **existe:** job `segredos` em `portoes.yml` (histórico limpo em 13/12/2026, 63 commits); `tests/entrega/ci.spec.ts` (`persist-credentials: false`, `--password-stdin`, sem `set -x`) |
| SUP-R1 | R | Não dá para provar o que foi publicado e por quem | SBOM CycloneDX (syft) e proveniência SLSA v1 atestados por imagem, com o commit e a execução; commits assinados no `main` (recomendação do passo 9) | T10:A08, T10:A09 | **existe:** `publicar.yml` (`cosign attest` `slsaprovenance1` e `cyclonedx`, conferidos com `verify-attestation`); proteção de branch no passo 9 |
| SUP-T3 | T | Código com falha comum (injeção, uso inseguro de API) passa na revisão | CodeQL (JS/TS e Actions) como portão: qualquer achado derruba o job; shellcheck em todo `.sh` | T10:A05 | **existe:** jobs `estatica` e `workflows-e-scripts` em `portoes.yml`; `tests/entrega/ci.spec.ts` confere que todo `.sh` do repositório está no shellcheck (que já achou um bug real no `atualizar.sh`, SC2337) |
| SUP-T4 | T | O próprio workflow vira porta de entrada: injeção de template (`${{ }}` com dado de PR), cache envenenado num PR chegando à publicação, dependência rodando no job que tem o token OIDC | Nenhum `${{ }}` dentro de `run:`; sem `pull_request_target`; sem cache entre execuções; o job que publica não instala nem roda nada do projeto no runner (build isolado no BuildKit) ([0020](../adr/0020-ci-cd-com-portoes.md)) | T10:A03, T10:A08 | **existe:** `tests/entrega/ci.spec.ts` + zizmor (modo pedante limpo em 13/12/2026) |
| SUP-I2 | I | Token da Cloudflare da prévia vaza ou é usado por código malicioso | Escopo só "Cloudflare Pages: Edit", com validade; segredo do ambiente `previa` (só `main`); só o job `publicar` o recebe, e ele não instala nem roda nada do site: wrangler em versão exata, lockfile com integridade, sem scripts de instalação ([0024](../adr/0024-previa-no-cloudflare-pages.md)) | T10:A04, T10:A03 | **existe:** `tests/entrega/ci.spec.ts` (segredo num job só, sem `pnpm`/`npx`, checkout esparso, lockfile só do registro com `sha512`) + osv-scanner no lockfile do wrangler + zizmor |
| SUP-I3 | I | Token da Cloudflare de produção vaza, ou alguém com escrita no repositório publica sem o Dan | Ambiente `producao` só com a `main` e com o Dan como revisor; só o job `publicar` recebe o token, e ele não instala nem roda nada do site; disparo só manual ([0030](../adr/0030-abrir-pelo-pages.md)). Resíduo: o escopo da Cloudflare não separa projetos, então o token da prévia também alcança a produção; a proteção da `main` é o que o segura | T10:A01, T10:A04 | **existe:** `tests/entrega/ci.spec.ts` (gatilho, ambiente, segredo num job só, lockfile) |

## VM

| ID | STRIDE | Ameaça | Controle | Referência | Teste |
|---|---|---|---|---|---|
| VM-S1 | S | Acesso SSH por força bruta ou chave vazada | Sem SSH público: só pela rede privada ou via Access ([0003](../adr/0003-tunel-sem-porta-de-entrada.md)) | T10:A07 | **existe (revisado, não aplicado):** `deploy/vm/endurecer.sh` (só aplica com `--aplicar`: SSH só por chave, sem root, só da rede privada; firewall nega entrada), checado em `tests/entrega/deploy.spec.ts` |
| VM-T1 | T | Processo comprometido altera arquivos ou o próprio código | Container sem root, sistema de arquivos só leitura, `cap_drop: ALL`, `no-new-privileges`; sem rota de escrita no app | T10:A02, T10:A08 | **existe:** `tests/entrega/deploy.spec.ts` (cada serviço do compose: `read_only`, `cap_drop: ALL`, `no-new-privileges`, sem `privileged`, sem `docker.sock`) + containers conferidos em execução em 13/12/2026 (escrita negada, uid 65532) |
| VM-D1 | D | Vazamento de memória ou laço infinito derruba a VM inteira | Limites de CPU e memória por container; healthcheck com reinício | API04, T10:A10 | **existe:** `tests/entrega/deploy.spec.ts` (limites de memória, CPU e processos e healthcheck em todo serviço; `restart: unless-stopped`) |
| VM-E1 | E | Escape de container ou serviço exposto por engano | Firewall nega toda entrada; atualização automática do sistema; imagem mínima (distroless) | T10:A02, T10:A06 | **existe:** `tests/entrega/deploy.spec.ts` (nenhuma porta no host; site em redes sem saída; bases distroless/alpine por digest) + `deploy/vm/endurecer.sh` (nftables nega entrada, atualização automática), [0018](../adr/0018-empacotamento-e-runtime.md) |

## Áudio

| ID | STRIDE | Ameaça | Controle | Referência | Teste |
|---|---|---|---|---|---|
| AUDIO-I1 | I | Nota privada vira áudio e sobe para o bucket | O script lê só o índice público, nunca `conteudo/`; o manifesto não guarda slug e é indexado pelo hash do texto público; o build só procura o hash de notas públicas ([0006](../adr/0006-audio-gerado-localmente.md), [0021](../adr/0021-audio-kokoro-e-magalu.md)) | ALL-I1 | **existe:** `tests/entrega/audio.spec.ts` (script sem `conteudo`, manifesto sem slug) + `tests/entrega/vazamento.spec.ts` (com manifesto de teste: só `pt/aberta` ganha `audio` e player; a entrada-isca não sai em nenhum arquivo) |
| AUDIO-T1 | T | Alguém troca um arquivo de áudio no bucket | Chave de escrita só no meu PC, com escopo de um bucket; objeto nomeado pelo SHA-256 do MP3, que fica no manifesto versionado; envio com `Content-MD5` e tamanho conferido depois do envio; modelo do Kokoro conferido por SHA-256 ([0021](../adr/0021-audio-kokoro-e-magalu.md)) | T10:A08 | **existe:** `tests/entrega/audio.spec.ts` (manifesto estrito: o nome do objeto tem que ser o SHA-256; modelo com hash fixo; `Content-MD5`). Resíduo: o navegador não confere o hash ao tocar; a troca exige a chave do bucket |
| AUDIO-S1 | S | Voz sintética passa por gravação minha | Aviso visível "voz sintética, gerada do texto com Kokoro" no player (pt e es), `sintetica: true` no índice, na API e no MCP, e comentário no próprio MP3 | ASI09 | **existe:** `tests/entrega/vazamento.spec.ts` (página com player e aviso); esquema do índice com `sintetica: true` literal |
| AUDIO-I2 | I | O player entrega ao domínio do áudio quem leu qual nota | `preload="none"`: nada é pedido antes do play; CSP `media-src` só para `audio.daniloamaral.me`; o service worker não guarda nada de outra origem ([0021](../adr/0021-audio-kokoro-e-magalu.md)) | T10:A02 | **existe:** `tests/entrega/vazamento.spec.ts` (`preload="none"`) + `tests/entrega/audio.spec.ts` (CSP); a página de privacidade cita o áudio no passo 9 |

## Riscos aceitos (e por quê)

- **Leitura anônima** ([0001](../adr/0001-leitura-anonima.md)): não sei quem lê, só quanto. O conteúdo é público de qualquer forma.
- **Dependência da Cloudflare:** se a borda ou o túnel cair, o site cai. Uma VM com porta aberta seria um risco maior.
- **Prompt injection indireta via minhas notas (MCP-I2):** controlada por quem escreve (só eu), não por filtro de conteúdo. Filtro de texto contra prompt injection dá falsa sensação de segurança.
- **Robots e bots de IA:** `robots.txt` é um **pedido**, não um controle. Um bot que ignora o arquivo consegue raspar o conteúdo, que é público. A política ([ADR 0010](../adr/0010-robots-e-bots-de-ia.md)) entra no passo 2, mas não aparece aqui como mitigação de nada.
- **Atacante com zero-day no Node, no Caddy ou no kernel:** fora do escopo. O endurecimento do container reduz o estrago, mas não é prova contra isso.

## Fora do escopo (pelo spec)

Banco de dados, Kubernetes, multirregião, login de leitores, comentários, chatbot no site, painel admin e API de escrita. Cada um traria ameaças novas; nenhum entra.
