#!/usr/bin/env bash
# After a Linux installer exists, install the .deb or run the AppImage and prove the process starts.
#
# This is the install-smoke entry point. It does not build: run `bash scripts/build-linux.sh` first
# (or point ARTIFACT at a .deb / AppImage). CI calls this from the release workflow's
# `linux-install-smoke` job on workflow_dispatch — unsigned, no Apple or Windows secrets.
#
# Usage (from the EnvoyCoder checkout, on Linux):
#   bash scripts/build-linux.sh
#   bash scripts/smoke-linux-install.sh
#   ARTIFACT=release/envoydev-desktop-0.6.1-linux-x64.deb bash scripts/smoke-linux-install.sh
#
# Env:
#   ARTIFACT       explicit .deb or AppImage (default: newest under release/, then the Tauri bundle tree)
#   SMOKE_TIMEOUT  seconds to wait for the process to appear (default: 20)
#   START_WAIT     seconds the process must stay alive after it appears (default: 5)
#
# A GUI needs a display. When DISPLAY is empty this script re-execs under xvfb-run if that tool
# is installed. AppImage uses --appimage-extract-and-run when FUSE is missing.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SMOKE_TIMEOUT="${SMOKE_TIMEOUT:-20}"
START_WAIT="${START_WAIT:-5}"

if [ "$(uname -s)" != "Linux" ]; then
  echo "This script smoke-tests a Linux install. Run it on Linux." >&2
  echo "Build first: bash scripts/build-linux.sh" >&2
  exit 1
fi

# Headless CI has no DISPLAY. xvfb-run is the display; without it the process would start and die
# on "cannot open display", which is not an install failure.
if [ -z "${DISPLAY:-}" ] && [ "${SMOKE_LINUX_XVFB:-}" != "1" ]; then
  if command -v xvfb-run >/dev/null 2>&1; then
    export SMOKE_LINUX_XVFB=1
    exec xvfb-run -a bash "$0" "$@"
  fi
  echo "No DISPLAY and xvfb-run is not installed. Install xvfb, or run on a desktop session." >&2
  exit 1
fi

