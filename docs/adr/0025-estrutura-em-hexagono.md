# 0025 · Estrutura em hexágono: núcleo no meio, adaptadores em volta

- Estado: aceita
- Data: 2026-12-19

## Contexto

A raiz tinha 16 arquivos soltos e 12 pastas, e as pastas contavam a história das ferramentas, não a do jardim. As notas ficavam em `src/content/textos/`, três níveis abaixo do código. As regras do jardim (o que é publicado, o que é uma rega, como uma nota cita outra) moravam dentro da pasta do site, e o servidor importava os **textos de tela** do site só para saber quais são os pilares. Funcionava, mas quem chegava, pessoa ou IA, precisava ler muito para saber onde mexer.

## Decisão

Arquitetura hexagonal (*ports and adapters*), só com as peças que o projeto já tem:

- **`nucleo/`** é o domínio e os casos de uso: vocabulário, notas, conexões, autoria, áudio, índice (o contrato público) e consultas. Só importa ele mesmo, `zod` e `node:crypto`.
- **`site/`, `servidor/` e `cli/`** são adaptadores. Os dois primeiros importam o núcleo e nunca um ao outro. A CLI é um pacote à parte e só conhece a API.
- **`conteudo/` e `marca/`** ficam na raiz, porque são o motivo de o resto existir.
- **Raiz enxuta:** só o que a ferramenta exige lá. O resto foi para perto de quem usa (`.github/`, `deploy/`, `tests/`, `docs/`).

As portas são tipos e funções comuns do TypeScript. Por exemplo, `resolverConexoesMd` recebe um `MapaDeNotas` e não sabe que ele veio do disco. A leitura do disco fica em `site/lib/notas-em-disco.ts`.

`tests/entrega/estrutura.spec.ts` confere os imports e a lista de arquivos da raiz, para a organização não depender de memória.

### De onde veio cada coisa

| Antes | Agora |
|---|---|
| `src/` · `public/` | `site/` · `site/public/` |
| `src/content/textos/` · `audio/` | `conteudo/textos/` · `conteudo/audio/` |
| `src/lib/jardim/*` | `nucleo/` (regras) e `site/lib/` (leitura do disco e plugins de Markdown) |
| pilares, estágios e gestos em `src/i18n/ui.ts` | `nucleo/vocabulario.ts` |
| `servidor/nucleo.ts` | `nucleo/consultas.ts` |
| `openapi/` | `servidor/openapi/` |
| `../arq/00-marca`, `public/marca/` | `marca/` ([0026](0026-marca-no-repositorio.md)) |
| `spdd/` · `HANDOFF.md` · `LICENSE-conteudo.md` | `docs/spdd/` · `docs/estado.md` e `docs/historico-2026-12.md` · `docs/LICENSE-conteudo.md` |
| `SECURITY.md` · `osv-scanner.toml` | `.github/` |
| `.dockerignore` · `playwright.config.ts` | `deploy/Containerfile.dockerignore` · `tests/` |
| comandos e convenções no `README.md` | `docs/desenvolvimento.md` |
| `tests/*.spec.ts` | `tests/{nucleo,site,servidor,cli,entrega}/` |

ADRs anteriores e o histórico citam os caminhos antigos e não foram reescritos.

## Alternativas consideradas

- **Workspace do pnpm, com um pacote por pasta:** fronteira mais forte, mas traz vários `package.json` e configuração para um projeto de uma pessoa. A [0008](0008-servidor-separado-em-hono.md) já tinha recusado.
- **Camadas completas (entidades, casos de uso, interfaces, infraestrutura), com injeção de dependência:** cerimônia sem ganho. O domínio cabe em sete arquivos.
- **Só limpar a raiz:** deixaria o nó entre servidor e site no lugar.

## Consequências

- Boas: dá para achar as coisas pelo nome da pasta. A imagem do servidor leva só `nucleo/` e `servidor/`, sem nenhum arquivo do site. Regra nova tem um lugar óbvio.
- Ruins (o preço): o Astro espera `src/` e `public/`, então o `astro.config.mjs` aponta para `site/`. Ramos e rascunhos locais de antes da mudança precisam ser movidos à mão.

## Ameaças relacionadas

BUILD-I1 (a imagem do servidor fica menor) e ALL-I5 (o `.gitignore` cobre o endereço novo e o antigo dos rascunhos).
