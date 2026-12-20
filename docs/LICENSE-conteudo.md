# Licenças do arq · jardim digital

Este repositório mistura três coisas diferentes, e cada uma tem a sua regra ([ADR 0011](adr/0011-licenca.md)).

| O quê | Onde | Licença |
|---|---|---|
| **Código** | tudo o que não está nas linhas de baixo: `nucleo/`, `site/`, `servidor/`, `cli/`, `scripts/`, `tests/`, `deploy/`, `.github/` | [MIT](../LICENSE) |
| **Conteúdo** | textos (`conteudo/textos/`), o áudio dos textos e a documentação em `docs/` | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br) |
| **Marca** | nome e logo **arq**: `marca/`, o logo desenhado em `site/components/layout/Logo.astro` | todos os direitos reservados |
| **Terceiros** | fontes (Bricolage Grotesque, Inter, JetBrains Mono), dependências npm e Python, o modelo de voz Kokoro-82M | a licença de cada um (as fontes são SIL OFL 1.1; o Kokoro-82M é Apache-2.0) |

## Conteúdo em CC BY 4.0, na prática

Você pode copiar, traduzir, adaptar e redistribuir os textos e o áudio, inclusive com fim comercial, desde que:

- dê o crédito: **Danilo Amaral**, com o link para a página original (por exemplo `https://daniloamaral.me/pt/textos/<slug>/`);
- indique a licença (CC BY 4.0) e se fez alterações;
- não sugira que eu apoio o seu uso.

O áudio dos textos é **voz sintética** (Kokoro), gerada a partir do que está escrito. Ao reusar, mantenha essa indicação: não apresente como gravação minha.

## Marca

A CC BY 4.0 do conteúdo **não** cobre o nome e o logo **arq**. Citar o jardim pelo nome, para dar crédito, pode. Usar o logo ou o nome como se fosse seu, ou de um jeito que sugira ligação comigo, não pode.

## Robôs e IA

A licença trata de reuso com crédito. A política para robôs (busca e leitura a pedido liberadas, treino de IA recusado) está no `robots.txt` e na [ADR 0010](adr/0010-robots-e-bots-de-ia.md).
