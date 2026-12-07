---
titulo: O que é MCP, explicado do zero
descricao: Texto de exemplo da série man. Mostra o índice, o progresso de leitura e a navegação entre textos.
estagio: semente
plantado: 2026-12-05
regado: 2026-12-05
publicar: true
chave: man-mcp
pilar: agentes
comando: man
etiquetas: [agentes, mcp]
---

Este é um texto de exemplo para testar o layout de leitura: índice na lateral, galho de progresso no topo e navegação entre textos do mesmo pilar.

## O problema

Cada ferramenta que um agente usa costuma ter uma integração própria. Isso não escala: cada novo par agente-ferramenta vira um projeto.

## A ideia

Um protocolo comum entre quem oferece ferramentas e quem as usa. Como uma tomada: o formato é combinado uma vez, e qualquer aparelho encaixa.

### Servidores

Expõem ferramentas, recursos e prompts.

### Clientes

Descobrem o que o servidor oferece e chamam quando precisam.

## Onde mora o risco

> Toda ferramenta que um agente pode chamar é uma decisão sobre o que ele pode fazer.

Permissão, identidade e auditoria continuam sendo trabalho de arquitetura. O protocolo não decide isso por você.

## Para ir além

- leia a especificação;
- desenhe quem chama quem antes de escrever código;
- comece com uma ferramenta só leitura.
