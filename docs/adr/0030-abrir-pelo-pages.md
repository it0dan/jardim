# 0030 · O site abre pelo Cloudflare Pages, e a VM fica para o servidor

- Estado: aceita
- Data: 2026-12-20

## Contexto

O Dan marcou a abertura de `daniloamaral.me` para 18/01/2027. O caminho desenhado até aqui (VM, túnel, imagens assinadas: [0003](0003-tunel-sem-porta-de-entrada.md), [0007](0007-deploy-pull-com-assinatura.md), [0020](0020-ci-cd-com-portoes.md)) ainda não existe, e só API, MCP e CLI precisam dele: o site é uma pasta de arquivos. A estufa já roda no Pages desde a [0024](0024-previa-no-cloudflare-pages.md).

Três coisas mudam de lugar sem a VM: os cabeçalhos de segurança, que estavam no Caddy; os arquivos que anunciam API e MCP, que dariam 404; e a página de privacidade, que descrevia uma máquina que não existe.

## Decisão

1. **Produção no Pages, disparada à mão.** `producao.yml` só roda por *Run workflow*, a partir da `main`, com todos os testes antes e aprovação do Dan no ambiente `producao`. Publica no projeto que já serve o domínio. Juntar na `main` continua publicando só na estufa.
2. **Um `_headers` para os dois.** `site/public/_headers` vale na estufa e em produção, e um teste o compara com o `Caddyfile`. A estufa só soma o `noindex`.
3. **Uma chave diz o que está no ar.** `site/lib/no-ar.ts` (`servidor: false`) tira API e MCP do `llms.txt`, do `/.well-known/` e da privacidade. Quando a VM existir, muda uma linha.
4. **A privacidade descreve o Pages**, e só fala de áudio quando existir algum.
5. **O que está no ar é conferido contra o build.** Depois de publicar, `scripts/no-ar.mjs` compara cada página byte a byte. A Cloudflare liga sozinha, em conta gratuita, o script de medição ([Web Analytics](https://blog.cloudflare.com/the-rum-diaries-enabling-web-analytics-by-default)) e a troca de e-mails ([Email Address Obfuscation](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation)). Os dois mexem no HTML no caminho e desmentiriam a página de privacidade.

## Alternativas consideradas

- **Esperar a VM:** prende a abertura a um trabalho de infraestrutura que o site não usa.
- **Publicar em produção a cada merge:** um texto iria ao ar sem passar pela estufa.
- **Apagar o código de descoberta do MCP:** ele está pronto e testado; só não é hora de anunciá-lo.
- **Confiar na configuração da Cloudflare, sem conferir:** foi ela que ligou a medição sozinha.

## Consequências

- Boas: abre sem servidor para cuidar, com volta rápida (o Pages guarda as versões anteriores) e sem custo novo. A promessa de privacidade passa a ser testada.
- Ruins: entra um segundo token de longa duração. O escopo da Cloudflare não separa projetos, então o token da estufa também conseguiria publicar em produção; quem segura isso é a proteção da `main`, que é o único ramo que o recebe. Não há log de acesso próprio, nem assinatura de imagem: a prova do que foi publicado é a execução do workflow e a comparação com o build.
- O HSTS com `includeSubDomains` ([0023](0023-hsts-sem-preload.md)) passa a valer de verdade: todo subdomínio aberto no navegador precisa ter HTTPS.

## Ameaças relacionadas

SITE-T2, SITE-T3, SITE-I1, SUP-I2, SUP-I3.
