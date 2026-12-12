# 0008 · Servidor separado do site, em Hono, sem workspace

- Estado: aceita
- Data: 2026-12-12

## Contexto

API e MCP precisam de um processo HTTP. Havia três caminhos:

1. o roteamento avançado do Astro 7 (`src/fetch.ts`) com adaptador Node, no mesmo projeto do site;
2. Node puro (`node:http`);
3. um framework HTTP leve, num processo separado.

E duas formas de organizar o repositório: pastas na raiz com um `package.json` só, ou um workspace pnpm com um pacote por parte.

## Decisão

**Processo separado, com [Hono](https://hono.dev), e pastas na raiz sem workspace.**

- O site continua **100% estático**, servido pelo Caddy (ou por qualquer CDN). Nada muda no build dele.
- `servidor/` é TypeScript rodando direto no Node 26, que já remove os tipos sozinho: sem bundler, sem etapa de build.
- Hono usa os padrões da web (`Request`/`Response`), combina com o transporte HTTP do SDK oficial do MCP, é pequeno, tem licença MIT e está ativo.
- Um `package.json` só, na raiz. O `astro` passa para `devDependencies` (o site é estático e não precisa dele em produção), de modo que `pnpm install --prod` instala só o que o servidor usa.
- A exceção é `cli/`, com `package.json` próprio e **sem dependências**, porque vai ser publicada no npm separadamente. Não é um workspace: é só uma pasta com manifesto.

## Alternativas consideradas

- **Astro `src/fetch.ts`:** o site passaria a precisar de adaptador e runtime, e o processo do servidor teria acesso a `astro:content`, quebrando a garantia da [0005](0005-indice-publico-como-unica-fonte.md) por construção.
- **Node puro:** roteamento, CORS, ETag, HEAD e 405 escritos à mão. Mais código, mais lugar para bug de segurança.
- **Express/Fastify:** maiores e com mais dependências transitivas, sem ganho para seis rotas de leitura.
- **Workspace pnpm:** só compensaria com dependências em conflito entre site e servidor, que não existem. Mudaria a estrutura inteira por nada.

## Consequências

- Boas: o site e a API falham e sobem de forma independente. A imagem do servidor fica pequena. Menor mudança estrutural possível.
- Ruins: duas peças rodando na VM em vez de uma (Caddy e servidor), coordenadas pelo compose. Dependências novas (`hono`, `@hono/node-server`), que serão confirmadas antes de instalar, no passo 3.

## Ameaças relacionadas

SUP-T2, API-D1, BUILD-I1.
