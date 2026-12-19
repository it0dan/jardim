#!/usr/bin/env bash
# Confere o que está DENTRO das duas imagens antes de testar ou publicar (BUILD-I1, passo 8).
#
#   deploy/ci/conferir-imagens.sh <imagem-servidor> <imagem-site>
#
# Não roda as imagens: cria um container parado, exporta o sistema de arquivos e lê a lista.
# Falha se:
#   - aparecer conteúdo cru (conteudo), testes, notas de teste ou saídas locais em qualquer imagem;
#   - a imagem do servidor levar de dist/ algo além do índice público (dist/jardim.v1.json);
#   - alguma nota de teste (tests/fixtures/notas) aparecer no índice do servidor ou nas páginas do site.
# Roda no CI (portoes.yml e publicar.yml) e localmente, com as imagens do `docker compose build`.
set -euo pipefail

[[ $# -eq 2 ]] || { echo "uso: $0 <imagem-servidor> <imagem-site>" >&2; exit 2; }
SERVIDOR="$1"
SITE="$2"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
falhas=0

falha() { echo "FALHA: $*" >&2; falhas=$((falhas + 1)); }

# lista <imagem> <arquivo-de-saída>: caminhos do sistema de arquivos da imagem, um por linha.
lista() {
  local id
  id="$(docker create "$1")"
  docker export "$id" > "$TMP/fs.tar"
  docker rm "$id" > /dev/null
  tar -tf "$TMP/fs.tar" > "$2"
}

# extrai <imagem> <caminho> <destino>: copia um arquivo da imagem sem rodá-la.
extrai() {
  local id
  id="$(docker create "$1")"
  docker cp "$id:$2" "$3" > /dev/null
  docker rm "$id" > /dev/null
}

lista "$SERVIDOR" "$TMP/servidor.txt"
lista "$SITE" "$TMP/site.txt"

# 1. Nada de conteúdo cru, segredo local, testes ou saídas locais em nenhuma das duas.
#    Conteúdo cru e .env: em lugar nenhum. Pastas de teste: fora de node_modules (pacotes trazem as suas).
PROIBIDO_EM_TODO_LUGAR='(^|/)(conteudo|dist-vazamento|dist-testes|\.git|\.env[^/]*)(/|$)'
PROIBIDO_NO_PROJETO='(^|/)(tests|fixtures|test-results|playwright-report)(/|$)'
for nome in servidor site; do
  grep -E "$PROIBIDO_EM_TODO_LUGAR" "$TMP/$nome.txt" > "$TMP/$nome.proibido" || true
  grep -v '/node_modules/' "$TMP/$nome.txt" | grep -E "$PROIBIDO_NO_PROJETO" >> "$TMP/$nome.proibido" || true
  if [[ -s "$TMP/$nome.proibido" ]]; then
    falha "imagem $nome leva caminho proibido:"
    head -20 "$TMP/$nome.proibido" >&2
  fi
done

# 2. Do dist/, o servidor só leva o índice público.
grep -E '^app/dist/.' "$TMP/servidor.txt" > "$TMP/servidor.dist" || true
if [[ "$(cat "$TMP/servidor.dist")" != "app/dist/jardim.v1.json" ]]; then
  falha "imagem servidor leva de dist/ mais (ou menos) que jardim.v1.json:"
  head -20 "$TMP/servidor.dist" >&2
fi

# 3. Nenhuma nota de teste no índice do servidor nem nas páginas do site.
extrai "$SERVIDOR" /app/dist/jardim.v1.json "$TMP/indice.json"
raiz="$(cd "$(dirname "$0")/../.." && pwd)"
shopt -s nullglob
notas=("$raiz"/tests/fixtures/notas/*/*.md)
[[ ${#notas[@]} -gt 0 ]] || falha "nenhuma nota de teste encontrada em tests/fixtures/notas (o teste perderia o sentido)"
for nota in "${notas[@]}"; do
  slug="$(basename "$nota" .md)"
  if grep -F "\"slug\":\"$slug\"" "$TMP/indice.json" > /dev/null; then
    falha "nota de teste '$slug' está no índice da imagem servidor"
  fi
  if grep -E "^srv/(pt|es)/textos/$slug(/|\.md$)" "$TMP/site.txt" > /dev/null; then
    falha "nota de teste '$slug' está nas páginas da imagem site"
  fi
done

if [[ $falhas -gt 0 ]]; then
  echo "$falhas problema(s) nas imagens." >&2
  exit 1
fi
echo "imagens conferidas: $(wc -l < "$TMP/servidor.txt") caminhos no servidor, $(wc -l < "$TMP/site.txt") no site; nada proibido."
