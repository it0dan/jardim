# SPDD · arq como servidor: API, CLI e MCP do jardim

Prompt estruturado no formato REASONS Canvas. Continua `spdd/prompt/jardim-digital.md`, que segue valendo.

**Como executar:** salve este arquivo em `spdd/prompt/servidor-jardim.md`. Antes de escrever código, leia o repositório (inclusive `AGENTS.md`, `CLAUDE.md`, `HANDOFF.md` e o spec do jardim) e me apresente:

1. o plano, com os arquivos que vai criar ou alterar;
2. os conflitos com o que já existe;
3. as respostas às **Decisões a validar** (fim deste arquivo), com a sua recomendação.

Espere minha aprovação. Depois, siga **um passo de Operations por sessão**: rode build e testes no fim de cada passo, faça um commit por passo e atualize o `HANDOFF.md`. Push só quando eu pedir.

---

## R · Requirements (o que e por quê)

Hoje o arq é um site estático. Ele vai virar um **jardim servido**: o mesmo conteúdo público acessível por quatro interfaces, todas **somente leitura**:

| Interface | Para quem | Exemplo |
|---|---|---|
| Site (HTML) | pessoas | `daniloamaral.me/pt/textos/man-mcp/` |
| API REST | integrações e devs | `GET /api/v1/notas?pilar=agentes` |
| MCP | agentes de IA | ferramenta `buscar_notas` |
| CLI | quem vive no terminal | `arq cat man-mcp` |

Também entram: arquivos para agentes (`llms.txt` e afins), áudio das notas gerado localmente com Kokoro, e uma base de segurança e governança que eu possa mostrar publicamente. A arquitetura, as ADRs e o modelo de ameaças viram material das minhas primeiras publicações, então precisam ser claros, honestos e bem justificados.

**Princípio central:** robusto sem overengineering. Cada controle de segurança precisa responder "que ameaça isso mitiga aqui?". Controle sem ameaça correspondente não entra.

**Definição de pronto (para o conjunto, não para cada passo)**
- [ ] API, MCP e CLI respondem com o mesmo conteúdo público do site, nos dois idiomas.
- [ ] Nenhuma interface escreve nada. Publicar continua sendo `git push` (ver Approach).
- [ ] Nota com `publicar: false` não aparece em nenhuma saída: HTML, Pagefind, API, MCP, CLI, `llms-full.txt`, `.md`, feeds, áudio e logs.
- [x] Contrato OpenAPI 3.2 publicado e testado contra a implementação.
- [x] Servidor MCP conforme a especificação **2026-07-28** (núcleo sem estado), só com ferramentas de leitura.
- [ ] Cabeçalhos de segurança, CSP estrita e container endurecido, verificados por teste.
- [ ] Pipeline de CI com portões de segurança, SBOM e imagem assinada.
- [ ] `docs/` com arquitetura, ADRs, modelo de ameaças e runbook.
- [ ] Tudo funciona com `pnpm build && pnpm test`.

## E · Entities (domínio)

**Nota pública:** projeção da Nota do jardim só com o que pode sair: `idioma`, `slug`, `chave`, `titulo`, `descricao`, `estagio`, `plantado`, `regado`, `pilar`, `galho`, `comando`, `etiquetas`, `url`, `conteudo` (Markdown), `conexoes` (slugs públicos), `citadoPor` (slugs públicos), `audio` (opcional: `url`, `duracao`, `voz`, `sintetica: true`).

**Índice público:** arquivo gerado no build (`jardim.v1.json`), com as Notas públicas, os pilares, as palestras e o `whoami`, mais `versao`, `geradoEm` e o hash SHA-256 do conteúdo. **É a única fonte de dados de API, MCP e CLI.** O servidor nunca lê `src/content/`.

**Palestra pública** e **Whoami** (bio curta, links, profissão): mesma ideia, só campos públicos.

**Classificação de dados**

