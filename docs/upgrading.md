# Upgrading EnvoyDev dependencies

How to move the mesh layer and the Envoy Harness pin. External agent CLIs are
the user’s installs — we probe them at runtime and do not pin them here.

## 1. Why a pin for Envoy Harness

The packaged desktop app **stages a built harness** at package time
(`scripts/stage-desktop-bundle.mjs`). An installed EnvoyDev therefore carries
the agent runtime it was built with.

Harness packages may share a semver (e.g. `0.3.0`) or placeholders; **a version
number alone does not identify a unique revision.** Cloning `main` HEAD at
package time would also let two builds of the same product tag ship two different
runtimes with nothing in the artifact to say so.

`scripts/envoy-harness.pin` is the handle: one line, the full 40-character
commit. Settings → Agents shows that version next to a short pin (`0.3.0 · pin
aa649bd`) for humans; release notes and reproducible builds use the full commit.

`ENVOY_HARNESS_COMMIT` overrides the pin for a one-off build (RC, bisect).
`ENVOY_HARNESS_DIR` uses a local checkout without resetting it.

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
