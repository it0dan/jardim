# ADRs · registros de decisão de arquitetura

Uma ADR (*Architecture Decision Record*) registra **uma** decisão: o contexto, o que foi escolhido, o que ficou de fora e o preço da escolha. Não é documentação do código; é a memória do porquê. Quando uma decisão muda, a ADR antiga não é apagada: ganha o estado "substituída por NNNN" e uma nova é escrita.

Formato: [MADR](https://adr.github.io/madr/) curto, em português.

| # | Decisão | Estado |
|---|---|---|
| [0001](0001-leitura-anonima.md) | Leitura pública anônima, mas verificada | aceita |
| [0002](0002-sem-api-de-escrita.md) | Não existe API de escrita: publicar é `git push` | substituída por 0028 |
| [0003](0003-tunel-sem-porta-de-entrada.md) | Origem atrás de túnel de saída, sem porta de entrada | aceita |
| [0004](0004-access-e-jwt-no-app.md) | Rotas de operação: Cloudflare Access e validação do JWT no app | aceita |
| [0005](0005-indice-publico-como-unica-fonte.md) | Índice público gerado no build é a única fonte do servidor | aceita |
| [0006](0006-audio-gerado-localmente.md) | Áudio gerado localmente com Kokoro, servido como arquivo | aceita |
| [0007](0007-deploy-pull-com-assinatura.md) | Deploy pull com imagem assinada (cosign keyless) | aceita |
| [0008](0008-servidor-separado-em-hono.md) | Servidor separado do site, em Hono, sem workspace | aceita |
| [0009](0009-mcp-sem-autorizacao.md) | MCP público sem autorização; OAuth 2.1 só desenhado | aceita |
| [0010](0010-robots-e-bots-de-ia.md) | Robots: busca e leitura a pedido liberadas, treino de IA recusado | aceita |
| [0011](0011-licenca.md) | Licença: MIT no código, CC BY 4.0 no conteúdo, marca reservada | aceita |
| [0012](0012-markdown-publico-conservador.md) | Markdown público tratado de forma conservadora, sem parser | aceita |
| [0013](0013-convencoes-da-api.md) | Convenções da API REST: OpenAPI 3.2 e padrões HTTP da IETF | aceita |
| [0014](0014-dependencias-versao-exata-e-quarentena.md) | Dependências de produção com versão exata e 7 dias de quarentena | aceita |
| [0015](0015-sdk-mcp-v2-e-descoberta.md) | Servidor MCP estrito na revisão 2026-07-28 com o SDK v2 modular | aceita |
| [0016](0016-descoberta-mcp-server-card.md) | Descoberta fora de banda do MCP com Server Card (SEP-2127) | aceita |
| [0017](0017-csp-do-site.md) | CSP do site: hashes no `<meta>` pelo Astro, complemento em cabeçalho no Caddy | aceita |
| [0018](0018-empacotamento-e-runtime.md) | Empacotamento: duas imagens mínimas, sem root, sem porta no host | aceita |
| [0019](0019-jwt-do-access-com-hono.md) | Validação do JWT do Access com os utilitários do Hono, sem dependência nova | aceita |
| [0020](0020-ci-cd-com-portoes.md) | CI/CD: portões no GitHub Actions, imagens no GHCR assinadas pelo próprio workflow | aceita |
| [0021](0021-audio-kokoro-e-magalu.md) | Áudio: Kokoro em ONNX no PC, manifesto por hash do texto, Object Storage da Magalu | aceita |
| [0022](0022-log-sem-termo-de-busca.md) | O log de acesso não guarda o que foi buscado | aceita |
| [0023](0023-hsts-sem-preload.md) | HSTS sem preload, por enquanto | aceita |
| [0024](0024-previa-no-cloudflare-pages.md) | Prévia privada no Cloudflare Pages, e repositório público | aceita |
| [0025](0025-estrutura-em-hexagono.md) | Estrutura em hexágono: núcleo no meio, adaptadores em volta | aceita |
| [0026](0026-marca-no-repositorio.md) | A marca mora no repositório | aceita |
| [0027](0027-trava-do-log.md) | Texto que muda precisa dizer o que mudou: a trava do log | aceita |
| [0028](0028-painel-que-pede.md) | O painel pede, o git publica | aceita, painel por construir |
| [0029](0029-texto-e-nao-nota.md) | Para quem lê, é "texto", não "nota" | aceita |
| [0030](0030-abrir-pelo-pages.md) | O site abre pelo Cloudflare Pages, e a VM fica para o servidor | aceita |

## Modelo

```markdown
# NNNN · Título curto no imperativo ou como afirmação

- Estado: proposta | aceita | substituída por NNNN
- Data: AAAA-MM-DD

## Contexto
O problema e as forças em jogo. Sem jargão sem explicação.

## Decisão
O que foi escolhido, numa frase, e os detalhes que importam.

## Alternativas consideradas
- Opção: por que não.

## Consequências
- Boas:
- Ruins (o preço):

## Ameaças relacionadas
IDs do modelo de ameaças que esta decisão mitiga.
```