| Classe | O que é | Onde pode existir |
|---|---|---|
| Público | nota com `publicar: true`, palestras, bio | build, servidor, CDN, clientes |
| Privado | nota com `publicar: false` | só no repositório e no `pnpm dev` |
| Segredo | chaves, tokens, credenciais | só no cofre do provedor (CI, Cloudflare). Nunca no repositório, na imagem ou no servidor sem necessidade |

## A · Approach (estratégia)

1. **O servidor só conhece o que é público.** O build aplica o filtro `visivel` (já existente em `src/lib/jardim/notas.mjs`) e gera o Índice público. O container recebe só o `dist/`. Um vazamento por bug de runtime fica impossível por construção, porque o dado privado nunca chega ao servidor.

2. **Não existe API de escrita.** "Só eu insiro" é garantido pela ausência de superfície: publicar = commit assinado no `main` → CI → build → imagem assinada → deploy. Sem painel admin, sem endpoint `POST`, sem CMS. A melhor rota de escrita para proteger é a que não existe.

3. **Zero Trust aplicado, não decorativo.**
   - Leitura pública é anônima **por decisão explícita e documentada** (é o mesmo conteúdo do HTML). Toda requisição ainda é verificada: esquema, limites de tamanho, rate limit, método permitido.
   - A origem não confia na rede. A VM não tem porta de entrada aberta: o tráfego chega por um túnel de saída até a Cloudflare (`cloudflared`). Sem SSH público.
   - O plano de operação (métricas, saúde detalhada) é protegido por identidade: Cloudflare Access na frente, **e** o app valida o JWT do Access (`Cf-Access-Jwt-Assertion`) contra o JWKS, conferindo `iss`, `aud`, `exp` e assinatura. Defesa em profundidade: se a borda falhar, o app nega.
   - Deploy sem segredo de longa duração: GitHub Actions com OIDC, imagem assinada com Sigstore/cosign (keyless) e atestado de proveniência. A VM só roda imagem cuja assinatura confere com a identidade do workflow do repositório (modelo pull: um timer baixa, verifica e troca).
   - Menor privilégio em tudo: container sem root, sistema de arquivos só leitura, `cap_drop: ALL`, `no-new-privileges`, limites de CPU e memória.

4. **Um núcleo, quatro interfaces.** A lógica de domínio (ler o Índice, buscar, filtrar, montar conexões) fica num módulo único e testado. API, MCP e CLI são adaptadores finos. A CLI consome a API pública por HTTPS; ela não lê o repositório.

5. **Contrato primeiro.** OpenAPI 3.2 (versão vigente, conferida em 12/12/2026) escrito antes do código da API, seguindo as convenções da ADR 0013; validação de entrada e saída a partir do mesmo esquema (zod ou equivalente já usado no projeto). Ferramentas MCP com esquema de entrada e saída explícitos.

6. **Áudio no build local, não no servidor.** O Kokoro roda no meu PC por script; o servidor só entrega arquivos prontos. O áudio é marcado como voz sintética no player e nos metadados.

7. **Padrões de referência** (mapear cada controle a eles no modelo de ameaças):
   - OWASP Top 10:2025 (inclui A03 Falhas na cadeia de suprimentos e A10 Tratamento incorreto de condições excepcionais);
   - OWASP API Security Top 10 (2023, edição vigente);
   - OWASP MCP Top 10 e OWASP Top 10 for Agentic Applications 2026;
   - OWASP ASVS como checklist de verificação (use a versão vigente);
   - Especificação MCP 2026-07-28 (incluindo a seção de autorização);
   - RFC 9457 (erros `application/problem+json`), RFC 9116 (`security.txt`), RFC 9728 e OAuth 2.1 apenas como desenho futuro (ver Norms).

   Confira as versões vigentes antes de citar qualquer uma no código ou na documentação.

## S · Structure (onde mexer)

Mapeie no repositório e confirme no plano. **Prefira a menor mudança estrutural**: se der para manter o site na raiz e acrescentar pastas, melhor que reorganizar tudo. Se um workspace pnpm for necessário, justifique.

Proposta inicial (ajuste se houver caminho mais simples):

