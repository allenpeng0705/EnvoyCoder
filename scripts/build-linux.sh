#!/usr/bin/env bash
# Build the Linux installer.
#
# The Tauri app and the daemon are one package. The app starts the daemon
# when the first window opens and stops it when the last window closes.
# Envoy Harness is cloned from the latest main of its repo and built
# into the same package. If the clone fails, the stager falls back to
# ../envoy-harness when that sibling checkout exists at the pin (or set
# ENVOY_HARNESS_DIR / ENVOY_HARNESS_ALLOW_UNPINNED=1). The pin must include
# packages/agent-catalog (@envoymesh/agent-catalog); the stager links it into
# node_modules so EnvoyCoder tsc -b works without a sibling checkout. After
# staging, check-bundle-resources.mjs must pass (daemon + harness skills)
# before build.
#
# Run this on Linux, from the EnvoyCoder checkout:
#   bash scripts/build-linux.sh
#
# Needs: git, Node.js >= 22, pnpm (or corepack), Rust, and the WebKit
# libraries Tauri links against. On Debian or Ubuntu that is:
#   sudo apt install libwebkit2gtk-4.1-dev build-essential libssl-dev \
#     libayatana-appindicator3-dev librsvg2-dev patchelf
#
# Output: release/envoydev-desktop-{version}-linux-{arch}.deb
#         release/envoydev-desktop-{version}-linux-{arch}.AppImage
# Override the folder with OUT_DIR=… (default: release).

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/${OUT_DIR:-release}"
if [ -f "$ROOT/VERSION" ]; then
  VERSION="$(tr -d '[:space:]' < "$ROOT/VERSION")"
else
  VERSION="$(node -p "require('$ROOT/package.json').version" 2>/dev/null || echo 0.0.0)"
fi

desktop_arch() {
  case "$(uname -m)" in
    arm64|aarch64) echo "arm64" ;;
    x86_64|amd64) echo "x64" ;;
    *) echo "unknown" ;;
  esac
}

if [ "$(uname -s)" != "Linux" ]; then
  echo "This script builds the Linux installer. Run it on Linux." >&2
  echo "Mac: scripts/build-desktop.sh    Windows: scripts/build-desktop.ps1" >&2
  exit 1
fi

echo "[1/3] Staging the daemon, Node, and the pinned Envoy Harness…"
node "$ROOT/scripts/stage-desktop-bundle.mjs"
node "$ROOT/scripts/check-bundle-resources.mjs"

echo "[2/3] Building the app and the installer…"
cd "$ROOT/apps/desktop"
if [ ! -x "$ROOT/node_modules/.bin/tauri" ]; then
  echo "The Tauri CLI is not installed. Run npm install in this checkout, then try again." >&2
  exit 1
fi
"$ROOT/node_modules/.bin/tauri" build --config src-tauri/tauri.conf.bundle.json --bundles deb,appimage

echo "[3/3] Publishing the packages to ${OUT#$ROOT/}/…"
mkdir -p "$OUT"
shopt -s nullglob
arch="$(desktop_arch)"
# Prefer the newest artifact per kind when prior target trees left more than one.
declare -A best_path best_m
for artifact in \
  "$ROOT"/apps/desktop/src-tauri/target/*/release/bundle/deb/*.deb \
  "$ROOT"/apps/desktop/src-tauri/target/release/bundle/deb/*.deb \
  "$ROOT"/apps/desktop/src-tauri/target/*/release/bundle/appimage/*.AppImage \
  "$ROOT"/apps/desktop/src-tauri/target/release/bundle/appimage/*.AppImage; do
  [ -f "$artifact" ] || continue
  base="$(basename "$artifact")"
  case "$base" in
    *.deb) kind=deb ;;
    *.AppImage) kind=AppImage ;;
    *) kind="${base##*.}" ;;
  esac
  m="$(stat -c '%Y' "$artifact" 2>/dev/null || echo 0)"
  if [ -z "${best_m[$kind]:-}" ] || [ "$m" -gt "${best_m[$kind]}" ]; then
    best_m[$kind]="$m"
    best_path[$kind]="$artifact"
  fi
done
copied=0
for kind in "${!best_path[@]}"; do
  versioned="envoydev-desktop-${VERSION}-linux-${arch}.${kind}"
  cp -f "${best_path[$kind]}" "$OUT/$versioned"
  echo "  $versioned (from ${best_path[$kind]#$ROOT/})"
  copied=$((copied + 1))
done
if [ "$copied" -eq 0 ]; then
  echo "The build finished, but no .deb or AppImage was found under apps/desktop/src-tauri/target." >&2
  exit 1
fi
# In-app update files. Drop any left from an earlier build of this version.
update_os="linux"
rm -f "$OUT/envoydev-desktop-${VERSION}-${update_os}-${arch}.app.tar.gz" \
  "$OUT/envoydev-desktop-${VERSION}-${update_os}-${arch}".*.sig
UPDATE_KEY="${TAURI_UPDATER_KEY_PATH:-${TAURI_UPDATER_KEY_DIR:-${HOME}/.tauri}/envoydev.key}"
RELEASE_TAG="${ENVOYDEV_RELEASE_TAG:-$VERSION}"
UPDATE_FILES_WRITTEN=0
if [ "${ENVOYDEV_UPDATE_FILES:-1}" = "0" ]; then
  echo "Skipping in-app update files (ENVOYDEV_UPDATE_FILES=0)."
elif [ "$update_os" = "linux" ] && compgen -G "$OUT/envoydev-desktop-${VERSION}-macos-*.dmg" >/dev/null; then
  echo "Skipping in-app update files: run scripts/release.sh on the Mac to include the .dmg."
elif [ -n "${TAURI_SIGNING_PRIVATE_KEY:-}" ] || [ -n "${TAURI_SIGNING_PRIVATE_KEY_PATH:-}" ] || [ -f "$UPDATE_KEY" ]; then
  echo "Preparing in-app update files..."
  if ! node "$ROOT/scripts/prepare-desktop-update.mjs" "$RELEASE_TAG" --dir "$OUT"; then
    rm -f "$OUT/latest.json"
    echo "error: could not prepare the in-app update files. The installer is in $OUT." >&2
    echo "  Fix the problem and rerun: node scripts/prepare-desktop-update.mjs $RELEASE_TAG --dir \"$OUT\"" >&2
    exit 1
  fi
  UPDATE_FILES_WRITTEN=1
  RELEASE_ARGS="$RELEASE_TAG"
  [ "$OUT" = "$ROOT/release" ] || RELEASE_ARGS="$RELEASE_TAG --dir \"$OUT\""
  echo "When every installer is in $OUT, run: scripts/release.sh $RELEASE_ARGS"
else
  echo "In-app update files skipped: no signing key at $UPDATE_KEY. See docs/desktop-update.md."
fi
[ "$UPDATE_FILES_WRITTEN" = "1" ] || rm -f "$OUT/latest.json"

echo "Done. The installer is in $OUT"
