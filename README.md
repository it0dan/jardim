# daniloamaral.me

Site pessoal do Danilo Amaral, em **português (pt-BR)** e **espanhol latino-americano (es-419)**, com a identidade visual **arq** ([`marca/`](marca/README.md)).

Feito com [Astro](https://astro.build) e gerado como site estático (`dist/`), que pode ser hospedado em Cloudflare Pages, Netlify, Vercel ou GitHub Pages.

## Rodar

```sh
nvm use          # Node 26 (ver .nvmrc). O Astro 7 pede Node >= 22.23.4.
pnpm install
pnpm dev         # http://localhost:4321
pnpm build       # astro check + build em dist/ + imagens og (scripts/og.mjs) + índice de busca (Pagefind)
pnpm preview
pnpm test        # Playwright + axe em celular, tablet e desktop (rode o build antes)
pnpm marca       # gera site/styles/tokens.css a partir de marca/tokens.json
```

## Idiomas e rotas

| Página    | pt               | es              |
|-----------|------------------|-----------------|
| Início    | `/pt/`           | `/es/`          |
| Sobre     | `/pt/sobre/`     | `/es/sobre-mi/` |
| Textos    | `/pt/textos/`    | `/es/textos/`   |
| Pilar     | `/pt/textos/raiz/agentes/` | `/es/textos/raiz/agentes/` |
| Atualizações (`git log`) | `/pt/history/` | `/es/history/` |
| Contato   | `/pt/contato/`   | `/es/contacto/` |

- `/` escolhe o idioma pelo navegador (ou pela última escolha no seletor) e redireciona.
- Os slugs são traduzidos, então o mapa de rotas fica em `site/i18n/rotas.ts`.
- Os textos da interface ficam em `site/i18n/ui.ts`. O TypeScript acusa quando falta uma chave em `es`.
- Cada página tem `hreflang` para as duas versões e `x-default` para `/`.

## Princípios

- **Mobile-first**: o CSS base é o celular; acima disso só `@media (width >= 48rem | 64rem)`. Componentes se adaptam por **container queries**.
- **Plataforma nativa**, sem framework de UI: camadas `@layer`, CSS nesting, `:has()`, `@starting-style`, `interpolate-size`, escala fluida com `clamp()`, `dvh` e safe areas.
- **Navegação**: View Transitions entre páginas (o título do cartão "voa" até o artigo), Speculation Rules (pré-renderiza no hover), `<dialog>` + Invoker Commands (`commandfor`) para gaveta e paleta.
- **Casca**: navbar fixa (fica opaca ao rolar); no celular, barra inferior + gaveta; sidebar contextual (pilares nas listas, índice nos textos) fixa no desktop e recolhível abaixo disso.
- **Movimento da marca**: folha balança, broto nasce, galho cresce, raiz se desenha, ícones redesenham o traço no hover; progresso de leitura em galho; chuva de caracteres na home. Ligados ao scroll com `animation-timeline: view()/scroll()`. Tudo desligado com `prefers-reduced-motion`.
- **Paleta ⌘K / Ctrl K / `/`**: `cd`, `cat`, `lang`, `theme`, `tree`, `help`; texto livre busca em texto completo (Pagefind, só após o build).
- **Tema** automático/escuro/claro (Raiz · escuro e Raiz · claro), sem piscar.
- **PWA**: manifest, service worker (`site/public/sw.js`) e página `/offline/`.
- **Fontes** self-hosted pela Fonts API do Astro.
- **Imagens de compartilhamento**: `scripts/og.mjs` desenha uma og:image 1200×630 por página (Raiz · escuro, satori + sharp) a partir dos `data-*` da `<meta property="og:image">` que o `Base.astro` escreve. 404 e offline usam a da home.

> O minificador de CSS está desligado (`vite.build.cssMinify: false`): o lightningcss quebra `animation-timeline`. Reavalie em versões futuras.

## Estrutura

```
conteudo/    as notas e o manifesto de áudio
marca/       a identidade visual: guia, tokens, logos, ícones
nucleo/      as regras do jardim, sem framework
site/        o site (Astro)
servidor/    a API e o MCP (Hono)
cli/         o comando arq
deploy/ · scripts/ · tests/ · docs/
```

As setas apontam para dentro: site, servidor e CLI são adaptadores em volta do núcleo ([arquitetura](docs/arquitetura.md), [ADR 0025](docs/adr/0025-estrutura-em-hexagono.md)). Vai mexer com uma IA? As regras estão no [`AGENTS.md`](AGENTS.md). Onde o projeto está: [`docs/estado.md`](docs/estado.md).

## Escrever uma nota (jardim digital)

O site é um jardim digital: as notas amadurecem, são regadas (revisadas) e se conectam.
Crie `conteudo/textos/pt/<slug>.md`:

```yaml
---
titulo: Título em frase normal
descricao: Uma linha.
estagio: semente        # semente → muda → perene
plantado: 2027-01-14    # quando nasceu; nunca muda
regado: 2027-01-14      # última revisão de verdade (à mão); >= plantado
publicar: false         # privado por padrão: true para entrar no site
chave: decisao          # igual na versão es
pilar: arquitetura      # ver `pilares` em nucleo/vocabulario.ts
comando: cat            # série: cat, man, diff, echo…
etiquetas: [arquitetura]
---
```

**Conexões:** `[[slug]]` ou `[[slug|texto do link]]` liga a outra nota do mesmo idioma (slug = nome do arquivo sem `.md`). Sem texto próprio, o link mostra o título da nota citada. Resolvido no build por `nucleo/conexoes.ts` (plugin do Sätteri): slug inexistente derruba o build; nota não publicada vira texto simples (o texto próprio ou "nota ainda não publicada", nunca o título nem o slug). Por isso o build usa `astro build --force` (o HTML de uma nota depende das outras).

Um texto sem tradução continua funcionando: o seletor de idioma leva para a lista de textos do outro idioma.
