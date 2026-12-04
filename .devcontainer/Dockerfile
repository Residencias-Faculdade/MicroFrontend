FROM mcr.microsoft.com/devcontainers/javascript-node:22

ARG K3D_VERSION=v5.9.0
ARG KUBECTL_VERSION=v1.37.3

RUN apt-get update \
  && apt-get install -y --no-install-recommends jq curl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && curl -fsSL -o /usr/local/bin/k3d "https://github.com/k3d-io/k3d/releases/download/${K3D_VERSION}/k3d-linux-amd64" \
  && chmod +x /usr/local/bin/k3d \
  && curl -fsSL -o /usr/local/bin/kubectl "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/amd64/kubectl" \
  && chmod +x /usr/local/bin/kubectl
