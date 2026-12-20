# arq · jardim digital de Danilo Amaral

Instruções para qualquer IA que trabalhe neste repositório (Claude Code, OpenCode, Codex e outras). O `CLAUDE.md` só aponta para cá: mude aqui.

O daniloamaral.me é um jardim digital bilíngue (pt-BR e es-419), lido por quatro portas: site, API, MCP e CLI. Onde o projeto está e o que falta: `docs/estado.md`. Como rodar e o modelo de uma nota: `docs/desenvolvimento.md`.

## O mapa

```
conteudo/    as notas do Dan (textos/pt, textos/es) e o manifesto de áudio
marca/       a identidade visual arq: guia, tokens, logos, ícones
nucleo/      as regras do jardim, sem framework: vocabulário, notas, conexões, autoria, índice, consultas
site/        adaptador: o site em Astro
servidor/    adaptador: API REST e MCP em Hono (contrato em servidor/openapi/)
cli/         adaptador: o comando arq, pacote npm próprio, sem dependências
deploy/      imagens, proxy e scripts da VM
scripts/     ferramentas: tokens da marca, imagens de compartilhamento, áudio
tests/       nucleo, site, servidor, cli e entrega (segurança, CI, governança), mais fixtures
docs/        arquitetura, decisões (adr/), segurança, runbook, specs (spdd/)
```

**A regra de dependência** (hexagonal, ADR 0025): as setas apontam para dentro.

- `nucleo/` não importa ninguém de fora: só ele mesmo, `zod` e `node:crypto`. Não lê arquivo, não conhece Astro nem HTTP.
- `site/` e `servidor/` importam `nucleo/`, nunca um ao outro. Ler arquivo, HTTP e HTML são trabalho deles.
- `cli/` não importa nada do repositório: conversa com a API pública por HTTPS.
- Regra nova do jardim entra em `nucleo/`. Se ela precisa de disco, rede ou tela, a regra fica no núcleo e o acesso fica no adaptador.
- **Na raiz só mora o que a ferramenta exige lá.** Arquivo novo na raiz precisa entrar na lista de `tests/entrega/estrutura.spec.ts`, com motivo.

## Comandos

- Node do `.nvmrc` (`source ~/.nvm/nvm.sh && nvm use`) e pnpm do lockfile.
- `pnpm dev` · `pnpm build` (roda `astro check`) · `pnpm test` (rode o build antes; um arquivo só: `pnpm test tests/site/jardim.spec.ts`) · `pnpm marca` (gera os tokens do site).

## Identidade visual

**Antes de criar ou mudar interface, imagem, slide, post ou texto visível, leia `marca/README.md` e `marca/guia.md`.** A marca mora neste repositório e é a fonte da verdade, para qualquer IA.

- Cores, fontes e medidas: `marca/tokens.json`. O `site/styles/tokens.css` é gerado: mude o JSON e rode `pnpm marca`. Nunca edite o CSS.
- Use cores pelos papéis (`var(--bg)`, `var(--ink)`…), nunca hex. O site usa Raiz · escuro e Raiz · claro (automático, com botão); os outros quatro temas são para peças fora do site.
- Mudança de marca (cor, logo, regra, componente) precisa do ok do Dan e de uma linha em `marca/README.md`, para o design system do Claude ser atualizado.
- A metáfora é **jardim**, não árvore. Terminal na frente; folha, semente e raiz só quando informam estágio, link ou progresso. Sem emoji, sem gradiente. Um cursor por página.
- Texto com contraste de 4,5:1, alvo de toque de 44px, `prefers-reduced-motion` respeitado.

## Conteúdo e autoria

- **Para quem lê, é "texto", nunca "nota"** (ADR 0029): site, API, MCP, CLI, README e marca. Maduro, ganha o nome do formato: ensaio, manual, artigo. Dentro do código, `nota` continua sendo o nome da entidade.
- **Não escreva notas no lugar do Dan.** Organize as frases dele e aponte o que falta.
- Toda nota abre com a legenda de autoria. Trecho escrito só por IA **sempre** vai em `> [!ia]` (regra em `nucleo/autoria.ts`); nunca deixe texto de IA passar por texto dele.
- Notas em `conteudo/textos/<idioma>/<slug>.md`, com `estagio` (semente | muda | perene), `plantado` (nunca muda), `regado` (data da última rega) e `publicar` (padrão `false`). Mudança em nota plantada entra no `historico` (regou, podou, merge, fix): a trava do log barra o que faltar (`nucleo/registro.ts`, ADR 0027; confira com `node scripts/registro.mjs origin/main`).
- O repositório é **público**. Nota com `publicar: false` não pode ser commitada: rascunho se chama `_<slug>.md`, ignorado pelo git.
- `[[slug]]` e `[[slug|texto]]` ligam notas do mesmo idioma (`nucleo/conexoes.ts`); slug inexistente derruba o build. Backlinks são calculados. O build usa `--force` porque o HTML de uma nota depende das outras.
- Texto de interface entra em `site/i18n/ui.ts`, em pt e es (espanhol neutro latino-americano: "ustedes", nunca "vosotros"). Comandos ficam em inglês. Voz direta e informal.