```
.
├── src/                    # site Astro (como hoje)
│   ├── lib/jardim/         # núcleo de domínio; esquema-indice.ts = contrato do índice
│   ├── lib/indice-publico.ts  # monta o Índice público (textosEm/citadoPor)
│   └── pages/jardim.v1.json.ts  # gera o Índice público no build (endpoint estático)
├── servidor/               # API + MCP (Node, framework HTTP leve; Hono é candidato)
├── cli/                    # CLI `arq`
├── scripts/
│   └── audio/              # pipeline local do Kokoro
├── deploy/
│   ├── Containerfile
│   ├── compose.yaml
│   ├── Caddyfile           # estático + proxy para servidor/, cabeçalhos
│   ├── cloudflared/        # modelo de configuração do túnel, sem credenciais
│   └── vm/                 # endurecimento e timer de atualização (scripts e docs, sem executar)
├── docs/
│   ├── arquitetura.md      # visão C4 em Mermaid, fluxos, decisões
│   ├── adr/                # uma ADR por decisão (formato MADR curto)
│   ├── seguranca/
│   │   ├── modelo-de-ameacas.md   # STRIDE por interface, mapeado ao OWASP
│   │   └── controles.md           # controle → ameaça → teste que prova
│   └── runbook.md          # deploy, rollback, rotação, incidente
├── .github/workflows/      # CI com portões de segurança
├── SECURITY.md
└── openapi/jardim.v1.yaml
```

## O · Operations (passos, nesta ordem)

Um passo por sessão. Build e testes no fim de cada um. Um commit por passo.

**Ordem de execução aprovada:** 0 → 1 → 2 → 3 → 4 → 5 → 7 → 8 → 6 → 9 (o áudio vem depois do CI: depende do bucket e da escolha das vozes, e só acrescenta um campo opcional ao índice).

**0. Desenho, sem código.**
- `docs/arquitetura.md` (contexto, contêineres, fluxos de leitura e de publicação, fronteiras de confiança).
- ADRs iniciais, uma por decisão do Approach (leitura anônima, sem API de escrita, túnel sem porta aberta, Access + validação de JWT no app, índice público como única fonte, áudio local, deploy pull com assinatura).
- Modelo de ameaças STRIDE por interface (site, API, MCP, CLI, pipeline, VM), com cada ameaça ligada a um controle e a um teste.
- Me mostre tudo antes de seguir.

**1. Índice público.**
- O endpoint estático `src/pages/jardim.v1.json.ts` gera `dist/jardim.v1.json` no build, usando só `textosEm`/`citadoPor` e o filtro `visivel`. (Um script em `scripts/` não serve: `textosEm` depende de `astro:content`, que só existe dentro do Astro.)
- `conteudo` nunca é o Markdown cru: `resolverConexoesMd` (função pura extraída de `src/lib/jardim/conexoes.mjs`, mesma regra do site) troca `[[slug]]` de nota privada pelo aviso e remove comentários HTML. Vale para índice, `.md` e `llms-full.txt`.
- Estender `tests/vazamento.spec.ts` para varrer o índice.
- Testes de unidade do esquema do índice.

**2. Arquivos para agentes e descoberta (estático).**
- `/llms.txt` e `/llms-full.txt` (por idioma ou com seções por idioma; proponha), seguindo o formato do llmstxt.org.
- Uma versão `.md` de cada nota pública, no mesmo caminho com extensão `.md` (proponha a URL, sem quebrar as atuais).
- `robots.txt` com política para bots de IA (ver Decisões a validar).
- Feed RSS ou Atom por idioma.
- `rel="me"` para as redes de `src/lib/redes.ts`.
- JSON-LD `Person` na home e no Sobre, `Article` nas notas.
- `/.well-known/security.txt`.
- Página `man jardim` (pt) / `man jardín` (es): tabela curta explicando `jardineiro/`, `canteiro/`, `colheita/`, `polen/`, raiz/tronco/broto e semente/muda/perene. Ligada no rodapé e no `help` da paleta. **Me mostre o texto antes de publicar.**
- Tudo passa pelo teste de vazamento.

