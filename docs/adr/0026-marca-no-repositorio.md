# 0026 · A marca mora no repositório

- Estado: aceita
- Data: 2026-12-19

## Contexto

A identidade visual tinha três cópias: um repositório local do Dan (`../arq/00-marca`), o design system no Claude e um guia em texto num projeto do Claude. O `AGENTS.md` mandava ler a primeira, que fica fora deste repositório e parou em 7/12/2026. Quem trabalhava pelo terminal, com Claude Code ou outra IA, via uma marca velha ou nenhuma. A imagem de compartilhamento ainda usava o logo da primeira versão.

## Decisão

A fonte da verdade é a pasta `marca/`: guia, comandos, formatos, `tokens.json` e SVGs. O design system no Claude vira espelho, para criar peças e ver os componentes.

- O `site/styles/tokens.css` é gerado de `marca/tokens.json` (`pnpm marca`), e um teste recusa diferença.
- Guia e tokens são cópias byte a byte do design system, então o SHA-256 mostra se algum lado ficou para trás.
- A mudança começa aqui e depois vai ao espelho (passos em `marca/README.md`).

## Alternativas consideradas

- **Repositório só da marca:** mais um lugar para clonar e sincronizar. Vale quando houver um segundo projeto com código.
- **Só um link para o design system:** é privado, e outras IAs não abrem.
- **Design system como fonte e cópia aqui:** quem está no terminal não consegue mudar a fonte, e a cópia volta a envelhecer.

## Consequências

- Boas: qualquer IA com acesso ao repositório, ou ao endereço público do guia, trabalha com a marca atual. A marca ganha histórico e revisão.
- Ruins (o preço): o guia fica público. Ele não tem nada sensível, e a marca segue reservada ([0011](0011-licenca.md)). Levar a mudança ao espelho continua manual.

## Ameaças relacionadas

Nenhuma.
