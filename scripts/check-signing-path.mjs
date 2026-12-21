/**
 * The signing path, checked from files — no Apple, Windows, or Linux secrets.
 *
 * macOS release DMGs are signed locally: `build-desktop.sh` calls `require_apple_signing_env` and
 * refuses placeholders. Windows and Linux builders stay unsigned, and the docs that describe them
 * have to stay honest about that. This gate reads the scripts and the env *example*; it never
 * opens `sign-macos-release.env` (gitignored, and it would hold real credentials).
 *
 * Usage: `node scripts/check-signing-path.mjs`
 */

import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

const failures = []

function fail(message) {
  failures.push(message)
}

function read(relative) {
  const file = path.join(root, relative)
  if (!existsSync(file)) {
    fail(`${relative} is missing`)
    return ""
  }
  return readFileSync(file, "utf8")
}

const MACOS_SCRIPTS = [
  "scripts/build-desktop.sh",
  "scripts/sign-macos-app-bundle.sh",
  "scripts/sign-macos-staged-resources.sh",
  "scripts/codesign-macos-lib.sh",
]

for (const relative of MACOS_SCRIPTS) {
  if (!existsSync(path.join(root, relative))) fail(`${relative} is missing`)
}

const buildDesktop = read("scripts/build-desktop.sh")
if (buildDesktop && !/require_apple_signing_env\s*\(\)/.test(buildDesktop)) {
  fail("scripts/build-desktop.sh no longer defines require_apple_signing_env")
}
if (buildDesktop && !/^require_apple_signing_env$/m.test(buildDesktop)) {
  fail("scripts/build-desktop.sh never calls require_apple_signing_env")
}

const example = read("scripts/sign-macos-release.env.example")
const APPLE_VARS = ["APPLE_SIGNING_IDENTITY", "APPLE_ID", "APPLE_PASSWORD", "APPLE_TEAM_ID"]
for (const name of APPLE_VARS) {
  if (example && !example.includes(name)) {
    fail(`scripts/sign-macos-release.env.example does not list ${name}`)
  }
}

const UNSIGNED_MARKERS = [
  /Authenticode/i,
  /\bsigntool\b/i,
  /Set-AuthenticodeSignature/i,
  /\bnotariz/i,
  /\bAPPLE_SIGNING_IDENTITY\b/,
  /\bAPPLE_TEAM_ID\b/,
]

function assertUnsigned(relative, text) {
  if (!text) return
  for (const marker of UNSIGNED_MARKERS) {
    if (marker.test(text)) {
      fail(`${relative} matches ${marker} — Windows/Linux builders are documented as unsigned`)
    }
  }
}

assertUnsigned("scripts/build-desktop.ps1", read("scripts/build-desktop.ps1"))
assertUnsigned("scripts/build-linux.sh", read("scripts/build-linux.sh"))

const smoke = "scripts/smoke-linux-install.sh"
if (!existsSync(path.join(root, smoke))) {
  fail(`${smoke} is missing (Linux install-smoke entry point)`)
}

if (failures.length > 0) {
  console.error("signing path:")
  for (const message of failures) console.error(`  FAIL ${message}`)
  process.exit(1)
}

console.log("signing path OK — macOS scripts require Developer ID; Windows/Linux builders stay unsigned")
