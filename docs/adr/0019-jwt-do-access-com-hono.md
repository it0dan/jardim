# 0019 · Validação do JWT do Access com os utilitários do Hono, sem dependência nova

- Estado: aceita
- Data: 2026-12-13

## Contexto

A [0004](0004-access-e-jwt-no-app.md) decidiu validar no app o JWT do Cloudflare Access nas rotas `/ops/*` e deixou para o passo 7 a escolha entre uma biblioteca de JWT e `crypto.subtle` com código próprio.

O Access manda o token cru no cabeçalho `Cf-Access-Jwt-Assertion`, não como `Authorization: Bearer`. O middleware `hono/jwk` só aceita o formato `Bearer` e, ao falhar, responde com o motivo no `WWW-Authenticate`.

## Decisão

- Usar `Jwt.verifyWithJwks` de `hono/utils/jwt` (o Hono já é dependência), em `servidor/ops.ts`, com a leitura do cabeçalho e a resposta de erro no nosso código. Aprovado pelo Dan em 13/12/2026.
- Só `RS256`; `kid` obrigatório; `iss` igual a `https://<time>.cloudflareaccess.com`; `aud` igual à tag do aplicativo; `exp` obrigatório e no prazo; `nbf` respeitado.
- JWKS de endereço fixo, montado só a partir do nome do time validado por expressão regular; sem redirecionamento, com timeout de 5 s e teto de 64 KiB; só chaves RSA de assinatura. Cache de 10 minutos; `kid` desconhecido força no máximo uma busca a cada 30 s.
- Qualquer falha: `401` com corpo idêntico e genérico, sem `WWW-Authenticate`, e um evento `ops-negado` no log só com a categoria (sem token, IP nem caminho pedido). JWKS fora do ar fecha as rotas.
- Sem `JARDIM_ACCESS_EQUIPE` e `JARDIM_ACCESS_AUD` válidos, `/ops/*` responde `404`.

## Alternativas consideradas

- **Middleware `hono/jwk`:** exige `Bearer` e revela o motivo da falha.
- **`jose`:** boa biblioteca, mas é uma dependência nova para o que o Hono já faz.
- **`crypto.subtle` com código próprio:** mais código de segurança escrito à mão.

## Consequências

- Boas: nenhuma dependência nova; os testes (`tests/ops.spec.ts`) cobrem `alg: none`, troca para HS256, outra chave com o mesmo `kid`, `aud`, `iss`, `exp` e `nbf`, rotação de chave e JWKS fora do ar.
- Ruins (o preço): a lógica de cache do JWKS é nossa; uma mudança no formato do JWT do Access exige revisar `servidor/ops.ts`.

## Ameaças relacionadas

OPS-S1, OPS-I1, OPS-E1.
