# deploy/

Arquivos para pôr o jardim no ar numa VM atrás de um túnel da Cloudflare. **Nada aqui provisiona nada**: o Dan aplica à mão. O runbook completo (incidente, rotação, restauração) vem no passo 9.

| Arquivo | O que é |
|---|---|
| `Containerfile` | Duas imagens: `servidor` (distroless, Node 26, nonroot) e `site` (Caddy + `dist/`). Bases por digest. |
| `compose.yaml` | Site, servidor e túnel (perfil `tunel`), só leitura, sem capacidades, sem porta no host. |
| `Caddyfile` | Estático, proxy de `/api/*`, `/mcp*`, `/healthz` e `/ops/*`, cabeçalhos de segurança, log sem credencial. |
| `cloudflared/config.yml.exemplo` | Modelo do túnel, sem credencial. |
| `vm/endurecer.sh` | Endurecimento da VM (simula; só aplica com `--aplicar`). |
| `vm/atualizar.sh` + `vm/jardim-atualizar.{service,timer}` | Deploy por pull: baixa, confere a assinatura e a proveniência com cosign e só então troca. |

Decisões: ADRs [0003](../docs/adr/0003-tunel-sem-porta-de-entrada.md), [0004](../docs/adr/0004-access-e-jwt-no-app.md), [0007](../docs/adr/0007-deploy-pull-com-assinatura.md), [0017](../docs/adr/0017-csp-do-site.md), [0018](../docs/adr/0018-empacotamento-e-runtime.md) e [0019](../docs/adr/0019-jwt-do-access-com-hono.md).

## Testar localmente

```sh
docker compose -f deploy/compose.yaml build
# O compose não publica porta (de propósito). Para olhar, use uma sobreposição local, fora do repositório,
# que põe o site numa rede comum e publica só em 127.0.0.1:
#   services: { site: { ports: ["127.0.0.1:8090:8080"], networks: [interno, tunel, teste] } }
#   networks: { teste: {} }
docker compose -f deploy/compose.yaml -f /caminho/compose.teste.yaml up -d --wait
JARDIM_TESTE_ORIGEM=http://127.0.0.1:8090 pnpm exec playwright test tests/deploy.spec.ts --project=desktop
docker compose -f deploy/compose.yaml -f /caminho/compose.teste.yaml down
```

## Na VM (resumo; o Dan aplica)

1. Debian 13 ou Ubuntu 24.04+, com Docker Engine e o plugin compose. Instalar o `cosign` de um release do Sigstore conferindo o checksum.
2. `sudo REDE_PRIVADA=10.0.0.0/16 SSH_ESCUTA=10.0.0.5 ./endurecer.sh` (simula) e depois com `--aplicar`.
3. Criar o túnel (`cloudflared tunnel create`), copiar a credencial para `/etc/cloudflared/credenciais.json` (dono 65532, modo 0400) e o modelo para `/etc/cloudflared/config.yml`.
4. No Access, um aplicativo para `daniloamaral.me/ops/*` só com a identidade do Dan; time e AUD em `/etc/jardim/jardim.env` (`JARDIM_ACCESS_EQUIPE=`, `JARDIM_ACCESS_AUD=`).
5. `/etc/jardim/identidade.env` com `REGISTRO`, `REPO_GITHUB`, `WORKFLOW` e `RAMO` (o workflow que assina nasce no passo 8).
6. Copiar `compose.yaml` e `atualizar.sh` para `/opt/jardim/`, as units para `/etc/systemd/system/` e `systemctl enable --now jardim-atualizar.timer`.
