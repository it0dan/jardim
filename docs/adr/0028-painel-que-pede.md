# 0028 · O painel pede, o git publica

- Estado: aceita (o painel ainda não existe)
- Data: 2026-12-20
- Substitui: [0002](0002-sem-api-de-escrita.md)

## Contexto

A 0002 decidiu que nenhuma interface escreve: publicar é `git push`, e um painel não pagaria o risco. Na prática, escrever, atualizar e aposentar um texto pede frontmatter, data, gesto e log certos, e fazer isso à mão é justamente a formalidade de que o jardim quer fugir. O painel passa a valer a pena, desde que não traga de volta o risco que a 0002 evitou.

## Decisão

Vai existir um painel privado que **escreve à vontade no lado privado e, no lado público, só pede**.

```mermaid
flowchart LR
  dan([Dan]) -->|passkey| access[Cloudflare Access]
  access --> painel[Painel<br/>confere o login de novo]
  painel -->|rascunho, muvuca, sugestão| privado[(Repositório privado)]
  painel -->|abre o pedido| pr[Pull request<br/>aqui já é público]
  pr --> ok{Portões verdes<br/>e ok do Dan}
  ok --> site[Site, API, MCP e CLI<br/>só leitura]
  site -->|total por texto, sem IP| contador[(Contador)]
  contador --> painel
```

- **O que continua da 0002:** site, API, MCP e CLI não escrevem nada. Toda publicação passa pelo git, com autor, data e diff.
- **O painel não publica.** Ele abre um pull request, e o ok final é dado no GitHub, por outra porta. Como quem abre é um GitHub App, ele não pode aprovar o próprio pedido.
- **Credencial:** GitHub App próprio, com token de curta duração e só nos dois repositórios. Nunca token pessoal.
- **Alcance:** o painel só grava em `conteudo/textos/`.
- **Rascunho** mora num repositório privado. Pull request já é público, então a conferência de exposição vem antes dele.
- **IA só sugere**, e no lado privado. Ela não tem botão de publicar.
- **Botão é gesto:** plantar, regar, podar, fix, merge e arquivar. Cada um pede o motivo e preenche o `historico` ([0027](0027-trava-do-log.md)).

## Alternativas consideradas

- **CMS pronto ligado ao git:** não conhece os gestos do jardim e, num repositório público, o rascunho já nasceria exposto.
- **CMS com banco de dados:** tira o texto do git e exige o site em modo servidor. Perderíamos o build estático e o teste de vazamento.
- **Painel que publica direto:** quem invadisse escreveria em nome do Dan. Era o medo da 0002, e continua valendo.

## Consequências

- Boas: publicar fica leve e o log sai certo. Um painel invadido expõe rascunho e abre pedido, mas não publica.
- Ruins: mais um sistema para manter, e uma chave nova para guardar e trocar. A garantia depende da proteção da `main` com uma aprovação: sem ela, a permissão de escrever no repositório também permitiria o merge.

## Ameaças relacionadas

API-T2, MCP-T1, SUP-R1. O painel ganha as ameaças dele no modelo antes da primeira linha de código.
