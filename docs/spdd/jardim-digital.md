# SPDD · arq como jardim digital

Prompt estruturado no formato REASONS Canvas.

**Como executar:** antes de escrever código, salve este arquivo em `spdd/prompt/jardim-digital.md`, leia o repositório e me apresente um plano com os arquivos que vai criar ou alterar e qualquer conflito com o que já existe. Espere minha aprovação.

---

## R · Requirements (o que e por quê)

O site arq (Astro, em `/pt/` e `/es/`) hoje se comporta como um blog. Quero que se comporte como um **jardim digital**: a parte pública do meu PKM (gestão de conhecimento pessoal), com notas que amadurecem, são revisadas e se conectam entre si. A natureza da identidade visual passa a ter função, e o terminal continua sendo a interface.

**Definição de pronto**
- [ ] Toda nota publicada mostra estágio, data em que foi plantada e data em que foi regada (revisada).
- [ ] Notas podem se linkar com `[[slug]]`, e cada nota lista quem a cita.
- [ ] A home destaca as notas regadas por último, não as publicadas por último.
- [ ] Nada que não esteja marcado para publicação aparece no site gerado.
- [ ] A primeira tela da home diz qual é a minha profissão.
- [ ] Tudo funciona em pt e es, nos temas claro e escuro, no desktop e a 390px.

## E · Entities (domínio)

**Nota** (os textos atuais em Markdown passam a ser notas)

| Campo | Tipo | Regra |
|---|---|---|
| `estagio` | `semente` \| `muda` \| `perene` | obrigatório |
| `plantado` | data | obrigatório, nunca muda |
| `regado` | data | obrigatório, igual ou posterior a `plantado`, atualizado à mão |
| `publicar` | booleano | padrão `false` |

Mantenha os campos que já existem (título, série, pilar, tags, idioma). Se algum deles cumprir o papel de um campo acima, reaproveite em vez de duplicar.

**Conexão:** link de uma nota para outra, escrito como `[[slug]]` ou `[[slug|texto do link]]`.

**Backlink:** o inverso da conexão, calculado no build. Nunca escrito à mão.

**Estágios**

| pt | es | Legenda (pt) |
|---|---|---|
| semente | semilla | ideia bruta, pode mudar muito |
| muda | plántula | já tem forma, ainda em revisão |
| perene | perenne | madura, revisada quando preciso |

"broto" não é estágio: já é uma pasta da árvore.

## A · Approach (estratégia)

- Evoluir a coleção de conteúdo existente. Sem banco de dados, CMS ou serviço externo.
- Resolver `[[...]]` e backlinks em tempo de build, sem JavaScript no cliente.
- Representar o estágio com texto e um elemento gráfico da marca (semente, broto, folha), nunca só com cor e sem emoji.
- Privado por padrão: publicar é uma decisão explícita.

## S · Structure (onde mexer)

Mapeie no repositório e confirme no plano:

1. Schema da coleção de textos: novos campos e validação.
2. Pipeline de Markdown: plugin para `[[slug]]`.
3. Utilitário único para filtrar notas publicadas, ordenar por `regado` e montar o índice de backlinks.
4. Componentes: selo de estágio, linha de metadados, bloco "Citado por".
5. Páginas: home, lista de textos, página da nota, sobre.
6. Busca (`grep`), sitemap, feeds e imagens OG: usar o mesmo filtro do item 3.

## O · Operations (passos, nesta ordem)

Faça um passo por vez, rode o build ao fim de cada um e faça um commit por passo.