**3. API v1 (somente leitura).**
- Escrever `openapi/jardim.v1.yaml` primeiro e me mostrar.
- Endpoints mínimos: `GET /api/v1/notas` (filtros `idioma`, `pilar`, `galho`, `estagio`, `etiqueta`; paginação por cursor; ordem por `regado`), `GET /api/v1/notas/{idioma}/{slug}`, `GET /api/v1/busca?q=`, `GET /api/v1/pilares`, `GET /api/v1/palestras`, `GET /api/v1/whoami`, `GET /healthz`.
- Só `GET`, `HEAD` e `OPTIONS`; o resto devolve 405.
- Validação estrita por esquema (tamanho máximo de `q`, valores enumerados, rejeitar parâmetros desconhecidos).
- Erros em `application/problem+json`, sem stack trace nem detalhe interno.
- `ETag` e `Cache-Control` coerentes com a CDN.
- CORS liberado para `GET` sem credenciais.
- Rate limit por IP no app (token bucket em memória basta: uma instância), além do da borda.
- Testes de contrato (implementação contra o OpenAPI), testes de propriedade/fuzz nas entradas e teste de vazamento na API.
- Convenções (ADR 0013): coleções em `{ dados }`, paginação com `paginacao.proximo` e `Link: rel="next"`, ETag forte e `304`, `RateLimit-Policy`/`RateLimit` e `Retry-After`, `about:blank` nos erros que são só semântica HTTP, `414` acima de 2 KiB de URL.
- O contrato é servido em `GET /api/v1/openapi.yaml` e listado em `/.well-known/api-catalog` (RFC 9727, gerado pelo site). O `type` do erro `400` aponta para `GET /api/v1/problemas/parametro-invalido`.

**4. Servidor MCP.**
- Transporte HTTP da especificação 2026-07-28, sem estado, em `/mcp`, com o SDK oficial em TypeScript na versão que suporta essa revisão.
- Ferramentas, todas marcadas como somente leitura e idempotentes: `buscar_notas`, `ler_nota`, `listar_pilares`, `conexoes_da_nota`, `listar_palestras`, `quem_sou`. Nomes e descrições escritos para um modelo entender (pt, com equivalentes es nas descrições se fizer sentido; proponha).
- Saídas com tamanho máximo, conteúdo tratado como dado (nada de instruções ao modelo nas descrições além do uso da ferramenta).
- Nenhuma ferramenta busca URL externa, executa código ou acessa o sistema de arquivos.
- Descoberta pelo mecanismo da especificação vigente; se houver padrão de *server card* ou registry oficial, siga-o.
- Autorização: a especificação permite servidor sem autorização. Este servidor é público e só de leitura, e isso fica registrado em ADR. Deixe o desenho pronto (documentado, não implementado) para OAuth 2.1 com metadados de recurso protegido (RFC 9728) caso um dia exista ferramenta não pública.
- Testes: conformidade com a especificação (inspector ou suíte oficial, se houver), teste de vazamento no MCP, limites de entrada.
- Decisões aprovadas na implementação (ADRs 0009, 0015 e 0016): `@modelcontextprotocol/server@2.4.0` (SDK v2 modular, Apache-2.0, sem `@modelcontextprotocol/hono`); modo `2026-07-28` estrito (`legacy: 'reject'`, sem fallback `2025-11-25` e sem `subscriptions/listen`); `Host`/`Origin` validados com `403`, corpo ≤ 16 KiB (`413`), saída ≤ 64 KiB, descrições em `pt` com equivalentes `es`, anotações `readOnlyHint`/`idempotentHint` e `openWorldHint: false`; descoberta em tempo de execução por `server/discover` e fora de banda pela SEP-2127 (`/.well-known/ai-catalog.json` no site → `GET /mcp/server-card` no servidor, sem listar primitivas).

