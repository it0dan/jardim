#!/usr/bin/env bash
# Deploy por pull com imagem assinada (ADR 0007). Roda na VM pelo timer jardim-atualizar.timer.
#
# 1. Descobre o digest atual das imagens do ramo publicado (tag = RAMO) no registro.
# 2. Confere com cosign, por digest, a assinatura keyless E o atestado de proveniência SLSA,
#    exigindo exatamente a identidade do workflow do repositório e o emissor do GitHub Actions.
# 3. Só se as duas imagens conferirem, grava os digests e sobe com `docker compose up --wait`.
#    Se a versão nova não ficar saudável, volta para a anterior.
# Falhou qualquer conferência: mantém o que está no ar e registra no journal (falha fechada).
#
# Configuração em /etc/jardim/identidade.env (nada é segredo):
#   REGISTRO=ghcr.io/<dono>/<repositorio>      imagens <REGISTRO>/servidor e <REGISTRO>/site
#   REPO_GITHUB=<dono>/<repositorio>
#   WORKFLOW=.github/workflows/publicar.yml    o workflow que assina (passo 8)
#   RAMO=main
set -euo pipefail

CONF=/etc/jardim
COMPOSE=/opt/jardim/compose.yaml
IMAGENS="$CONF/imagens.env"
EMISSOR="https://token.actions.githubusercontent.com"

log() { logger -t jardim-atualizar -- "$*"; printf '%s\n' "$*"; }

# shellcheck source=/dev/null
source "$CONF/identidade.env"
: "${REGISTRO:?}" "${REPO_GITHUB:?}" "${WORKFLOW:?}" "${RAMO:=main}"
[[ "$REGISTRO" =~ ^[a-z0-9.-]+(/[a-z0-9._-]+)+$ ]] || { log "REGISTRO inválido"; exit 1; }
[[ "$REPO_GITHUB" =~ ^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$ ]] || { log "REPO_GITHUB inválido"; exit 1; }
[[ "$WORKFLOW" =~ ^\.github/workflows/[A-Za-z0-9._-]+\.ya?ml$ ]] || { log "WORKFLOW inválido"; exit 1; }
[[ "$RAMO" =~ ^[A-Za-z0-9._-]+$ ]] || { log "RAMO inválido"; exit 1; }
IDENTIDADE="https://github.com/${REPO_GITHUB}/${WORKFLOW}@refs/heads/${RAMO}"

confere() { # confere <imagem@sha256:...>
  local img="$1"
  cosign verify --certificate-identity "$IDENTIDADE" --certificate-oidc-issuer "$EMISSOR" "$img" > /dev/null \
    && cosign verify-attestation --type slsaprovenance1 \
      --certificate-identity "$IDENTIDADE" --certificate-oidc-issuer "$EMISSOR" "$img" > /dev/null
}

declare -A NOVA
for componente in servidor site; do
  ref="${REGISTRO}/${componente}:${RAMO}"
  # Baixar não executa nada; a imagem só roda depois de conferida e pelo digest conferido.
  docker pull --quiet "$ref" > /dev/null
  # Sem pipe: com pipefail, o grep -m1 saindo cedo podia derrubar o docker com SIGPIPE (shellcheck SC2337).
  digests="$(docker image inspect --format '{{range .RepoDigests}}{{println .}}{{end}}' "$ref")"
  digest="$(grep -m1 -E "^${REGISTRO}/${componente}@sha256:[0-9a-f]{64}$" <<< "$digests" || true)"
  [[ -n "$digest" ]] || { log "sem digest para $ref; nada muda"; exit 1; }
  if ! confere "$digest"; then
    log "ASSINATURA OU PROVENIÊNCIA NÃO CONFERE: $digest (esperado $IDENTIDADE). Nada muda."
    exit 1
  fi
  NOVA[$componente]="$digest"
done

novo="JARDIM_IMAGEM_SERVIDOR=${NOVA[servidor]}
JARDIM_IMAGEM_SITE=${NOVA[site]}
JARDIM_VERSAO=${NOVA[servidor]##*@sha256:}"

if [[ -f "$IMAGENS" ]] && [[ "$(cat "$IMAGENS")" == "$novo" ]]; then
  exit 0
fi

sobe() {
  docker compose -f "$COMPOSE" --env-file "$IMAGENS" --env-file "$CONF/jardim.env" \
    --profile tunel up -d --no-build --pull never --wait --wait-timeout 120
}

[[ -f "$IMAGENS" ]] && cp -p "$IMAGENS" "$IMAGENS.anterior"
printf '%s\n' "$novo" > "$IMAGENS.novo"
chmod 0640 "$IMAGENS.novo"
mv "$IMAGENS.novo" "$IMAGENS"

if sobe; then
  log "no ar: servidor ${NOVA[servidor]} site ${NOVA[site]}"
else
  log "versão nova não ficou saudável; voltando para a anterior"
  if [[ -f "$IMAGENS.anterior" ]]; then
    cp -p "$IMAGENS.anterior" "$IMAGENS"
    sobe || log "a anterior também falhou: veja docker compose ps"
  fi
  exit 1
fi
