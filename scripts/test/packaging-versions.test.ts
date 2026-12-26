import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"

import { oasisNativePackageName } from "../lib/oasis-runtime.mjs"
import {
  applyOasisVersions,
  buildInfoProblem,
  latestHarnessCommit,
  latestOasisVersion,
  resolvePackagingHarness,
  resolvePackagingOasis,
  updateHarnessOasisManifest,
  writeBuildInfo,
} from "../lib/packaging-versions.mjs"

const commit = "a".repeat(40)
const older = "b".repeat(40)
const dirs: string[] = []

function temp(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "envoydev-packaging-"))
  dirs.push(dir)
  return dir
}

function json(file: string, value: unknown): void {
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(value))
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

describe("packaging version resolution", () => {
  it("resolves the full commit at the head of main", () => {
    const spawn = vi.fn(() => ({ status: 0, stdout: `${commit}\trefs/heads/main\n`, stderr: "" }))
    expect(latestHarnessCommit("https://example.invalid/harness.git", spawn)).toBe(commit)
    expect(spawn.mock.calls[0]).toBeDefined()
    expect(
      resolvePackagingHarness({}, { url: "repo", latest: () => commit }),
    ).toMatchObject({ commit, source: "latest" })
  })

  it("fails when the latest harness commit cannot be resolved", () => {
    expect(() =>
      latestHarnessCommit("repo", () => ({ status: 128, stdout: "", stderr: "offline" })),
    ).toThrow(/offline/)
    expect(() =>
      latestHarnessCommit("repo", () => ({ status: 0, stdout: "abc\trefs/heads/main\n", stderr: "" })),
    ).toThrow(/full commit/)
  })

  it("reads the public registry latest tag, including prereleases", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ latest: "0.1.0-prealpha.18" })))
    await expect(latestOasisVersion("@oasiswww/browser", fetchImpl as typeof fetch)).resolves.toBe(
      "0.1.0-prealpha.18",
    )
    expect(fetchImpl.mock.calls[0]).toEqual([
      "https://registry.npmjs.org/-/package/%40oasiswww%2Fbrowser/dist-tags",
      expect.anything(),
    ])
  })

  it("fails when npm is unavailable or returns no exact version", async () => {
    const unavailable = async () => new Response("", { status: 503 })
    await expect(latestOasisVersion("@oasiswww/browser", unavailable as typeof fetch)).rejects.toThrow(
      /HTTP 503/,
    )
    const missing = async () => new Response(JSON.stringify({ next: "1.0.0" }))
    await expect(latestOasisVersion("@oasiswww/browser", missing as typeof fetch)).rejects.toThrow(
      /not an exact version/,
    )
  })

  it("selects the latest versions of both Oasis packages by default", async () => {
    const latest = vi.fn(async (name: string) =>
      name === "@oasiswww/browser" ? "0.2.0" : "0.3.0",
    )
    await expect(resolvePackagingOasis({}, { latest })).resolves.toEqual({
      "@oasiswww/browser": "0.2.0",
      "@oasiswww/playwright": "0.3.0",
    })
  })

  it("keeps explicit harness selections reproducible", async () => {
    const latest = vi.fn(async () => {
      throw new Error("should not query the network")
    })
    expect(
      resolvePackagingHarness({ ENVOY_HARNESS_COMMIT: older }, { latest: () => commit }),
    ).toMatchObject({ commit: older, source: "override" })
    expect(resolvePackagingHarness({ ENVOY_HARNESS_USE_PIN: "1" }).source).toBe("pin")
    for (const env of [
      { ENVOY_HARNESS_COMMIT: older },
      { ENVOY_HARNESS_DIR: "/local/harness" },
      { ENVOY_HARNESS_USE_PIN: "1" },
    ]) {
      await expect(resolvePackagingOasis(env, { latest })).resolves.toEqual({})
    }
  })

  it("uses the exact Oasis versions shared by the release workflow", async () => {
    await expect(
      resolvePackagingOasis(
        {
          ENVOY_HARNESS_COMMIT: commit,
          ENVOY_OASIS_BROWSER_VERSION: "0.1.0-prealpha.18",
          ENVOY_OASIS_PLAYWRIGHT_VERSION: "0.1.0-prealpha.18",
        },
        {
          latest: async () => {
            throw new Error("should not query the network")
          },
        },
      ),
    ).resolves.toEqual({
      "@oasiswww/browser": "0.1.0-prealpha.18",
      "@oasiswww/playwright": "0.1.0-prealpha.18",
    })
    await expect(
      resolvePackagingOasis({ ENVOY_OASIS_BROWSER_VERSION: "latest" }),
    ).rejects.toThrow(/not an exact version/)
  })

  it("updates every Oasis declaration in the build checkout", () => {
    const source = temp()
    const file = path.join(source, "packages", "envoy-harness", "package.json")
    json(file, {
      dependencies: { "@oasiswww/browser": "0.1.0", yaml: "^2.0.0" },
      optionalDependencies: { "@oasiswww/playwright": "0.1.0" },
      peerDependencies: { "@oasiswww/browser": "0.1.0", "@oasiswww/playwright": "0.1.0" },
      devDependencies: { "@oasiswww/browser": "0.1.0" },
    })
    const versions = { "@oasiswww/browser": "0.2.0", "@oasiswww/playwright": "0.3.0" }
    expect(updateHarnessOasisManifest(source, versions)).toBe(true)
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual({
      dependencies: { "@oasiswww/browser": "0.2.0", yaml: "^2.0.0" },
      optionalDependencies: { "@oasiswww/playwright": "0.3.0" },
      peerDependencies: { "@oasiswww/browser": "0.2.0", "@oasiswww/playwright": "0.3.0" },
      devDependencies: { "@oasiswww/browser": "0.2.0" },
    })
    expect(updateHarnessOasisManifest(source, versions)).toBe(false)
    expect(() => applyOasisVersions({}, { "@oasiswww/browser": "^1.0.0" })).toThrow()
  })
})

