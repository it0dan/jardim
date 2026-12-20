# Arquitetura do jardim servido

> Estado: **em implementação** (passos 0 a 4 de `docs/spdd/servidor-jardim.md` concluídos no repositório; passos 5 a 9 pendentes, ainda sem deploy em produção). Cada seção indica em que passo nasce.

O daniloamaral.me começou como um site estático. Ele vai virar um **jardim servido**: o mesmo conteúdo público, lido por quatro portas diferentes, e nenhuma delas escreve nada.

| Porta | Quem usa | Exemplo |
|---|---|---|
| Site (HTML) | pessoas | `daniloamaral.me/pt/textos/man-mcp/` |
| API REST | integrações e devs | `GET /api/v1/textos?pilar=agentes` |
| MCP | agentes de IA | ferramenta `buscar_textos` |
| CLI | quem vive no terminal | `arq cat man-mcp` |

A ideia que segura todo o resto cabe numa frase: **o servidor só conhece o que é público**. O filtro que decide o que é publicado roda no build, na minha máquina ou no CI, e o que sai dele é um arquivo. O servidor recebe esse arquivo e nada mais. Se o dado privado nunca chega ao servidor, nenhum bug do servidor consegue vazá-lo.

## Glossário curto

- **Build:** a etapa que transforma as notas em Markdown em site pronto (`pnpm build`). Roda antes do deploy, nunca no servidor.
- **Índice público (`jardim.v1.json`):** arquivo JSON gerado no build com todas as notas publicadas, pilares e o `whoami`. É a única fonte de dados da API, do MCP e da CLI ([ADR 0005](adr/0005-indice-publico-como-unica-fonte.md)).
- **Borda:** a Cloudflare, que fica entre a internet e a minha VM. Absorve tráfego, aplica rate limit e cache.
- **Origem:** a VM onde rodam o Caddy (servidor web) e o processo da API/MCP.
- **Túnel:** conexão que a VM abre *para fora*, até a Cloudflare (`cloudflared`). O tráfego volta por ela; a VM não precisa de porta de entrada aberta ([ADR 0003](adr/0003-tunel-sem-porta-de-entrada.md)).
- **Fronteira de confiança:** linha no diagrama onde o nível de confiança muda (por exemplo, da internet para a borda). Toda ameaça do [modelo de ameaças](seguranca/modelo-de-ameacas.md) mora numa fronteira.

## Nível 1 · Contexto

Quem fala com o sistema e o que o sistema usa de fora.

```mermaid
flowchart LR
  leitor([Leitor no navegador])
  dev([Dev ou integração])
  agente([Agente de IA])
  terminal([Pessoa no terminal])
  dan([Dan, o autor])

  subgraph sistema [jardim servido · daniloamaral.me]
    jardim[Site, API, MCP e CLI<br/>somente leitura]
  end

  github[(GitHub<br/>repositório e CI)]
  cf[Cloudflare<br/>borda, túnel, Access]
  s3[(Armazenamento de objetos<br/>áudio)]

  leitor -->|HTTPS| jardim
  dev -->|HTTPS · API| jardim
  agente -->|HTTPS · MCP| jardim
  terminal -->|arq · HTTPS| jardim
  dan -->|git push assinado| github
  github -->|imagem assinada| jardim
  jardim --- cf
  dan -->|áudio gerado no PC| s3
  leitor -->|HTTPS · áudio| s3
```

Repare no que **não** existe: nenhuma seta de leitor, dev ou agente chega ao GitHub ou às notas. A única seta de escrita sai do Dan, e entra pelo `git push` ([ADR 0028](adr/0028-painel-que-pede.md), que substituiu a 0002: o painel futuro também só pede).

## Nível 2 · Contêineres

O que roda onde.