newest_artifact() {
  local best="" best_m=0 candidate m
  shopt -s nullglob
  for candidate in \
    "$ROOT"/release/envoydev-desktop-*-linux-*.deb \
    "$ROOT"/release/envoydev-desktop-*-linux-*.AppImage \
    "$ROOT"/apps/desktop/src-tauri/target/*/release/bundle/deb/*.deb \
    "$ROOT"/apps/desktop/src-tauri/target/release/bundle/deb/*.deb \
    "$ROOT"/apps/desktop/src-tauri/target/*/release/bundle/appimage/*.AppImage \
    "$ROOT"/apps/desktop/src-tauri/target/release/bundle/appimage/*.AppImage; do
    [ -f "$candidate" ] || continue
    m="$(stat -c '%Y' "$candidate" 2>/dev/null || echo 0)"
    if [ "$m" -gt "$best_m" ]; then
      best_m="$m"
      best="$candidate"
    fi
  done
  # Prefer the newest .deb when any exist: dpkg is the install path, and the last glob match
  # is not necessarily the package this build just wrote.
  local deb="" deb_m=0
  for candidate in \
    "$ROOT"/release/envoydev-desktop-*-linux-*.deb \
    "$ROOT"/apps/desktop/src-tauri/target/*/release/bundle/deb/*.deb \
    "$ROOT"/apps/desktop/src-tauri/target/release/bundle/deb/*.deb; do
    [ -f "$candidate" ] || continue
    m="$(stat -c '%Y' "$candidate" 2>/dev/null || echo 0)"
    if [ "$m" -gt "$deb_m" ]; then
      deb_m="$m"
      deb="$candidate"
    fi
  done
  if [ -n "${ARTIFACT:-}" ]; then
    echo "$ARTIFACT"
  elif [ -n "$deb" ]; then
    echo "$deb"
  else
    echo "$best"
  fi
}

ARTIFACT_PATH="$(newest_artifact)"
if [ -z "$ARTIFACT_PATH" ] || [ ! -f "$ARTIFACT_PATH" ]; then
  echo "No Linux .deb or AppImage found. Run bash scripts/build-linux.sh first," >&2
  echo "or set ARTIFACT to the package path." >&2
  exit 1
fi

echo "Smoke artifact: ${ARTIFACT_PATH#$ROOT/}"

LAUNCH=()
CLEANUP_DEB=""

case "$ARTIFACT_PATH" in
  *.deb)
    if ! command -v dpkg >/dev/null 2>&1; then
      echo "dpkg is required to install a .deb." >&2
      exit 1
    fi
    echo "Installing the .deb…"
    if [ "$(id -u)" -eq 0 ]; then
      dpkg -i "$ARTIFACT_PATH" || apt-get install -f -y
    else
      sudo dpkg -i "$ARTIFACT_PATH" || sudo apt-get install -f -y
    fi
    pkg="$(dpkg-deb -f "$ARTIFACT_PATH" Package)"
    CLEANUP_DEB="$pkg"
    bin=""
    # Prefer the names this product actually installs. The first executable under /usr/bin is
    # not necessarily the app — a helper binary would make the smoke look green while the
    # window never started.
    for candidate in /usr/bin/envoydev /usr/bin/EnvoyDev; do
      if [ -x "$candidate" ]; then bin="$candidate"; break; fi
    done
    if [ -z "$bin" ]; then
      while IFS= read -r line; do
        case "$(basename "$line")" in
          envoydev|EnvoyDev)
            if [ -x "$line" ]; then bin="$line"; break; fi
            ;;
        esac
      done < <(dpkg -L "$pkg")
    fi
    if [ -z "$bin" ]; then
      echo "Installed $pkg, but no executable was found under /usr/bin." >&2
      exit 1
    fi
    LAUNCH=("$bin")
    ;;
  *.AppImage)
    chmod +x "$ARTIFACT_PATH"
    if [ -e /dev/fuse ] && command -v fusermount >/dev/null 2>&1; then
      LAUNCH=("$ARTIFACT_PATH")
    else
      # GitHub-hosted Ubuntu often has no FUSE; extract-and-run still starts the payload.
      LAUNCH=("$ARTIFACT_PATH" --appimage-extract-and-run)
    fi
    ;;
  *)
    echo "ARTIFACT must be a .deb or an AppImage: $ARTIFACT_PATH" >&2
    exit 1
    ;;
esac

echo "Launching: ${LAUNCH[*]}"
"${LAUNCH[@]}" >/tmp/envoydev-linux-smoke.log 2>&1 &
pid=$!

cleanup() {
  if kill -0 "$pid" 2>/dev/null; then
    kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
  fi
  if [ -n "$CLEANUP_DEB" ]; then
    if [ "$(id -u)" -eq 0 ]; then
      dpkg -r "$CLEANUP_DEB" >/dev/null 2>&1 || true
    else
      sudo dpkg -r "$CLEANUP_DEB" >/dev/null 2>&1 || true
    fi
  fi
}
trap cleanup EXIT

appeared=0
deadline=$((SECONDS + SMOKE_TIMEOUT))
while [ "$SECONDS" -lt "$deadline" ]; do
  if kill -0 "$pid" 2>/dev/null; then
    appeared=1
    break
  fi
  sleep 0.2
done

if [ "$appeared" -ne 1 ]; then
  echo "The packaged app did not stay running within ${SMOKE_TIMEOUT}s." >&2
  echo "--- launch log ---" >&2
  cat /tmp/envoydev-linux-smoke.log >&2 || true
  exit 1
fi

sleep "$START_WAIT"
if ! kill -0 "$pid" 2>/dev/null; then
  echo "The packaged app started, then exited within ${START_WAIT}s." >&2
  echo "--- launch log ---" >&2
  cat /tmp/envoydev-linux-smoke.log >&2 || true
  exit 1
fi

echo "Linux install smoke OK — process ${pid} stayed up for ${START_WAIT}s"