1. **Schema.** Adicionar os campos. Nos textos de exemplo, usar `estagio: semente`, a data atual do texto em `plantado` e `regado`, e `publicar: true`.
2. **Filtro de publicação.** Aplicar em todas as listagens, rotas, busca, sitemap, feeds e imagens OG.
3. **Metadados.** Nos cartões e na nota, substituir o `-rw-r--r--` por `muda · plantado 05/12 · regado 07/12`. Mostrar o ano quando não for o atual. Os cartões não têm folha decorativa no canto: folha significa "perene".
4. **Legenda.** Em Textos, uma legenda curta dos três estágios, com os textos da tabela acima.
5. **Conexões.** Implementar `[[slug]]`. Slug inexistente falha o build com mensagem clara. Em `[[slug]]` sem texto próprio, o texto do link é o título da nota citada. Link para nota não publicada vira texto simples, sem revelar título nem slug: com texto próprio, mantém o texto; sem texto próprio, mostra "nota ainda não publicada" (es: "nota todavía no publicada").
6. **Backlinks.** No fim da nota: título "Citado por", com o prompt `grep -l "<slug>" *.md` acima. Sem backlinks, esconder o bloco.
7. **Home e Textos.** Trocar "Textos recentes" por "Regados por último" (es: "Regados por último"), ordenado por `regado`, com o prompt `ls -lt textos/ | head -3`. As listagens de Textos (geral, galho e pilar) também ordenam por `regado`.
8. **Profissão na primeira tela.** Como saída do `whoami`, acima ou logo abaixo do título: `arquiteto de soluções · APIs · integrações · agentes de IA` (es: `arquitecto de soluciones · APIs · integraciones · agentes de IA`).
9. **Sobre.** Um parágrafo curto: este site é um jardim digital, as notas mudam com o tempo e o estágio indica quanto confiar em cada uma. Me mostre o texto antes de publicar. Como o parágrafo anterior já começa com "Este site é a minha árvore", este começa com "Ele também é um jardim digital" (es: "También es un jardín digital").

## N · Norms (padrões)

- Seguir a identidade arq: tokens por papel (`bg`, `surface`, `ink`, `accent`, `leaf`, `root`), sem hexadecimais soltos.
- Bricolage Grotesque nos títulos, Inter no texto, JetBrains Mono em comandos, caminhos e datas.
- Texto mínimo de 13px.
- O comando é tempero: todo título precisa fazer sentido para quem nunca abriu um terminal.
- HTML semântico, datas em `<time datetime>`, animações desligadas com `prefers-reduced-motion`.
- Seguir as convenções de código que o repositório já usa.

## S · Safeguards (o que não pode acontecer)

- Nota com `publicar: false` não pode vazar em nenhuma saída do build, inclusive índice de busca e título em backlink.
- Não quebrar URLs existentes.
- Não alterar os links das redes sociais nem o e-mail: eu preencho.
- Não trocar os comandos do menu por nomes comuns.
- Não mudar o tema padrão, o logo nem a paleta.
- Não corrigir outros problemas de layout fora deste escopo.
- Não escrever notas ou conteúdo no meu lugar, além dos textos definidos aqui.
- Fora do escopo: grafo visual, comentários, sincronização com ferramentas de notas.

## Decisões de implementação

Registradas depois da primeira execução, com aprovação:

- **Campos reaproveitados:** `data` → `plantado`, `atualizado` → `regado`, `rascunho` → `publicar`. Campo antigo no frontmatter falha o build com mensagem de migração.
- **`pnpm dev`:** mostra também as notas não publicadas, com o selo "não publicado", para revisão. O build gerado aplica o filtro estrito.
- **Markdown:** `[[slug]]` é um plugin do Sätteri (processador padrão do Astro 7), em `src/lib/jardim/conexoes.mjs`. O `[[slug]]` vale dentro do mesmo idioma.
- **Cache:** o build usa `astro build --force`, porque o HTML de uma nota depende da publicação e do título das outras.
- **Anterior/próximo:** dentro de um pilar, segue a ordem de `plantado` (sequência da série). Listagens e home usam `regado`.
- **Feeds:** o site não tem feed; quando tiver, usa o mesmo filtro.
- **Teste de vazamento automático:** gera o site com as notas de teste de `tests/fixtures/notas/` (pt e es, com pelo menos uma `publicar: false` em cada idioma) numa pasta de saída separada e procura, em todos os arquivos (inclusive o índice da busca descomprimido e os nomes de arquivo), título, descrição, etiquetas, URL e slug de cada nota privada. Falha se não houver nota privada para testar em algum idioma ou se as notas de teste não entrarem no build.

---

## Verificação

1. Build sem erros.
2. Criar duas notas temporárias, uma citando a outra, e conferir o "Citado por".
3. Marcar uma como `publicar: false` e procurar o título dela na pasta de saída: não deve aparecer.
4. Testar um `[[slug]]` inexistente e confirmar que o build falha.
4b. Quebrar o filtro de publicação de propósito, confirmar que o teste de vazamento falha e restaurar.
5. Apagar as notas temporárias.

Se a implementação precisar divergir deste prompt, atualize primeiro este arquivo, me avise e só depois altere o código.
