# 0017 · CSP do site: hashes no `<meta>` pelo Astro, complemento em cabeçalho no Caddy

- Estado: aceita
- Data: 2026-12-13

## Contexto

O site é estático e tem alguns scripts inline que precisam rodar antes de tudo: o do tema (sem piscar na primeira pintura), o da raiz `/` (escolhe pt ou es) e as Speculation Rules. Uma CSP com `'unsafe-inline'` em `script-src` não protege contra XSS (SITE-T1). Nonce não serve num site estático: o HTML é o mesmo para todo mundo.

O HTML também tem atributos `style=` com variáveis CSS calculadas por nota (cor da folha, posição e atraso das animações). Uma CSP só com hashes bloqueia esses atributos.

E a CSP em `<meta>` não aceita `frame-ancestors` (SITE-T2).

## Decisão

- **CSP no `<meta>` pelo recurso do próprio Astro** (`security.csp` em `astro.config.mjs`): hash de cada script e `<style>` que o Astro processa. Os três scripts `is:inline` ficam como texto em `src/lib/scripts-inline.mjs`; a página renderiza a string e a configuração calcula o hash da mesma string, então não há como um mudar sem o outro.
- `script-src 'self' 'wasm-unsafe-eval'` mais os hashes. Sem `'unsafe-inline'` nem `'unsafe-eval'` em script; `'wasm-unsafe-eval'` só porque a busca (Pagefind) usa WebAssembly.
- Estilos: hashes em `style-src`; **`'unsafe-inline'` só em `style-src-attr`**, para os atributos `style=` (o Astro 7.1+ separa os dois). Aprovado pelo Dan em 13/12/2026, com a opção de atributo apenas.
- `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` e fontes, imagens, mídia e conexões só da própria origem.
- **No Caddy, em cabeçalho**, o que o `<meta>` não aceita: `frame-ancestors 'none'` (mais `X-Frame-Options: DENY`), junto de `base-uri`, `object-src` e `form-action`. As duas CSPs valem ao mesmo tempo; o navegador aplica as duas.

## Alternativas consideradas

- **CSP inteira em cabeçalho no Caddy:** os hashes mudam a cada build e por página; manter a lista no Caddyfile seria frágil.
- **Tirar os atributos `style=` (classes ou `data-*`) e ficar estrito também em atributo:** mais trabalho de interface e risco de mudar as animações, para proteger contra injeção de CSS num site cujo conteúdo é só do Dan.
- **`'unsafe-inline'` em `style-src` inteiro:** mais fraco que só em atributo, sem ganho.

## Consequências

- Boas: script injetado não roda; um teste (`tests/seguranca-site.spec.ts`) confere o hash de todo script inline do build e procura violação de CSP no navegador navegando, trocando tema e buscando.
- Ruins (o preço): script inline novo precisa entrar em `scripts-inline.mjs`, ou o teste falha. CSS injetado em atributo `style=` ainda seria aceito (risco aceito, SITE-T1). A CSP não vale no `astro dev`, só no build.

## Ameaças relacionadas

SITE-T1, SITE-T2.
