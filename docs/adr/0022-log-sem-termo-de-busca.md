# 0022 · O log de acesso não guarda o que foi buscado

- Estado: aceita
- Data: 2026-12-13

## Contexto

O log de acesso do Caddy ([0018](0018-empacotamento-e-runtime.md)) já mascarava o IP (/24 no IPv4, /48 no IPv6) e apagava cookie, `Authorization` e o JWT do Access. Mas ele grava a URL inteira, e a busca da API recebe o termo na própria URL (`/api/v1/busca?q=…`). O que alguém procura diz muito sobre a pessoa, e o termo não ajuda em nada na segurança: abuso aparece pelo limite por IP e pelos `400` de entrada inválida.

## Decisão

O filtro do log troca o valor de `q` por `REDACTED` (`request>uri query { replace q REDACTED }` no `deploy/Caddyfile`). A página de privacidade diz que o termo buscado nunca é guardado. Decisão do Dan em 13/12/2026.

## Alternativas consideradas

- **Manter o termo:** ajudaria a entender o que as pessoas procuram, mas guardaria um dado pessoal sem necessidade.
- **Guardar o hash do termo:** um termo curto se adivinha a partir do hash. Não protege de verdade.
- **Apagar a query inteira:** perderia `idioma`, `pilar` e o cursor, que não são pessoais e ajudam a investigar erro.

## Consequências

- Boas: a política de privacidade fica simples e verdadeira. Um vazamento do log não expõe o que ninguém buscou.
- Ruins: não há estatística de busca. Se um dia for preciso, ela entra agregada e anônima, por uma ADR nova.

## Ameaças relacionadas

API-R1, SUP-I1.
