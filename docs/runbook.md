# Runbook do jardim

O que fazer, passo a passo, para pôr no ar, atualizar, voltar versão, trocar chaves, responder a incidente e reconstruir do zero. Arquitetura em [`arquitetura.md`](arquitetura.md); ameaças e controles em [`seguranca/`](seguranca/).

**Glossário rápido.**
- **VM:** a máquina virtual na Magalu Cloud.
- **Túnel:** o `cloudflared`, que liga a VM à Cloudflare de dentro para fora, sem porta aberta.
- **Access:** o login da Cloudflare que protege `/ops/*`.
- **GHCR:** o registro de imagens do GitHub.
- **Digest:** a impressão digital (`sha256:…`) de uma imagem exata.

## Mapa: onde mora cada coisa

| Coisa | Onde | Segredo? |
|---|---|---|
| Código, conteúdo, manifesto do áudio | GitHub (`it0dan/jardim`, público, `main`) | não |
| Prévia privada | Cloudflare Pages `arq-previa` em `estufa.daniloamaral.me`, atrás do Access ([ADR 0024](adr/0024-previa-no-cloudflare-pages.md)) | token do Pages, no ambiente `previa` do GitHub |
| Produção | Cloudflare Pages `arq-em-breve` em `daniloamaral.me`, só pelo `producao.yml` ([ADR 0030](adr/0030-abrir-pelo-pages.md)) | token do Pages, no ambiente `producao` do GitHub |
| Imagens `servidor` e `site`, assinaturas e atestados | GHCR (`ghcr.io/<dono>/<repo>/{servidor,site}`) | não |
| Pilha no ar | VM: `/opt/jardim/compose.yaml`, `/etc/jardim/*.env`, `/etc/cloudflared/` | credencial do túnel |
| Áudio | bucket da Magalu, em `audio.daniloamaral.me` | chave de escrita, só no PC do Dan |
| DNS, CDN, túnel, Access | Cloudflare | conta da Cloudflare |
| Chave de assinatura | não existe (cosign *keyless*, [ADR 0007](adr/0007-deploy-pull-com-assinatura.md)) | — |

A VM não guarda estado que importe. Tudo nela sai do repositório, do GHCR ou dos três arquivos de configuração.

## 1. Primeira vez

1. **GitHub:** o repositório é `it0dan/jardim` (público). Seguir [`seguranca/configuracao-github.md`](seguranca/configuracao-github.md), inclusive o ambiente `previa`.
   **Prévia:** cada push para `main` roda o `previa`, que testa e publica em `estufa.daniloamaral.me` (atrás do Access). Conferir lá antes de seguir.
2. **Primeira publicação:** criar a variável `JARDIM_PUBLICAR=sim` (só quando a VM estiver a caminho) e rodar de novo o último push. O `publicar` só roda com ela. Conferir que os dois jobs terminaram verdes e que o resumo da execução lista `servidor:main` e `site:main` com digest. É o primeiro teste real da assinatura no GHCR. Se falhar, veja "Se a publicação falhar" abaixo.
3. **VM:** seguir [`deploy/README.md`](../deploy/README.md), seção "Na VM" (endurecer, túnel, Access, `identidade.env`, timer). Instalar o **cosign v3**.
4. **Áudio (opcional):** seguir [`scripts/audio/README.md`](../scripts/audio/README.md).
5. **Conferir no ar:** `curl -sI https://daniloamaral.me/pt/` (cabeçalhos de segurança), `curl -s https://daniloamaral.me/healthz` (`ok`), `/.well-known/security.txt` com o contato certo.

## 1b. Abrir o site pelo Pages (ADR 0030)

Enquanto a VM não existe, o site vai ao ar pelo Cloudflare Pages. Antes do dia:

1. **GitHub:** criar o ambiente `producao`, na ordem de [`seguranca/configuracao-github.md`](seguranca/configuracao-github.md).
2. **Cloudflare, na zona `daniloamaral.me`**, desligar o que mexe na página:
   - *Web Analytics* → o site → *Manage site* → **Disable**. Em conta gratuita, ele vem ligado.
   - *Security → Settings* → **Email Address Obfuscation** desligado. Também vem ligado.
   - *Security → Settings* → **Bot Fight Mode** desligado.
3. **Página "em breve":** desligar o workflow do repositório dela. Um push lá voltaria a página antiga, porque o projeto do Pages é o mesmo.
4. **Subdomínios:** todo endereço `*.daniloamaral.me` que abre no navegador precisa ter HTTPS, por causa do HSTS.
5. **Ensaio:** ler tudo na estufa, no celular e no computador.

No dia, e em toda publicação depois dele:

1. *Actions → producao → Run workflow*, na `main`. Os testes rodam do zero.
2. Aprovar no ambiente `producao`.
3. Esperar o job **conferir o que está no ar**. Verde: cada página é idêntica à do build. Vermelho: o site já está no ar, e a mensagem diz o que está diferente.

