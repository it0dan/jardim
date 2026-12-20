# Segurança

Obrigado por olhar com cuidado. Este é um projeto pessoal (o jardim digital **arq** em `daniloamaral.me`), mas leva segurança a sério: o modelo de ameaças, os controles e os testes estão em [`docs/seguranca/`](../docs/seguranca/).

## Como reportar

**Não abra issue pública.** Use um destes caminhos:

1. **Reporte privado do GitHub:** aba *Security* do repositório → *Report a vulnerability*.
2. **E-mail:** `jardim@daniloamaral.me` (o mesmo de [`/.well-known/security.txt`](https://daniloamaral.me/.well-known/security.txt)).

Ajuda muito mandar: o que você encontrou, onde (URL, rota da API, ferramenta MCP, comando da CLI, arquivo), como reproduzir e qual o impacto que você imagina. Pode escrever em português, espanhol ou inglês.

## Prazos

| O quê | Até quando |
|---|---|
| Confirmar que recebi | 3 dias úteis |
| Corrigir falha crítica (por exemplo, texto privado vazando, execução de código, credencial exposta) | 7 dias |
| Corrigir as demais | 30 dias |
| Divulgação coordenada | combinamos juntos, em até 90 dias do reporte |

Vou te manter a par e, se quiser, te dar o crédito na correção. Não há programa de recompensa.

## Escopo

**Dentro:**
- o site `daniloamaral.me` (`/pt/`, `/es/`, `/llms.txt`, feeds, `/.well-known/*`);
- a API (`/api/v1/*`), o servidor MCP (`/mcp`) e as rotas de operação (`/ops/*`);
- a CLI `arq` (`cli/`) e o áudio dos textos (`audio.daniloamaral.me`);
- o código, os workflows (`.github/`) e os arquivos de deploy (`deploy/`) deste repositório.

O que mais me interessa: **qualquer forma de ver um texto não publicado** (corpo, título, slug, ou até a existência dele), escrita ou alteração de dado por qualquer interface, SSRF ou execução de comando pelo MCP, e falhas na cadeia de publicação (assinatura, proveniência, workflows).

**Fora:**
- negação de serviço por volume, testes de carga e raspagem agressiva;
- a infraestrutura da Cloudflare, da Magalu Cloud e do GitHub (reporte direto a eles);
- engenharia social, phishing e acesso físico;
- relatório automático de scanner sem impacto demonstrado;
- ausência de cabeçalho ou configuração que esteja documentada como decisão (por exemplo, HSTS sem `preload`, [ADR 0017](../docs/adr/0017-csp-do-site.md) e runbook).

## Porto seguro

Se você agir de boa-fé, ficar dentro do escopo, não acessar dados além do necessário para demonstrar o problema, não degradar o serviço e me der tempo de corrigir antes de divulgar, não vou tomar nenhuma medida contra você.

## Versões

Só a versão no ar (a do ramo `main`) recebe correção.

---

**In English:** please report privately via GitHub's *Report a vulnerability* or `jardim@daniloamaral.me`. I acknowledge within 3 business days, fix critical issues within 7 days and others within 30, and coordinate disclosure within 90 days. Volumetric DoS and third-party infrastructure are out of scope. No bounty; credit on request.