```mermaid
flowchart TB
  internet((Internet))

  subgraph borda [Cloudflare · borda]
    waf[CDN, TLS, WAF, rate limit]
    access[Cloudflare Access<br/>só rotas de operação]
  end

  subgraph vm [VM · sem porta de entrada]
    tunel[cloudflared<br/>túnel de saída]
    subgraph compose [compose · containers endurecidos]
      caddy[Caddy<br/>estático + cabeçalhos + proxy]
      servidor[servidor/<br/>Hono: API v1 + MCP]
    end
    dist[(dist/<br/>HTML, .md, feeds,<br/>jardim.v1.json)]
    timer[timer de atualização<br/>baixa, verifica assinatura, troca]
  end

  registro[(Registro de imagens)]
  audio[(audio.daniloamaral.me<br/>objetos S3)]

  internet --> waf
  waf --> access
  waf -. túnel .-> tunel
  access -. túnel .-> tunel
  tunel --> caddy
  caddy -->|/ estático| dist
  caddy -->|/api, /mcp| servidor
  servidor -->|lê no início| dist
  timer -->|pull + cosign verify| registro
  internet --> audio
```

- **Caddy** entrega o `dist/` (site, `.md`, feeds, `llms.txt`, `jardim.v1.json`, `/.well-known/*`) e põe os cabeçalhos de segurança (HSTS, CSP, `frame-ancestors`…). Faz proxy só de `/api/*`, `/mcp` (e `/mcp/server-card`) e `/healthz` para o servidor. Passo 7.
- **servidor/** é um processo Node com Hono ([ADR 0008](adr/0008-servidor-separado-em-hono.md)). Lê o `jardim.v1.json` uma vez ao subir e responde da memória. Não tem banco, não escreve em disco, não chama nenhuma URL externa. Passos 3 e 4.
- **CLI `arq`** não aparece no diagrama porque roda na máquina de quem usa: é um cliente da API pública por HTTPS. Passo 5.
- **Áudio** fica fora da VM, num bucket compatível com S3 atrás da Cloudflare, em subdomínio próprio ([ADR 0006](adr/0006-audio-gerado-localmente.md)). Passo 6.

## Fluxo de leitura

O caminho de uma requisição comum, por exemplo `GET /api/v1/textos?pilar=agentes`:

```mermaid
sequenceDiagram
  autonumber
  participant C as Cliente
  participant B as Cloudflare (borda)
  participant T as cloudflared (VM)
  participant K as Caddy
  participant S as servidor/ (Hono)

  C->>B: GET /api/v1/textos?pilar=agentes
  B->>B: TLS, WAF, rate limit, cache (ETag)
  B->>T: pelo túnel já aberto pela VM
  T->>K: localhost
  K->>S: proxy /api/*
  S->>S: método permitido? parâmetros no esquema?<br/>rate limit por IP
  S-->>K: 200 JSON (ou problem+json)
  K-->>C: + cabeçalhos de segurança
```

O que vale notar:

- **Leitura é anônima, mas não é cega** ([ADR 0001](adr/0001-leitura-anonima.md)). Toda requisição passa por método permitido, esquema, limites de tamanho e rate limit, na borda e no app.
- **Erro sai genérico.** Qualquer falha inesperada vira um `application/problem+json` sem stack trace. O detalhe fica só no log, que não guarda IP inteiro nem corpo de requisição.
- **Rotas de operação** (métricas, saúde detalhada) passam também pelo Cloudflare Access, e o app confere o JWT do Access de novo ([ADR 0004](adr/0004-access-e-jwt-no-app.md)). `GET /healthz` público só diz "ok".

## Fluxo de publicação

Publicar é `git push`. Não existe outro caminho.

```mermaid
flowchart LR
  nota[Nota .md<br/>publicar: true] --> commit[commit assinado<br/>no main]
  commit --> ci[CI · GitHub Actions]
  ci --> portoes{portões<br/>build, testes,<br/>vazamento, auditoria,<br/>segredos, análise estática}
  portoes -- falhou --> pare([nada é publicado])
  portoes -- passou --> imagem[imagem com dist/<br/>+ SBOM + proveniência]
  imagem --> assina[assinatura cosign keyless<br/>identidade = workflow do repo]
  assina --> registro[(registro)]
  registro --> vm[timer na VM:<br/>pull, cosign verify, troca]
  vm -- assinatura não confere --> mantem([mantém a versão atual])
```

- **Sem segredo de longa duração.** O CI se identifica por OIDC e assina com Sigstore/cosign sem chave guardada ([ADR 0007](adr/0007-deploy-pull-com-assinatura.md)).
- **Modelo pull.** A VM busca a imagem nova; o CI nunca entra na VM. Se a assinatura não bater com a identidade do workflow deste repositório, a VM não troca a versão.
- **O áudio corre por fora:** é gerado no meu PC e enviado ao bucket. O que entra no git é só o manifesto (hash → URL, duração, voz), que o build lê para preencher `audio` no índice.

## Fronteiras de confiança

| # | Fronteira | O que atravessa | Por que importa |
|---|---|---|---|
| F1 | Internet → borda | toda requisição | entrada não confiável: tamanho, taxa, formato |
| F2 | Borda → VM (túnel) | tráfego já filtrado | a VM não confia na rede: sem porta aberta, Access nas rotas de operação |
| F3 | Caddy → servidor/ | `/api`, `/mcp` | o app revalida tudo, mesmo vindo do Caddy |
| F4 | Dado do índice → modelo de IA | texto das notas via MCP | o conteúdo vai para dentro do contexto de um agente: é dado, nunca instrução |
| F5 | Repositório → build | notas, inclusive privadas | aqui mora o filtro `visivel`; daqui para frente só existe o público |
| F6 | CI → registro → VM | imagem | cadeia de suprimentos: assinatura e proveniência |
| F7 | PC do Dan → bucket | áudio | credencial de escrita do bucket fica só no PC, por variável de ambiente |

A fronteira **F5** é a mais importante do desenho. Antes dela existe nota privada; depois dela, não. Por isso o teste de vazamento (`tests/entrega/vazamento.spec.ts`) gera o site com notas de teste privadas e procura cada uma em todas as saídas.

## Classificação dos dados

| Classe | O que é | Onde pode existir |
|---|---|---|
| Público | nota com `publicar: true`, bio | build, servidor, CDN, clientes |
| Privado | nota com `publicar: false` | só no repositório e no `pnpm dev` |
| Segredo | chaves, tokens, credenciais | só no cofre do provedor (GitHub, Cloudflare) ou numa variável de ambiente local. Nunca no repositório, na imagem ou em log |

O servidor de produção não guarda nenhum segredo para servir leitura. O único valor sensível que ele precisa é o identificador (AUD) do app no Access, que não é segredo, e a URL pública do JWKS.

## Onde fica cada coisa no repositório

```
conteudo/    notas (textos/pt, textos/es) e manifesto de áudio
marca/       identidade visual: guia, tokens, SVGs (ADR 0026)
nucleo/      domínio e casos de uso, sem framework
  vocabulario.ts   idiomas, partes, pilares, estágios, palavras do log
  notas.ts         o que é publicado, ordem, rega, histórico
  conexoes.ts      [[slug]] · autoria.ts: > [!ia] · audio.ts: hash e manifesto
  indice.ts        contrato do índice público
  consultas.ts     listar, ler, buscar: o que API e MCP respondem
site/        adaptador Astro; lib/indice-publico.ts monta o índice no build
servidor/    adaptador Hono: API e MCP; openapi/ é o contrato
cli/         adaptador de terminal, package.json próprio, sem dependências
scripts/     tokens da marca, imagens de compartilhamento, áudio (Kokoro)
deploy/      Containerfile, compose, Caddyfile, cloudflared, vm
tests/       nucleo, site, servidor, cli, entrega
docs/        esta pasta
```

```mermaid
flowchart LR
  conteudo[(conteudo/)] --> site
  marca[(marca/)] --> site
  site[site/<br/>Astro] --> nucleo
  servidor[servidor/<br/>API e MCP] --> nucleo
  nucleo((nucleo/<br/>regras do jardim))
  site -->|jardim.v1.json| servidor
  cli[cli/<br/>arq] -->|HTTPS| servidor
```

Código só aponta para dentro: adaptador importa o núcleo, nunca outro adaptador ([ADR 0025](adr/0025-estrutura-em-hexagono.md)). Entre `site/` e `servidor/` passa um arquivo, não um import.

Sem workspace pnpm: um `package.json` na raiz basta ([ADR 0008](adr/0008-servidor-separado-em-hono.md)).

## Decisões

Cada escolha acima tem uma ADR (registro de decisão de arquitetura) em [`docs/adr/`](adr/README.md), com contexto, alternativas e consequências. As ameaças e os controles estão em [`docs/seguranca/modelo-de-ameacas.md`](seguranca/modelo-de-ameacas.md).
