# 0020 · CI/CD: portões no GitHub Actions, imagens no GHCR assinadas pelo próprio workflow

- Estado: aceita
- Data: 2026-12-13

## Contexto

O passo 8 fecha a cadeia que a [0007](0007-deploy-pull-com-assinatura.md) desenhou: a VM só troca de versão se a imagem tiver assinatura e atestado de proveniência feitos por um workflow exato (`deploy/vm/atualizar.sh`). Faltava o lado que constrói, testa, assina e publica, e as ferramentas que barram o que não deve chegar lá: dependência vulnerável, segredo no histórico, falha comum de código e workflow mal escrito.

Um *workflow* do GitHub Actions é um arquivo YAML que descreve *jobs* (máquinas descartáveis) e seus *steps*. Cada *action* usada é código de terceiro rodando com as permissões do job, e por isso o cuidado com elas.

## Decisão

Ferramentas escolhidas pelo Dan em 13/12/2026: **CodeQL**, **Renovate**, **GHCR**, **osv-scanner** e **gitleaks**. O restante ficou a meu critério, "sem exagero, mas com segurança robusta": **shellcheck** e **zizmor** entram, o **harden-runner** fica fora.

- **Dois workflows.** `portoes.yml` roda em PR para `main`, toda segunda (vulnerabilidade nova em dependência antiga) e como primeira etapa do `publicar.yml`. `publicar.yml` só roda em push para `main`. O nome do arquivo faz parte da identidade que a VM confere: renomear quebra o deploy, de propósito.
- **Portões** (qualquer falha para a publicação): `pnpm install --frozen-lockfile`, `pnpm build`, `pnpm test` (inclui o vazamento), as duas imagens construídas, conferidas por dentro (`deploy/ci/conferir-imagens.sh`, BUILD-I1) e testadas ao vivo com a pilha do compose (`tests/deploy.spec.ts`); osv-scanner no `pnpm-lock.yaml`; gitleaks no histórico inteiro, com `--redact`; CodeQL em JS/TS e nos próprios workflows, com o job falhando em qualquer achado; zizmor nos workflows; shellcheck em todo `.sh`.
- **Ferramentas como imagem por digest** (`uses: docker://…@sha256:`), e não como action de terceiro: menos código alheio com acesso ao job, e o Renovate atualiza do mesmo jeito.
- **Actions por SHA de commit**, com a versão em comentário. Só quatro: `actions/checkout`, `actions/setup-node`, `github/codeql-action` e `sigstore/cosign-installer`. O workflow reutilizável é chamado pela sintaxe *self-repository* (`$/…`, GitHub, julho de 2026), que não depende do disco do runner.
- **Permissões**: nada no topo; cada job declara o mínimo. Escrita só em dois lugares: `security-events` no CodeQL, e `packages` mais `id-token` no job que publica.
- **O job que publica não instala nada no runner.** O build roda isolado no BuildKit, e nenhum `pnpm install` ou teste roda na máquina que tem o token OIDC. Uma dependência maliciosa nos testes não alcança o token para assinar em nome do workflow.
- **Proveniência SLSA v1 montada no próprio workflow** (com `jq`, no formato de build do GitHub Actions) e assinada com `cosign attest --type slsaprovenance1`. O `actions/attest-build-provenance` guarda o atestado em outro formato, que o `cosign verify-attestation` da VM não lê. O `slsa-github-generator` assina com a identidade do workflow reutilizável dele, e não com a do `publicar.yml`. **SBOM** CycloneDX pelo syft, atestado com `--type cyclonedx`.
- **Conferência antes de expor.** As imagens são enviadas primeiro só com a tag `sha-<commit>`. Depois são assinadas, atestadas e conferidas com os mesmos comandos da VM. Só então a tag `main`, a que a VM baixa, é movida. A tag `main` nunca aponta para imagem sem assinatura.
- **Registro**: GHCR, com login pelo `GITHUB_TOKEN` do próprio job, via stdin. Nenhum segredo novo no repositório.
- **Renovate**: `minimumReleaseAge` de 7 dias com data de publicação obrigatória (`timestamp-required`), PR só depois da quarentena, major só com aprovação no painel, sem *automerge* e sem manutenção de lockfile (que puxaria transitivas novas sem quarentena). Cobre npm, actions, as bases do `Containerfile` (o Renovate expande o `ARG` do `FROM`), o compose, as imagens das ferramentas, o `.nvmrc` e, por regex, o `pnpm@X` e a versão do cosign.
- **Exceção do osv-scanner** só em `osv-scanner.toml`, com motivo e validade (`ignoreUntil`) de no máximo 90 dias (`tests/ci.spec.ts`). A primeira: as três falhas médias do `css-what` 7.0.0 (astro → svgo, só no build, sem correção compatível), até 27/01/2027, aprovada pelo Dan.

## Alternativas consideradas

- **Semgrep CE no lugar do CodeQL**: roda em repositório privado sem custo, mas o Dan preferiu o CodeQL (gratuito em repositório público, analisa também os workflows).
- **Dependabot**: nativo, mas não atualiza imagem fixada em `ARG`, como o `Containerfile` faz.
- **`minimumReleaseAge` do pnpm**: a [0014](0014-dependencias-versao-exata-e-quarentena.md) já descartou (criaria um `pnpm-workspace.yaml`). O lockfile congelado no CI e a quarentena do Renovate cobrem o caminho automático; o manual segue a regra da 0014.
- **harden-runner**: vigia a saída de rede do runner, mas é mais uma action de terceiro com acesso a todo job. O ganho não paga o custo aqui.
- **actionlint no CI**: a versão mais recente (1.7.12, de março) ainda não conhece a sintaxe `$/` e falharia; o zizmor cobre a parte de segurança.
- **Testar a imagem e publicar a mesma, por artefato**: o job de teste roda dependências no runner e poderia adulterar o arquivo antes do envio. A imagem publicada é reconstruída no job limpo e conferida por dentro de novo. A pilha ao vivo roda sobre a construção do mesmo commit.
- **Cache entre execuções** (pnpm, BuildKit): deixa o CI mais rápido, mas um cache envenenado num PR poderia chegar à publicação. Ficou sem cache.

## Consequências

- Boas: a cadeia de ponta a ponta tem dono e prova. Commit → portões → imagem → assinatura e proveniência ligadas ao `publicar.yml@refs/heads/main` → VM que confere. Nenhum segredo de longa duração existe. Cada portão tem teste que quebra quando a regra é afrouxada (`tests/ci.spec.ts`).
- Ruins (o preço): CI mais lento (sem cache, imagens construídas duas vezes). Falso positivo do CodeQL para a publicação até virar um `query-filters` com motivo. Atualização de ferramenta e de action chega com uma semana de atraso. Nada disso rodou de verdade no GitHub ainda: o primeiro push para `main` é o primeiro teste real da assinatura no GHCR.

## Ameaças relacionadas

SUP-T1, SUP-T2, SUP-T3, SUP-S1, SUP-I1, SUP-R1, SUP-T4, BUILD-I1.
