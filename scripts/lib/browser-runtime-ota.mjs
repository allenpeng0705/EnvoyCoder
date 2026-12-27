/**
 * Browser runtime OTA — manifest fetch/compare/verify (EnvoyCoder + EnvoyHome).
 * Keep in sync with EnvoyHome `scripts/lib/browser-runtime-ota.mjs`.
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export const CHANNEL_ID = "envoy-harness-runtime";
export const RUNTIME_API_VERSION = 1;
export const MANIFEST_SCHEMA_VERSION = 1;

export const DEFAULT_HARNESS_RELEASES_MANIFEST_URL =
  "https://github.com/allenpeng0705/envoy-harness/releases/latest/download/manifest.json";

export async function fetchManifest(url, init = {}) {
  const res = await fetch(url, {
    ...init,
    redirect: "follow",
    headers: { Accept: "application/json", ...(init.headers ?? {}) },
  });
  if (!res.ok) {
    throw new Error(`browser_runtime_ota: manifest HTTP ${res.status} for ${url}`);
  }
  const body = await res.json();
  validateManifest(body);
  return body;
}

export function validateManifest(raw) {
  if (!raw || typeof raw !== "object") {
    throw new Error("browser_runtime_ota: manifest must be an object");
  }
  const m = /** @type {Record<string, unknown>} */ (raw);
  if (m.schemaVersion !== MANIFEST_SCHEMA_VERSION) {
    throw new Error(`browser_runtime_ota: unsupported schemaVersion ${String(m.schemaVersion)}`);
  }
  if (m.channelId !== CHANNEL_ID) {
    throw new Error(`browser_runtime_ota: unexpected channelId ${String(m.channelId)}`);
  }
  if (typeof m.runtimeApiVersion !== "number" || m.runtimeApiVersion < 1) {
    throw new Error("browser_runtime_ota: invalid runtimeApiVersion");
  }
  if (typeof m.harnessCommit !== "string" || !/^[0-9a-f]{40}$/.test(m.harnessCommit)) {
    throw new Error("browser_runtime_ota: harnessCommit must be 40-char hex");
  }
  if (!Array.isArray(m.artifacts) || m.artifacts.length === 0) {
    throw new Error("browser_runtime_ota: artifacts required");
  }
  for (const a of m.artifacts) {
    if (!a || typeof a !== "object") throw new Error("browser_runtime_ota: invalid artifact");
    const art = /** @type {Record<string, unknown>} */ (a);
    if (typeof art.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(art.sha256)) {
      throw new Error("browser_runtime_ota: artifact sha256 required");
    }
  }
}

export function artifactForPlatform(manifest, opts = {}) {
  const platform =
    opts.platform === "darwin" || opts.platform === "win32" || opts.platform === "linux"
      ? opts.platform
      : process.platform === "darwin"
        ? "darwin"
        : process.platform;
  const arch = opts.arch ?? process.arch;
  const hit = manifest.artifacts.find((a) => a.platform === platform && a.arch === arch);
  if (!hit) {
    throw new Error(`browser_runtime_ota: no artifact for ${platform}-${arch}`);
  }
  return hit;
}

export function isNewerRuntime(activeCommit, latestCommit) {
  if (!/^[0-9a-f]{40}$/.test(latestCommit)) return false;
  if (!/^[0-9a-f]{40}$/.test(activeCommit)) return true;
  return activeCommit !== latestCommit;
}

export function verifyFileSha256(filePath, expectedSha256) {
  const buf = readFileSync(filePath);
  const hash = createHash("sha256").update(buf).digest("hex");
  if (hash !== expectedSha256.toLowerCase()) {
    throw new Error(`browser_runtime_ota: sha256 mismatch for ${filePath}`);
  }
}

export function semverGte(current, minimum) {
  const parse = (s) => s.trim().split(/[.-]/).map((p) => parseInt(p, 10) || 0);
  const a = parse(current);
  const b = parse(minimum);
  const len = Math.max(a.length, b.length, 3);
  for (let i = 0; i < len; i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return true;
}