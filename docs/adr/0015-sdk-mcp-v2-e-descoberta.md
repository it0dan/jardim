# 0015 · Servidor MCP estrito na revisão 2026-07-28, SDK v2 modular e Server Card (SEP-2127)

- Estado: aceita
- Data: 2026-12-12

## Contexto

Ao implementar o passo 4 (`/mcp`), três decisões concretas surgiram ao conferir a especificação oficial **2026-07-28** e os pacotes do repositório `modelcontextprotocol/typescript-sdk`:

1. **Pacote e licença do SDK:** o pacote antigo `@modelcontextprotocol/sdk` (`1.32.2`, licença MIT) ficou na linha de manutenção v1 (revisão `2025-11-25`) e puxa 16 dependências (`express`, `cors`, `cross-spawn`, `jose`…). A revisão `2026-07-28` está na linha **v2**, dividida em pacotes modulares sob licença **Apache-2.0**. No dia da instalação (12/12/2026), `@modelcontextprotocol/server@2.5.0` tinha 4 dias de publicação (abaixo dos 7 dias da [0014](0014-dependencias-versao-exata-e-quarentena.md)) e adicionava `@opentelemetry/api`; já a `2.4.0` tinha 50 dias e dependia apenas de `@modelcontextprotocol/core@2.4.0` e `zod ^4.2.0`.
2. **Compatibilidade com a era legada (`2025-11-25`):** o `createMcpHandler` do SDK v2 permite servir clientes antigos num modo sem estado (`legacy: 'stateless'`) ou aceitar apenas o protocolo moderno (`legacy: 'reject'`). No modo legado, chamadas antigas não trazem os cabeçalhos espelhados `MCP-Protocol-Version`, `Mcp-Method` e `Mcp-Name`.
3. **Descoberta fora de banda:** além do método obrigatório `server/discover` dentro de `POST /mcp`, o ecossistema MCP formalizou os *Server Cards* na **SEP-2127** (`modelcontextprotocol/ext-server-card`, estágio Beta): um catálogo de domínio em `/.well-known/ai-catalog.json` apontando para `GET <endpoint>/server-card` (`application/mcp-server-card+json`), que descreve apenas conectividade e versões, sem listar ferramentas.

## Decisão

- Usar **`@modelcontextprotocol/server` na versão exata `2.4.0`** (licença Apache-2.0, compatível com o código MIT do projeto), **sem** instalar `@modelcontextprotocol/hono`: o `createMcpHandler` já fala `Request`/`Response` padrão Web direto com a Hono, com nosso próprio teto de corpo (16 KiB), validação de `Host`/`Origin` (`403`) e limitador de taxa compartilhado com a API.
- Operar `/mcp` em **modo `2026-07-28` estrito (`legacy: 'reject'`)**, exigindo cabeçalhos espelhados validados contra o corpo (`-32020` `HeaderMismatch`) em toda requisição e recusando clientes de revisões anteriores com `-32022` (`UnsupportedProtocolVersionError`). `subscriptions/listen` também é recusado com `404` (`-32601`), pois o índice não muda em tempo de execução: nenhuma conexão SSE fica aberta.
- Publicar descoberta em duas camadas: `server/discover` em `POST /mcp` (tempo de execução) e **SEP-2127** fora de banda (`/.well-known/ai-catalog.json` estático no site apontando para `GET /mcp/server-card` no servidor, sem listar primitivas).

## Alternativas consideradas

- **`@modelcontextprotocol/sdk` v1 (`1.32.2`):** não implementa a revisão `2026-07-28` e infla a árvore de produção com Express e `cross-spawn`.
- **`@modelcontextprotocol/server@2.5.0`:** publicada há 4 dias; bloqueada pela quarentena de 7 dias ([0014](0014-dependencias-versao-exata-e-quarentena.md)).
- **`legacy: 'stateless'` (dual-era):** aceitaria clientes desatualizados, mas abriria mão da garantia de que toda requisição em `/mcp` traz `MCP-Protocol-Version`, `Mcp-Method` e `Mcp-Name` inspecionáveis na borda. Clientes devem falar a revisão vigente.
- **Só `server/discover`, sem SEP-2127:** exige abrir conexão JSON-RPC antes de descobrir versões e transporte no domínio.

## Consequências

- Boas: árvore de produção mínima (+2 pacotes, zero vulnerabilidades), 100% das chamadas `/mcp` com cabeçalhos validados contra o corpo, zero streams SSE pendurados e descoberta automática no domínio compatível com catálogos de IA.
- Ruins (o preço): clientes MCP presos na revisão `2025-11-25` recebem `-32022` até atualizarem; a SEP-2127 está em estágio Beta e pode ajustar campos antes de virar estável; uma dependência de produção sob Apache-2.0 (cujo aviso de licença segue preservado em `node_modules`).

## Ameaças relacionadas

SUP-T2, MCP-S1, MCP-T1, MCP-T2, MCP-I1, MCP-I2, MCP-D1, MCP-E1.
