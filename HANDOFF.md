# HANDOFF

Estado do projeto ao fim da sessão de 12/12/2026. Leia junto com `CLAUDE.md` e `AGENTS.md`.

## Onde está

- **Site** (`daniloamaral.me/`, branch `main`):
  - Build e testes passam: `pnpm build && pnpm test` → 195 passed, 0 failed, 105 skipped (o normal: vários testes rodam só no projeto desktop).
  - Sem remote configurado, nada foi enviado. Para publicar: `git remote add origin <url> && git push -u origin main`.
- **Marca** (`../arq/`, branch `main`): repositório git próprio, também sem remote. É a fonte dos tokens e dos logos; o site copia com `pnpm sync:marca`.

## Projeto em andamento: arq como servidor

Spec: `spdd/prompt/servidor-jardim.md` (REASONS Canvas). Um passo de Operations por sessão, um commit por passo, push só quando o Dan pedir.

**Ordem aprovada:** 0 → 1 → 2 → 3 → 4 → 5 → 7 → 8 → 6 → 9.

| Passo | Estado |
|---|---|
| 0 · Desenho (docs, ADRs, ameaças) | feito em 12/12/2026 |
| 1 · Índice público | feito em 12/12/2026 |
| 2 · Arquivos para agentes e descoberta | feito em 12/12/2026; texto do `man jardim` aprovado pelo Dan |
| 3 · API v1 | próximo (começa pelo `openapi/jardim.v1.yaml`, que o Dan revisa antes do código) |
| 4, 5, 7, 8, 6, 9 | não começados |

**Feito no passo 0** (sem código):
- `docs/arquitetura.md`: contexto, contêineres, fluxo de leitura e de publicação, fronteiras de confiança (F1 a F7) e classificação dos dados, com diagramas em Mermaid.
- `docs/adr/0001` a `0009`, uma ADR por decisão (índice em `docs/adr/README.md`).
- `docs/seguranca/modelo-de-ameacas.md`: STRIDE por interface, 47 ameaças, cada uma com controle, referência OWASP e teste (existente ou passo em que nasce). Versões dos padrões conferidas em 12/12/2026; a OWASP MCP Top 10 ainda está em beta (v0.1).
- O spec ganhou os ajustes do plano aprovado: o índice sai de um endpoint estático (`src/pages/jardim.v1.json.ts`) e não de `scripts/indice.mjs`, porque `textosEm` depende de `astro:content`; o `conteudo` passa por `resolverConexoesMd`, para `[[slug]]` privado não vazar no Markdown público.

**Decisões do Dan (12/12/2026):**
- Robots: buscadores, busca de IA e leitura a pedido liberados; treino recusado (ADR 0010). Entra no passo 2.
- Licença: MIT no código, CC BY 4.0 no conteúdo, marca reservada (ADR 0011). `LICENSE` e `LICENSE-conteudo.md` no passo 9; a indicação no rodapé, no `llms.txt`, nos feeds e no JSON-LD entra no passo 2.
- Regra nova no `AGENTS.md`: decisão que vale registro vira ADR em `docs/adr/`.

**Feito no passo 1:**
- `/jardim.v1.json`: endpoint `src/pages/jardim.v1.json.ts`, montagem em `src/lib/indice-publico.ts` (só `textosEm`/`citadoPor`), contrato zod estrito em `src/lib/jardim/esquema-indice.ts` (validado no build; campo fora do contrato derruba) e hash SHA-256 canônico do conteúdo público.
- `conexoes.mjs`: regra única `destinoDaConexao` para HTML e Markdown; `resolverConexoesMd` para o Markdown público (ADR 0012).
- **Vazamento corrigido:** comentários HTML (`<!-- -->`) de nota pública saíam no HTML do site. Nenhuma nota real tinha comentário. Agora o plugin os remove, e o teste de vazamento procura um comentário marcado (`pt/aberta.md`) em todas as saídas.
- Testes novos: `tests/indice-esquema.spec.ts` (esquema e hash), `tests/indice-publico.spec.ts` (índice real contra o da paleta), unidade de `resolverConexoesMd` e do visitor de comentários, e um segundo teste em `tests/vazamento.spec.ts` que varre o índice gerado com as notas de teste.
- Verificação do spec feita: nota temporária privada com título único não apareceu em `dist/` (texto, índice, Pagefind descomprimido); com o `visivel` quebrado e com a remoção de comentários quebrada, os testes de vazamento falharam; tudo restaurado e a nota apagada.

**Feito no passo 2:**
- Saídas a partir do índice (funções puras em `src/lib/saidas.ts`, endpoints finos): `/llms.txt` (bilíngue, llmstxt.org), `/pt|es/llms-full.txt`, `/pt|es/textos/<slug>.md` (com `<link rel="alternate" type="text/markdown">` na página), `/pt|es/feed.xml` (Atom, só resumo e links), `robots.txt` (ADR 0010).
- `/.well-known/security.txt` (RFC 9116) com `Contact: mailto:jardim@daniloamaral.me` (definido pelo Dan em 12/12/2026, `contatoSeguranca` em `src/lib/redes.ts`). Se o contato voltar a ser TODO, o arquivo deixa de ser gerado.
- JSON-LD `Person` (home e Sobre) e `Article` (notas) em `src/lib/jsonld.ts`, via slot `head` do `Base.astro`. `rel="me"` só em link real de rede (hoje nenhum).
- Página `man jardim` (`/pt/jardim/`, `/es/jardin/`), rota `jardim`, no rodapé (`man jardim`) e na paleta (`man`, e no `help`). Rodapé também mostra "textos em CC BY 4.0".
- Testes novos: `tests/saidas-unidade.spec.ts`, `tests/descoberta.spec.ts`; manual incluído no axe, no responsivo e no alvo de toque; vazamento exige que as saídas novas existam antes de varrer.
- Verificação do spec feita de novo: nota privada temporária não apareceu em nenhuma saída; com o `visivel` quebrado, o teste pegou o vazamento em `llms.txt`, `feed.xml`, `.md` e `llms-full.txt`.

