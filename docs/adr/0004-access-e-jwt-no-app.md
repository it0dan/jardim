# 0004 · Rotas de operação: Cloudflare Access e validação do JWT no app

- Estado: aceita
- Data: 2026-12-12

## Contexto

Além da leitura pública, o servidor tem um plano de operação: métricas e saúde detalhada (versão, hash do índice, uso de memória). Isso não é segredo de Estado, mas ajuda quem quer atacar a mapear o sistema, e não tem motivo para ser público.

Proteger só na borda tem um ponto fraco: se uma regra do Access for apagada por engano, ou se alguém alcançar a origem por outro caminho, o app responderia a qualquer um.

## Decisão

Defesa em profundidade, em duas camadas independentes:

1. **Borda:** um aplicativo do Cloudflare Access cobre as rotas de operação (`/ops/*`). Só a minha identidade passa.
2. **App:** o servidor exige o cabeçalho `Cf-Access-Jwt-Assertion` e valida o JWT:
   - assinatura contra o JWKS público do Access (`https://<time>.cloudflareaccess.com/cdn-cgi/access/certs`), com cache e rotação de chave;
   - `iss` igual à URL do time;
   - `aud` igual à tag AUD do aplicativo;
   - `exp` (e `nbf`, se houver) dentro do prazo, com tolerância pequena de relógio;
   - algoritmo fixo (RS256); `alg: none` e qualquer outro são recusados.

Qualquer falha devolve 401 genérico e registra o evento de segurança no log. A configuração (URL do time e AUD) entra por variável de ambiente; nenhuma é segredo.

`GET /healthz` continua público e responde só `ok`, para o healthcheck do container e do túnel.

## Alternativas consideradas

- **Só o Access na borda:** uma camada só; uma regra errada expõe tudo.
- **Token estático em cabeçalho:** vira segredo de longa duração para guardar e rodar.
- **Não ter rotas de operação:** possível, mas aí a investigação de incidente fica às cegas.

## Consequências

- Boas: se a borda falhar, o app nega. Sem segredo novo para guardar.
- Ruins: dependência de biblioteca de JWT (ou de `crypto.subtle` com código próprio, decidido na [0019](0019-jwt-do-access-com-hono.md): utilitários do Hono, sem dependência nova) e de um JWKS remoto. Se o JWKS estiver fora do ar, as rotas de operação ficam fechadas: falhar fechado é o comportamento desejado.

## Ameaças relacionadas

OPS-S1, OPS-I1, OPS-E1.
