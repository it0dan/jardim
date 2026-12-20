# 0024 · Prévia privada no Cloudflare Pages, e repositório público

- Estado: aceita
- Data: 2026-12-13

## Contexto

O deploy de produção (VM, túnel, imagens assinadas: [0007](0007-deploy-pull-com-assinatura.md), [0020](0020-ci-cd-com-portoes.md)) ainda não existe. O Dan quer ver o site completo antes, numa prévia privada: o projeto `arq-previa` do Cloudflare Pages, servido em `estufa.daniloamaral.me` atrás do Cloudflare Access (login por e-mail e código, configurado por ele). Para o CI publicar, o código vai para o GitHub em `it0dan/jardim`, e o Dan decidiu que o repositório pode ser **público**.

## Decisão

1. **Workflow `previa.yml`**, em push para `main` e manual (só a partir de `main`), em dois jobs:
   - `construir`, sem segredo e só leitura: lockfile congelado, build e todos os testes (inclusive o de vazamento). Acrescenta ao `dist/_headers` o `X-Robots-Tag: noindex, nofollow` e os cabeçalhos de segurança que, em produção, vêm do Caddy. O `_headers` só existe na prévia (mudou na [0030](0030-abrir-pelo-pages.md): agora vale também em produção, e a prévia só soma o `noindex`).
   - `publicar`, no ambiente `previa` (só o ramo `main`), é o único com o token. Não faz checkout do site nem instala as dependências dele: um checkout esparso de `deploy/previa` e o wrangler numa versão exata, por um lockfile próprio, com integridade e sem scripts de instalação. Publica só no `arq-previa`.
2. **Token da Cloudflare** só com "Cloudflare Pages: Edit", com validade, como segredo do ambiente `previa`. É a primeira credencial de longa duração do projeto; o resto usa OIDC.
3. **`publicar.yml` desligado** até a VM existir: só roda com a variável de repositório `JARDIM_PUBLICAR=sim`. Sem ela, nada vai ao GHCR nem ao log público do Sigstore.
4. **Repositório público, então nota privada não entra no git.** `publicar: false` esconde a nota do site, não do GitHub. Rascunho privado se chama `_<slug>.md` e o `.gitignore` o deixa só na máquina do Dan; `tests/governanca.spec.ts` recusa nota rastreada sem `publicar: true`.
5. **Identidade dos commits**: o histórico foi reescrito antes do primeiro push, trocando o e-mail do trabalho pelo noreply do GitHub (conteúdo e datas idênticos, conferido). O e-mail fica configurado só neste repositório.

## Alternativas consideradas

- **`cloudflare/wrangler-action`:** instala o wrangler sem lockfile (transitivas soltas) no job que tem o token.
- **`npx wrangler@versão`:** mesmo problema.
- **Wrangler nas dependências do site:** o job com o token teria que instalar tudo do site.
- **Repositório privado:** o CodeQL exigiria GitHub Advanced Security, e o Dan prefere público.
- **Deploy pelo painel (Git integration do Pages):** a Cloudflare roda o build sem os testes de vazamento como portão.

## Consequências

- Boas: o site é testado antes de cada publicação, o token tem escopo mínimo e fica longe do código do site, e a prévia não aparece em busca.
- Ruins: há um token para trocar antes de vencer (runbook). Na prévia não há API, MCP nem `/ops` (o Pages só serve arquivos). URL canônica, sitemap e links de compartilhamento continuam apontando para `daniloamaral.me`. A proteção de verdade é o Access, configurado fora do repositório.

## Ameaças relacionadas

SUP-I2, SITE-I3, ALL-I5.