describe("bundled version record", () => {
  function bundle(): string {
    const dest = temp()
    const native = oasisNativePackageName()
    json(path.join(dest, "package.json"), {
      version: "0.4.0",
      dependencies: {
        "@oasiswww/browser": "0.2.0",
        "@oasiswww/playwright": "0.3.0",
        "playwright-core": ">=1.49.0",
      },
    })
    json(path.join(dest, "node_modules", "@oasiswww", "browser", "package.json"), {
      name: "@oasiswww/browser",
      version: "0.2.0",
      optionalDependencies: native ? { [native]: "0.1.0" } : {},
    })
    if (native) {
      json(path.join(dest, "node_modules", ...native.split("/"), "package.json"), {
        name: native,
        version: "0.1.0",
      })
    }
    json(path.join(dest, "node_modules", "@oasiswww", "playwright", "package.json"), {
      name: "@oasiswww/playwright",
      version: "0.3.0",
      exports: { ".": { import: "./index.js" } },
    })
    json(path.join(dest, "node_modules", "playwright-core", "package.json"), {
      name: "playwright-core",
      version: "1.50.0",
    })
    return dest
  }

  it("records and verifies the versions actually installed", () => {
    const dest = bundle()
    const info = writeBuildInfo(dest, { commit, source: "latest" })
    expect(info.harness.commit).toBe(commit)
    expect(info.oasis["@oasiswww/browser"]).toBe("0.2.0")
    expect(info.oasis["@oasiswww/playwright"]).toBe("0.3.0")
    expect(buildInfoProblem(dest, {})).toBeUndefined()
    expect(buildInfoProblem(dest, { ENVOY_HARNESS_COMMIT: older })).toMatch(/ENVOY_HARNESS_COMMIT/)
    expect(
      buildInfoProblem(dest, { ENVOY_OASIS_BROWSER_VERSION: "0.4.0" }),
    ).toMatch(/ENVOY_OASIS_BROWSER_VERSION/)
  })

  it("rejects missing or changed bundled dependencies", () => {
    const dest = bundle()
    expect(buildInfoProblem(dest, {})).toMatch(/build-info.json is missing/)
    writeBuildInfo(dest, { commit, source: "latest" })
    const playwright = path.join(dest, "node_modules", "@oasiswww", "playwright", "package.json")
    json(playwright, { name: "@oasiswww/playwright", version: "0.1.0" })
    expect(() => writeBuildInfo(dest, { commit, source: "latest" })).toThrow(/bundle requested/)
    expect(buildInfoProblem(dest, {})).toMatch(/@oasiswww\/playwright/)
    rmSync(path.dirname(playwright), { recursive: true })
    expect(buildInfoProblem(dest, {})).toMatch(/not installed/)
  })
})
