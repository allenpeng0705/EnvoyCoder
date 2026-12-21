/**
 * The pin is the only handle on which harness a build ships. A branch name or a short SHA
 * would let two artifacts of the same product tag carry two different runtimes.
 */
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

import {
  HARNESS_PIN_FILE,
  checkoutHarnessCommit,
  readHarnessCommit,
} from "../lib/harness-pin.mjs"

const FULL_COMMIT = /^[0-9a-f]{40}$/

describe("the Envoy Harness pin", () => {
  it("names one full commit", () => {
    const pinned = readFileSync(HARNESS_PIN_FILE, "utf8").trim()
    expect(pinned).toMatch(FULL_COMMIT)
    expect(readHarnessCommit({})).toMatchObject({
      commit: pinned,
      source: "pin",
    })
  })

  it("lets a full-commit override win, and refuses anything shorter", () => {
    const override = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
    expect(readHarnessCommit({ ENVOY_HARNESS_COMMIT: override })).toEqual({
      commit: override,
      from: "ENVOY_HARNESS_COMMIT",
      source: "override",
    })
    expect(() => readHarnessCommit({ ENVOY_HARNESS_COMMIT: "main" })).toThrow(/40-character commit/)
    expect(() => readHarnessCommit({ ENVOY_HARNESS_COMMIT: "e79db90" })).toThrow(/40-character commit/)
  })

  it("refuses to check out a branch name instead of a commit", () => {
    expect(() =>
      checkoutHarnessCommit({
        dest: "/tmp/envoydev-harness-pin-should-not-exist",
        url: "https://example.invalid/envoy-harness.git",
        commit: "main",
      }),
    ).toThrow(/non-commit/)
  })
})
