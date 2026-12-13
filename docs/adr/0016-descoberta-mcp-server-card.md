# 0016 · Descoberta fora de banda do MCP com Server Card (SEP-2127)

- Estado: aceita
- Data: 2026-12-12

## Contexto

O método `server/discover` da revisão **2026-07-28** resolve a descoberta *dentro* do protocolo, mas exige que o cliente ou catálogo já saiba que existe um endpoint MCP em `https://daniloamaral.me/mcp`. Para descoberta HTTP fora de banda em nível de domínio, o ecossistema oficial do MCP aprovou a **SEP-2127** (*MCP Server Cards*, repositório `modelcontextprotocol/ext-server-card`), atualmente em estágio **Beta** na trilha de extensões: um catálogo em `/.well-known/ai-catalog.json` aponta para o cartão do servidor em `GET <endpoint>/server-card` (`application/mcp-server-card+json`).

Esta decisão fica separada da [0015](0015-sdk-mcp-v2-e-descoberta.md) porque a SEP-2127 é uma extensão em estágio Beta: se o formato do cartão mudar antes de virar Stable, apenas esta ADR precisará ser substituída.

## Decisão

Publicar descoberta fora de banda do MCP seguindo a **SEP-2127**:

- No site estático (`src/pages/.well-known/[arquivo].ts`): `/.well-known/ai-catalog.json` (`specVersion: "1.0"`), registrando `urn:air:daniloamaral.me:mcp:jardim` com tipo `application/mcp-server-card+json` e URL `https://daniloamaral.me/mcp/server-card`, além de referência no `/llms.txt`.
- No servidor Hono (`servidor/mcp.ts`): `GET /mcp/server-card` (mais `HEAD` e `OPTIONS`), servido como `application/mcp-server-card+json; charset=utf-8` com `ETag` forte, `304`, `Cache-Control`, `Access-Control-Allow-Origin: *` e mesmo limite de taxa por IP.
- Conforme as diretrizes de segurança da SEP-2127, o cartão declara apenas identidade, URL e `supportedProtocolVersions: ["2026-07-28"]` — **sem listar ferramentas, recursos ou capacidades**, que continuam sendo obtidos ao vivo via `server/discover` e `tools/list`. Um teste garante que os metadados do cartão batem com `server/discover`.

## Alternativas consideradas

- **Somente `server/discover` em `POST /mcp`:** não oferece descoberta automática a partir da raiz do domínio.
- **Embutir o cartão inline (`data`) dentro do `ai-catalog.json`:** duplicaria versão e metadados entre o build estático do site e o código do servidor, criando risco de divergência com `server/discover`.
- **Arquivo arbitrário como `/.well-known/mcp.json`:** rejeitado explicitamente pela própria SEP-2127 em favor de `/.well-known/ai-catalog.json` + `<endpoint>/server-card`.

## Consequências

- Boas: IDEs, agentes e registros descobrem o endpoint `/mcp` e a versão `2026-07-28` a partir do domínio sem conexão prévia, sem duplicar metadados entre site e servidor.
- Ruins (o preço): mais uma rota pública para o Caddy encaminhar no passo 7 (`/mcp/server-card` junto com `/mcp`); como a extensão está em Beta (a URL oficial do `$schema` em `static.modelcontextprotocol.io` ainda respondia `404` em 12/12/2026), o esquema deve ser revalidado quando a extensão passar para Stable.

## Ameaças relacionadas

MCP-S1 (endereço canônico e consistência verificada por teste entre `ai-catalog.json`, `/mcp/server-card` e `server/discover`), MCP-D1 (cache com ETag e rate limit no endpoint do cartão).
