# 0015 · Servidor MCP estrito na revisão 2026-07-28 com o SDK v2 modular

- Estado: aceita
- Data: 2026-12-12

## Contexto

Na implementação do passo 4 (`/mcp`), a conferência da especificação oficial **2026-07-28** e do repositório `modelcontextprotocol/typescript-sdk` mostrou duas bifurcações técnicas:

1. **Pacote e licença do SDK:** o pacote monolítico `@modelcontextprotocol/sdk` (`1.32.2`, licença MIT) ficou restrito à linha de manutenção v1 (revisão `2025-11-25`) e puxa 16 dependências (`express`, `cors`, `cross-spawn`, `jose`…). A revisão `2026-07-28` foi implementada na linha **v2**, dividida em pacotes modulares sob licença **Apache-2.0**. Em 12/12/2026, `@modelcontextprotocol/server@2.5.0` tinha apenas 4 dias de publicação (abaixo dos 7 dias da [0014](0014-dependencias-versao-exata-e-quarentena.md)) e adicionava `@opentelemetry/api`; já a **`2.4.0`** tinha 50 dias e dependia apenas de `@modelcontextprotocol/core@2.4.0` e `zod ^4.2.0`.
2. **Postura diante da era legada (`2025-11-25`):** o `createMcpHandler` do SDK v2 aceita operar em modo dual sem estado (`legacy: 'stateless'`) ou em modo moderno estrito (`legacy: 'reject'`). Clientes da era `2025-11-25` não enviam os cabeçalhos HTTP espelhados `MCP-Protocol-Version`, `Mcp-Method` e `Mcp-Name`.

## Decisão

- Adotar **`@modelcontextprotocol/server` na versão exata `2.4.0`** (licença Apache-2.0, compatível com o código MIT do projeto), **sem** instalar `@modelcontextprotocol/hono`: `createMcpHandler` já usa `Request`/`Response` padrão Web direto na Hono, sob nosso próprio limite de corpo (16 KiB), validação de `Host`/`Origin` (`403`) e limitador por IP compartilhado com a API.
- Operar `/mcp` em **modo `2026-07-28` estrito (`legacy: 'reject'`)**: toda requisição `POST /mcp` precisa trazer `MCP-Protocol-Version: 2026-07-28`, `Mcp-Method` e (em `tools/call`) `Mcp-Name` coerentes com o corpo (`-32020` `HeaderMismatch`). Clientes de revisões anteriores recebem `-32022` (`UnsupportedProtocolVersionError`). `subscriptions/listen` é recusado com `404` (`-32601`), pois o índice não muda durante a vida do processo: nenhuma conexão SSE de longa duração fica aberta.

## Alternativas consideradas

- **`@modelcontextprotocol/sdk` v1 (`1.32.2`):** não suporta a revisão `2026-07-28` e adiciona dependências de rede e subprocesso sem uso aqui.
- **`@modelcontextprotocol/server@2.5.0`:** bloqueada pela quarentena de 7 dias ([0014](0014-dependencias-versao-exata-e-quarentena.md)).
- **`legacy: 'stateless'` (dual-era):** permitiria clientes antigos, mas abriria mão da invariante de cabeçalhos espelhados validados em 100% do tráfego `/mcp`. Clientes devem estar atualizados.

## Consequências

- Boas: apenas 2 pacotes adicionados em produção (zero vulnerabilidades), 100% das chamadas `/mcp` inspecionáveis por cabeçalhos validados contra o corpo e zero streams SSE pendurados.
- Ruins (o preço): clientes presos na revisão `2025-11-25` recebem `-32022` até atualizarem; entra a primeira dependência de produção sob Apache-2.0 (cujos arquivos `LICENSE` devem permanecer intactos em `node_modules` na imagem do passo 7 e no SBOM do passo 8).

## Ameaças relacionadas

SUP-T2, MCP-S1, MCP-T1, MCP-T2, MCP-I1, MCP-I2, MCP-D1, MCP-E1.
