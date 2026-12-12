# 0006 · Áudio gerado localmente com Kokoro, servido como arquivo

- Estado: aceita
- Data: 2026-12-12

## Contexto

Quero oferecer cada nota também em áudio. As opções são gerar sob demanda no servidor, usar uma API de voz de terceiros ou gerar antes, em casa.

Gerar no servidor colocaria um modelo de IA, com suas dependências pesadas (Python, PyTorch, ONNX), dentro da superfície pública. Uma API de terceiros mandaria o texto para fora e criaria um segredo de produção.

## Decisão

- O Kokoro (modelo de voz aberto, com vozes em pt-BR e es) roda **no meu PC**, num ambiente isolado (venv ou container local), fora das dependências do site.
- Um script em `scripts/audio/` gera o áudio de cada nota pública e idioma **só quando o hash do texto muda**.
- Formato: **MP3 mono, ~64 kbps.** Voz não precisa de mais, e toca em qualquer navegador. Opus seria menor, mas ainda falha em Safari antigo.
- Os binários **não entram no git**. O script envia para armazenamento compatível com S3, servido em **`audio.daniloamaral.me`** com a Cloudflare na frente. A credencial de escrita do bucket fica só numa variável de ambiente no meu PC.
- O que entra no git é o manifesto `audio/manifesto.json` (hash → URL, duração, voz). O build lê o manifesto e preenche `audio` na Nota pública.
- O player avisa "voz sintética", e os metadados levam `sintetica: true`.

## Alternativas consideradas

- **TTS no servidor:** dependências enormes e um modelo de IA na superfície pública.
- **API de voz de terceiros:** segredo em produção, custo por uso e texto saindo para outro fornecedor.
- **Áudio no mesmo domínio, servido pela VM:** encheria a imagem de binários e o disco da VM; subdomínio deixa a CSP explícita (`media-src https://audio.daniloamaral.me`).

## Consequências

- Boas: o servidor só entrega arquivos prontos. Nenhuma dependência de IA em produção. Só nota pública vira áudio, porque o script lê o índice público.
- Ruins: publicar áudio exige rodar o script no PC. A credencial do bucket existe no PC, então precisa de escopo mínimo (só escrita naquele bucket) e rotação documentada no runbook.

## Ameaças relacionadas

AUDIO-I1, AUDIO-T1, AUDIO-S1, SUP-T2.
