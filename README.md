# daniloamaral.me

Site pessoal do Danilo Amaral, em **português (pt-BR)** e **espanhol latino-americano (es-419)**, com a identidade visual **arq** (`../arq/00-marca`).

Feito com [Astro](https://astro.build) e gerado como site estático (`dist/`), que pode ser hospedado em Cloudflare Pages, Netlify, Vercel ou GitHub Pages.

## Rodar

```sh
nvm use          # Node 26 (ver .nvmrc). O Astro 7 pede Node >= 22.23.4.
pnpm install
pnpm dev         # http://localhost:4321
pnpm build       # astro check + build em dist/ + imagens og (scripts/og.mjs) + índice de busca (Pagefind)
pnpm preview
pnpm test        # Playwright + axe em celular, tablet e desktop (rode o build antes)
pnpm sync:marca  # recopia tokens e SVGs de ../arq/00-marca e gera os ícones PNG do PWA
```

## Idiomas e rotas

| Página    | pt               | es              |
|-----------|------------------|-----------------|
| Início    | `/pt/`           | `/es/`          |
| Sobre     | `/pt/sobre/`     | `/es/sobre-mi/` |
| Textos    | `/pt/textos/`    | `/es/textos/`   |
| Pilar     | `/pt/textos/raiz/agentes/` | `/es/textos/raiz/agentes/` |
| Atualizações (`git log`) | `/pt/history/` | `/es/history/` |
| Palestras | `/pt/palestras/` | `/es/charlas/`  |
| Contato   | `/pt/contato/`   | `/es/contacto/` |

- `/` escolhe o idioma pelo navegador (ou pela última escolha no seletor) e redireciona.
- Os slugs são traduzidos, então o mapa de rotas fica em `src/i18n/rotas.ts`.
- Os textos da interface ficam em `src/i18n/ui.ts`. O TypeScript acusa quando falta uma chave em `es`.
- Cada página tem `hreflang` para as duas versões e `x-default` para `/`.

## Princípios

- **Mobile-first**: o CSS base é o celular; acima disso só `@media (width >= 48rem | 64rem)`. Componentes se adaptam por **container queries**.
- **Plataforma nativa**, sem framework de UI: camadas `@layer`, CSS nesting, `:has()`, `@starting-style`, `interpolate-size`, escala fluida com `clamp()`, `dvh` e safe areas.
- **Navegação**: View Transitions entre páginas (o título do cartão "voa" até o artigo), Speculation Rules (pré-renderiza no hover), `<dialog>` + Invoker Commands (`commandfor`) para gaveta e paleta.
- **Casca**: navbar fixa (fica opaca ao rolar); no celular, barra inferior + gaveta; sidebar contextual (pilares nas listas, índice nos textos) fixa no desktop e recolhível abaixo disso.
- **Movimento da marca**: folha balança, broto nasce, galho cresce, raiz se desenha, ícones redesenham o traço no hover; progresso de leitura em galho; chuva de caracteres na home. Ligados ao scroll com `animation-timeline: view()/scroll()`. Tudo desligado com `prefers-reduced-motion`.
- **Paleta ⌘K / Ctrl K / `/`**: `cd`, `cat`, `lang`, `theme`, `tree`, `help`; texto livre busca em texto completo (Pagefind, só após o build).
- **Tema** automático/escuro/claro (Raiz · escuro e Raiz · claro), sem piscar.
- **PWA**: manifest, service worker (`public/sw.js`) e página `/offline/`.
- **Fontes** self-hosted pela Fonts API do Astro.
- **Imagens de compartilhamento**: `scripts/og.mjs` desenha uma og:image 1200×630 por página (Raiz · escuro, satori + sharp) a partir dos `data-*` da `<meta property="og:image">` que o `Base.astro` escreve. 404 e offline usam a da home.

> O minificador de CSS está desligado (`vite.build.cssMinify: false`): o lightningcss quebra `animation-timeline`. Reavalie em versões futuras.

## Estrutura

```
src/
├── i18n/          # config.ts (idiomas), rotas.ts (slugs), ui.ts (textos, pilares)
├── views/         # uma view por página, recebe `idioma`
├── pages/pt|es/   # páginas finas que chamam as views
├── components/
│   ├── layout/    # Navbar, BarraInferior, Gaveta, Rodape, Logo, SeletorTema
│   ├── icones/    # Icone (traço da marca), Folha, Broto, Galho, Raiz
│   ├── efeitos/   # ChuvaCaracteres
│   └── …          # Prompt, Arvore, CartaoTexto, Toc, PaletaComandos…
├── layouts/       # Base (casca), ComSidebar
├── scripts/       # paleta.ts, comandos.ts (fallbacks), app.ts (PWA)
├── lib/textos.ts  # busca de textos e ligação entre traduções
├── content/
│   ├── textos/pt|es/*.md   # mesma `chave` no frontmatter = tradução
│   └── palestras/*.yaml    # uma palestra por arquivo
└── styles/        # global.css (camadas) → reset, tokens (cópia da marca), fluido, base, layout, movimento, utilidades
```

## Escrever uma nota (jardim digital)

O site é um jardim digital: as notas amadurecem, são regadas (revisadas) e se conectam.
Crie `src/content/textos/pt/<slug>.md`:

```yaml
---
titulo: Título em frase normal
descricao: Uma linha.
estagio: semente        # semente → muda → perene
plantado: 2027-01-14    # quando nasceu; nunca muda
regado: 2027-01-14      # última revisão de verdade (à mão); >= plantado
publicar: false         # privado por padrão: true para entrar no site
chave: decisao          # igual na versão es
pilar: arquitetura      # ver `pilares` em src/i18n/ui.ts
comando: cat            # série: cat, man, diff, echo…
etiquetas: [arquitetura]
---
```

**Conexões:** `[[slug]]` ou `[[slug|texto do link]]` liga a outra nota do mesmo idioma (slug = nome do arquivo sem `.md`). Sem texto próprio, o link mostra o título da nota citada. Resolvido no build por `src/lib/jardim/conexoes.mjs` (plugin do Sätteri): slug inexistente derruba o build; nota não publicada vira texto simples (o texto próprio ou "nota ainda não publicada", nunca o título nem o slug). Por isso o build usa `astro build --force` (o HTML de uma nota depende das outras).

Um texto sem tradução continua funcionando: o seletor de idioma leva para a lista de textos do outro idioma.