**5. CLI `arq`.**
- Comandos espelhando a marca: `arq whoami`, `arq tree`, `arq ls [pilar]`, `arq cat <slug>`, `arq grep <termo>`, `arq man jardim`, `arq --lang es`.
- Pedido do Dan (12/12/2026): os comandos refletem as pastas do jardim, exatamente como o site as mostra: `arq whoami --jardineiro`, `arq ls canteiro/[galho|pilar]`, `arq git log --colheita` e `arq ping polen` (contato), com `--jardinero`, `cantero/` e `--cosecha` em espanhol. As formas curtas acima continuam valendo como atalho.
- Consome só a API pública por HTTPS, sem credencial, com timeout e mensagens de erro no tom da marca (microcópia do guia).
- Saída legível no terminal e `--json` para automação.
- Distribuição e nome do pacote: ver Decisões a validar. Não publique nada.

**6. Áudio com Kokoro (local).**
- Script em `scripts/audio/` que, para cada nota pública e idioma, gera o áudio só quando o hash do texto mudou.
- Vozes configuráveis por idioma (Kokoro tem pt-BR e es; vou escolher ouvindo amostras).
- Formato compacto para web (proponha: Opus ou MP3).
- Manifesto versionado (`audio/manifesto.json`: hash → URL, duração, voz). Os binários **não** entram no git: o script envia para armazenamento de objetos compatível com S3 (credenciais por variável de ambiente, nunca no repositório).
- O build lê o manifesto e preenche `audio` na Nota pública.
- Player acessível na nota com o aviso "voz sintética".
- O Kokoro fica num ambiente isolado (venv ou container local), fora das dependências do site.
- Decisões aprovadas na implementação (13/12/2026; ADR 0021): vozes escolhidas pelo Dan ouvindo amostras: `0.8 · pf_dora + 0.2 · af_heart` (pt) e `0.8 · ef_dora + 0.2 · af_heart` (es), velocidade 0,85, 550 ms entre frases. `kokoro-onnx` 0.6.1 e `boto3` 1.44.19 em `scripts/audio/requirements.txt` (versão exata e hash). Object Storage da Magalu Cloud. Manifesto indexado pelo hash do texto público (sem slug), objeto `notas/<sha256 do MP3>.mp3`. Player nativo com `preload="none"` e aviso de voz sintética; CSP `media-src` só para `audio.daniloamaral.me`.

**7. Empacotamento e endurecimento.**
- `Containerfile` multi-stage, imagem final mínima (distroless ou equivalente), usuário sem root, versões fixadas por digest.
- `compose.yaml` com `read_only`, `tmpfs` só onde precisar, `cap_drop: [ALL]`, `security_opt: no-new-privileges`, limites de recursos e healthcheck.
- Caddy servindo o estático e fazendo proxy de `/api` e `/mcp`.
- Cabeçalhos: HSTS, CSP estrita (resolver o script inline de tema com hash ou nonce; usar o suporte de CSP do Astro se existir na versão do projeto), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `frame-ancestors 'none'`.
- Validação do JWT do Cloudflare Access nas rotas de operação.
- Modelo de configuração do `cloudflared`, sem credenciais.
- `deploy/vm/`: script de endurecimento (atualização automática, firewall negando entrada, SSH só pela rede privada ou Access) e timer de atualização que verifica a assinatura da imagem antes de trocar. **Só escreva; não provisione nada.**
- Testes que conferem cabeçalhos e CSP no build servido.
- Decisões aprovadas na implementação (13/12/2026; ADRs 0017, 0018 e 0019):
  - Imagens por digest: `gcr.io/distroless/nodejs26-debian13` (reconstrução de 05/12 com Node 26.14.0, porque a `nonroot` atual já trazia o 26.15.0, de 3 dias), `node:26.14.0-trixie-slim` só no build, `caddy:2.11.9-alpine` e `cloudflare/cloudflared:2026.12.0`. pnpm por `npm install -g pnpm@10.17.1` (o Node 25+ não traz corepack).
  - CSP no `<meta>` pelo `security.csp` do Astro, com os scripts `is:inline` em `src/lib/scripts-inline.mjs` para a página e o hash usarem a mesma string. `'unsafe-inline'` só em `style-src-attr` (atributos `style=` por nota); `frame-ancestors` e o resto em cabeçalho no Caddy.
  - JWT do Access com `Jwt.verifyWithJwks` de `hono/utils/jwt` (sem dependência nova). Rota de operação: só `GET /ops/saude` (versão, Node, hash e contagem do índice, tempo no ar e memória). Sem configuração, `/ops/*` responde 404.
  - O log de acesso do Caddy apaga o JWT do Access, cookies e `Authorization` e mascara o IP.
  - Firewall da VM numa tabela própria do nftables (sem `flush ruleset`, que apagaria as regras do Docker).

