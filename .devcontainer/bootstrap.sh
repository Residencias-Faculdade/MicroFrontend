#!/usr/bin/env bash
set -euo pipefail

origem="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="$(dirname "$origem")"
workspace="$(dirname "$repo")"
destino="$workspace/.devcontainer"

if [[ "$origem" == "$destino" ]]; then
  echo "O devcontainer já está na raiz do workspace: $destino"
  exit 0
fi

if [[ -e "$destino" && "${1:-}" != "--force" ]]; then
  echo "Já existe $destino. Use --force para sobrescrever."
  exit 1
fi

mkdir -p "$destino"
cp -R "$origem/." "$destino/"
rm -rf "$destino/.git"

echo "Devcontainer instalado em $destino"
echo
echo "Abra $workspace no VS Code e escolha 'Reopen in Container'."
echo "Depois:"
echo "  cd MicroFrontend"
echo "  docker compose up --build -d"
echo "  k8s/up.sh (a partir de apicenter-gateway)"
