# 0029 · Para quem lê, é "texto", não "nota"

- Estado: aceita
- Data: 2026-12-20

## Contexto

O jardim chamava tudo de "nota". A palavra serve para uma semente, mas diminui o que cresce: um texto que começa como pensamento solto pode virar artigo, ensaio ou manual. O site já tinha a pasta `textos/` e o botão "Ler os textos", então as duas palavras conviviam para a mesma coisa.

A API, o MCP e a CLI ainda não foram ao ar. Trocar agora não quebra ninguém; depois, quebraria.

## Decisão

**"Texto" é a palavra de tudo que sai do jardim.** O estágio diz o quanto ele amadureceu, e o formato ganha nome próprio quando faz sentido: ensaio, manual, artigo.

| Antes | Agora |
|---|---|
| `GET /api/v1/notas` e `/api/v1/notas/{idioma}/{slug}` | `GET /api/v1/textos` e `/api/v1/textos/{idioma}/{slug}` |
| ferramentas MCP `buscar_notas`, `ler_nota`, `conexoes_da_nota` | `buscar_textos`, `ler_texto`, `conexoes_do_texto` |
| `notas` no `jardim.v1.json`, nos pilares e no manifesto de áudio | `textos` |
| `audio.daniloamaral.me/notas/…` | `audio.daniloamaral.me/textos/…` |

- A versão continua `v1`, porque nenhum cliente chegou a usar a anterior.
- **Os endereços dos textos no site não mudam.**
- **Dentro do código, `nota` continua** (`NotaPublica`, `nucleo/notas.ts`): é o nome da entidade, ninguém de fora vê, e lá "texto" já significa o corpo escrito.
- As ADRs e specs antigas ficam como foram escritas.

## Alternativas consideradas

- **"Conteúdo":** cobre áudio e desenho, mas é palavra de bastidor. Fica para o painel e para a conversa entre quem cuida.
- **"Artigo" ou "post":** promete acabamento que uma semente não tem.
- **Trocar também por dentro:** centenas de linhas mudadas sem ganho para quem lê.

## Consequências

- Boas: uma palavra só para quem lê, e ela cresce junto com o texto.
- Ruins: quem mexe no código convive com dois nomes para a mesma coisa. O `AGENTS.md` avisa.

## Ameaças relacionadas

Nenhuma.
