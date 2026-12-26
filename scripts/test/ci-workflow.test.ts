/**
 * CI has to place the same siblings a developer clones. A workflow that only fetches EnvoyMesh
 * fails at `npm install` because `@envoymesh/agent-catalog` is a `file:` path into the harness.
 */
import { existsSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

import { describe, expect, it } from "vitest"

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..")

function workflow(name: string): string {
  return readFileSync(join(root, ".github", "workflows", name), "utf8")
}

describe("the CI workflow", () => {
  const ci = workflow("ci.yml")

  it("places EnvoyMesh and the pinned envoy-harness sibling before install", () => {
    expect(ci).toContain("https://github.com/allenpeng0705/EnvoyMesh.git")
    expect(ci).toContain("scripts/lib/harness-pin.mjs")
    expect(ci).toContain("checkoutHarnessCommit")
    expect(ci).toContain("pnpm --dir ../envoy-harness install")
    expect(ci).toContain("pnpm --dir ../envoy-harness run build")
    expect(ci.indexOf("Clone the mesh sibling")).toBeLessThan(
      ci.indexOf("Clone and build the harness sibling"),
    )
    // The mesh sibling runs `npm install` of its own; the product install is the later named step.
    expect(ci.indexOf("Clone and build the harness sibling")).toBeLessThan(
      ci.indexOf("- name: Install"),
    )
  })

  it("runs typecheck, the unit suite, the desktop bundle, and mobile translation provenance", () => {
    expect(ci).toContain('node-version: "22.19.0"')
    expect(ci).toContain("pnpm/action-setup@v4")
    expect(ci).toContain("npm run peers:check")
    expect(ci).toContain("npm run wiring:check")
    expect(ci).toContain("npm run docs:check")
    expect(ci).toContain("npx tsc -b && npx tsc -b tsconfig.unchecked.json")
    expect(ci).toContain("npm test")
    expect(ci).toContain("npm run build -w @envoydev/desktop")
    expect(ci).toContain("npm run l10n:check")
    expect(ci).toContain("npm run smoke")
    expect(ci).toContain("flutter analyze")
    expect(ci).toContain("flutter test")
  })

  it("clones EnvoyMesh before the mobile job resolves its path dependencies", () => {
    const mobile = ci.slice(ci.indexOf("  mobile:"))
    expect(mobile).toContain("https://github.com/allenpeng0705/EnvoyMesh.git")
    expect(mobile.indexOf("Clone the mesh sibling")).toBeLessThan(mobile.indexOf("flutter pub get"))
  })

  it("keeps the family document copies in the checkout CI analyses", () => {
    const ignore = readFileSync(join(root, ".gitignore"), "utf8")
    expect(ignore.split("\n").map((line) => line.trim())).not.toContain("/docs")
    for (const name of [
      "envoymesh-new-app-guide.md",
      "envoymesh-multi-product-design.md",
      "envoymesh-refactoring-plan.md",
    ]) {
      expect(existsSync(join(root, "docs", "family", name))).toBe(true)
    }
  })
})

describe("the release workflow", () => {
  it("shares one resolved set of harness and Oasis versions across packaging jobs", () => {
    const release = workflow("release.yml")
    expect(release).toContain("node scripts/resolve-packaging-versions.mjs --github-output")
    const stage = release.slice(release.indexOf("\n  stage:"), release.indexOf("\n  linux-install-smoke:"))
    const linux = release.slice(release.indexOf("\n  linux-install-smoke:"))
    for (const job of [stage, linux]) {
      expect(job).toContain("needs: resolve")
      expect(job).toContain("ENVOY_HARNESS_COMMIT: ${{ needs.resolve.outputs.harness }}")
      expect(job).toContain("ENVOY_OASIS_BROWSER_VERSION: ${{ needs.resolve.outputs.oasis_browser }}")
      expect(job).toContain(
        "ENVOY_OASIS_PLAYWRIGHT_VERSION: ${{ needs.resolve.outputs.oasis_playwright }}",
      )
    }
  })


  it("places the pinned harness sibling before npm install", () => {
    const release = workflow("release.yml")
    expect(release).toContain("checkoutHarnessCommit")
    expect(release.indexOf("Clone and build the harness sibling")).toBeLessThan(
      release.indexOf("- name: Install"),
    )
  })
})
