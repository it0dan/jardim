# 0011 · Licença: MIT no código, CC BY 4.0 no conteúdo, marca reservada

- Estado: aceita
- Data: 2026-12-12

## Contexto

Com API, MCP, feeds e `llms.txt`, o conteúdo do jardim vai ser copiado, citado e reaproveitado com mais facilidade. Sem licença declarada, valem todos os direitos reservados: tecnicamente, ninguém poderia nem citar um trecho maior. O repositório também vai ter código que outras pessoas podem querer copiar (o servidor, a CLI, os testes de vazamento).

Código, texto e marca são coisas diferentes, e cada um pede uma regra.

## Decisão

| O quê | Onde | Licença |
|---|---|---|
| Código | tudo o que não está nas linhas de baixo: `src/` (menos o conteúdo), `servidor/`, `cli/`, `scripts/`, `tests/`, `deploy/` | **MIT** |
| Conteúdo | notas (`src/content/textos/`), palestras, áudio das notas e a documentação em `docs/` | **CC BY 4.0**: qualquer pessoa pode copiar, traduzir e adaptar, inclusive para fins comerciais, desde que credite Danilo Amaral e indique o link |
| Marca | nome e logo **arq**, `../arq/00-marca`, `public/marca/`, o logo desenhado em `src/components/layout/Logo.astro` | **todos os direitos reservados**. A licença do conteúdo não cobre a marca |
| Terceiros | fontes (Bricolage Grotesque, Inter, JetBrains Mono) e dependências | a licença de cada um |

Na prática (passos 2 e 9):

- `LICENSE` com a MIT e `LICENSE-conteudo.md` explicando a divisão acima.
- O rodapé do site, o `llms.txt`, os feeds e o JSON-LD `Article` (campo `license`) indicam a CC BY 4.0.
- O índice público e a API levam a licença do conteúdo nos metadados.

## Alternativas consideradas

- **CC BY-SA 4.0:** obriga quem adaptar a liberar a adaptação na mesma licença. É uma escolha legítima pela reciprocidade, mas empresas e blogs evitam reusar para não "contaminar" o próprio conteúdo. O objetivo agora é ser lido e citado, e a atribuição já garante o crédito.
- **CC BY-NC:** "não comercial" é ambíguo e travaria até uma palestra paga ou um curso que usasse o texto.
- **Todos os direitos reservados:** conflita com a ideia de jardim aberto.
- **Apache-2.0 no código:** a cláusula de patentes não faz diferença aqui; a MIT é mais curta e mais conhecida.

## Consequências

- Boas: regra clara para quem quer reusar. A atribuição obrigatória combina com a política de robots ([0010](0010-robots-e-bots-de-ia.md)): leitura com crédito, sim; uso sem crédito, não.
- Ruins: alguém pode vender uma adaptação dos textos, desde que me credite. Aceito. Nenhuma licença Creative Commons impede o treino de IA de forma confiável (as empresas alegam uso justo); quem expressa essa posição é o `robots.txt`, não a licença.
- Trocar a licença depois só vale para o que for publicado dali em diante: o que já saiu em CC BY 4.0 continua em CC BY 4.0.

## Ameaças relacionadas

Nenhuma: é uma decisão de licenciamento. A reserva da marca evita que o logo seja usado com a desculpa de que a licença do conteúdo permitiria.
