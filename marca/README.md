# marca/ · a identidade visual arq

Aqui mora a identidade visual do arq, para qualquer pessoa ou IA que vá criar algo: tela, slide, post, documento ou código. É a **fonte da verdade**.

| Arquivo | O que é | Leia quando |
|---|---|---|
| [`guia.md`](guia.md) | conceito, princípios, voz, logo, cores, tipografia, autoria, movimento | sempre, antes de criar |
| [`comandos.md`](comandos.md) | pastas do jardim, palavras do log, comandos como séries, microcópia | for escrever ou dar nome |
| [`formatos.md`](formatos.md) | tamanhos por peça, formatos e nomes de arquivo | for gerar uma peça |
| [`tokens.json`](tokens.json) | cores nos seis temas, fontes, espaços, raios e traços | for escrever código |
| `logos/`, `elementos/`, `icones/` | os SVGs oficiais | precisar do desenho: use o arquivo, nunca redesenhe |

## Componentes

O guia cita componentes do design system. No site, cada um mora em:

| Componente | No site |
|---|---|
| `Prompt` | `site/components/Prompt.astro` |
| `Arvore` | `site/components/Arvore.astro` |
| `Botao` | `site/components/BotaoLink.astro` |
| `Etiqueta` | `site/components/Etiqueta.astro` |
| `Legenda` | `site/components/jardim/Legenda.astro` |
| `Trecho` | classes `.trecho-dan` e `.trecho-ia` em `site/styles/base.css` |
| `Carregando` e `Brotando` | só no design system do Claude, por enquanto |

## Como mudar a marca

1. O Dan aprova a mudança.
2. Mude **aqui** primeiro: guia, tokens ou SVG.
3. Mudou `tokens.json`? Rode `pnpm marca`, que gera o `site/styles/tokens.css`. Os testes falham se os dois não baterem.
4. Atualize o espelho: peça ao Claude, no projeto Influencia 2027, para levar a mudança ao design system arq e anote na tabela abaixo.

`guia.md`, `comandos.md`, `formatos.md` e `tokens.json` são cópias byte a byte dos arquivos do design system (lá o guia se chama `README.md`). Comparar o SHA-256 basta para saber se estão iguais.

| Data | O que mudou | Design system |
|---|---|---|
| 2026-12-19 | A marca veio para o repositório: guia, tokens e SVGs. Autoria (legenda e cores), jardim no lugar de árvore, filosofia no broto. | em dia |
| 2026-12-19 | `formatos.md`: a pasta do computador guarda só as peças; a marca mora neste repositório. | em dia |
| 2026-12-20 | "Texto" no lugar de "nota", no guia e nos comandos ([ADR 0029](../docs/adr/0029-texto-e-nao-nota.md)). | levar depois do merge |

## Para uma IA de fora do repositório

O repositório é público, então basta colar este endereço: <https://raw.githubusercontent.com/it0dan/jardim/main/marca/guia.md>

O nome e o logo **arq** têm todos os direitos reservados ([licença](../docs/LICENSE-conteudo.md)).
