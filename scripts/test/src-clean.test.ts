/**
 * `check-src-clean` exists so emitted `.js` cannot shadow source. A handwritten ambient
 * `.d.ts` is source: the window's pairing-token alias is declared that way, and a gate
 * that treats every `.d.ts` as build output would fail a clean checkout.
 */
import { spawnSync } from "node:child_process"
import { existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

import { describe, expect, it } from "vitest"

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..")

describe("src-clean", () => {
  it("accepts the handwritten pairing-token declaration and rejects nothing else", () => {
    expect(existsSync(join(root, "apps/desktop/src/types/window-pairing-token.d.ts"))).toBe(true)
    const result = spawnSync(process.execPath, ["scripts/check-src-clean.mjs"], {
      cwd: root,
      encoding: "utf8",
    })
    expect(result.status).toBe(0)
    expect(result.stdout).toMatch(/src trees are clean/)
  })
})
