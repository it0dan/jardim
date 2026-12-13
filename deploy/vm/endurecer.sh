#!/usr/bin/env bash
# Endurecimento da VM do jardim (Debian 13 ou Ubuntu 24.04+). ADR 0003 e 0007.
#
# NADA é aplicado sem --aplicar: sem a opção, o script só mostra o que faria.
# Quem roda é o Dan, na VM, como root:  sudo ./endurecer.sh --aplicar
#
# O que faz:
# 1. Atualização automática de segurança (unattended-upgrades), com reinício às 04:00 se preciso.
# 2. Firewall (nftables): nega TODA entrada; aceita loopback, conexões já estabelecidas e,
#    se REDE_PRIVADA estiver definida, SSH só a partir dela. A saída fica livre (túnel, registro, apt).
# 3. SSH: sem senha, sem root, só chave; escuta só no IP privado (SSH_ESCUTA), se definido.
#    Alternativa sem rede privada: SSH via Cloudflare Access (cloudflared access ssh).
# 4. Docker: logs com rotação, no-new-privileges por padrão, live-restore, sem ICC na ponte padrão.
# 5. Diretórios /etc/jardim e /etc/cloudflared com dono e permissões restritas.
#
# Variáveis (opcionais):
#   REDE_PRIVADA  ex.: 10.0.0.0/16  (SSH só daqui; vazio = nenhuma entrada, nem SSH)
#   SSH_ESCUTA    ex.: 10.0.0.5     (endereço privado em que o sshd escuta)
set -euo pipefail

APLICAR=0
[[ "${1:-}" == "--aplicar" ]] && APLICAR=1
REDE_PRIVADA="${REDE_PRIVADA:-}"
SSH_ESCUTA="${SSH_ESCUTA:-}"

passo() { printf '\n== %s\n' "$*"; }
faz() {
  if [[ $APLICAR -eq 1 ]]; then "$@"; else printf '   (simulação) %s\n' "$*"; fi
}
escreve() { # escreve <arquivo> <modo>  (conteúdo na entrada padrão)
  local arquivo="$1" modo="$2" conteudo
  conteudo="$(cat)"
  if [[ $APLICAR -eq 1 ]]; then
    install -D -m "$modo" /dev/null "$arquivo"
    printf '%s\n' "$conteudo" > "$arquivo"
  else
    printf '   (simulação) escreveria %s (modo %s):\n' "$arquivo" "$modo"
    printf '%s\n' "$conteudo" | sed 's/^/      /'
  fi
}

if [[ $APLICAR -eq 1 && $EUID -ne 0 ]]; then
  echo "rode como root (sudo) para aplicar" >&2
  exit 1
fi
[[ $APLICAR -eq 0 ]] && echo "Simulação: nada será alterado. Use --aplicar para aplicar."

if [[ -n "$REDE_PRIVADA" && ! "$REDE_PRIVADA" =~ ^[0-9.]+/[0-9]{1,2}$ ]]; then
  echo "REDE_PRIVADA inválida: use o formato 10.0.0.0/16" >&2
  exit 1
fi
if [[ -n "$SSH_ESCUTA" && ! "$SSH_ESCUTA" =~ ^[0-9.]+$ ]]; then
  echo "SSH_ESCUTA inválido: use um IPv4 privado" >&2
  exit 1
fi

passo "1. Atualização automática de segurança"
faz apt-get update
faz apt-get install -y --no-install-recommends unattended-upgrades apt-listchanges nftables
escreve /etc/apt/apt.conf.d/20auto-upgrades 0644 <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
EOF
escreve /etc/apt/apt.conf.d/52jardim-unattended 0644 <<'EOF'
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:00";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
EOF

passo "2. Firewall: nega toda entrada"
SSH_REGRA="# sem SSH de entrada (use a rede privada ou o Cloudflare Access)"
if [[ -n "$REDE_PRIVADA" ]]; then
  SSH_REGRA="ip saddr ${REDE_PRIVADA} tcp dport 22 ct state new accept"
fi
escreve /etc/nftables.conf 0644 <<EOF
#!/usr/sbin/nft -f
# Jardim: nenhuma porta aberta para a internet (ADR 0003). O tráfego chega pelo túnel de saída.
# Só a tabela "jardim" é nossa: não use "flush ruleset", que apagaria as regras do Docker.
table inet jardim
delete table inet jardim
table inet jardim {
  chain entrada {
    type filter hook input priority 0; policy drop;
    iif "lo" accept
    ct state established,related accept
    ct state invalid drop
    ip protocol icmp icmp type { echo-request, destination-unreachable, time-exceeded } limit rate 5/second accept
    ip6 nexthdr icmpv6 icmpv6 type { nd-neighbor-solicit, nd-neighbor-advert, nd-router-advert, echo-request, packet-too-big, destination-unreachable, time-exceeded } accept
    ${SSH_REGRA}
  }
  # Encaminhamento (containers) fica com as cadeias do próprio Docker. Nenhum container publica
  # porta no host (deploy/compose.yaml), então nada de fora chega a eles.
}
EOF
faz systemctl enable --now nftables
faz nft -f /etc/nftables.conf

passo "3. SSH: só chave, sem root"
ESCUTA_LINHA=""
[[ -n "$SSH_ESCUTA" ]] && ESCUTA_LINHA="ListenAddress ${SSH_ESCUTA}"
escreve /etc/ssh/sshd_config.d/10-jardim.conf 0644 <<EOF
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
PubkeyAuthentication yes
X11Forwarding no
AllowAgentForwarding no
AllowTcpForwarding no
MaxAuthTries 3
LoginGraceTime 20
${ESCUTA_LINHA}
EOF
faz sshd -t
faz systemctl reload ssh

passo "4. Docker"
escreve /etc/docker/daemon.json 0644 <<'EOF'
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" },
  "no-new-privileges": true,
  "live-restore": true,
  "icc": false,
  "userland-proxy": false
}
EOF
faz systemctl restart docker

passo "5. Diretórios de configuração"
faz install -d -m 0750 -o root -g root /etc/jardim
faz install -d -m 0750 -o 65532 -g 65532 /etc/cloudflared
echo
echo "Coloque à mão, na VM (nunca no repositório):"
echo "  /etc/cloudflared/config.yml        (de deploy/cloudflared/config.yml.exemplo)"
echo "  /etc/cloudflared/credenciais.json  (dono 65532, modo 0400)"
echo "  /etc/jardim/jardim.env             (JARDIM_ACCESS_EQUIPE, JARDIM_ACCESS_AUD; modo 0640)"
echo "  /etc/jardim/identidade.env         (REPO e WORKFLOW conferidos pelo cosign; veja atualizar.sh)"
