# 0012 · Markdown público tratado de forma conservadora, sem parser

- Estado: aceita
- Data: 2026-12-12

## Contexto

O índice público, o `.md` de cada nota e o `llms-full.txt` levam o corpo das notas em Markdown. O corpo cru tem duas coisas que não podem sair:

1. `[[slug]]` de nota não publicada. Só o slug já entrega que a nota existe e do que ela trata.
2. Comentários HTML (`<!-- rascunho -->`), que são anotação de quem escreve.

No HTML, o plugin do Sätteri (`src/lib/jardim/conexoes.mjs`) trata `[[slug]]` com a árvore do Markdown em mãos, então sabe o que é código e o que é texto. Ao escrever o passo 1, um teste mostrou que **comentários HTML de nota pública já saíam no HTML do site**: o Sätteri os repassa sem mudança. Nenhuma nota real tinha comentário, então nada vazou de fato.

Para o Markdown público, há duas formas de aplicar a mesma regra: usar o parser do Sätteri (exatamente como no HTML), ou tratar o texto inteiro. O `satteri` não é dependência direta do projeto, só do `@astrojs/markdown-satteri`; usá-lo exigiria uma dependência nova.

## Decisão

- **HTML:** o plugin ganhou um visitor de nós `html` que remove comentários. Se o nó só tinha comentário, ele some.
- **Markdown público:** `resolverConexoesMd` age no texto inteiro, **inclusive dentro de código**, sem parser:
  - remove todo comentário HTML, inclusive um aberto sem `-->` (vai até o fim, como o navegador lê);
  - resolve `[[slug]]` de nota existente com a mesma regra do site (`destinoDaConexao`): link absoluto para nota visível e aviso para não publicada;
  - deixa como está `[[slug]]` de nota que não existe. Fora de código isso nunca chega aqui, porque o build do HTML já falhou. Dentro de código, é a sintaxe sendo mostrada (``` `[[slug]]` ```);
  - troca pelo aviso o slug de nota não publicada **de outro idioma**, que só pode aparecer dentro de código.

A regra de cada conexão mora numa função só (`destinoDaConexao`), usada pelos dois lados.

## Alternativas consideradas

- **Parser do Sätteri no Markdown:** precisão total, mas é uma dependência a mais, e a versão do parser teria que andar junto com a do Astro.
- **Regex que tenta pular código:** a detecção de código em Markdown tem muitos casos (blocos cercados, indentados, crases de tamanhos diferentes). Errar ali faria um `[[slug]]` privado ser tratado como código e **sair**. O erro cairia no lado perigoso.

## Consequências

- Boas: o erro possível só **tira** informação, nunca deixa sair. Sem dependência nova.
- Ruins: duas pequenas diferenças em relação ao HTML, ambas raras.
  - Um bloco de código que mostra um comentário HTML perde o comentário no `.md`.
  - Um `[[slug]]` real escrito dentro de código vira link ou aviso no `.md`, enquanto no HTML fica literal.
- Se um dia a diferença incomodar, o caminho é usar o parser (perguntando antes da dependência) e escrever uma ADR que substitua esta.

## Ameaças relacionadas

ALL-I1, ALL-I2, ALL-I4.
