# 0001 · Leitura pública anônima, mas verificada

- Estado: aceita
- Data: 2026-12-12

## Contexto

API, MCP e CLI entregam exatamente o que o site HTML já mostra para qualquer pessoa. Pedir login ou chave de API para ler isso não protegeria nenhum dado: protegeria só a forma de acesso, e criaria custos reais (gestão de chaves, vazamento de chaves, suporte, uma superfície de autenticação para atacar).

"Zero Trust" costuma ser lido como "autentique tudo". O princípio de verdade é outro: **nunca confie implicitamente; verifique cada requisição de acordo com o risco.** Para conteúdo público, a verificação que importa é de forma e volume, não de identidade.

## Decisão

Toda leitura pública (site, `/api/v1/*`, `/mcp`) é anônima **por decisão explícita**. Cada requisição ainda é verificada:

- método permitido (`GET`, `HEAD`, `OPTIONS`; no MCP, o `POST` do transporte), o resto recebe 405;
- parâmetros validados contra o esquema (valores enumerados, tamanho máximo de `q`, parâmetros desconhecidos rejeitados);
- limites de tamanho de requisição e de resposta;
- rate limit na borda (Cloudflare) e no app (token bucket por IP, em memória);
- CORS aberto só para `GET` sem credenciais.

O que é operação (métricas, saúde detalhada) **não** é anônimo: ver [0004](0004-access-e-jwt-no-app.md).

## Alternativas consideradas

- **Chave de API gratuita para todos:** não protege nada que o HTML já não entregue, e vira segredo que as pessoas colam em repositórios públicos.
- **OAuth para leitura:** complexidade enorme para zero ganho de confidencialidade.

## Consequências

- Boas: nenhuma credencial de leitor para vazar; menos código de autenticação; a CLI e os agentes funcionam sem configuração.
- Ruins: não sei *quem* leu, só quanto. Abuso é contido por taxa e cache, não por bloqueio de conta. Aceitável: o pior caso é custo de banda, absorvido pela borda.

## Ameaças relacionadas

API-D1, API-D2, API-T1, MCP-D1, SITE-D1 (ver [modelo de ameaças](../seguranca/modelo-de-ameacas.md)).
