# 0009 · MCP público sem autorização; OAuth 2.1 só desenhado

- Estado: aceita
- Data: 2026-12-12

## Contexto

O MCP (*Model Context Protocol*) é o protocolo pelo qual agentes de IA descobrem e chamam ferramentas. A revisão **2026-07-28** da especificação tirou o estado do núcleo: não há mais sessão nem *handshake* de `initialize`; cada requisição carrega a própria versão e as capacidades, e a descoberta acontece por `server/discover`. Isso deixa o servidor simples de pôr atrás de um balanceador e combina com um processo que só lê da memória.

A seção de autorização da especificação é **opcional**: ela descreve OAuth 2.1 com metadados de recurso protegido (RFC 9728) para servidores que precisam de identidade. As ferramentas deste servidor só leem o mesmo conteúdo público do site ([0001](0001-leitura-anonima.md)).

> Os detalhes do transporte e da descoberta serão conferidos na especificação oficial no passo 4, antes de escrever código. Se divergirem do que está aqui, esta ADR é atualizada primeiro.

## Decisão

- O servidor MCP em `/mcp` é **público e sem autorização**, usando o transporte HTTP sem estado da revisão 2026-07-28 e o SDK oficial em TypeScript.
- Todas as ferramentas são **somente leitura e idempotentes**, anotadas como tal: `buscar_notas`, `ler_nota`, `listar_pilares`, `conexoes_da_nota`, `listar_palestras`, `quem_sou`.
- Nenhuma ferramenta busca URL externa, executa código ou toca o sistema de arquivos. Todas leem do índice público em memória.
- Saídas com tamanho máximo. O conteúdo das notas é devolvido como **dado**. As descrições das ferramentas só explicam o uso, sem nenhuma instrução extra para o modelo.
- **Desenho futuro, documentado e não implementado:** se um dia existir uma ferramenta não pública, o servidor passa a publicar `/.well-known/oauth-protected-resource` (RFC 9728), aceitar tokens OAuth 2.1 de um servidor de autorização externo, validar `aud` (o token precisa ter sido emitido para este recurso, sem repasse de token) e separar as ferramentas por escopo. Isso só será implementado junto com a primeira ferramenta que precisar.

## Alternativas consideradas

- **OAuth desde já:** um servidor de autorização, registro de clientes e escopos para proteger conteúdo que já é público. Custo alto, ganho zero.
- **Chave de API para agentes:** segredo de longa duração colado em arquivos de configuração. Ver [0001](0001-leitura-anonima.md).

## Consequências

- Boas: qualquer agente usa sem configuração. Sem token, não existe token para vazar (OWASP MCP01) nem escopo para crescer (MCP02).
- Ruins: não sei quais agentes usam o servidor. Abuso é contido por rate limit e limite de saída. O conteúdo que entra no contexto de um agente pode ser usado como vetor de *prompt injection* contra *outro* sistema, se uma nota minha contiver texto malicioso. Mitigação: só eu escrevo as notas ([0002](0002-sem-api-de-escrita.md)) e o conteúdo é marcado como dado.

## Ameaças relacionadas

MCP-S1, MCP-T1, MCP-I1, MCP-D1, MCP-E1, MCP-E2.
