# 0021 · Áudio: Kokoro em ONNX no PC, manifesto por hash do texto, Object Storage da Magalu

- Estado: aceita
- Data: 2026-12-13

## Contexto

A [0006](0006-audio-gerado-localmente.md) decidiu gerar o áudio das notas no PC, com o Kokoro, e servir arquivos prontos de um bucket em `audio.daniloamaral.me`. Faltava decidir quatro coisas: qual voz, como rodar o Kokoro, como ligar o áudio à nota sem vazar nota privada, e onde fica o bucket.

## Decisão

- **Vozes (Dan, 13/12/2026, ouvindo amostras):** feminina, suave, calma e pausada. O Kokoro tem uma só voz feminina por idioma (`pf_dora` em pt-BR, `ef_dora` em es). A escolha foi uma mistura de estilos: 80% dela e 20% de `af_heart`, que suaviza o timbre. Velocidade 0,85 e 550 ms de silêncio entre frases. Cada idioma tem uma receita com `id` (`pt-1`, `es-1`): mudar a voz é trocar o `id`, e o script regera aquele idioma.
- **Kokoro via `kokoro-onnx` 0.6.1** (MIT), em CPU, num ambiente Python isolado do site. O modelo e as vozes vêm do release oficial e são conferidos por SHA-256 antes de usar. Dependências com versão exata e hash, compiladas pelo `uv` só com o que tinha 7 dias de publicação ([0014](0014-dependencias-versao-exata-e-quarentena.md)).
- **O script só lê o índice público** (`dist/jardim.v1.json`). Nunca lê `src/content/`.
- **Manifesto (`audio/manifesto.json`) indexado pelo hash do texto público**: SHA-256 de `jardim-audio-v1`, idioma, título e conteúdo do índice, com a mesma função em Python e em TypeScript (testada nos dois lados). O manifesto não guarda slug. O build só procura o hash das notas públicas, então uma entrada que não bate com nenhuma delas não sai em lugar nenhum. Uma nota que deixa de ser pública sai do manifesto na próxima execução, e com `--apagar-orfaos` sai também do bucket.
- **Objeto nomeado pelo SHA-256 do próprio MP3** (`notas/<sha>.mp3`), com `Cache-Control: immutable` e `Content-MD5` no envio. Áudio novo ganha URL nova, e o manifesto guarda o hash de cada arquivo (AUDIO-T1).
- **Armazenamento (Dan): Object Storage da Magalu Cloud**, o mesmo provedor da VM. O envio usa o `boto3` (Apache-2.0), configurado para S3 compatível: checksum CRC32 só quando exigido (o padrão do boto3 1.36+ não é aceito em todo provedor) e endereçamento `path` por padrão. As credenciais vêm só de variáveis de ambiente, com uma chave que só escreve naquele bucket.
- **Player nativo do navegador**, com `preload="none"`: nada sai para o domínio do áudio antes do play. O aviso "voz sintética, gerada do texto com Kokoro" fica visível, e o índice traz `sintetica: true`. A CSP abre `media-src` só para `https://audio.daniloamaral.me`, a única base que o manifesto aceita.
- **MP3 mono a 64 kbps**, como decidido no plano de 12/12.

## Alternativas consideradas

- **`kokoro` com PyTorch:** mesmo modelo, mas com vários GB de dependências e a última versão de abril de 2025.
- **Manifesto por `idioma/slug`:** mais legível, mas guardaria no git público o slug de uma nota que depois virasse privada.
- **Áudio na VM ou no mesmo domínio:** já descartado na 0006.
- **Renovate para as dependências Python:** ele refaria o `uv pip compile` com a data de corte fixa do cabeçalho e nunca atualizaria nada. A atualização fica manual (comando no README), e o osv-scanner audita o `requirements.txt` toda semana.
- **Cloudflare R2:** sem custo de saída de dados e com domínio fácil, mas o Dan preferiu manter tudo na Magalu.

## Consequências

- Boas: nenhuma IA em produção. Nota privada não tem caminho até o áudio: o script lê só o índice, o manifesto não tem slug e o build só procura hash de nota pública. Mudar uma vírgula na nota regera só aquela nota.
- Ruins (o preço): publicar áudio exige rodar o script no PC depois do build e fazer commit do manifesto. Se a nota mudar e o script não rodar, ela fica sem áudio até a próxima vez: falha fechada, nunca um áudio de texto velho. A chave do bucket existe no PC. O `phonemizer` e o espeak-ng (GPL-3.0) entram só no ambiente local. A pronúncia de siglas depende de um dicionário que começa vazio.

## Ameaças relacionadas

AUDIO-I1, AUDIO-T1, AUDIO-S1, AUDIO-I2, SUP-T2, ALL-I1.
