/**
 * Real downloads, unpacks, and CLI spawns. Tests inject the seams on `StrataIo` instead.
 */

import { createHash, randomBytes } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { mkdir, readdir, readFile, rename, rm, stat, writeFile, statfs } from "node:fs/promises";
import { totalmem } from "node:os";
import { join } from "node:path";

import { commandInvocation, detectArch, detectPlatform, type PlatformId } from "@envoydev/platform";
import type { CpuArch } from "@envoydev/platform";

import { findBundledStrataCli } from "./bundle.js";
import { effectiveMemoryBytes, localAccel } from "./hardware.js";
import { strataControlPin, strataControlUrl, type StrataControlPin } from "./manifest.js";
import { isStrataCdnUrl } from "./region.js";

export interface CliResult {
  code: number;
  stdout: string;
  stderr: string;
}

export interface CliHandle {
  done: Promise<CliResult>;
  cancel: () => void;
}

export interface StrataIo {
  platform: PlatformId;
  arch: CpuArch;
  totalMemoryBytes: number;
  /** Memory the quant tables use. Tests omit it and the raw total is used. */
  effectiveMemoryBytes?: number;
  pin?: StrataControlPin;
  /** Strata CLI shipped inside the app. Models are never shipped with it. */
  bundledCli?: string;
  /**
   * Pause between readiness probes. `strata launch --no-tui` prints the address
   * and returns, and the server may not accept the first request. Tests leave
   * this unset so a failed probe does not wait.
   */
  readyDelayMs?: number;
  freeBytes: (dir: string) => Promise<number | undefined>;
  run: (command: string, args: readonly string[], env: Record<string, string>) => CliHandle;
  fetchBytes: (url: string) => Promise<Uint8Array>;
  unpack: (archive: string, dest: string) => Promise<void>;
  findCli: (root: string) => Promise<string | undefined>;
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function nvidiaVramBytes(platform: PlatformId): number | undefined {
  if (platform === "macos" || platform === "other") return undefined;
  try {
    const out = execFileSync("nvidia-smi", ["--query-gpu=memory.total", "--format=csv,noheader,nounits"], {
      encoding: "utf8",
      timeout: 3_000,
      windowsHide: true,
      stdio: ["ignore", "pipe", "ignore"],
    });
    const first = out
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.length > 0);
    const mib = Number(first);
    if (!Number.isFinite(mib) || mib <= 0) return undefined;
    return Math.round(mib * 1024 * 1024);
  } catch {
    return undefined;
  }
}

export function defaultStrataIo(): StrataIo {
  const platform = detectPlatform();
  const systemRamBytes = totalmem();
  const gpuVramBytes = nvidiaVramBytes(platform);
  const bundledCli = findBundledStrataCli();
  return {
    platform,
    arch: detectArch(),
    totalMemoryBytes: systemRamBytes,
    effectiveMemoryBytes: effectiveMemoryBytes({
      accel: localAccel(platform, gpuVramBytes !== undefined),
      systemRamBytes,
      ...(gpuVramBytes !== undefined ? { gpuVramBytes } : {}),
    }),
    ...(bundledCli !== undefined ? { bundledCli } : {}),
    readyDelayMs: 1_000,
    freeBytes: freeBytesOf,
    run: spawnCli,
    fetchBytes: async (url) => {
      // The operator CDN must not follow a redirect onto an unsigned host.
      const response = await fetch(url, { redirect: isStrataCdnUrl(url) ? "error" : "follow" });
      if (!response.ok) throw new Error(`download failed: ${response.status}`);
      return new Uint8Array(await response.arrayBuffer());
    },
    unpack: unpackArchive,
    findCli: findStrataBinary,
  };
}

async function freeBytesOf(dir: string): Promise<number | undefined> {
  try {
    await mkdir(dir, { recursive: true });
    const stats = await statfs(dir);
    return Number(stats.bavail) * Number(stats.bsize);
  } catch {
    return undefined;
  }
}