**Voltar versão:** *Cloudflare → Workers & Pages → o projeto → Deployments* → na versão boa, *Rollback to this deployment*. Depois, corrigir no git.

## 2. Publicar uma mudança (rotina)

Com o site no Pages: PR, merge, conferir na estufa e rodar o `producao` (seção 1b). O que segue vale para a VM.

1. Abrir PR para `main`. Os portões rodam e só depois dá para juntar.
2. Juntar. O `publicar` constrói, assina, atesta e move a tag `main`.
3. Em até ~15 minutos, o timer da VM baixa a imagem, confere assinatura e proveniência e troca. Acompanhar com `journalctl -t jardim-atualizar -f`, que mostra `no ar: servidor … site …`.

Notas e o manifesto do áudio seguem o mesmo caminho: é tudo commit.

### Se a publicação falhar

- **Portão vermelho:** o log do job diz qual. Corrigir no PR. Não desligar o portão.
- **CodeQL com falso positivo:** criar um `codeql-config.yml` com `query-filters` excluindo **aquela** regra, com um comentário explicando o motivo ([ADR 0020](adr/0020-ci-cd-com-portoes.md)).
- **osv-scanner com falha sem correção:** exceção em `.github/osv-scanner.toml`, com motivo e `ignoreUntil` de no máximo 90 dias. A do `css-what` vence em **27/01/2027**.
- **Assinatura ou atestado recusado pelo GHCR ou pelo Rekor:** a tag `main` não se move e a VM segue na versão anterior. Ver a mensagem do `cosign`. Se o problema for o tamanho do atestado do SBOM, a saída é anexar o SBOM sem atestar e registrar numa ADR.

## 3. Voltar versão (rollback)

A VM já volta sozinha se a versão nova não ficar saudável em 120 s (`atualizar.sh` guarda a anterior em `/etc/jardim/imagens.env.anterior`).

Para voltar de propósito, o jeito certo é **reverter no git**: `git revert <commit>`, PR e juntar. O `publicar` gera uma imagem assinada com o código anterior. O histórico fica honesto e a VM não precisa de nada especial.

Na pressa (minutos importam, por exemplo um vazamento):

```sh
# na VM
sudo systemctl stop jardim-atualizar.timer              # senão ele volta para a tag main
sudo cp -p /etc/jardim/imagens.env.anterior /etc/jardim/imagens.env
sudo docker compose -f /opt/jardim/compose.yaml --env-file /etc/jardim/imagens.env \
  --env-file /etc/jardim/jardim.env --profile tunel up -d --no-build --pull never --wait
```

Depois, corrigir no git, publicar e religar o timer (`sudo systemctl start jardim-atualizar.timer`).

## 4. Trocar chaves e credenciais

| Credencial | Quando | Como |
|---|---|---|
| **Túnel** (`/etc/cloudflared/credenciais.json`) | uma vez por ano, quando alguém sai do acesso à VM, ou na suspeita de vazamento | `cloudflared tunnel create jardim-<data>`, copiar a credencial nova (dono 65532, modo 0400), trocar o `tunnel:` no `config.yml`, apontar o DNS para o túnel novo, reiniciar e então `cloudflared tunnel delete` no antigo. |
| **Access** (`JARDIM_ACCESS_AUD`) | se o aplicativo do Access for recriado | Copiar o AUD novo para `/etc/jardim/jardim.env` e reiniciar o `servidor`. As chaves que assinam o JWT a Cloudflare troca sozinha; o servidor busca o JWKS. |
| **Bucket do áudio** | a cada 6 meses, ou na suspeita | Criar uma chave nova (escrita só no bucket), trocar no `~/.config/jardim-audio.env` e apagar a antiga no painel da Magalu. |
| **Acesso à VM** (SSH) | quando trocar de computador, ou na suspeita | Trocar a chave em `~/.ssh/authorized_keys` pela rede privada. Nada de senha. |
| **GitHub** | — | O CI usa OIDC e o `GITHUB_TOKEN` de cada execução. Revisar a conta: 2FA e nenhum token pessoal sobrando. |
| **Token da prévia** (`CLOUDFLARE_API_TOKEN`, ambiente `previa`) | antes de vencer (validade definida na criação), ou na suspeita | Criar um novo só com *Cloudflare Pages: Edit*, gravar no ambiente `previa`, rodar o `previa` manualmente e apagar o antigo na Cloudflare. |

## 5. Lembretes com data

- **`security.txt`** vence **180 dias depois do último build** (RFC 9116). Qualquer publicação renova. Se o site ficar seis meses sem mudar, rode o `publicar` de novo (um commit vazio basta) antes de vencer.
- **Exceção do osv-scanner** (`css-what`): vence em 27/01/2027.
- **Token da prévia:** vence na data escolhida ao criar. Trocar antes (seção 4); vencido, o `previa` falha no último passo e a prévia fica na versão anterior.
- **Token de produção** (`CLOUDFLARE_API_TOKEN`, ambiente `producao`): vence na data escolhida ao criar. Vencido, o `producao` falha antes de publicar e o site fica como está.
- **HSTS** está com `includeSubDomains` e **sem `preload`** (decisão do Dan, 13/12/2026). O preload grava o domínio nos navegadores e leva meses para sair da lista. Reavaliar quando todos os subdomínios estiverem definitivos.

