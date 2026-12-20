# scripts/audio/

Áudio das notas públicas com o [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), gerado no seu PC e servido em `https://audio.daniloamaral.me/` (Object Storage da Magalu Cloud, com a Cloudflare na frente). Decisões nas ADRs [0006](../../docs/adr/0006-audio-gerado-localmente.md) e [0021](../../docs/adr/0021-audio-kokoro-e-magalu.md).

| Arquivo | O que é |
|---|---|
| `gerar.py` | Lê o índice público (`dist/jardim.v1.json`), gera o que mudou, envia e atualiza `conteudo/audio/manifesto.json`. |
| `texto.py` | Markdown público → frases para falar, e o hash que liga nota e áudio (o mesmo do build). Só biblioteca padrão. |
| `test_texto.py` | Testes do `texto.py` (rodam também no `pnpm test`). |
| `requirements.in` / `.txt` | Dependências, com versão exata e hash. Ficam fora do site. |

## Como funciona

1. `pnpm build` gera o índice público. O script **só lê esse arquivo**, nunca `conteudo/`: nota privada não tem como virar áudio.
2. Para cada nota, o script calcula o hash do texto público (idioma, título e conteúdo). Se o manifesto não tem esse hash, ou tem com outra receita de voz, a nota entra na fila.
3. Cada nota é quebrada em frases, sem código, sem URL e sem marcação. O texto dos links fica, o endereço sai. O Kokoro fala frase por frase, com 550 ms de silêncio entre elas. O ffmpeg codifica em MP3 mono a 64 kbps.
4. O MP3 sobe como `textos/<sha256-do-mp3>.mp3`, com cache imutável e `Content-MD5`. Áudio novo ganha nome novo, então o cache nunca serve versão velha.
5. O manifesto guarda: hash do texto → objeto, SHA-256, tamanho, duração, voz e receita. **Nada de slug.** Nota que deixou de ser pública sai do manifesto. Com `--apagar-orfaos`, o MP3 dela também sai do bucket.
6. `pnpm build` de novo: a nota ganha `audio` no índice (API, MCP e CLI) e o player na página.

Vozes (escolhidas pelo Dan em 13/12/2026, ouvindo amostras): `0.8 · pf_dora + 0.2 · af_heart` (pt) e `0.8 · ef_dora + 0.2 · af_heart` (es), velocidade 0,85. Mudou algo em `RECEITAS`? Troque o `id` (`pt-2`…) e todas as notas daquele idioma são regeradas.

## Preparar (uma vez)

Precisa de Python 3.12, `uv` e `ffmpeg`.

```sh
uv venv -p 3.12 ~/.venvs/jardim-audio
VIRTUAL_ENV=~/.venvs/jardim-audio uv pip sync --require-hashes scripts/audio/requirements.txt
```

O modelo (`kokoro-v1.0.onnx`, ~325 MB) e as vozes (`voices-v1.0.bin`) são baixados na primeira execução, do release oficial do `kokoro-onnx`, para `~/.cache/jardim-audio/`. Os dois são conferidos por SHA-256 antes do uso e, se não baterem, nada é usado.

## Bucket na Magalu Cloud (você faz no painel; o script não cria nada)

1. Um bucket só para o áudio, com leitura pública dos objetos e sem listagem.
2. Uma chave de API com **escrita só nesse bucket**. Ela fica só no seu PC, nunca no repositório nem no CI. Troque-a de tempos em tempos e sempre que suspeitar de vazamento.
3. `audio.daniloamaral.me` apontando para o bucket, com a Cloudflare na frente (proxy laranja).
4. As variáveis, num arquivo fora do repositório (por exemplo `~/.config/jardim-audio.env`, modo 0600):

```sh
export JARDIM_AUDIO_ENDPOINT=https://br-se1.magaluobjects.com   # confira o endpoint da sua região no painel
export JARDIM_AUDIO_REGIAO=br-se1
export JARDIM_AUDIO_BUCKET=<nome-do-bucket>
export JARDIM_AUDIO_ESTILO=path        # ou virtual, se o provedor pedir
export AWS_ACCESS_KEY_ID=<chave>
export AWS_SECRET_ACCESS_KEY=<segredo>
```

## Rodar

```sh
pnpm build
P=~/.venvs/jardim-audio/bin/python
$P scripts/audio/gerar.py --simular              # o que vai ser gerado (sem modelo, sem rede)
$P scripts/audio/gerar.py --so-local /tmp/ouvir  # gera os MP3 numa pasta para ouvir antes
source ~/.config/jardim-audio.env
$P scripts/audio/gerar.py                        # gera, envia e atualiza conteudo/audio/manifesto.json
pnpm build && pnpm test                          # player nas páginas; depois, commit do manifesto
```

## Atualizar as dependências (à mão; o Renovate não cobre)

Respeitando os 7 dias da ADR 0014: troque as versões em `requirements.in` e recompile com a data de corte de 7 dias atrás.

```sh
uv pip compile scripts/audio/requirements.in --generate-hashes --exclude-newer AAAA-MM-DD \
  --python-version 3.12 --python-platform x86_64-unknown-linux-gnu -o scripts/audio/requirements.txt
```

O osv-scanner do CI audita esse arquivo toda semana.

## Licenças

Kokoro-82M (modelo e vozes): Apache-2.0. `kokoro-onnx`: MIT. `boto3`: Apache-2.0. O `phonemizer` e o espeak-ng, que o `kokoro-onnx` usa para converter texto em fonemas, são GPL-3.0. Eles rodam só no seu PC e não são distribuídos com o site; a GPL trata de distribuir o programa, não do áudio que ele produz (não é parecer jurídico).
