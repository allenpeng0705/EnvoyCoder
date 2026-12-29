#!/usr/bin/env bash
# Generate (or rotate) the EnvoyDev in-app update signing key.
#
# Writes:
#   ~/.tauri/envoydev.key           private key
#   ~/.tauri/envoydev.key.pub       public key (plugins.updater.pubkey in tauri.conf.json)
#   ~/.tauri/envoydev.key.password  password for the private key
#
# Never commit these files. Back them up: without this key, installed apps cannot
# receive in-app updates. See docs/desktop-update.md.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
KEY_DIR="${TAURI_UPDATER_KEY_DIR:-$HOME/.tauri}"
KEY_PATH="${TAURI_UPDATER_KEY_PATH:-$KEY_DIR/envoydev.key}"
PUB_PATH="${KEY_PATH}.pub"
PASS_PATH="${KEY_PATH}.password"

TAURI_CLI=""
for dir in "$ROOT/apps/desktop" "$ROOT"; do
  if [ -f "$dir/node_modules/@tauri-apps/cli/tauri.js" ]; then
    TAURI_CLI="$dir/node_modules/@tauri-apps/cli/tauri.js"
    break
  fi
done
if [ -z "$TAURI_CLI" ]; then
  echo "@tauri-apps/cli is not installed. Run npm install." >&2
  exit 1
fi

if [ -f "$KEY_PATH" ] || [ -f "$PUB_PATH" ]; then
  if [ "${TAURI_UPDATER_FORCE:-0}" != "1" ]; then
    echo "Refusing to overwrite existing key material:"
    echo "  private:  $KEY_PATH"
    echo "  public:   $PUB_PATH"
    echo "  password: $PASS_PATH"
    echo "Set TAURI_UPDATER_FORCE=1 to rotate. Apps that trust the old key need a manual reinstall."
    exit 1
  fi
  rm -f "$KEY_PATH" "$PUB_PATH" "$PASS_PATH"
fi

mkdir -p "$(dirname "$KEY_PATH")"
umask 077
if [ -z "${TAURI_UPDATER_PASSWORD:-}" ]; then
  TAURI_UPDATER_PASSWORD="$(openssl rand -base64 32)"
fi
printf '%s' "$TAURI_UPDATER_PASSWORD" > "$PASS_PATH"

node "$TAURI_CLI" signer generate --ci -p "$TAURI_UPDATER_PASSWORD" -w "$KEY_PATH"

if [ ! -f "$PUB_PATH" ]; then
  echo "Expected a public key at $PUB_PATH after signer generate." >&2
  exit 1
fi
chmod 600 "$KEY_PATH"

echo ""
echo "Key created:"
echo "  private:  $KEY_PATH"
echo "  public:   $PUB_PATH"
echo "  password: $PASS_PATH"
echo ""
echo "Put this value in plugins.updater.pubkey of apps/desktop/src-tauri/tauri.conf.json:"
tr -d '\n\r' < "$PUB_PATH"
echo ""
echo ""
echo "Back up all three files. Do not commit them."
