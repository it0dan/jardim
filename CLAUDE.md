@AGENTS.md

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
- Jardim digital: notas em `src/content/textos/<idioma>/<slug>.md` com `estagio` (semente | muda | perene), `plantado` (nunca muda), `regado` (>= plantado, à mão) e `publicar` (padrão `false`). O que entra no site passa por `src/lib/jardim/notas.mjs` (`visivel`): nunca filtre notas por conta própria, use `textosEm`/`citadoPor`/`regadosPorUltimo` de `src/lib/textos.ts`. Nota não publicada não pode vazar em nenhuma saída: `tests/vazamento.spec.ts` gera o site com as notas de teste de `tests/fixtures/notas/` (pt e es, com privadas) em `dist-vazamento/` (via `JARDIM_NOTAS`/`JARDIM_SAIDA`) e varre tudo, inclusive o índice do Pagefind. Ordem e `[[slug]]` têm testes de unidade em `tests/jardim-unidade.spec.ts`. Ao mudar o jardim, mantenha ao menos uma nota de teste privada por idioma.
- `[[slug]]` / `[[slug|texto]]` são resolvidos no build pelo plugin do Sätteri `src/lib/jardim/conexoes.mjs` (slug inexistente derruba o build). Backlinks são calculados, nunca escritos à mão. O build usa `astro build --force` porque o HTML de uma nota depende das outras.
- Índice público: `/jardim.v1.json`, gerado por `src/pages/jardim.v1.json.ts` (montagem em `src/lib/indice-publico.ts`, contrato zod em `src/lib/jardim/esquema-indice.ts`, objetos estritos: campo fora do contrato derruba o build). É a única fonte de API, MCP e CLI. Toda saída em Markdown público passa por `resolverConexoesMd` (`conexoes.mjs`), que resolve `[[slug]]` e remove comentários HTML (ADR 0012). As saídas de texto (`/llms.txt`, `/<idioma>/llms-full.txt`, `/<idioma>/textos/<slug>.md`, `/<idioma>/feed.xml`, `robots.txt`, `security.txt`) e o JSON-LD saem do índice (`indicePublico`) por funções puras em `src/lib/saidas.ts` e `src/lib/jsonld.ts`; nunca do conteúdo cru.
- API: contrato primeiro em `openapi/jardim.v1.yaml` (OpenAPI 3.2, convenções na ADR 0013); servidor Hono em `servidor/` (TypeScript rodado direto pelo Node, sem Astro: importe com caminho relativo e extensão `.ts`). Lógica no `nucleo.ts` (projeção campo a campo, nunca espalhe o objeto do índice); `api.ts` só faz HTTP. Rota nova entra primeiro no contrato; o teste falha se as rotas registradas e o contrato divergirem. Dependência nova só com versão exata e publicada há 7 dias ou mais.
- Não escreva notas no lugar do Dan. O spec do jardim está em `spdd/prompt/jardim-digital.md`.
