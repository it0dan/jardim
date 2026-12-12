# 0014 · Dependências de produção com versão exata e 7 dias de quarentena

- Estado: aceita
- Data: 2026-12-12

## Contexto
O servidor (passo 3) trouxe as primeiras dependências de produção: `hono`, `@hono/node-server` e `zod`. Pacote comprometido no npm costuma ser descoberto e retirado em horas ou poucos dias. No dia da instalação, a Hono tinha publicado a major 5.0 havia quatro dias e duas versões no próprio dia. Faixas como `^4.13.0` deixam o lockfile, ao ser refeito, puxar uma versão de horas atrás.

## Decisão
Dependência nova ou atualizada entra com **versão exata** (`--save-exact`) e só numa versão **publicada há 7 dias ou mais**. Major nova espera amadurecer, a não ser que traga uma correção de segurança necessária. Antes de instalar: conferir licença, data de publicação, manutenção e `pnpm audit --prod`. Continua valendo perguntar ao Dan antes (AGENTS.md).

## Alternativas consideradas
- Faixas `^` com lockfile: o lockfile protege a instalação de hoje, não a próxima atualização feita sem olhar.
- `minimumReleaseAge` do pnpm no `pnpm-workspace.yaml`: automatiza a regra, mas vale para tudo (inclusive o Astro) e cria um arquivo de workspace num projeto que decidiu não ter workspace (ADR 0008). Fica para o passo 8 (CI), junto com a verificação de proveniência.

## Consequências
- Boas: atualização vira decisão explícita, com diff legível no `package.json`; menos exposição a pacote sequestrado.
- Ruins (o preço): correções chegam com uma semana de atraso; atualizar dá mais trabalho.

## Ameaças relacionadas
SUP-T2 (dependência maliciosa ou recém-sequestrada entra no build; T10:A03).
