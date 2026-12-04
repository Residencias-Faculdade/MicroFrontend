#!/usr/bin/env bash
set -euo pipefail

K3D_VERSION="${K3D_VERSION:-v5.9.0}"
KUBECTL_VERSION="${KUBECTL_VERSION:-v1.37.3}"
BIN="$HOME/.local/bin"

case "$(uname -m)" in
  x86_64 | amd64) ARCH=amd64 ;;
  aarch64 | arm64) ARCH=arm64 ;;
  *)
    echo "Arquitetura não suportada: $(uname -m)"
    exit 1
    ;;
esac

mkdir -p "$BIN"

if ! command -v k3d >/dev/null 2>&1; then
  echo "Instalando k3d $K3D_VERSION em $BIN..."
  curl -fsSL -o "$BIN/k3d" "https://github.com/k3d-io/k3d/releases/download/${K3D_VERSION}/k3d-linux-${ARCH}"
  chmod +x "$BIN/k3d"
fi

if ! command -v kubectl >/dev/null 2>&1; then
  echo "Instalando kubectl $KUBECTL_VERSION em $BIN..."
  curl -fsSL -o "$BIN/kubectl" "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/${ARCH}/kubectl"
  chmod +x "$BIN/kubectl"
fi

case ":$PATH:" in
  *":$BIN:"*) ;;
  *)
    echo
    echo "Adicione $BIN ao PATH:"
    echo "  echo 'export PATH=\"\$HOME/.local/bin:\$PATH\"' >> ~/.bashrc"
    ;;
esac

echo
bash "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/doctor.sh"
