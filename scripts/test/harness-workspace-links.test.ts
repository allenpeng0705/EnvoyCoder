import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, describe, expect, it } from "vitest"

import { restoreHarnessWorkspaceLinks } from "../lib/harness-workspace-links.mjs"

const dirs: string[] = []

function temp(): string {
  const dir = realpathSync(mkdtempSync(path.join(os.tmpdir(), "envoydev-harness-links-")))
  dirs.push(dir)
  return dir
}

function pkg(dir: string, name: string): string {
  mkdirSync(dir, { recursive: true })
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name }))
  return dir
}

function link(at: string, target: string): string {
  mkdirSync(path.dirname(at), { recursive: true })
  symlinkSync(target, at, "junction")
  return at
}

function stored(root: string, name: string, version: string): string {
  const dir = path.join(
    root,
    "node_modules",
    ".pnpm",
    `${name.replace("/", "+")}@${version}`,
    "node_modules",
  )
  return pkg(path.join(dir, name), name)
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

describe("harness workspace links", () => {
  it("links consumers to workspace packages so they see later build output", () => {
    const root = temp()
    const peerName = "@envoymesh/envoy-harness-peer"
    const coreName = "@envoymesh/envoy-harness"
    const peer = pkg(path.join(root, "packages", "envoy-harness-peer"), peerName)
    const core = pkg(path.join(root, "packages", "envoy-harness"), coreName)
    const adapter = pkg(
      path.join(root, "packages", "envoy-harness-adapter"),
      "@envoymesh/envoy-harness-adapter",
    )

    const peerCopy = stored(root, peerName, "file+packages+envoy-harness-peer_@oasiswww+browser@1.0.0")
    const coreCopy = stored(root, coreName, "file+packages+envoy-harness")
    const consumers = [
      link(path.join(adapter, "node_modules", peerName), peerCopy),
      link(path.join(root, "node_modules", peerName), peerCopy),
      link(path.resolve(coreCopy, "..", "envoy-harness-peer"), peerCopy),
      link(path.resolve(peerCopy, "..", "envoy-harness"), coreCopy),
    ]

    expect(restoreHarnessWorkspaceLinks(root)).toBe(4)
    mkdirSync(path.join(peer, "dist"))
    writeFileSync(path.join(peer, "dist", "index.d.ts"), "export {}")
    for (const consumer of consumers.slice(0, 3)) {
      expect(realpathSync(consumer)).toBe(peer)
      expect(readFileSync(path.join(consumer, "dist", "index.d.ts"), "utf8")).toBe("export {}")
    }
    expect(realpathSync(consumers[3])).toBe(core)
    expect(existsSync(path.join(peerCopy, "package.json"))).toBe(true)
    expect(restoreHarnessWorkspaceLinks(root)).toBe(0)
  })

  it("preserves existing workspace, external, registry, and missing dependencies", () => {
    const root = temp()
    const externalRoot = temp()
    const name = "@envoymesh/envoy-harness"
    const core = pkg(path.join(root, "packages", "envoy-harness"), name)
    const adapter = pkg(path.join(root, "packages", "adapter"), "@envoymesh/adapter")
    const registryUser = pkg(path.join(root, "packages", "registry-user"), "@envoymesh/registry-user")

    const direct = link(path.join(adapter, "node_modules", name), core)
    const external = pkg(path.join(externalRoot, "protocol"), "@envoymesh/protocol")
    const externalLink = link(path.join(adapter, "node_modules", "@envoymesh", "protocol"), external)
    const registry = stored(root, name, "0.3.0")
    const registryLink = link(path.join(registryUser, "node_modules", name), registry)
    const broken = link(
      path.join(root, "node_modules", name),
      path.join(root, "missing"),
    )

    expect(restoreHarnessWorkspaceLinks(root)).toBe(0)
    expect(realpathSync(direct)).toBe(core)
    expect(realpathSync(externalLink)).toBe(external)
    expect(realpathSync(registryLink)).toBe(registry)
    expect(existsSync(broken)).toBe(false)
    expect(existsSync(path.join(core, "node_modules"))).toBe(false)
  })

  it("does nothing when there is no pnpm virtual store", () => {
    const root = temp()
    pkg(path.join(root, "packages", "envoy-harness"), "@envoymesh/envoy-harness")
    expect(restoreHarnessWorkspaceLinks(root)).toBe(0)
  })
})
