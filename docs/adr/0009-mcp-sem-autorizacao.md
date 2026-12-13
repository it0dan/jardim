# 0009 · MCP público sem autorização; OAuth 2.1 só desenhado

- Estado: aceita
- Data: 2026-12-12

## Contexto

O MCP (*Model Context Protocol*) é o protocolo pelo qual agentes de IA descobrem e chamam ferramentas. A revisão **2026-07-28** da especificação tirou o estado do núcleo: não há mais sessão nem *handshake* de `initialize`; cada requisição carrega a própria versão e as capacidades, e a descoberta acontece por `server/discover`. Isso deixa o servidor simples de pôr atrás de um balanceador e combina com um processo que só lê da memória.

A seção de autorização da especificação é **opcional**: ela descreve OAuth 2.1 com metadados de recurso protegido (RFC 9728) para servidores que precisam de identidade. As ferramentas deste servidor só leem o mesmo conteúdo público do site ([0001](0001-leitura-anonima.md)).

Conferido na especificação oficial **2026-07-28** em 12/12/2026: cada `POST /mcp` traz `_meta` e os cabeçalhos espelhados `MCP-Protocol-Version: 2026-07-28`, `Mcp-Method` e (em `tools/call`) `Mcp-Name`, validados contra o corpo (`-32020` `HeaderMismatch`); o servidor valida `Origin` (`403`) contra *DNS rebinding* e responde a `server/discover`.

## Decisão

- O servidor MCP em `/mcp` é **público e sem autorização**, usando o transporte Streamable HTTP sem estado da revisão 2026-07-28 em modo estrito ([0015](0015-sdk-mcp-v2-e-descoberta.md)) e o SDK oficial v2 em TypeScript.
- Todas as ferramentas são **somente leitura e idempotentes**, anotadas como tal (`readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, `openWorldHint: false`): `buscar_notas`, `ler_nota`, `listar_pilares`, `conexoes_da_nota`, `listar_palestras`, `quem_sou`.
- Nenhuma ferramenta busca URL externa, executa código ou toca o sistema de arquivos. Todas leem do índice público em memória.
- Saídas com tamanho máximo (64 KiB). O conteúdo das notas é devolvido como **dado** estruturado (`structuredContent`). As descrições das ferramentas só explicam o uso, sem nenhuma instrução extra para o modelo.
- **Desenho futuro, documentado e não implementado:** se um dia existir uma ferramenta não pública, o servidor passa a publicar `/.well-known/oauth-protected-resource/mcp` (RFC 9728), aceitar tokens OAuth 2.1 de um servidor de autorização externo com *Client ID Metadata Documents* (CIMD; o registro dinâmico RFC 7591 foi depreciado na revisão 2026-07-28) e identificação de emissor (RFC 9207), validar `aud` / identificador de recurso (RFC 8707, sem repasse de token) e desafiar escopos por operação via `WWW-Authenticate`. Isso só será implementado junto com a primeira ferramenta que precisar.

## Alternativas consideradas

- **OAuth desde já:** um servidor de autorização, registro de clientes e escopos para proteger conteúdo que já é público. Custo alto, ganho zero.
- **Chave de API para agentes:** segredo de longa duração colado em arquivos de configuração. Ver [0001](0001-leitura-anonima.md).

## Consequências

- Boas: qualquer agente usa sem configuração. Sem token, não existe token para vazar (OWASP MCP01) nem escopo para crescer (MCP02).
- Ruins: não sei quais agentes usam o servidor. Abuso é contido por rate limit e limite de saída. O conteúdo que entra no contexto de um agente pode ser usado como vetor de *prompt injection* contra *outro* sistema, se uma nota minha contiver texto malicioso. Mitigação: só eu escrevo as notas ([0002](0002-sem-api-de-escrita.md)) e o conteúdo é marcado como dado.

## Ameaças relacionadas

MCP-S1, MCP-T1, MCP-I1, MCP-D1, MCP-E1, MCP-E2.