**8. CI/CD com portões de segurança.**
- Actions fixadas por SHA, permissões mínimas por job, OIDC.
- `pnpm install --frozen-lockfile`. Avaliar idade mínima de versão para dependências novas (proteção contra pacote malicioso recém-publicado).
- Portões: build, testes, teste de vazamento, auditoria de dependências (osv-scanner ou equivalente), varredura de segredos (gitleaks ou equivalente), análise estática (CodeQL ou Semgrep).
- SBOM (CycloneDX ou SPDX), imagem assinada com cosign keyless e atestado de proveniência.
- Dependabot ou Renovate para dependências e actions.
- Nada de segredo em log.
- Decisões aprovadas na implementação (13/12/2026; ADR 0020): CodeQL, Renovate, GHCR, osv-scanner e gitleaks (escolha do Dan); shellcheck e zizmor (a meu critério, "sem exagero, mas com segurança robusta"); harden-runner fora.
  - `portoes.yml` (PR, segunda de manhã e chamado pelo `publicar.yml`) e `publicar.yml` (só push para `main`; o nome do arquivo é a identidade que a VM exige). Ferramentas como imagem `docker://` por digest; só quatro actions, por SHA.
  - O job que publica não instala nada no runner. Ele constrói, confere por dentro (`deploy/ci/conferir-imagens.sh`), gera SBOM (syft), envia por digest, assina e atesta (SLSA v1 montado com `jq` + `cosign attest --type slsaprovenance1`, e `cyclonedx`), confere como a VM e só então move a tag `main`.
  - Renovate com 7 dias e data obrigatória, major com aprovação, sem *automerge*. Exceções do osv-scanner em `osv-scanner.toml` com validade ≤ 90 dias (a primeira: `css-what`, até 27/01/2027, aprovada pelo Dan).

**9. Governança e documentação final.**
- `SECURITY.md` (como reportar, escopo, prazos).
- `CODEOWNERS`.
- Recomendações de proteção de branch e commits assinados (documentar; eu configuro no GitHub).
- `docs/runbook.md`: deploy, rollback, rotação de chaves, resposta a incidente, restauração.
- `docs/seguranca/controles.md` completo: controle → ameaça → padrão OWASP → teste.
- Atualizar a página de privacidade (`privacidade.*` em `ui.ts`) para refletir API, MCP, logs e áudio. **Me mostre o texto antes.**
- Decisões aprovadas na implementação (13/12/2026; ADRs 0022 e 0023): o termo de busca (`q`) sai do log de acesso; HSTS segue sem `preload`; dono `@it0dan` no `CODEOWNERS`; prazos do `SECURITY.md` de 3 dias úteis, 7 e 30 dias, com divulgação em até 90; texto de privacidade aprovado pelo Dan; API, MCP e `arq` no `man jardim` ficam para quando o servidor estiver no ar e a CLI publicada.

## N · Norms (padrões)