**Para os próximos passos, lembrar:**
- Passo 7 (Caddy): servir `.md` como `text/markdown; charset=utf-8`, `.txt` como `text/plain; charset=utf-8` e `feed.xml` como `application/atom+xml`. O `astro preview` serve `.md` com outro tipo; o teste aceita os dois por enquanto.
- Shell desta máquina: `grep` é o `ugrep`; padrão que começa com `-` precisa de `--`. Não encadeie `pnpm build | grep`: se o grep falhar, o build morre no meio.
- O esquema usa `astro/zod`. No passo 3 (servidor sem Astro), trocar por `zod` direto, a mesma v4, perguntando antes de instalar.
- O `astro` vai para `devDependencies` só no passo 3.
- O `whoami.links` do índice está vazio enquanto `src/lib/redes.ts` tiver `TODO`; o mesmo vale para `rel="me"` e o JSON-LD `Person` no passo 2.
- No passo 2, `.md`, `llms-full.txt` e feeds devem partir do índice ou de `resolverConexoesMd`, nunca do corpo cru.
- Dependências novas entram no passo em que forem usadas, sempre perguntando antes (tabela na ADR 0008).

## Sessão anterior (11/12/2026)

### O que mudou

1. **Jardim:** o frontmatter das notas passou a ser lido como YAML pelo parser do Astro (`lerNota` em `src/lib/jardim/notas.mjs`). YAML inválido derruba o build com `[jardim] frontmatter inválido em …`. Commit `2640812`.
2. **Marca:** a cópia `arq-identidade/` foi removida e a fonte única é `../arq/00-marca` (`6adc208`).
3. **Desktop (≥ 64rem):**
   - herói na primeira tela;
   - páginas de coluna única no eixo do logo;
   - fim da nota na largura da prosa;
   - meta dos cartões balanceada.

   O celular ficou idêntico pixel a pixel (`5c53d5b`…`84da8cd`).
4. **Home e navegação:**
   - A home desce na ordem do menu: Sobre → Textos → Palestras → Contato.
   - O item do menu acende conforme a seção na tela (`src/scripts/secao-atual.ts`).
   - Foram extraídos `LinhaPalestras`, `Redes`, `lib/palestras.ts` e `lib/redes.ts`.
5. **Identidade textual "comando + jardim":**
   - As barras (topbar, rodapé, barra inferior, gaveta) mostram só o comando: `whoami · ls · git log · ping`.
   - O nome do jardim fica nas páginas e seções:
     - na dica (title) do topbar;
     - nas árvores da home e da gaveta (`jardineiro/ canteiro/ colheita/ polen/`);
     - nos botões das seções (`$ whoami --jardineiro`, `$ ls canteiro/`, `$ git log --colheita`, `$ ping polen`).
   - Em espanhol: `--jardinero`, `cantero/`, `--cosecha`, `polen`.
   - Os dados vêm de `nomesRotas` (`cmd`, `arg`, `jardim`) em `src/i18n/ui.ts`.
   - `CabecaSecao` agora quebra o botão para baixo do título no celular.
6. **Privacidade e acessibilidade:**
   - Páginas novas: `/pt/privacidade/`, `/es/privacidad/`, `/pt/acessibilidade/` e `/es/accesibilidad/`.
   - Ficam fora do menu. O rodapé tem `privacidade.md · acessibilidade.md`, e as duas também estão na paleta (Ctrl K).
   - Conclusão da análise:
     - **Privacidade:** não precisa de aviso de cookies. O site não usa cookies nem terceiros; só guarda `tema` e `idioma` no localStorage e o cache offline.
     - **Acessibilidade:** a meta declarada é a WCAG 2.2 AA, coberta pelo axe nos testes.

## Pendências (do Dan)

- [ ] `src/lib/redes.ts`: links reais de LinkedIn, GitHub, Instagram e e-mail (hoje `TODO`). O contato de segurança já está definido. As páginas de contato, privacidade e acessibilidade dependem disso para o "Falar comigo".
- [ ] Bio real em `src/pages/pt/sobre.astro` e `src/pages/es/sobre-mi.astro` (TODO no arquivo).
- [ ] Revisar os textos de privacidade e acessibilidade (`privacidade.*` e `acessibilidade.*` em `src/i18n/ui.ts`). São um rascunho, não um parecer jurídico.
- [ ] Escolher a hospedagem e citar o provedor em "O servidor" (TODO em `src/views/Privacidade.astro`).
- [ ] Ao revisar as políticas, atualizar a data fixa `atualizado` (11/12/2026) nas duas views.
- [ ] As notas de exemplo (`man-mcp`, `toda-arquitetura-e-uma-decisao`) e a palestra de exemplo ainda estão no ar; trocar pelo conteúdo real.
- [ ] Configurar o remote dos dois repositórios e fazer o push.

## Como retomar

```sh
cd daniloamaral.me
source ~/.nvm/nvm.sh && nvm use
pnpm build && pnpm test
pnpm exec astro preview --host --port 4322   # preview na rede local (celular)
```

- **Comparação visual:** os scripts de captura e comparação de telas desta sessão ficaram numa pasta temporária, que não persiste. Se precisar de comparação pixel a pixel de novo, recrie-os.
- **Fora do escopo até agora:** os comandos da paleta (`cd sobre`…), os prompts dentro das páginas e os títulos não seguiram a identidade "comando + jardim".
