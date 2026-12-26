# Release notes

Fill this in at tag time. An artifact that cannot name its family commit is an artifact nobody can
debug six months later (`docs/envoymesh-integration.md`).

| Field | Value |
|---|---|
| VERSION | `VERSION` file (desktop) |
| EnvoyMesh commit | `<40-char SHA of the sibling ../EnvoyMesh checkout this build linked>` |
| Envoy Harness and Oasis | `apps/desktop/src-tauri/resources/envoy-harness/build-info.json` after packaging |

Packaging automatically selects the latest Envoy Harness and Oasis versions.
Copy the actual shipped versions from the bundle's `build-info.json` into the
release notes. The development and CI baseline is `scripts/envoy-harness.pin`:

```
7ce1e27ac6279e0aae2ffe587eb82e066760ef5f
```

## Installers

| Platform | Builder | Signing | CI install smoke |
|---|---|---|---|
| macOS | `scripts/build-desktop.sh` | **Signed locally** — Developer ID required; missing credentials abort the build. Notarization uses the same Apple env. CI does not hold those secrets. | Not in tag CI |
| Windows | `scripts/build-desktop.ps1` | **Unsigned** — no Authenticode | Not in tag CI |
| Linux | `scripts/build-linux.sh` | **Unsigned** | Script: `scripts/smoke-linux-install.sh`. Release workflow runs the Linux build + smoke on **workflow_dispatch** only. Tag CI stages the bundle and checks the signing path; it does not launch the packaged app. |

## Checks that belong in the notes

```bash
node scripts/check-signing-path.mjs
node scripts/check-installer-scripts.mjs
# after a Linux build:
bash scripts/smoke-linux-install.sh
```

## What this release is not

* Not a notarized CI pipeline.
* Not Windows Authenticode.
* Not a macOS or Windows install-and-launch smoke in GitHub Actions.
