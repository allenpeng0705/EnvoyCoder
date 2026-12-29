import { spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const script = readFileSync(new URL("../build-desktop.ps1", import.meta.url), "utf8")
const picker = /^function Get-TauriWinNativePkg \{[\s\S]*?^\}/m.exec(script)?.[0] ?? ""
const shell = ["pwsh", "powershell.exe"].find(
  (name) => spawnSync(name, ["-NoProfile", "-Command", "exit 0"]).status === 0,
)

describe("Windows Tauri binding selection", () => {
  it("follows Node's architecture", () => {
    expect(picker).toContain('node -p "process.arch"')
    expect(picker).not.toContain("$env:PROCESSOR_ARCHITECTURE")
  })

  it.skipIf(!shell)("picks the x64 binding from a 32-bit PowerShell", () => {
    const body = `$env:PROCESSOR_ARCHITECTURE = "x86"
function node { "x64" }
${picker}
Get-TauriWinNativePkg`
    const result = spawnSync(shell!, ["-NoProfile", "-NonInteractive", "-Command", body], { encoding: "utf8" })
    expect(result.status, result.stderr).toBe(0)
    expect(result.stdout.trim()).toBe("@tauri-apps/cli-win32-x64-msvc")
  })
})
