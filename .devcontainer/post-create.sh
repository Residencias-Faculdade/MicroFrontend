#!/usr/bin/env bash
set -euo pipefail

raiz="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if [[ -d "$raiz/MicroFrontend" ]]; then
  bash "$raiz/MicroFrontend/scripts/doctor.sh" || true
else
  bash "$raiz/scripts/doctor.sh" || true
fi

echo
echo "Dica: os serviços publicados no host ficam em host.docker.internal, não em localhost."
echo "Ex.: curl http://host.docker.internal:4000/v1/gateways/status"
