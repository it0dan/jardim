# Aplicar a identidade arq v2 no site

Este repositório é o meu jardim digital (daniloamaral.me), em Astro, com rotas `/pt/` e `/es/`. Descompactei na raiz a pasta `arq-identidade/` com a nova identidade visual. Leia `arq-identidade/README.md` e `arq-identidade/guia/GUIA-arq.md` antes de tudo.

## Antes de mexer

Mapeie o projeto: onde ficam logos, favicons, manifest, imagem OG, variáveis de cor, temas (`data-tema`), cabeçalho, rodapé, textos PT/ES e o modelo de notas (estágios e datas). Depois me apresente um plano curto, com os arquivos que vão mudar, e **espere minha aprovação**.

## Fase 1: marca e identidade

1. **Ícones.** Copie o conteúdo de `arq-identidade/web/` para `public/` (ajuste ao padrão do projeto) e atualize no `<head>`: `favicon.ico`, `favicon.svg`, `apple-touch-icon.png`, `site.webmanifest` e `theme-color`. Remova os ícones antigos só depois de confirmar que nada os referencia.
2. **Imagem OG.** Use `og-pt.png` em `/pt/` e `og-es.png` em `/es/`. Hoje o site aponta para `/og/pt.png`.
3. **Cabeçalho.** Use `arq-logo-compacto-*` (sem broto), com pelo menos 56px de largura.
4. **Rodapé.** Troque o "q" solto pelo logo compacto, com "por Danilo Amaral" (arquivos `arq-assinatura-nome-*` se houver espaço para o logo com pelo menos 96px; senão, texto ao lado). Em ES, "por Danilo Amaral" também vale.
5. **Logo por tema.** `raiz-escuro`, `mata-escuro` e `barro-escuro` usam o arquivo de mesmo nome; todos os temas claros usam `raiz-claro`. Prefira um único componente com SVG inline e as cores vindas das variáveis do tema (`ink`, `leaf`, `root`), respeitando a preferência automática.
6. **Tokens.** Compare `arq-identidade/tokens/tokens.css` com as variáveis atuais. Reaproveite os nomes que o código já usa e me mostre as diferenças de valor antes de substituir.
7. **Terminal na frente, planta com função.** Remova o galho decorativo usado como divisória. Folha, semente e raiz ficam só onde informam estágio, link ou progresso (o logo é a exceção).
8. **Ajuste de layout.** A seção "Regados por último" está colada nos cartões acima: dê o mesmo respiro das outras seções.

## Perguntar antes de mudar

- A chuva de caracteres no fundo quase não aparece e vira ruído. Recomendo remover do site (ela continua valendo para abertura de vídeo e capa).
- O menu usa `git log` para Palestras, mas no guia `git log` é diário e retrospectiva. Sugira alternativas e espere minha escolha.
- Os estágios propostos no guia são `semente`, `muda` e `perene`. Se o código já usa outros nomes, mantenha os atuais e me mostre a diferença.

## Instruções para agentes

Leve `arq-identidade/repo/AGENTS.md` e `CLAUDE.md` para a raiz. Se já existirem, una o conteúdo sem apagar o que há e me mostre o resultado. Complete a seção de comandos com os scripts reais do `package.json`. Como o `AGENTS.md` aponta para `arq-identidade/`, essa pasta precisa ir para o repositório.

## Fase 2 (não implementar agora, só propor)

Recursos de jardim digital: legenda dos estágios, backlinks ("quem cita esta nota"), "veja também" e datas `plantado` / `regado` nas notas.

## Conferência

Rode o build. Verifique cabeçalho e rodapé em tema claro e escuro, em largura de celular e desktop, em PT e ES, e confira se os links de ícone e OG respondem. Me mostre o resumo do que mudou. **Não faça commit nem push sem eu pedir.**
