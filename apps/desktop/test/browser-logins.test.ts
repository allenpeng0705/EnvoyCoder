import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { coderPaths, type CoderPaths } from "@envoydev/host-bridge"
import { parseRpcParams } from "@envoydev/protocol"

import { deleteBrowserLogin, listBrowserLogins } from "../src/daemon/browser-logins.js"
import { externalOasisServers } from "../src/daemon/oasis-external.js"

let root: string
let paths: CoderPaths
let auth: string

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "envoydev-browser-logins-"))
  paths = coderPaths(root)
  auth = path.join(paths.stateDir, "agents", "envoy-harness", "oasis-auth")
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

async function save(dir: string, name: string, extra: Record<string, unknown> = {}): Promise<string> {
  await mkdir(path.join(auth, dir), { recursive: true })
  const file = path.join(auth, dir, `${name}.json`)
  await writeFile(file, JSON.stringify({
    version: 1,
    name,
    savedAt: 1000,
    expiresAt: Date.now() + 60_000,
    state: {
      cookies: [{ name: "sid", value: "cookie-secret", domain: ".example.com", path: "/" }],
      origins: [{ origin: "https://app.example.com", localStorage: [{ name: "token", value: "storage-secret" }] }],
    },
    ...extra,
  }))
  return file
}

describe("saved browser logins", () => {
  it("returns an empty list before any login is saved", async () => {
    expect(await listBrowserLogins(paths)).toEqual({ logins: [] })
  })

  it("lists metadata without credentials and deletes only the selected login", async () => {
    const a = "a".repeat(32)
    const b = "b".repeat(32)
    await save(a, "legacy")
    await save(b, "shared", { scope: "workspace", workspace: "/projects/app", savedAt: 2000 })

    const result = await listBrowserLogins(paths)
    expect(result.logins.map((login) => login.name)).toEqual(["shared", "legacy"])
    expect(result.logins[0]).toMatchObject({
      id: `${b}/shared.json`,
      scope: "workspace",
      workspace: "/projects/app",
      sites: ["app.example.com", "example.com"],
    })
    expect(result.logins[1]?.scope).toBe("session")
    expect(JSON.stringify(result)).not.toMatch(/cookie-secret|storage-secret/u)

    const remaining = await deleteBrowserLogin(paths, `${b}/shared.json`)
    expect(remaining.logins.map((login) => login.name)).toEqual(["legacy"])
    expect((await deleteBrowserLogin(paths, `${b}/shared.json`)).logins).toHaveLength(1)
  })

  it("rejects paths outside the login store and ignores symbolic links", async () => {
    const dir = "c".repeat(32)
    await mkdir(path.join(auth, dir), { recursive: true })
    const outside = path.join(root, "outside.json")
    await writeFile(outside, "{}")
    try {
      await symlink(outside, path.join(auth, dir, "link.json"))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EPERM") throw error
    }
    expect((await listBrowserLogins(paths)).logins).toEqual([])
    for (const id of ["../outside.json", `${dir}/../../outside.json`, "/etc/passwd"]) {
      await expect(deleteBrowserLogin(paths, id)).rejects.toThrow()
      expect(() => parseRpcParams("coder.deleteBrowserLogin", { id })).toThrow()
    }
    expect(parseRpcParams("coder.deleteBrowserLogin", { id: `${dir}/login.json` })).toEqual({
      id: `${dir}/login.json`,
    })
  })

  it("lets users delete a damaged saved login", async () => {
    const dir = "d".repeat(32)
    await mkdir(path.join(auth, dir), { recursive: true })
    await writeFile(path.join(auth, dir, "broken.json"), "not json")
    expect((await listBrowserLogins(paths)).logins).toMatchObject([{ name: "broken", sites: [] }])
    expect((await deleteBrowserLogin(paths, `${dir}/broken.json`)).logins).toEqual([])
  })
})

describe("browser sharing with other agents", () => {
  async function bundle(): Promise<{ env: NodeJS.ProcessEnv; entry: string; node: string }> {
    const bin = path.join(root, "bundle", "bin")
    const harness = path.join(root, "bundle", "envoy-harness")
    const write = async (file: string, content = "") => {
      await mkdir(path.dirname(file), { recursive: true })
      await writeFile(file, content)
    }
    await write(path.join(bin, "envoy-harness"))
    await write(path.join(bin, "envoy-harness.cmd"))
    await write(path.join(harness, "package.json"), "{}")
    const entry = path.join(harness, "dist", "cli", "oasis-mcp-stdio.js")
    await write(entry)
    for (const file of [
      "dist/protocol/session-policy-ops.js",
      "dist/tools/register-domain-tools.js",
      "dist/tools/builtin/browser/oasis-native-tool.js",
      "dist/tools/builtin/browser/oasis-runtime/native-oasis.mjs",
      "skills/oasis-browser/SKILL.md",
      "skills/oasis-native/SKILL.md",
    ]) await write(path.join(harness, file))
    await write(path.join(harness, "node_modules", "@oasiswww", "browser", "package.json"), "{}")
    for (const target of ["darwin-arm64", "darwin-x64", "win32-x64", "win32-arm64", "linux-x64", "linux-arm64", "linux-x64-gnu"]) {
      await write(path.join(harness, "node_modules", "@oasiswww", `browser-${target}`, "package.json"), "{}")
    }
    const node = path.join(root, "bundle", "node-runtime", "bin", "node")
    await write(node)
    return { env: { ENVOYDEV_BUNDLED_BIN: bin }, entry, node }
  }

  it("attaches the guarded bundled browser only after the user enables sharing", async () => {
    const { env, entry, node } = await bundle()
    const input = { agent: "cursor", cwd: root, stateDir: paths.stateDir, env }
    expect(externalOasisServers(input)).toEqual([])
    expect(externalOasisServers({ ...input, enabled: true })).toEqual([{
      name: "oasis",
      command: node,
      args: [entry, root, "workspace-write"],
      env: [{ name: "ENVOY_OASIS_AUTH_DIR", value: auth }],
    }])
    expect(externalOasisServers({ ...input, enabled: true, planMode: true })[0]?.args[2]).toBe("read-only")
    expect(externalOasisServers({ ...input, enabled: true, mode: "cursor#plan" })[0]?.args[2]).toBe("read-only")
  })

  it("skips the built-in harness, unsupported agents, disabled tools, and older builds", async () => {
    const { env, entry } = await bundle()
    const input = { agent: "cursor", cwd: root, stateDir: paths.stateDir, env, enabled: true }
    expect(externalOasisServers({ ...input, agent: "envoy-harness" })).toEqual([])
    expect(externalOasisServers({ ...input, agent: "factory-droid" })).toEqual([])
    expect(externalOasisServers({ ...input, env: { ...env, ENVOY_OASIS_MCP: "0" } })).toEqual([])
    expect(externalOasisServers({ ...input, env: { ...env, ENVOYDEV_OASIS_EXTERNAL: "0" } })).toEqual([])
    await rm(entry)
    expect(externalOasisServers(input)).toEqual([])
  })
})
