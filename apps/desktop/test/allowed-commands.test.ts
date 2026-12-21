import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { afterEach, describe, expect, it } from "vitest"

import {
  allowChoiceId,
  approvalSubject,
  choiceAllows,
  choiceIsAllowAlways,
  isCommandAllowed,
  permissionMemoryKey,
  rememberCommand,
} from "../src/daemon/allowed-commands.js"

describe("a command the person already allowed", () => {
  const dirs: string[] = []
  afterEach(async () => {
    await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })))
  })

  it("names a command, and a file write, and nothing it cannot tell apart", () => {
    expect(permissionMemoryKey({ toolName: "bash", args: { command: "  npm   test  " } })).toBe(
      "command\tnpm test",
    )
    expect(permissionMemoryKey({ toolName: "bash", args: { command: "npm test --watch" } })).not.toBe(
      permissionMemoryKey({ toolName: "bash", args: { command: "npm test" } }),
    )
    expect(permissionMemoryKey({ toolName: "write_file", args: { path: "src/a.ts", content: "x" } })).toBe(
      "file\twrite_file\tsrc/a.ts",
    )
    expect(permissionMemoryKey({ toolName: "bash", args: {} })).toBeUndefined()
  })

  it("names pathless tools by a specific fingerprint, never the bare tool", () => {
    const patch = ["*** Update File: src/a.ts", "-old", "+new", "*** Update File: src/b.ts", "-x", "+y"].join(
      "\n",
    )
    expect(permissionMemoryKey({ toolName: "apply_patch", args: { patch } })).toBe(
      "patch\tsrc/a.ts|src/b.ts",
    )
    expect(permissionMemoryKey({ toolName: "apply_patch", args: { patch: "not a real patch" } })).toMatch(
      /^patch\t[0-9a-f]{32}$/,
    )
    expect(permissionMemoryKey({ toolName: "apply_patch", args: {} })).toBeUndefined()
    expect(permissionMemoryKey({ toolName: "glob", args: { pattern: "**/*.ts", path: "src" } })).toBe(
      "glob\t**/*.ts\tsrc",
    )
    expect(permissionMemoryKey({ toolName: "glob", args: { pattern: "**/*.ts" } })).toBe("glob\t**/*.ts\t")
    expect(permissionMemoryKey({ toolName: "glob", args: {} })).toBeUndefined()
    expect(
      permissionMemoryKey({
        toolName: "grep",
        args: { pattern: "TODO", path: "apps", glob: "*.ts" },
      }),
    ).toBe("grep\tTODO\tapps\t*.ts")
  })

  it("remembers the command for that project only", async () => {
    const stateDir = await mkdtemp(join(tmpdir(), "envoydev-allowed-"))
    dirs.push(stateDir)
    const key = "command\tnpm test"
    expect(await isCommandAllowed(stateDir, "/repo", key)).toBe(false)
    await rememberCommand(stateDir, "/repo", key)
    expect(await isCommandAllowed(stateDir, "/repo", key)).toBe(true)
    expect(await isCommandAllowed(stateDir, "/other", key)).toBe(false)
    expect(await isCommandAllowed(stateDir, "/repo", "command\tnpm run build")).toBe(false)
  })

  it("remembers a glob fingerprint without allowing a different pattern", async () => {
    const stateDir = await mkdtemp(join(tmpdir(), "envoydev-allowed-"))
    dirs.push(stateDir)
    const key = permissionMemoryKey({ toolName: "glob", args: { pattern: "**/*.ts", path: "src" } })
    expect(key).toBe("glob\t**/*.ts\tsrc")
    await rememberCommand(stateDir, "/repo", key!)
    expect(await isCommandAllowed(stateDir, "/repo", key!)).toBe(true)
    expect(
      await isCommandAllowed(
        stateDir,
        "/repo",
        permissionMemoryKey({ toolName: "glob", args: { pattern: "**/*.js", path: "src" } })!,
      ),
    ).toBe(false)
  })

  it("surfaces the command or path for an approval card", () => {
    expect(approvalSubject({ command: "  npm   test  " })).toBe("npm test")
    expect(approvalSubject({ path: "src/a.ts", content: "x".repeat(500) })).toBe("src/a.ts")
    expect(approvalSubject({ file_path: "/tmp/out" })).toBe("/tmp/out")
    expect(approvalSubject({ pattern: "**/*.ts" })).toBe("**/*.ts")
    expect(
      approvalSubject({
        patch: ["*** Update File: src/a.ts", "-a", "+b", "*** Update File: src/b.ts", "-c", "+d"].join("\n"),
      }),
    ).toBe("src/a.ts (+1 more)")
    expect(approvalSubject({})).toBeUndefined()
    expect(approvalSubject({ command: "x".repeat(300) })?.endsWith("…")).toBe(true)
  })

  it("treats Allow once as allow, and Reject as not", () => {
    const options = [
      { optionId: "allow-once", kind: "allow_once" },
      { optionId: "reject-once", kind: "reject_once" },
    ]
    expect(allowChoiceId(options)).toBe("allow-once")
    expect(choiceAllows(options, "allow-once")).toBe(true)
    expect(choiceAllows(options, "reject-once")).toBe(false)
    expect(allowChoiceId(undefined)).toBe("allow")
    expect(choiceAllows(undefined, "deny")).toBe(false)
  })

  it("prefers Always allow when both once and always are offered", () => {
    const options = [
      { optionId: "allow-once", kind: "allow_once" },
      { optionId: "allow-always", kind: "allow_always" },
      { optionId: "reject-once", kind: "reject_once" },
    ]
    expect(allowChoiceId(options)).toBe("allow-always")
    expect(choiceIsAllowAlways(options, "allow-always")).toBe(true)
    expect(choiceIsAllowAlways(options, "allow-once")).toBe(false)
  })
})
