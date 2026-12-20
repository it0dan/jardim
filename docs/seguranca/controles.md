# Controles de segurança

O [modelo de ameaças](modelo-de-ameacas.md) parte da ameaça e chega ao controle. Este documento faz o caminho inverso: para cada **controle** (o que o sistema faz para se proteger), quais **ameaças** ele cobre, qual **referência** de mercado ele atende e qual **teste** prova que ele está de pé. Controle sem teste é promessa; aqui, quase todo controle quebra um teste se for desligado.

**Referências** (versões no modelo de ameaças):
- **T10:Ann:** OWASP Top 10:2025.
- **APInn:** OWASP API Security Top 10 2023.
- **MCPnn:** OWASP MCP Top 10 (beta).
- **ASInn:** OWASP Top 10 for Agentic Applications 2026.

`tests/entrega/vazamento.spec.ts` aparece muitas vezes porque é a prova central do jardim. Ele gera o site com notas de teste privadas e procura cada uma em todas as saídas.

| # | Controle | Ameaças | Referência | Teste |
|---|---|---|---|---|
| C01 | **Filtro único de visibilidade.** O que é público passa só por `visivel`/`textosEm`; nenhuma saída filtra notas por conta própria. | ALL-I1, ALL-I3, CLI-I1, MCP-I1 | T10:A01, API03, MCP10 | `tests/entrega/vazamento.spec.ts`, `tests/nucleo/jardim.spec.ts` |
| C02 | **Índice público como única fonte** do servidor, da API, do MCP, da CLI, das saídas de texto e do áudio, com contrato zod estrito e hash. | ALL-I1, API-I1, BUILD-I1, AUDIO-I1 | T10:A01, API03 | `tests/nucleo/indice.spec.ts`, `tests/site/indice-publico.spec.ts`, `tests/entrega/vazamento.spec.ts` |
| C03 | **Markdown público conservador:** `[[slug]]` privado vira aviso e comentário HTML some (`resolverConexoesMd`). | ALL-I2, ALL-I4 | T10:A01 | `tests/nucleo/jardim.spec.ts`, `tests/entrega/vazamento.spec.ts` |
| C04 | **Respostas que não revelam existência:** 404 idêntico para slug privado e inventado; contagens só do público. | API-I3, ALL-I3 | API03, T10:A01 | `tests/entrega/vazamento.spec.ts`, `tests/servidor/api.spec.ts` |
| C05 | **Projeção campo a campo** no núcleo; nada de espalhar o objeto do índice. | API-I1, MCP-I1 | API03 | `tests/servidor/api.spec.ts` (contrato com ajv), `tests/servidor/mcp.spec.ts` (`outputSchema`) |
| C06 | **Somente leitura em todas as interfaces:** só `GET`/`HEAD`/`OPTIONS` na API, ferramentas MCP `readOnlyHint`, CLI sem escrita. | API-T2, MCP-T1 | API05, ASI02, MCP02 | `tests/servidor/api.spec.ts` (405), `tests/servidor/mcp.spec.ts` |
| C07 | **Entrada estrita:** esquema, parâmetros desconhecidos recusados, limites de tamanho (`q`, URL ≤ 2 KiB, corpo MCP ≤ 16 KiB). | API-T1, API-D2, API-E1 | API08, T10:A05, T10:A10 | `tests/servidor/api.spec.ts`, `tests/servidor/api-fuzz.spec.ts`, `tests/servidor/mcp-fuzz.spec.ts` |
| C08 | **Contrato primeiro:** só existe rota que está no OpenAPI. | API-E1 | API09 | `tests/servidor/api.spec.ts` (rotas = contrato) |
| C09 | **Falha fechada:** erro genérico em `problem+json`, detalhe só no log. | API-I2 | T10:A10, API08 | `tests/servidor/api.spec.ts` (500, índice adulterado) |
| C10 | **Limite por IP** no app (balde de fichas, memória limitada), compartilhado entre API, MCP e `/ops`, além da borda. | API-D1, MCP-D1, SITE-D1 | API04 | `tests/servidor/api.spec.ts`, `tests/servidor/mcp.spec.ts`, `tests/servidor/ops.spec.ts` |
| C11 | **Saídas com teto:** 64 KiB por resposta MCP, paginação na API, até 2 MiB e 50 páginas na CLI. | MCP-D1, CLI-D1 | API04, ASI08 | `tests/servidor/mcp.spec.ts`, `tests/cli/cli.spec.ts` |
| C12 | **MCP fechado ao mundo:** nenhuma ferramenta faz rede, lê arquivo ou executa comando; imports auditados. | MCP-E1 | MCP05, ASI05, API07 | `tests/servidor/mcp.spec.ts` (auditoria de imports, MCP-E1) |
| C13 | **Descrições de ferramenta revisadas** (snapshot literal) e conteúdo tratado como dado. | MCP-T2, MCP-I2 | MCP03, MCP06, ASI01 | `tests/servidor/mcp.spec.ts` (snapshot MCP-T2) |
| C14 | **MCP sem token e sem estado** (público e só leitura; OAuth 2.1 só desenhado). `Host`/`Origin` validados. | MCP-E2, API-S1 | MCP01, MCP07, ASI03 | `tests/servidor/mcp.spec.ts` (`403` de `Origin`), ADR 0009 |
| C15 | **Descoberta pelo domínio:** Server Card e `ai-catalog.json` servidos de `daniloamaral.me`. | MCP-S1 | MCP09 | `tests/servidor/mcp.spec.ts`, `tests/site/descoberta.spec.ts` |
| C16 | **CORS sem credencial** e nenhum estado por cookie. | API-S1, SITE-I1 | T10:A01 | `tests/servidor/api.spec.ts` (CORS) |
| C17 | **CSP estrita** (hash dos scripts, `frame-ancestors 'none'`, `media-src` só do áudio) e cabeçalhos de segurança no Caddy. | SITE-T1, SITE-T2, SITE-I1, AUDIO-I2 | T10:A05, T10:A02 | `tests/site/seguranca-site.spec.ts`, `tests/entrega/deploy.spec.ts` (ao vivo), `tests/entrega/audio.spec.ts` |
| C18 | **HTTPS obrigatório:** HSTS (`includeSubDomains`, sem `preload`) e CLI só HTTPS, sem redirecionamento, recusando TLS desligado. | SITE-I1, CLI-S1 | T10:A04 | `tests/entrega/deploy.spec.ts`, `tests/cli/cli.spec.ts` (CLI-S1) |
| C19 | **Service worker só da própria origem**, sem `/api`, `/mcp` nem áudio. | SITE-I2, AUDIO-I2 | T10:A02 | `tests/servidor/mcp.spec.ts` (SITE-I2 do `sw.js`) |
| C20 | **Terminal limpo:** todo texto da rede passa por `limpaTerminal` na CLI. | CLI-T1 | T10:A05, API10 | `tests/cli/cli.spec.ts` (CLI-T1) |
| C21 | **CLI sem dependências e não publicada sem decisão**; nome do pacote no escopo `@daniloamaral`. | CLI-T2 | T10:A03 | `tests/cli/cli.spec.ts` (CLI-T2) |
| C22 | **`/ops` atrás do Access + JWT validado no app** (JWKS, `iss`, `aud`, `exp`, algoritmo fixo); sem configuração, 404. `/healthz` só diz `ok`. | OPS-S1, OPS-I1, OPS-E1 | T10:A07, T10:A01, API02, API08 | `tests/servidor/ops.spec.ts` |
| C23 | **Log útil e sem dado pessoal:** eventos de segurança em JSON sem IP nem valor recebido; log de acesso com IP mascarado (/24, /48), sem cookie, token nem termo de busca. | API-R1, SUP-I1 | T10:A09 | `tests/servidor/api.spec.ts` (log), `tests/entrega/deploy.spec.ts` (Caddyfile), `tests/entrega/vazamento.spec.ts` |
| C24 | **`security.txt` só com contato real** e com validade. | SITE-S1 | T10:A09 | `tests/site/descoberta.spec.ts` |
| C25 | **Sem porta de entrada:** túnel de saída, nenhuma porta publicada, redes internas sem internet, SSH só pela rede privada. | VM-S1, VM-E1, SITE-D1 | T10:A07, T10:A02 | `tests/entrega/deploy.spec.ts` (compose, `endurecer.sh`) |
| C26 | **Containers endurecidos:** distroless/nonroot, só leitura, sem capacidades, `no-new-privileges`, limites e healthcheck. | VM-T1, VM-D1, VM-E1 | T10:A02, T10:A06, API04 | `tests/entrega/deploy.spec.ts` + verificação no Docker |
| C27 | **Imagem só com o necessário**: nada de `conteudo`, testes ou `.env`; o servidor leva só o índice. | BUILD-I1 | T10:A02 | `tests/entrega/deploy.spec.ts`, `deploy/ci/conferir-imagens.sh` (CI) |
| C28 | **Deploy por pull com imagem assinada:** cosign *keyless* e atestado SLSA v1 feitos pelo `publicar.yml`, conferidos na VM por digest antes de trocar. | SUP-T1, SUP-S1, SUP-R1, VM-T1 | T10:A03, T10:A08 | `tests/entrega/ci.spec.ts`, `tests/entrega/deploy.spec.ts`, conferência no próprio `publicar.yml` |
| C29 | **Dependências sob controle:** versão exata, 7 dias de quarentena, lockfile congelado, hash no Python, osv-scanner, Renovate com revisão. | SUP-T2, CLI-T2 | T10:A03, MCP04, ASI04 | `tests/entrega/ci.spec.ts`, `tests/entrega/audio.spec.ts`, job `dependencias` |
| C30 | **Workflows mínimos:** actions por SHA, ferramentas por digest, permissões por job, sem `${{ }}` em `run:`, sem cache, job que publica sem instalar nada. | SUP-S1, SUP-T4 | T10:A03, T10:A08 | `tests/entrega/ci.spec.ts`, zizmor |
| C31 | **Portões de código:** CodeQL (JS/TS, Python, Actions) e shellcheck. | SUP-T3 | T10:A05 | job `estatica` e `workflows-e-scripts`, `tests/entrega/ci.spec.ts` |
| C32 | **Segredos fora do código:** gitleaks no histórico com `--redact`, OIDC no lugar de chave, login por stdin, `.dockerignore`. | SUP-I1 | T10:A04, MCP01 | job `segredos`, `tests/entrega/ci.spec.ts`, `tests/entrega/deploy.spec.ts` |
| C33 | **Proteção do `main`:** PR com portões, commits assinados, sem force push ([configuração do GitHub](configuracao-github.md)). | SUP-R1, SUP-S1 | T10:A08 | manual (o Dan configura); `CODEOWNERS` |
| C34 | **Áudio só do índice público**, manifesto por hash do texto (sem slug), objeto nomeado pelo SHA-256, chave de escrita só no PC. | AUDIO-I1, AUDIO-T1 | T10:A01, T10:A08 | `tests/entrega/audio.spec.ts`, `tests/entrega/vazamento.spec.ts` |
| C35 | **Voz sintética declarada:** aviso no player, `sintetica: true` no índice, na API e no MCP. | AUDIO-S1 | ASI09 | `tests/entrega/vazamento.spec.ts`, esquema do índice |
| C36 | **Player sem pré-carga** (`preload="none"`): nada vai ao domínio do áudio antes do play. | AUDIO-I2 | T10:A02 | `tests/entrega/vazamento.spec.ts` |
| C37 | **Responsabilidade por relato:** `SECURITY.md` com canal privado, prazos e porto seguro; runbook de incidente. | SITE-S1, API-R1 | T10:A09 | `tests/entrega/governanca.spec.ts` |
| C38 | **Prévia isolada:** Access na frente, `noindex`, token de escopo mínimo só no job que publica, wrangler por lockfile sem scripts. | SUP-I2, SITE-I3 | T10:A04, T10:A03, T10:A01 | `tests/entrega/ci.spec.ts` |
| C39 | **Nota privada fora do git** (repositório público): rascunho `_*.md` ignorado, nota rastreada tem que estar publicada. | ALL-I5 | T10:A01 | `tests/entrega/governanca.spec.ts` |
| C40 | **O que está no ar é o que foi construído:** comparação byte a byte depois de publicar, e cabeçalhos iguais aos do Caddy. | SITE-T3, SITE-T2, SITE-I1 | T10:A08, T10:A02 | `tests/entrega/pages.spec.ts` |
| C41 | **Produção só com o Dan:** disparo manual, revisor no ambiente, token num job que não roda nada do site. | SUP-I3 | T10:A01, T10:A04 | `tests/entrega/ci.spec.ts` |

## Riscos aceitos

Os riscos aceitos de propósito (e por quê) estão no fim do [modelo de ameaças](modelo-de-ameacas.md#riscos-aceitos-e-por-quê). Exemplos: o navegador não confere o hash do áudio ao tocar, e o deploy depende do Sigstore estar no ar.

`tests/entrega/governanca.spec.ts` confere que toda ameaça do modelo aparece em pelo menos um controle desta tabela, e que todo teste citado existe.
