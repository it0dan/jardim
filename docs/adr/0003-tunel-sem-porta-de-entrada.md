# 0003 · Origem atrás de túnel de saída, sem porta de entrada

- Estado: aceita
- Data: 2026-12-12

## Contexto

Uma VM com as portas 80, 443 e 22 abertas é encontrada por scanners em minutos. Mesmo com a Cloudflare na frente, quem descobre o IP da origem pode pular a borda e atacar a VM direto, sem WAF, sem rate limit e sem Access.

## Decisão

A VM **não aceita conexão de entrada** de lugar nenhum. O firewall nega toda entrada. O `cloudflared` abre uma conexão de saída até a Cloudflare, e o tráfego dos visitantes volta por esse túnel até o Caddy em `localhost`.

- Sem SSH público. Administração pela rede privada do provedor ou por SSH via Cloudflare Access.
- O modelo de configuração do túnel fica em `deploy/cloudflared/`, sem credenciais. A credencial do túnel vive só na VM, fora da imagem e do repositório.

## Alternativas consideradas

- **Portas abertas com allowlist dos IPs da Cloudflare:** funciona, mas a lista muda e um erro na regra abre a VM inteira.
- **mTLS entre borda e origem (Authenticated Origin Pulls):** bom complemento, mas ainda exige porta aberta.

## Consequências

- Boas: descobrir o IP da origem não dá nada a ninguém; não há porta para escanear. Some uma categoria inteira de ataque.
- Ruins: dependo da Cloudflare para o tráfego chegar. Se o túnel cair, o site cai. Mitigação: dois conectores do `cloudflared` e o runbook (passo 9).

## Ameaças relacionadas

VM-S1, VM-D1, VM-E1, SITE-D1.
