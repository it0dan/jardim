# Estado do projeto

Atualizado em 20/12/2026. Curto de propósito: o que está no ar, o que foi decidido e o que falta. O diário detalhado das sessões até aqui está em [`historico-2026-12.md`](historico-2026-12.md), com os caminhos de antes da [ADR 0025](adr/0025-estrutura-em-hexagono.md).

## Onde está

- **Estufa** (`estufa.daniloamaral.me`, atrás do Cloudflare Access): no ar. Todo push na `main` testa e publica (`previa.yml`).
- **daniloamaral.me**: ainda mostra a página "em breve", de outro repositório. Abre em **18/01/2027**, pelo Cloudflare Pages ([ADR 0030](adr/0030-abrir-pelo-pages.md)). O `producao.yml` está pronto e nunca roda sozinho; passo a passo no [`runbook.md`](runbook.md), seção 1b.
- **API, MCP e CLI**: prontos e testados, fora do ar. Dependem da VM. Enquanto isso, `site/lib/no-ar.ts` impede o site de apontar para eles.
- **Notas**: "Idealizando meu jardim digital" (pt, semente, 19/12/2026). Nenhuma em espanhol.

## Decisões que valem

- É **jardim**, não árvore. Três partes: raiz (arquitetura, agentes, engenharia), tronco (carreira, liderança, tendências) e broto (leituras, filosofia, reflexões).
- Pastas do site: `dan/` (`whoami`), `textos/` (`ls textos/`), `history/` (`git log`) e `contato/` (`ping dan`). Não há seção de palestras.
- Palavras do log: plantou, regou, podou, merge, fix e mv. O `mv` entra quando existir a pasta `arquivo/`, para notas aposentadas.
- Para quem lê, é "texto", não "nota" ([ADR 0029](adr/0029-texto-e-nao-nota.md)).
- Texto que muda precisa de linha no `historico`: a trava do log barra o resto ([ADR 0027](adr/0027-trava-do-log.md)). O log aparece no fim de cada texto.
- Todo texto, novo ou mudado, entra por pull request. A `main` está protegida desde 20/12/2026: só por pull request e com os portões verdes; "commits assinados", "histórico linear" e aprovação obrigatória ficaram para depois. `arquivo/` será um campo do texto, sem mover o arquivo, porque mover muda o endereço.
- Vai existir um painel privado que pede, e o git publica ([ADR 0028](adr/0028-painel-que-pede.md)).
- Autoria com legenda e cores em toda nota: Dan em marrom e traço cheio, IA em verde e tracejado.
- `regado` só aparece quando é diferente de `plantado`. As três partes do jardim só voltam à home quando cada uma tiver uma nota.
- Título da home, linha do `whoami` e bio são textos do Dan: não mude sem pedir. O `whoami` está fixo em `tests/site/jardim.spec.ts`.

## O que falta

**Do Dan**
- [ ] Criar o Instagram `@jardimdodan` antes de abrir o site: o link já aponta para ele.
- [ ] Revisar os textos em espanhol (bio e interface), que são tradução de IA.
- [ ] Revisar privacidade e acessibilidade (`site/i18n/ui.ts`) e atualizar a data nas duas views. São rascunho, não parecer jurídico. A privacidade foi reescrita em 20/12/2026 para o Pages.
- [ ] Preparar o GitHub e a Cloudflare para a abertura (runbook, seção 1b).

**Do código**
- [ ] Levar o `historico` ao índice público, à API, ao MCP, à CLI (`git log`) e ao feed, antes de pôr o servidor no ar.
- [ ] Com o servidor no ar: `servidor: true` em `site/lib/no-ar.ts`, e a privacidade da VM passa pelo Dan.
- [ ] Com o servidor no ar e a CLI no npm: acrescentar `api/v1`, `mcp` e `arq` ao `man jardim` e trocar o código do `llms.txt` por links. O texto passa pelo Dan antes.

**Com data**
- Token da Cloudflare da prévia: 90 dias a partir de 13/12/2026. Datas e passos em [`runbook.md`](runbook.md).
