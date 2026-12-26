# Upgrading EnvoyDev dependencies

How to move the mesh layer and the Envoy Harness pin. External agent CLIs are
the user’s installs — we probe them at runtime and do not pin them here.

## 1. Which Envoy Harness a package ships

The packaged desktop app **stages a built harness** at package time
(`scripts/stage-desktop-bundle.mjs`). An installed EnvoyDev therefore carries
the agent runtime it was built with.

Desktop packaging resolves the latest commit on `envoy-harness` `main` and the
latest published `@oasiswww/browser` and `@oasiswww/playwright` versions at the
start of each build. The selected Oasis version determines its native platform
package. The bundle records the exact versions in
`envoy-harness/build-info.json`, and packaging checks that Oasis can open a local
page. The release workflow resolves these versions once and shares them across
macOS, Windows, and Linux. If Git cannot resolve the latest harness commit,
packaging checks the GitHub API and retries Git. The selected commit can then be
copied from the previous packaging cache or the sibling harness checkout when
either contains that exact commit. If the latest versions cannot be resolved,
packaging fails.

Harness packages may share a semver (e.g. `0.4.0`); the full commit identifies
the revision. `scripts/envoy-harness.pin` remains the development and CI
baseline: one line, the full 40-character commit. Settings → Agents shows the
bundled commit in an installed app and this development pin otherwise.

To rebuild a specific version:

- `ENVOY_HARNESS_COMMIT=<full sha>` builds that commit (RC, bisect).
- `ENVOY_HARNESS_USE_PIN=1` builds the commit in `scripts/envoy-harness.pin`.
- `ENVOY_HARNESS_DIR` uses a local checkout without resetting it.

These explicit harness selections use the Oasis versions declared by that
harness. Set `ENVOY_OASIS_BROWSER_VERSION` and
`ENVOY_OASIS_PLAYWRIGHT_VERSION` to exact versions to override either one.

## 2. Mesh layer (linked EnvoyMesh packages)

```bash
npm run upgrade:mesh -- --verify
# or by hand: pull ../EnvoyMesh, npm install there, npx tsc -b the linked packages,
# then here: npm install && npm run gates && npm run smoke
```

**The rebuild is the upgrade:** `node_modules` is a symlink, so sources change
when you pull, while the code we import is their `dist/`.

## 3. Envoy Harness (peer clone, design D4)

1. Update the sibling checkout to the commit you intend to ship  
   (`cd ../envoy-harness && git fetch && git checkout <sha>`).
2. Write that full SHA into `scripts/envoy-harness.pin`.
3. Build the harness (root script = topo order; **not** `pnpm -r run build`):

   ```bash
   cd ../envoy-harness && pnpm install && pnpm run build
   ```

4. Back here: `npm run peers:check` (and before a release: `gates` + `smoke`).

Never take the harness through EnvoyMesh’s link, and never vendor it inside this
repo: its workspace overrides point at `../EnvoyMesh/packages/*`.

## 4. Before a release

- `npm run upgrade:mesh -- --commit <sha> --verify` when shipping a mesh bump  
- `npm run docs:check -- --strict`  
- Record the **EnvoyMesh** and **envoy-harness** commits in the release notes  
  (not only package versions)
