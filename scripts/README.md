# Packaging scripts

How to cut desktop installers and where mobile build docs live. Run each desktop
script **on that OS** from the EnvoyCoder checkout root after `npm install`.

Desktop product version is the one-line root **`VERSION`** file
(`npm run version:desktop -- 0.5.0`). Installers land in **`release/`**
(override with `OUT_DIR`).

```bash
npm install   # required once per checkout (esbuild, Tauri CLI, workspace links)
# EnvoyMesh sibling — build only the packages EnvoyDev links (not apps/node or apps/social):
#   cd ../EnvoyMesh && npm install && npx tsc -b packages/protocol packages/identity packages/vault packages/network packages/api packages/node-core packages/harness packages/host-connect packages/reuse-host
# packaging runs EnvoyCoder's `tsc -b` itself before the daemon bundle; or do it by hand:
npx tsc -b
```

## Desktop installers

Each script stages the daemon, a Node sidecar, and Envoy Harness, then runs the
Tauri bundle for that platform.

| OS | Command | Output |
|---|---|---|
| macOS | `bash scripts/build-desktop.sh` | `envoydev-desktop-{ver}-macos-{arch}.dmg` **and** `envoydev-desktop.dmg` |
| Windows | `.\scripts\build-desktop.ps1` | `envoydev-desktop-{ver}-windows-{arch}-setup.exe` **and** `envoydev-desktop.exe` |
| Linux | `bash scripts/build-linux.sh` | under `release/` (AppImage / deb as Tauri emits) |

Same naming pattern as EnvoyHome / EnvoyMesh: a versioned archive plus a stable
mirror for the fixed download URL.

### Use a local envoy-harness checkout

By default the stager resolves the latest commit on `envoy-harness` `main` and
the latest published `@oasiswww/browser` and `@oasiswww/playwright`. It records
the exact versions in `envoy-harness/build-info.json` inside the bundle. The
selected harness must include
`packages/agent-catalog` (`@envoymesh/agent-catalog`). After building that commit
the stager links that package into `node_modules` so EnvoyCoder `tsc -b` works
without a `../envoy-harness` sibling. If that clone fails (offline, private
repo, bad network) and `ENVOY_HARNESS_DIR` is unset, it automatically tries the
sibling folder `../envoy-harness` when that tree looks like a harness
checkout. Prefer an explicit path when you mean to skip the network.

The harness’s `pnpm` overrides are `link:../EnvoyMesh/packages/…`. A pin clone
under `build/cache/` therefore needs `build/cache/EnvoyMesh`; the stager
symlinks that to the family sibling `../EnvoyMesh` (which must already be built
for `protocol`, `identity`, and `agent-adapter`).

```bash
# macOS / Linux
ENVOY_HARNESS_DIR=../envoy-harness bash scripts/build-desktop.sh   # or build-linux.sh
```

```powershell
# Windows (PowerShell)
$env:ENVOY_HARNESS_DIR = "..\envoy-harness"
.\scripts\build-desktop.ps1
```

Needs **pnpm** (or Node’s **corepack**) on `PATH`. On Windows, prefer
`corepack enable` then `corepack prepare pnpm@10.0.0 --activate` so the shim sits
next to `node.exe`. The stager resolves `pnpm` / `npm` / `corepack` beside
`node.exe` and runs them without the `shell: true` + `C:\Program Files` split
(`'C:\Program' is not recognized`).

Other env knobs (see `stage-desktop-bundle.mjs` and `docs/upgrading.md` §1):
`ENVOY_HARNESS_COMMIT`, `ENVOY_HARNESS_USE_PIN=1`,
`ENVOY_OASIS_BROWSER_VERSION`, `ENVOY_OASIS_PLAYWRIGHT_VERSION`,
`ENVOY_HARNESS_REPO_URL`, `ENVOYDEV_NODE_VERSION`, `FETCH_NODE_SIDECAR=1`.
The Strata CLI is staged with the app (`scripts/fetch-strata-cli.mjs`, same URLs
as EnvoyHome). Model files are not. `ENVOYDEV_STRATA_FORCE=1` downloads it again.

### Prerequisites (desktop)

- Node.js ≥ 22, git, Rust toolchain
- pnpm or corepack (harness build)
- **macOS:** Xcode CLT; for a Gatekeeper-friendly DMG see signing below
- **Windows:** Visual Studio C++ build tools; run `build-desktop.ps1` in PowerShell.
  Step `[0/3]` checks Node ≥ 22, git, Rust (`cargo`/`rustc`, including
  `%USERPROFILE%\.cargo\bin`), and MSVC via `vswhere`, then runs `npm install`
  / installs `@tauri-apps/cli-win32-*-msvc` when the workspace or Tauri optional
  is incomplete. Host tools it cannot install fail with winget/URL hints.
  If the npm repair still fails: `Remove-Item -Recurse -Force node_modules; npm install`.
- **Linux:** usual Tauri Linux deps for your distro

### macOS signing / notarization

Release DMGs are **always signed**. Missing credentials abort the build.

1. Copy `sign-macos-release.env.example` → `sign-macos-release.env` (gitignored).
2. Fill the four Apple Developer ID exports (same values as EnvoyMesh are fine).
3. Run `bash scripts/build-desktop.sh`.

Staged Node/native addons and `EnvoyDev.app` are signed (Node needs JIT
entitlements in `macos-node.entitlements` — keep that plist **free of XML
comments**, or `codesign` embeds nothing and the packaged daemon dies with
“Daemon unreachable”). Family operator notes:
`../EnvoyMesh/docs/macos-mirror-signing.md`.

### Linux install smoke

After `bash scripts/build-linux.sh` has written a `.deb` or AppImage under `release/`:

```bash
bash scripts/smoke-linux-install.sh
```

Installs the `.deb` (or runs the AppImage) and checks the process stays up. Headless machines need
`xvfb-run`. The release workflow’s `linux-install-smoke` job runs the same pair on
`workflow_dispatch` only — tag CI does not `tauri build`.

### Related checks

```bash
node scripts/check-installer-scripts.mjs   # parsers accept build-desktop / build-linux / smoke-linux-install
node scripts/check-signing-path.mjs        # macOS requires Developer ID; Windows/Linux stay unsigned (no secrets)
node scripts/check-bundle-resources.mjs    # staged resources shape (daemon + harness skills + Oasis; no network)
bash scripts/smoke-linux-install.sh        # Linux: install .deb or run AppImage, process must start
```

`build-desktop.sh`, `build-desktop.ps1`, and `build-linux.sh` run the bundle-resources
check right after staging so a missing `envoy-harness/skills/` or Oasis runtime fails before Tauri
builds. Sibling harness fallback must match the commit selected for that build unless
`ENVOY_HARNESS_ALLOW_UNPINNED=1`.

## Mobile app

Not built by these installer scripts. Flutter app:

- Dev / run: [`apps/mobile/README.md`](../apps/mobile/README.md)
- Store listing / icons: [`apps/mobile/store-release/README.md`](../apps/mobile/store-release/README.md)

```bash
cd apps/mobile
flutter pub get
flutter test
flutter run
```

Presence gate from the repo root: `npm run mobile:check`.

## Release and in-app updates

Put every installer in `release/` on the Mac and run `scripts/release.sh`. It checks the files,
prepares the in-app update files and lists what to upload. See `docs/desktop-update.md`.
