# 0013 · Convenções da API REST: OpenAPI 3.2 e padrões HTTP da IETF

- Estado: aceita
- Data: 2026-12-12

## Contexto
A API v1 (`openapi/jardim.v1.yaml`) é só de leitura, sem login, e vai ser usada por gente, pela CLI `arq` e por agentes. Sem convenções escritas, cada rota decide sozinha formato de lista, paginação, cache e erro, e o cliente precisa tratar casos especiais. O Dan pediu as práticas mais recomendadas e a OpenAPI na versão vigente, que é a 3.2.0 (setembro de 2025, conferida em 12/12/2026). O spec falava em 3.1.

## Decisão
Contrato em **OpenAPI 3.2.0**, escrito antes do código e validado no teste contra o esquema oficial da 3.2. As convenções:

- **Recursos e métodos:** substantivos no plural, em português, sob `/api/v1`. Só `GET`, `HEAD` e `OPTIONS`; o resto é `405` com `Allow`. A versão maior vai no caminho. Na v1 só entra mudança que acrescenta; remover um campo ou mudar o sentido dele exige `/api/v2`, com aviso na v1 pelos cabeçalhos `Deprecation` (RFC 9745) e `Sunset` (RFC 8594).
- **Representação:** JSON, camelCase, datas `AAAA-MM-DD`, URLs absolutas. Coleção vem em `{ "dados": [...] }`; recurso único vem sem envelope. Opcional ausente é omitido, não `null`. Cada nota traz `links` (`self`, `markdown`, `traducao`) para o cliente navegar sem montar URL.
- **Paginação:** por cursor opaco, preso aos filtros e ao hash do índice. A próxima página vem como URL pronta em `paginacao.proximo` e no cabeçalho `Link` com `rel="next"` (RFC 8288). Cursor de um índice antigo recebe `400`.
- **Entrada estrita:** parâmetro desconhecido, repetido, vazio ou fora do domínio dá `400`. URL acima de 2 KiB dá `414`.
- **Erros:** `application/problem+json` (RFC 9457). `type: about:blank` quando o erro é só a semântica do status (`404`, `405`, `414`, `429`, `500`). O `400` tem tipo próprio, com o campo `parametros`, e o `type` aponta para uma explicação legível servida pela API. Nenhum erro ecoa valor recebido nem traz `instance`.
- **Cache:** `ETag` forte (derivado do hash do índice e da representação) e `304` com `If-None-Match`; `Cache-Control: public, max-age=300, stale-while-revalidate=86400`. O conteúdo só muda a cada publicação.
- **Limite de uso:** por IP, na borda e no app. `429` com `Retry-After`. A política e o saldo saem em `RateLimit-Policy` e `RateLimit` (draft-ietf-httpapi-ratelimit-headers-12). É rascunho; se o formato mudar, só esses cabeçalhos mudam.
- **CORS:** `Access-Control-Allow-Origin: *`, sem credenciais. Expõe `ETag`, `Link`, `Retry-After`, `RateLimit` e `RateLimit-Policy`.
- **Descoberta:** contrato em `GET /api/v1/openapi.yaml`, como `application/yaml` (RFC 9512), porque `application/openapi+yaml` ainda é rascunho; `$self` aponta para lá. O site publica `/.well-known/api-catalog` (RFC 9727, linkset) e toda resposta traz `Link` com `rel="service-desc"` e `rel="license"`.
- **Segurança declarada:** `security: []` no documento: nenhuma rota pede credencial (ADR 0001).

## Alternativas consideradas
- OpenAPI 3.1: funciona, mas não é a vigente. A 3.2 é compatível e traz `$self`, `summary` em resposta, tags com `kind` e `dataValue` nos exemplos.
- Paginação por página e deslocamento (`?pagina=3`): página muda de conteúdo quando entra nota nova, e o número total de itens revela quanto existe. Cursor não tem nenhum dos dois problemas.
- Envelope em tudo, inclusive no recurso único: mais uma camada sem ganho.
- Problemas com `type` próprio para todo status: duplica a semântica HTTP sem acrescentar nada. A RFC 9457 indica `about:blank` para esse caso.
- Cabeçalhos `X-RateLimit-*`: sem padrão; cada serviço usa um formato.
- Versão no `Accept` ou em cabeçalho próprio: mais difícil de testar com `curl`, cachear e ler em log.

## Consequências
- Boas: cliente genérico (CLI, agente, gerador de código) entende a API pelo contrato e pelos padrões, sem caso especial. O teste valida o contrato no esquema oficial e cada resposta real contra ele.
- Ruins (o preço): ferramentas mais antigas ainda não leem 3.2. Os cabeçalhos de limite seguem um rascunho. Mais duas rotas para manter (`openapi.yaml` e `problemas`) e um arquivo novo no site (`api-catalog`).

## Ameaças relacionadas
API-T1 (entrada estrita, `414`), API-T2 (só leitura, `405`), API-I1 e API-I2 (contrato fechado, erros sem detalhe interno nem valor recebido), API-D1 e API-D2 (limite de uso, tamanho de URL e de `q`), API-S1 (CORS sem credenciais).
