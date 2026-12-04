#!/usr/bin/env bash
set -uo pipefail

falhas=0

versao() {
  local nome="$1" comando="$2" minimo="$3" saida
  if ! saida="$(eval "$comando" 2>/dev/null)"; then
    printf '%-10s ausente (esperado %s)\n' "$nome" "$minimo"
    falhas=$((falhas + 1))
    return
  fi
  printf '%-10s %s\n' "$nome" "$(printf '%s' "$saida" | head -1)"
}

versao node "node -v" ">=22"
versao npm "npm -v" ">=10"
versao docker "docker --version" ">=24"
versao compose "docker compose version --short" "v2"
versao k3d "k3d version | head -1" "v5.9"
versao kubectl "kubectl version --client 2>/dev/null | head -1 | awk '{print \$3}'" "v1.37"

if ! docker info >/dev/null 2>&1; then
  echo "docker     daemon inacessível (verifique o socket /var/run/docker.sock)"
  falhas=$((falhas + 1))
fi

if ! k3d cluster list >/dev/null 2>&1; then
  echo "k3d        não conseguiu falar com o Docker"
  falhas=$((falhas + 1))
fi

if command -v jq >/dev/null 2>&1; then
  printf '%-10s %s\n' jq "$(jq --version)"
else
  echo "jq         ausente (opcional, usado nos exemplos de demonstração)"
fi

if [[ $falhas -gt 0 ]]; then
  echo
  echo "$falhas verificação(ões) falharam. Fora do devcontainer, rode scripts/setup.sh."
  exit 1
fi

echo
echo "Ambiente pronto."