- Seguir `AGENTS.md`, `CLAUDE.md` e as convenções que o repositório já usa (TypeScript, nomes em português, mobile-first, identidade arq).
- Comandos em inglês, textos em pt e es, sem emoji.
- Toda saída nova (API, MCP, CLI, feeds, arquivos para agentes) usa o Índice público. Nunca filtre notas por conta própria.
- Logs estruturados em JSON, sem dado pessoal: IP truncado ou com hash e sal rotativo, sem corpo de requisição. Registrar eventos de segurança (rate limit, validação negada, 405, falha de JWT).
- Falhar fechado: erro inesperado devolve resposta genérica e registra o detalhe só no log.
- Dependência nova só com justificativa no plano (o que faz, alternativa nativa, manutenção, licença). Pergunte antes de instalar, como diz o `CLAUDE.md`.
- Documentação em português, didática, explicando o jargão: ela vai virar conteúdo público. Diagramas em Mermaid.
- OAuth 2.1, RFC 9728 e afins entram como desenho documentado, não como código, enquanto não houver recurso não público.

## S · Safeguards (o que não pode acontecer)

- Nota privada vazar em qualquer saída, inclusive logs, mensagens de erro, tamanhos de lista ou hashes que permitam inferir sua existência.
- Qualquer endpoint, ferramenta MCP ou comando de CLI que escreva, apague ou altere dado.
- Segredo, credencial ou chave no repositório, na imagem, no histórico ou em log.
- Ferramenta MCP ou endpoint que busque URL externa (SSRF), execute comando ou leia arquivo arbitrário.
- Quebrar URLs existentes do site.
- Mudar tema, logo, paleta, nomes do jardim no menu ou comandos da navegação.
- Provisionar ou alterar infraestrutura externa (Magalu Cloud, Cloudflare, GitHub). Só arquivos e documentação; eu aplico depois.
- Escrever notas no meu lugar. ADRs e docs técnicos sim; notas do jardim não.
- Fora do escopo: banco de dados, Kubernetes, multirregião, login de leitores, comentários, chatbot no site, painel admin, API de escrita.

## Decisões (respondidas no plano de 12/12/2026)

Aprovadas: (1) pastas na raiz, sem workspace; `cli/` com `package.json` próprio, sem dependências. (2) Hono em processo separado; o site segue 100% estático. (4) `/pt/textos/<slug>.md` ao lado da URL atual; `/llms.txt` bilíngue com seções; `/pt/llms-full.txt` e `/es/llms-full.txt`. (5) `@daniloamaral/arq`, bin `arq`, npm, publicar depois da API no ar. (6) MP3 mono ~64 kbps em `audio.daniloamaral.me`. (8) ordem acima.

Decididas pelo Dan em 12/12/2026: (3) robots em duas camadas: buscadores, busca de IA e leitura a pedido liberados; robôs de treino recusados; `Content-Signal: search=yes, ai-input=yes, ai-train=no` (ADR 0010). (7) MIT no código, CC BY 4.0 no conteúdo (notas, palestras, áudio, `docs/`), marca arq com todos os direitos reservados (ADR 0011).

### Perguntas originais

1. **Estrutura:** pastas na raiz ou workspace pnpm? Qual a menor mudança que funciona?
2. **Framework HTTP do servidor:** Hono, Node puro ou o roteamento avançado do Astro 7 (`src/fetch.ts`) com adaptador Node? Considere separar o site estático do processo da API.
3. **Robots e bots de IA:** proponha uma política separando bots de busca/consulta de bots de treino. Eu decido.
4. **URL da versão `.md`** e formato do `llms.txt` bilíngue.
5. **CLI:** nome do pacote, distribuição (npm, binário único) e se publicar agora ou depois.
6. **Formato de áudio** e onde servir (mesmo domínio ou subdomínio).
7. **Licença:** código (ex.: MIT) e conteúdo (ex.: CC BY-SA 4.0). Eu decido.
8. **Ordem:** algum passo de Operations deveria vir antes de outro?

---

## Verificação (ao fim de cada passo que tocar dados)

1. Build sem erros e testes passando.
2. Criar uma nota temporária `publicar: false` com um título único e conferir que o título não aparece em `dist/`, no índice, na API, no MCP, na CLI, nos feeds, no `llms-full.txt` e nos logs do teste.
3. Quebrar o filtro de propósito, confirmar que os testes de vazamento falham e restaurar.
4. Apagar a nota temporária.

Se a implementação precisar divergir deste prompt, atualize primeiro este arquivo, me avise e só depois altere o código.