function spawnCli(command: string, args: readonly string[], env: Record<string, string>): CliHandle {
  const child = spawn(command, [...args], {
    shell: false,
    env: { ...process.env, ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let stdout = "";
  let stderr = "";
  child.stdout?.setEncoding("utf8");
  child.stderr?.setEncoding("utf8");
  child.stdout?.on("data", (chunk: string) => {
    stdout += chunk;
  });
  child.stderr?.on("data", (chunk: string) => {
    stderr += chunk;
  });
  const done = new Promise<CliResult>((resolve) => {
    child.on("error", (error) => resolve({ code: 1, stdout, stderr: `${stderr}${error.message}` }));
    child.on("close", (code) => resolve({ code: code ?? 1, stdout, stderr }));
  });
  return { done, cancel: () => child.kill() };
}

async function unpackArchive(archive: string, dest: string): Promise<void> {
  await mkdir(dest, { recursive: true });
  const child = spawn("tar", ["-xf", archive, "-C", dest], { shell: false });
  const code = await new Promise<number>((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (exit) => resolve(exit ?? 1));
  });
  if (code !== 0) throw new Error(`unpack failed (${code})`);
}

const CLI_NAMES = new Set(["strata", "strata.exe", "strata.cmd"]);

async function findStrataBinary(root: string): Promise<string | undefined> {
  const preferred = ["bin/strata", "bin/strata.cmd", "bin/strata.exe", "strata", "strata.cmd", "strata.exe"];
  for (const rel of preferred) {
    try {
      await stat(join(root, rel));
      return join(root, rel);
    } catch {
      // The archive layout varies by platform. The walk below is the fallback.
    }
  }
  return walk(root, 0);
}

async function walk(dir: string, depth: number): Promise<string | undefined> {
  if (depth > 4) return undefined;
  let names: string[];
  try {
    names = await readdir(dir);
  } catch {
    return undefined;
  }
  for (const name of names) {
    if (CLI_NAMES.has(name)) return join(dir, name);
  }
  for (const name of names) {
    const found = await walk(join(dir, name), depth + 1);
    if (found !== undefined) return found;
  }
  return undefined;
}

export function invokeStrata(
  platform: PlatformId,
  cliPath: string,
  args: readonly string[],
): { command: string; args: string[] } {
  return commandInvocation(platform, cliPath, args);
}

export async function readJsonFile<T>(path: string): Promise<T | undefined> {
  try {
    return JSON.parse(await readFile(path, "utf8")) as T;
  } catch {
    return undefined;
  }
}

export async function writeJsonFile(path: string, value: unknown): Promise<void> {
  await mkdir(join(path, ".."), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
}

export async function ensureStrataKey(path: string): Promise<string> {
  const existing = await readJsonFile<{ apiKey?: string }>(path);
  if (typeof existing?.apiKey === "string" && existing.apiKey.length > 0) return existing.apiKey;
  const apiKey = randomBytes(32).toString("hex");
  await writeJsonFile(path, { apiKey });
  return apiKey;
}

export function pinFor(io: StrataIo): StrataControlPin | undefined {
  return io.pin ?? strataControlPin(io.platform, io.arch);
}

export function controlDownloadUrl(pin: StrataControlPin): string {
  return strataControlUrl(pin);
}

export async function commitUnpack(incoming: string, dest: string): Promise<void> {
  await rm(dest, { recursive: true, force: true });
  await rename(incoming, dest);
}

export function xdgEnv(xdg: string): Record<string, string> {
  return {
    XDG_DATA_HOME: join(xdg, "data"),
    XDG_CONFIG_HOME: join(xdg, "config"),
    XDG_STATE_HOME: join(xdg, "state"),
    XDG_CACHE_HOME: join(xdg, "cache"),
    STRATA_HOME: join(xdg, "home"),
    TMPDIR: join(xdg, "tmp"),
  };
}