## 6. Resposta a incidente

Ordem geral: **conter → entender → corrigir → limpar → registrar**. Anote horários e comandos num arquivo enquanto age; ele vira o registro no fim.

### Nota privada vazou

O caso mais provável e o mais importante ([`seguranca/modelo-de-ameacas.md`](seguranca/modelo-de-ameacas.md), ALL-I1).

1. **Conter:** voltar versão na pressa (seção 3) para uma versão sem o vazamento, ou tirar a nota do repositório e publicar.
2. **Cache:** na Cloudflare, *Caching → Purge Cache* das URLs afetadas (página, `.md`, `jardim.v1.json`, `llms*.txt`, feeds, `/api/*`), ou *Purge Everything*.
3. **Áudio:** se a nota tinha áudio, rodar `gerar.py --apagar-orfaos` depois de publicar sem ela.
4. **Imagens antigas:** as versões do GHCR com o índice vazado continuam baixáveis pelo digest. Apagar essas versões dos pacotes `servidor` e `site` (*Packages → versão → Delete*).
5. **Busca:** pedir a remoção da URL ao Google (Search Console → Remoções) e ao Bing.
6. **Entender:** por que o teste de vazamento não pegou? Escrever o teste que pega **antes** de corrigir, como nos passos 1 a 6.

### Nota privada foi para o GitHub

O repositório é público: `publicar: false` não esconde nada lá (ALL-I5).

1. Tirar a nota do `main` não basta: ela fica no histórico, em forks e em clones. Reescrever o histórico (`git filter-repo --invert-paths --path <arquivo>`) e forçar o push, com a proteção do `main` liberada só para isso.
2. Pedir ao suporte do GitHub a remoção das referências em cache (*Contact support → Remove data*).
3. Considerar o texto como lido por alguém. Daqui em diante, rascunho privado se chama `_<slug>.md`.

### Segredo vazou (no git, num log ou num print)

1. Revogar e trocar **primeiro** (seção 4). Apagar do histórico não adianta se o segredo continuar valendo.
2. Se entrou no git: reescrever o histórico só depois de trocar, e avisar quem tiver clone.

### Dependência comprometida

1. Ver no osv-scanner, no alerta do Dependabot ou no aviso público qual versão e desde quando.
2. Conferir se a versão chegou ao `pnpm-lock.yaml` (ou ao `requirements.txt`) e a qual imagem publicada.
3. Fixar uma versão boa (ou remover), publicar e apagar do GHCR as versões de imagem afetadas.
4. Se ela pode ter rodado no CI: o job que publica não instala nada no runner, mas confira os tokens e as execuções daquele período.

### VM comprometida (ou suspeita)

1. Não tente limpar: **reconstrua** (seção 7). Antes, se quiser investigar, tire um snapshot do disco no painel da Magalu.
2. Troque a credencial do túnel e a chave SSH (seção 4).
3. A VM nunca teve segredo de publicação: a assinatura das imagens não depende dela.

### Abuso ou pico de tráfego

1. A borda primeiro: regras de *rate limiting* e *Under Attack Mode* na Cloudflare.
2. O app já limita por IP (balde de fichas). Os eventos `limite` aparecem no log do `servidor` (`docker compose logs servidor`), sem IP.

## 7. Reconstruir do zero (restauração)

Não há banco nem dado gerado pelos leitores. Restaurar é recriar:

1. VM nova (Debian 13), seguindo a seção "Na VM" do [`deploy/README.md`](../deploy/README.md).
2. Túnel: criar credencial nova (seção 4) em vez de copiar a antiga.
3. `/etc/jardim/identidade.env` e `jardim.env`: valores que não são segredo, recriados a partir do `deploy/README.md`.
4. O timer baixa a última imagem assinada do `main`.
5. Áudio: o bucket é independente da VM. Se ele se perder, `gerar.py` recria tudo a partir do índice (os objetos têm o mesmo nome se o MP3 sair idêntico; senão, o manifesto é atualizado e vira commit).

## 8. Onde olhar

| O quê | Comando ou lugar |
|---|---|
| Atualizações da VM | `journalctl -t jardim-atualizar` |
| Saúde dos containers | `docker compose -f /opt/jardim/compose.yaml ps` |
| Log de acesso (IP mascarado, sem cookie, token nem termo de busca) | `docker compose -f /opt/jardim/compose.yaml logs site` |
| Eventos de segurança do app | `docker compose -f /opt/jardim/compose.yaml logs servidor` |
| Saúde detalhada (atrás do Access) | `https://daniloamaral.me/ops/saude` |
| Execuções do CI | aba *Actions* |
| O que está em quarentena no Renovate | issue *Dependency Dashboard* |
