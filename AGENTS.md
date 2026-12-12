# arq · jardim digital de Danilo Amaral

Site em Astro (daniloamaral.me), com rotas `/pt/` e `/es/`. Temas por `data-tema` no `<html>`: os tokens têm seis temas, mas o site usa só Raiz · escuro (padrão) e Raiz · claro, automático pelo sistema e com botão. Os outros quatro ficam para peças e séries fora do site.

## Comandos

Use o gerenciador do lockfile e os scripts do `package.json`. Rode o build antes de dar uma tarefa por concluída.

## Identidade visual

Antes de criar ou alterar interface, imagem ou texto visível, leia `../arq/00-marca/guia-arq.md`.

A fonte da marca é `../arq/00-marca`: `pnpm sync:marca` copia de lá os tokens para `src/styles/tokens.css` e os assets para `public/marca/`. Não edite essas cópias. A marca (kit v2, 7/12/2026) é versionada no git de `../arq`.

- Cores, tipos e espaços vêm dos tokens (`src/styles/tokens.css`), pelos papéis (`bg`, `ink`, `accent`, `leaf`, `root`), para funcionar em qualquer tema.
- Logos são os arquivos de `../arq/00-marca/assets/Logos/`. Cabeçalho e rodapé usam o compacto (desenhado inline em `src/components/layout/Logo.astro`).
- Terminal na frente; folha, semente e raiz só quando informam estágio, link ou progresso.
- Respeite `prefers-reduced-motion` e contraste de 4,5:1 no texto.

## Conteúdo

- Texto novo de interface existe em PT-BR e ES.
- Voz direta e informal, sem emoji.

## Decisões (ADR)

Sempre que tomar uma decisão que valha registro, escreva uma ADR em `docs/adr/` (formato MADR curto, modelo e índice em `docs/adr/README.md`). Vale registro a decisão de arquitetura, segurança, dependência, licença, política pública ou outra difícil de reverter. Uma decisão por ADR. Ao mudar de ideia, não apague: escreva uma ADR nova e marque a antiga como "substituída por NNNN". Atualize o índice no mesmo commit.

## Limites

- Pergunte antes de: instalar dependência, mudar rotas ou URLs, alterar tokens ou logo.
- Faça commit e push só quando eu pedir. Um plano aprovado que diga "um commit por passo" conta como pedido de commit, não de push.
- Mantenha segredos fora do repositório.

## Pronto quando

Build passa; telas conferidas em tema claro e escuro, celular e desktop, PT e ES; resumo do que mudou entregue.
