# daniloamaral.me

Site Astro 7 estático, bilíngue: pt (pt-BR) e es (es-419, espanhol neutro latino-americano: "ustedes", nunca "vosotros").

- Marca: siga `../arq/00-marca/CLAUDE.md` e `guia-arq.md`. Cores só pelos papéis (`var(--bg)`, `var(--ink)`…), nunca hex. Temas do site: Raiz · escuro e Raiz · claro (automático pelo sistema, com botão). Sem emoji, sem gradiente. Um cursor por página.
- Não edite `src/styles/tokens.css` nem `public/marca/`: são cópias. Mude na marca e rode `pnpm sync:marca`.
- Página nova = chave em `src/i18n/rotas.ts` + nomes em `nomesRotas` (`ui.ts`) + view em `src/views/` + uma página fina em `src/pages/pt/` e outra em `src/pages/es/`.
- Todo texto de interface entra em `src/i18n/ui.ts` nos dois idiomas. Comandos ficam em inglês (`cat`, `whoami`).
- Use o Node do `.nvmrc` (`source ~/.nvm/nvm.sh && nvm use`). Verifique com `pnpm build` (roda `astro check`).
- Mobile-first: estilo base = celular; só `min-width` (`width >= 48rem` tablet, `>= 64rem` desktop). Prefira container queries em componentes. Alvos de toque ≥ 44px. Tamanhos e espaços pela escala fluida (`--passo-*`, `--espaco-*` em `styles/fluido.css`).
- Animação nova: só dentro de `@media (prefers-reduced-motion: no-preference)`; ligadas ao scroll também em `@supports (animation-timeline: …)`. Não reative o minificador de CSS sem conferir que `animation-timeline` sobrevive no `dist/`.
- Ícone novo: adicione em `components/icones/desenhos.ts` (grid 48, traço 3,5, uma tinta).
- Depois de mudar UI: `pnpm build && pnpm test` (Playwright + axe nos três tamanhos e nos dois temas).