## Site (`site/`)

- Página nova: chave em `i18n/rotas.ts`, nomes em `nomesRotas` (`i18n/ui.ts`), view em `views/` e uma página fina em `pages/pt/` e outra em `pages/es/`.
- Mobile-first: estilo base é o celular; só `min-width` (`width >= 48rem`, `>= 64rem`). Prefira container queries. Tamanhos e espaços pela escala de `styles/fluido.css`.
- Animação nova só dentro de `prefers-reduced-motion: no-preference`; ligada ao scroll, também em `@supports (animation-timeline: …)`. Não reative o minificador de CSS sem conferir isso no `dist/`.
- Ícone novo em `components/icones/desenhos.ts` (grade 48, traço 3,5, uma tinta).
- Nunca filtre notas por conta própria: use `textosEm`, `citadoPor` e `regadosPorUltimo` (`lib/textos.ts`), que passam por `visivel` (`nucleo/notas.ts`).
- Script inline novo entra em `lib/scripts-inline.mjs`, ou a CSP o bloqueia (ADR 0017).
- **Índice público** (`/jardim.v1.json`): contrato estrito em `nucleo/indice.ts`, montagem em `lib/indice-publico.ts`. É a única fonte de API, MCP e CLI. As saídas de texto (`llms.txt`, `.md`, feeds, JSON-LD) saem dele por funções puras em `lib/saidas.ts` e `lib/jsonld.ts`, nunca do conteúdo cru. Markdown público passa por `resolverConexoesMd` (ADR 0012).

## Servidor e CLI

- Rota REST nova entra primeiro em `servidor/openapi/jardim.v1.yaml` (convenções na ADR 0013). `api.ts` só faz HTTP; `mcp.ts` só faz MCP (2026-07-28 estrito, sem estado, somente leitura); a resposta vem de `nucleo/consultas.ts`, campo a campo. Ferramenta MCP nova exige rever o snapshot de `tests/servidor/mcp.spec.ts`.
- O Node roda o TypeScript do servidor direto: importe com caminho relativo e extensão `.ts`.
- `/ops/*` exige o JWT do Cloudflare Access (ADR 0019).
- CLI: JavaScript puro, zero dependências, só HTTPS para o domínio fixo, e todo texto da rede passa por `limpaTerminal`. Em teste com o servidor no mesmo processo, chame de forma assíncrona. Falta o `git log`, que depende do `historico` no índice. Não publique no npm sem o Dan pedir.

## Testes

- Os testes usam as notas de `tests/fixtures/exemplos/` (`dist-testes/`), nunca as do Dan; `tests/site/publicado.spec.ts` confere o `dist/` de verdade.
- Nota privada não pode vazar em nenhuma saída: `tests/entrega/vazamento.spec.ts` gera o site com `tests/fixtures/notas/` e varre tudo. Mantenha ao menos uma nota privada de teste por idioma.
- Toda ameaça nova do modelo precisa de um controle em `docs/seguranca/controles.md`.

## Entrega

- `deploy/` são só arquivos: **nunca provisione nem rode os scripts da VM**. Bases por digest (ADR 0018).
- CI em `.github/workflows/` (ADR 0020): `previa.yml` publica a estufa a cada push na `main`; `producao.yml` publica em `daniloamaral.me` (ADR 0030) e só o Dan dispara e aprova: nunca rode; `portoes.yml` roda em PR e toda semana; `publicar.yml` só com `JARDIM_PUBLICAR=sim` (não o renomeie: o nome é a identidade da assinatura). Action só por SHA, ferramenta só por digest, nenhum `${{ }}` dentro de `run:`. Script `.sh` novo entra na lista do shellcheck. Exceção de vulnerabilidade só em `.github/osv-scanner.toml`, com motivo e validade de até 90 dias.
- Dependência nova: versão exata, publicada há 7 dias ou mais (ADR 0014).
- Áudio (ADR 0021): `scripts/audio/` roda no PC do Dan, com as credenciais dele. Nunca rode o envio nem crie bucket. O hash em TypeScript e em Python tem que ser o mesmo.
- O que está no ar além do site mora em `site/lib/no-ar.ts`: sem servidor, nada aponta para API, MCP ou CLI. Cabeçalho novo entra em `site/public/_headers` e no `Caddyfile`.
- A página de privacidade descreve o que o deploy faz de verdade: mudou log, áudio ou API, mostre o texto novo ao Dan.

## Decisões (ADR)

Decisão de arquitetura, segurança, dependência, licença ou política pública vira uma ADR curta em `docs/adr/` (modelo e índice no README de lá). Ao mudar de ideia, não apague: escreva outra e marque a antiga como substituída.

## Limites

- Pergunte antes de: instalar dependência, mudar rota ou URL, mudar marca, configurar algo no GitHub.
- Commit e push só quando o Dan pedir. Push na `main` publica na estufa.
- Segredo nunca entra no repositório.
- **Pronto quando:** build e testes passam; telas conferidas em claro e escuro, celular e desktop, pt e es; resumo do que mudou entregue.
