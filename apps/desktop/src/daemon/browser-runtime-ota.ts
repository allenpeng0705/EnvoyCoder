/**
 * Browser runtime OTA for EnvoyCoder (Browser-Runtime-OTA.md).
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";

import type { CoderPaths } from "@envoydev/host-bridge";

import { oasisBrowserAvailable } from "./domain-doctor.js";
import { resolveEnvoyHarnessRuntime } from "./harness-runtime.js";

const FULL_COMMIT = /^[0-9a-f]{40}$/;
const CHANNEL_ID = "envoy-harness-runtime";
const MANIFEST_SCHEMA_VERSION = 1;
const SUPPORTED_RUNTIME_API_VERSION = 1;
const RUNTIME_DIR = "browser-runtime";
const ACTIVE_FILE = "active.json";
const ACTIVE_PACK_DIR = "active/pack";
const PREVIOUS_DIR = "previous";

export type BrowserRuntimeActiveRecord = {
  harnessCommit: string;
  harnessVersion?: string;
  runtimeApiVersion: number;
  appliedAt: string;
  packRoot: string;
  previousCommit?: string;
};

export type BrowserRuntimeStatus = {
  bundledCommit: string | null;
  active: BrowserRuntimeActiveRecord | null;
  updateAvailable: boolean;
  latestCommit: string | null;
  latestHarnessVersion: string | null;
  checkError: string | null;
  minEnvoyDevOk: boolean;
  appVersion: string;
};

type RuntimeManifest = {
  schemaVersion: number;
  channelId: string;
  harnessCommit: string;
  harnessVersion?: string;
  runtimeApiVersion: number;
  minEnvoyDev: string;
  artifacts: Array<{
    platform: string;
    arch: string;
    fileName: string;
    sha256: string;
    sizeBytes: number;
    url?: string;
  }>;
};

function runtimeBase(stateDir: string): string {
  return join(stateDir, RUNTIME_DIR);
}

function manifestUrl(): string {
  const override = (process.env.ENVOYDEV_RUNTIME_OTA_URL ?? "").trim();
  return override || "https://github.com/allenpeng0705/envoy-harness/releases/latest/download/manifest.json";
}

function otaEnabled(): boolean {
  return process.env.ENVOYDEV_RUNTIME_OTA !== "0";
}

export function readActiveBrowserRuntime(stateDir: string): BrowserRuntimeActiveRecord | null {
  const file = join(runtimeBase(stateDir), ACTIVE_FILE);
  if (!existsSync(file)) return null;
  try {
    const raw = JSON.parse(readFileSync(file, "utf8")) as BrowserRuntimeActiveRecord;
    if (!raw?.packRoot || !FULL_COMMIT.test(raw.harnessCommit ?? "")) return null;
    if (!existsSync(join(raw.packRoot, "package.json"))) return null;
    return raw;
  } catch {
    return null;
  }
}

export function applyActiveBrowserRuntimeEnv(stateDir: string): BrowserRuntimeActiveRecord | null {
  const active = readActiveBrowserRuntime(stateDir);
  if (!active) return null;
  process.env.ENVOYDEV_BROWSER_RUNTIME_PACK = active.packRoot;
  return active;
}

export function otaHarnessPackageJson(paths: CoderPaths): string | undefined {
  const active = readActiveBrowserRuntime(paths.stateDir);
  if (active) {
    const pkg = join(active.packRoot, "package.json");
    if (existsSync(pkg)) return pkg;
  }
  return undefined;
}

function semverGte(current: string, minimum: string): boolean {
  const parse = (s: string) => s.trim().split(/[.-]/).map((p) => parseInt(p, 10) || 0);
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

function validateReleaseManifest(body: RuntimeManifest): void {
  if (body.schemaVersion !== MANIFEST_SCHEMA_VERSION) {
    throw new Error(`unsupported schemaVersion ${String(body.schemaVersion)}`);
  }
  if (body.channelId !== CHANNEL_ID) {
    throw new Error(`unexpected channelId ${String(body.channelId)}`);
  }
  if (body.runtimeApiVersion > SUPPORTED_RUNTIME_API_VERSION) {
    throw new Error(`unsupported runtimeApiVersion ${body.runtimeApiVersion}`);
  }
  if (!FULL_COMMIT.test(body.harnessCommit ?? "")) throw new Error("invalid harnessCommit");
  if (!Array.isArray(body.artifacts) || body.artifacts.length === 0) {
    throw new Error("artifacts required");
  }
  for (const a of body.artifacts) {
    if (!/^[0-9a-f]{64}$/.test(a.sha256)) throw new Error("artifact sha256 required");
  }
}

async function fetchManifest(url: string): Promise<RuntimeManifest> {
  const res = await fetch(url, { redirect: "follow", headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`manifest HTTP ${res.status}`);
  const body = (await res.json()) as RuntimeManifest;
  validateReleaseManifest(body);
  return body;
}

function verifyPackManifest(packRoot: string, expectedCommit: string): void {
  const file = join(packRoot, "manifest.json");
  if (!existsSync(file)) return;
  const inner = JSON.parse(readFileSync(file, "utf8")) as { harnessCommit?: string };
  if (inner.harnessCommit !== expectedCommit) {
    throw new Error("pack manifest harnessCommit mismatch");
  }
}

function pickArtifact(manifest: RuntimeManifest) {
  const platform = process.platform === "darwin" ? "darwin" : process.platform;
  const arch = process.arch === "x64" ? "x64" : process.arch;
  const hit = manifest.artifacts.find((a) => a.platform === platform && a.arch === arch);
  if (!hit) throw new Error(`no artifact for ${platform}-${arch}`);
  return hit;
}

function assetUrl(fileName: string): string {
  return `https://github.com/allenpeng0705/envoy-harness/releases/latest/download/${fileName}`;
}

async function download(url: string, dest: string, maxBytes: number): Promise<void> {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`download HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > maxBytes) throw new Error("artifact too large");
  await mkdir(join(dest, ".."), { recursive: true });
  await writeFile(dest, buf);
}

function verifySha(path: string, sha: string): void {
  const hash = createHash("sha256").update(readFileSync(path)).digest("hex");
  if (hash !== sha.toLowerCase()) throw new Error("sha256 mismatch");
}

async function extractTar(archive: string, dest: string): Promise<void> {
  await mkdir(dest, { recursive: true });
  let tarPath = archive;
  let tempTar: string | undefined;
  if (archive.endsWith(".tar.zst")) {
    tempTar = join(dirname(archive), `.${Date.now()}.extract.tar`);
    const z = spawnSync("zstd", ["-dq", archive, "-o", tempTar], { encoding: "utf8" });
    if (z.status !== 0) {
      throw new Error(z.stderr?.trim() || "zstd decompress failed (install zstd for .tar.zst packs)");
    }
    tarPath = tempTar;
  }
  try {
    const args =
      tarPath.endsWith(".tar.gz") || tarPath.endsWith(".tgz")
        ? ["-xzf", tarPath, "-C", dest]
        : tarPath.endsWith(".tar")
          ? ["-xf", tarPath, "-C", dest]
          : null;
    if (!args) throw new Error("unsupported archive (use .tar, .tar.gz, or .tar.zst)");
    const res = spawnSync("tar", args, { encoding: "utf8" });
    if (res.status !== 0) throw new Error(res.stderr?.trim() || "tar failed");
  } finally {
    if (tempTar) await rm(tempTar, { force: true });
  }
}

export class BrowserRuntimeOta {
  constructor(
    private readonly paths: CoderPaths,
    private readonly appVersion: string,
  ) {}

  async getStatus(): Promise<BrowserRuntimeStatus> {
    const bundled = resolveEnvoyHarnessRuntime()?.commit ?? null;
    const active = readActiveBrowserRuntime(this.paths.stateDir);
    const activeCommit = active?.harnessCommit ?? bundled ?? "";
    let latestCommit: string | null = null;
    let latestHarnessVersion: string | null = null;
    let checkError: string | null = null;
    let minEnvoyDevOk = true;
    let updateAvailable = false;
    if (otaEnabled()) {
      try {
        const manifest = await fetchManifest(manifestUrl());
        latestCommit = manifest.harnessCommit;
        latestHarnessVersion = manifest.harnessVersion ?? null;
        minEnvoyDevOk = semverGte(this.appVersion, manifest.minEnvoyDev ?? "0.0.0");
        const latest = latestCommit ?? "";
        updateAvailable =
          minEnvoyDevOk &&
          FULL_COMMIT.test(latest) &&
          (!FULL_COMMIT.test(activeCommit) || latest !== activeCommit);
      } catch (err) {
        checkError = err instanceof Error ? err.message : String(err);
      }
    }
    return {
      bundledCommit: bundled,
      active,
      updateAvailable,
      latestCommit,
      latestHarnessVersion,
      checkError,
      minEnvoyDevOk,
      appVersion: this.appVersion,
    };
  }

  async apply(): Promise<{ ok: true; harnessCommit: string; restartRequired: true }> {
    if (!otaEnabled()) {
      throw new Error("envoydev.browser_runtime_ota_disabled");
    }
    const manifest = await fetchManifest(manifestUrl());
    if (!semverGte(this.appVersion, manifest.minEnvoyDev ?? "0.0.0")) {
      throw new Error(`envoydev.browser_runtime_incompatible: need ${manifest.minEnvoyDev}`);
    }
    const art = pickArtifact(manifest);
    const base = runtimeBase(this.paths.stateDir);
    const staging = join(base, "staging", manifest.harnessCommit);
    const archive = join(staging, art.fileName);
    await rm(staging, { recursive: true, force: true });
    await mkdir(staging, { recursive: true });
    await download(art.url ?? assetUrl(art.fileName), archive, Math.max(art.sizeBytes * 2, 512 * 1024 * 1024));
    verifySha(archive, art.sha256);
    const extractDir = join(staging, "pack");
    await extractTar(archive, extractDir);
    const extractedRoot = existsSync(join(extractDir, "package.json"))
      ? extractDir
      : join(extractDir, "harness");
    if (!existsSync(join(extractedRoot, "package.json"))) throw new Error("invalid pack");
    verifyPackManifest(extractedRoot, manifest.harnessCommit);

    const prev = readActiveBrowserRuntime(this.paths.stateDir);
    const prevEnv = process.env.ENVOYDEV_BROWSER_RUNTIME_PACK;
    process.env.ENVOYDEV_BROWSER_RUNTIME_PACK = extractedRoot;
    if (!oasisBrowserAvailable()) {
      if (prevEnv === undefined) delete process.env.ENVOYDEV_BROWSER_RUNTIME_PACK;
      else process.env.ENVOYDEV_BROWSER_RUNTIME_PACK = prevEnv;
      await rm(staging, { recursive: true, force: true });
      throw new Error("envoydev.browser_runtime_probe_failed");
    }

    if (prev?.packRoot && existsSync(prev.packRoot)) {
      const prevDir = join(base, PREVIOUS_DIR);
      await rm(prevDir, { recursive: true, force: true });
      try {
        await rename(prev.packRoot, join(prevDir, "pack"));
      } catch {
        // Best-effort; bundled fallback remains.
      }
    }

    const stablePack = join(base, ACTIVE_PACK_DIR);
    await rm(stablePack, { recursive: true, force: true });
    await mkdir(join(base, "active"), { recursive: true });
    await rename(extractedRoot, stablePack);
    const packRoot = stablePack;
    process.env.ENVOYDEV_BROWSER_RUNTIME_PACK = packRoot;

    const record: BrowserRuntimeActiveRecord = {
      harnessCommit: manifest.harnessCommit,
      harnessVersion: manifest.harnessVersion,
      runtimeApiVersion: manifest.runtimeApiVersion ?? 1,
      appliedAt: new Date().toISOString(),
      packRoot,
      previousCommit: prev?.harnessCommit,
    };
    await writeFile(join(base, ACTIVE_FILE), `${JSON.stringify(record, null, 2)}\n`);
    return { ok: true, harnessCommit: manifest.harnessCommit, restartRequired: true };
  }

  async revert(): Promise<{ ok: true; harnessCommit: string | null; restartRequired: true }> {
    const base = runtimeBase(this.paths.stateDir);
    await rm(join(base, ACTIVE_FILE), { force: true });
    await rm(join(base, ACTIVE_PACK_DIR), { recursive: true, force: true });
    delete process.env.ENVOYDEV_BROWSER_RUNTIME_PACK;
    return { ok: true, harnessCommit: resolveEnvoyHarnessRuntime()?.commit ?? null, restartRequired: true };
  }
}