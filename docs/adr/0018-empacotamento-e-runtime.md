# 0018 · Empacotamento: duas imagens mínimas, sem root, sem porta no host

- Estado: aceita
- Data: 2026-12-13

## Contexto

O passo 7 do spec pede imagem mínima, usuário sem root, versões por digest e um compose endurecido. O site é estático e o servidor (API, MCP e `/ops`) é um processo Node separado ([0008](0008-servidor-separado-em-hono.md)). A VM não aceita conexão de entrada ([0003](0003-tunel-sem-porta-de-entrada.md)).

## Decisão

- **Um `deploy/Containerfile`, duas imagens:**
  - `servidor`: `gcr.io/distroless/nodejs26-debian13` (sem shell nem gerenciador de pacotes), usuário `nonroot` (65532). Leva só o servidor, as dependências de produção, o contrato OpenAPI e o `dist/jardim.v1.json`; nunca `src/content`.
  - `site`: `caddy:2.11.9-alpine` com o `dist/`, rodando como 65532 na porta 8080.
  - O build (astro check, build, OG e Pagefind) roda num estágio `node:26.14.0-trixie-slim`, com o pnpm na versão exata (`npm install -g pnpm@10.17.1`: o Node 25+ não traz mais o corepack).
- **Bases por digest**, com versão publicada há 7 dias ou mais ([0014](0014-dependencias-versao-exata-e-quarentena.md)). A tag `nonroot` da distroless já trazia o Node 26.15.0 (3 dias) em 13/12/2026; foi fixada a reconstrução de 05/12, com o 26.14.0. Imagens aprovadas pelo Dan em 13/12/2026.
- **Compose:** todo serviço com `read_only`, `cap_drop: [ALL]`, `no-new-privileges`, limites de memória, CPU e processos, healthcheck e rotação de log. `tmpfs` só no Caddy (8 MiB). **Nenhuma porta publicada no host.**
- **Redes:** `interno` (site e servidor) e `tunel` (cloudflared e site) são `internal`, sem saída para a internet. Só o `cloudflared` (até a borda) e o servidor (até o JWKS do Access) ficam na rede com saída. O site não sai para lugar nenhum.
- **Caddy:** HTTP em `:8080`, `admin off`, sem HTTPS automático (o TLS termina na borda); proxy só de `/api/*`, `/mcp`, `/mcp/*`, `/healthz` e `/ops/*`. O log de acesso apaga o JWT do Access, cookies e `Authorization` e mascara o IP (/24 e /48).
- Duas réplicas do `cloudflared` para o mesmo túnel.

## Alternativas consideradas

- **Uma imagem só com Caddy e Node juntos:** dois processos num container, imagem maior e um shell a mais à mão de quem invadir.
- **Alpine com Node para o servidor:** tem shell e `apk`; a distroless não.
- **Caddy servindo HTTPS na origem:** precisaria de porta aberta ou de certificado de origem; com o túnel, não acrescenta nada.

## Consequências

- Boas: um processo comprometido não escreve no disco, não ganha privilégio e (no caso do site) não sai para a internet; descobrir o IP da VM não dá porta nenhuma.
- Ruins (o preço): atualizar base é trocar tag e digest à mão (ou pelo bot do passo 8) e conferir a versão; sem shell na imagem do servidor, investigar é pelo `/ops/saude` e pelos logs.

## Ameaças relacionadas

VM-T1, VM-D1, VM-E1, SITE-I1, SITE-D1, SUP-T1.
