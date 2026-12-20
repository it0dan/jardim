# 0002 · Não existe API de escrita: publicar é `git push`

- Estado: substituída por [0028](0028-painel-que-pede.md). API, MCP e CLI continuam só de leitura
- Data: 2026-12-12

## Contexto

Só eu publico no jardim. A forma mais comum de garantir isso é um painel admin ou um endpoint `POST` protegido por login. Cada um traz uma pilha de coisas para proteger: senha, sessão, CSRF, recuperação de conta, permissões, logs de auditoria. E basta uma falha em qualquer uma delas para alguém escrever no meu nome.

Eu já tenho um sistema de escrita com identidade forte, histórico imutável e revisão: o git.

## Decisão

**Nenhuma interface escreve.** Não há endpoint `POST`/`PUT`/`PATCH`/`DELETE` na API, nenhuma ferramenta MCP que altere dado, nenhum comando de CLI que publique, nenhum painel admin, nenhum CMS.

Publicar = commit assinado no `main` → CI com portões → build → imagem assinada → deploy pull ([0007](0007-deploy-pull-com-assinatura.md)).

O servidor roda com sistema de arquivos só leitura, então mesmo um bug no código não teria onde gravar.

## Alternativas consideradas

- **Painel admin com login e 2FA:** protege bem, mas é uma superfície inteira para manter. O ganho (editar pelo celular) não paga o risco.
- **CMS headless externo:** terceiriza a escrita, mas cria outra identidade, outro fornecedor e outro lugar onde nota privada existiria.

## Consequências

- Boas: a rota de escrita mais segura é a que não existe. Toda mudança tem autor, data, diff e assinatura no git. Rollback é `git revert`.
- Ruins: publicar exige o fluxo do git (não dá para corrigir um erro de digitação pelo navegador). Eu aceito: é o meu fluxo de trabalho.

## Ameaças relacionadas

API-T2, API-E1, MCP-T1, MCP-E1, VM-T1.
