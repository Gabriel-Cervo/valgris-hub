#!/usr/bin/env bash
# Build da Vercel: se houver a chave de leitura do vault (VAULT_DEPLOY_KEY, base64), clona o
# repositório do vault e roda o sync antes do build. Sem a chave, usa o snapshot já versionado.
set -euo pipefail

if [ -n "${VAULT_DEPLOY_KEY:-}" ]; then
  VAULT_REPO="${VAULT_REPO:-git@github.com:Gabriel-Cervo/obsidian-ordem-2.git}"
  KEY_FILE="$(mktemp)"
  VAULT_DIR="$(mktemp -d)"
  trap 'rm -f "$KEY_FILE"; rm -rf "$VAULT_DIR"' EXIT
  printf '%s' "$VAULT_DEPLOY_KEY" | base64 -d > "$KEY_FILE"
  chmod 600 "$KEY_FILE"
  export GIT_SSH_COMMAND="ssh -i $KEY_FILE -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile=/dev/null"
  git clone --depth 1 "$VAULT_REPO" "$VAULT_DIR"
  npx tsx scripts/sync-vault.ts --vault "$VAULT_DIR"
else
  echo "[vercel-build] VAULT_DEPLOY_KEY ausente; usando o snapshot versionado."
fi

npm run build
