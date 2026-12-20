# Configuração recomendada do GitHub

O que o Dan configura à mão no repositório. Nada disso está automatizado e nenhum agente aplica estas configurações. O código assume que elas existem: os workflows ([ADR 0020](../adr/0020-ci-cd-com-portoes.md)) fazem a parte deles, e estas regras fecham o que só o GitHub consegue fechar.

## 1. Proteção do `main` (*ruleset*)

*Settings → Rules → Rulesets → New branch ruleset*, alvo `main`, *Enforcement: Active*, sem *bypass* (nem para o dono).

| Regra | Por quê |
|---|---|
| **Restrict deletions** e **Block force pushes** | O histórico do `main` é a prova do que foi publicado (SUP-R1). |
| **Require a pull request before merging**, com 0 aprovações | Sozinho, você não consegue aprovar o próprio PR. O que vale aqui é obrigar todo commit a passar pelos portões antes de chegar ao `main`. |
| **Require status checks to pass**: os jobs do `portoes` (`build, testes e imagens`, `auditoria de dependências (osv-scanner)`, `varredura de segredos (gitleaks)`, `análise estática (CodeQL)` nas três linguagens e `workflows (zizmor) e scripts (shellcheck)`), com *Require branches to be up to date* | Nada entra sem os portões verdes (SUP-T2, SUP-T3, SUP-I1). |
| **Require code scanning results**: CodeQL, *Security alerts: High or higher*, *Alerts: Errors* | Segunda trava, que respeita alertas descartados com motivo. |
| **Require signed commits** | Cada commit do `main` tem autor verificável (SUP-R1). |
| **Require linear history** | Histórico legível; facilita reverter um commit só. |

### Assinar commits com a chave SSH (uma vez, no seu PC)

```sh
git config --global gpg.format ssh
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global commit.gpgsign true
```

No GitHub: *Settings (da conta) → SSH and GPG keys → New SSH key*, tipo **Signing Key**, com a mesma chave pública. Commits feitos pela interface web do GitHub e pelo Renovate já saem assinados pelo GitHub.

## 2. Actions

*Settings → Actions → General*:

- **Actions permissions:** *Allow …, and select non-…*, liberando só o que os workflows usam (`actions/*`, `github/codeql-action/*`, `sigstore/cosign-installer`), e marcar **Require actions to be pinned to a full-length commit SHA**. Imagens `docker://` não passam por essa lista: o digest delas é conferido em `tests/entrega/ci.spec.ts`.
- **Workflow permissions:** *Read repository contents and packages permissions* (o padrão mais restrito). Desmarcar *Allow GitHub Actions to create and approve pull requests*.
- **Fork pull request workflows:** *Require approval for all external contributors*.

### Variáveis e ambientes

- **Ambiente `previa`** (*Settings → Environments → New environment*): *Deployment branches and tags* → *Selected branches* → só `main`. Nele:
  - segredo **`CLOUDFLARE_API_TOKEN`**: token da Cloudflare só com *Account → Cloudflare Pages → Edit*, só na sua conta, **com data de validade** (sugestão: 90 dias; lembrete no runbook). Crie em *Cloudflare → My Profile → API Tokens → Create Token → Custom token*. Nunca cole o token no chat.
  - variável **`CLOUDFLARE_ACCOUNT_ID`**: o ID da conta (painel da Cloudflare, *Account home* → menu da conta → *Copy account ID*). Não é segredo.
- **Ambiente `producao`** ([ADR 0030](../adr/0030-abrir-pelo-pages.md)), nesta ordem, porque o segredo só pode entrar depois da trava:
  1. *Required reviewers*: você. Deixe *Prevent self-review* desmarcado, senão ninguém consegue aprovar.
  2. *Deployment branches and tags*: só `main`.
  3. segredo **`CLOUDFLARE_API_TOKEN`**: outro token, com o mesmo escopo do da prévia e com validade. Não reaproveite: assim dá para revogar um sem derrubar o outro.
  4. variável **`CLOUDFLARE_ACCOUNT_ID`**.
- **Variável de repositório `JARDIM_PUBLICAR`**: **não crie ainda**. Com o valor `sim`, o `publicar.yml` passa a publicar as imagens no GHCR e no log público do Sigstore. Crie só quando a VM estiver pronta ([ADR 0024](../adr/0024-previa-no-cloudflare-pages.md)).

## 3. Segurança do repositório

*Settings → Advanced Security* (ou *Code security*):

- **Private vulnerability reporting:** ligado (é o primeiro caminho do [`SECURITY.md`](../../.github/SECURITY.md)).
- **Dependabot alerts:** ligado, só os alertas. Os PRs de atualização são do Renovate, e os *security updates* do Dependabot ficam desligados para não duplicar PR.
- **Secret scanning** e **Push protection:** ligados. Somam com o gitleaks: o GitHub barra o push antes de o segredo entrar no histórico.
- **Code scanning:** configuração *Advanced* (os resultados vêm do workflow `portoes`). Gratuito em repositório **público**.

## 4. Renovate

Instalar o app [Renovate](https://github.com/apps/renovate) só neste repositório. A configuração está em `.github/renovate.json`. O primeiro PR dele, *Configure Renovate*, pode ser fechado, porque a configuração já existe. O painel (*Dependency Dashboard*) aparece como issue: é ali que você aprova major nova e vê o que está em quarentena.

## 5. Pacotes no GHCR

Depois da primeira execução do `publicar`, os pacotes `servidor` e `site` aparecem em *Packages*. Em cada um:

- **Manage Actions access:** só este repositório, com papel *Write*;
- **Visibility:** público, se a VM for puxar sem login (recomendado: as imagens não têm segredo, conferido pelo `deploy/ci/conferir-imagens.sh`); privado, se preferir, e então a VM precisa de um token só `read:packages` (veja `deploy/README.md`).

## 6. Conta

- Autenticação em dois fatores com chave de segurança ou passkey, e não SMS.
- Revisar de tempos em tempos *Settings → Applications* e *Personal access tokens*: este projeto não precisa de nenhum token pessoal.
