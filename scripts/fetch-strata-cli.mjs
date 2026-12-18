/**
 * Fetch the pinned Strata CLI into the desktop app. Model packs are not fetched.
 *
 * URLs match EnvoyHome's strata-control pin (v0.2.29): China tries the EnvoyMesh
 * CDN, then GitHub proxies, then GitHub. Elsewhere GitHub comes first. A file that
 * ships in the installer must match the pin's sha256. The runtime may trust a CDN
 * object by size; a release build does not, because the app must contain this pin.
 *
 *   node scripts/fetch-strata-cli.mjs
 *
 * Env:
 *   ENVOYDEV_STRATA_FORCE=1       download again even if the CLI is already staged
 *   ENVOYDEV_SKIP_STRATA=1        do nothing (debug only — the installer check will fail)
 *   ENVOYDEV_STRATA_REGION        cn | global, otherwise locale and time zone
 *   ENVOYDEV_STRATA_CDN_BASE      override https://download.envoymesh.cn/EnvoyMesh
 *   ENVOYDEV_STRATA_CONTROL_URL   one URL, still checked against the pin
 *
 * Pins stay in step with apps/desktop/src/daemon/local-strata/manifest.ts.
 */

import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const destRoot = path.join(root, "apps", "desktop", "src-tauri", "resources", "strata");
const TAG = "v0.2.29";
const GITHUB = `https://github.com/Niko1221/Strata/releases/download/${TAG}`;
const CDN_BASE = "https://download.envoymesh.cn/EnvoyMesh";
const PROXIES = ["https://ghfast.top", "https://ghproxy.net", "https://mirror.ghproxy.com"];
const CN_TIMEZONES = new Set([
  "Asia/Shanghai",
  "Asia/Chongqing",
  "Asia/Harbin",
  "Asia/Urumqi",
  "Asia/Kashgar",
  "Asia/Beijing",
]);

/** Same digests EnvoyHome pins. Keep these equal to manifest.ts. */
const PINS = [
  {
    id: "macos-arm64",
    archiveName: "strata-control-0.1.77-macos-arm64.tar.gz",
    cdnName: "strata-control-macos-arm64.tar.gz",
    sha256: "0bc5d71cad5a5a1ec324878bb16538413d9d5725e549c46a070baafdb90f7566",
    sizeBytes: 43839840,
  },
  {
    id: "linux-x86_64",
    archiveName: "strata-control-0.1.78-linux-x86_64.tar.gz",
    cdnName: "strata-control-linux-x86_64.tar.gz",
    sha256: "5b240a63b304ef15f5d02eb7997ff4a3a58aaa01675b412de74243d9f169eaa8",
    sizeBytes: 96682154,
  },
  {
    id: "linux-aarch64",
    archiveName: "strata-control-0.1.77-linux-aarch64.tar.gz",
    cdnName: "strata-control-linux-aarch64.tar.gz",
    sha256: "fb5e57d9274defe7e565dd8b5f84c2614844e1bee30a9429e7761795526859bb",
    sizeBytes: 80234932,
  },
  {
    id: "windows-x86_64",
    archiveName: "strata-control-0.1.78-windows-x86_64.zip",
    cdnName: "strata-control-windows-x86_64.zip",
    sha256: "012ab7bbba0b38a5f1fec7d7a5bf902e6d3828bca35d6c20148a8f5cfc59ec0d",
    sizeBytes: 63667055,
  },
];

function say(line) {
  process.stdout.write(`${line}\n`);
}

function fail(line) {
  process.stderr.write(`${line}\n`);
  process.exit(1);
}

function hostId() {
  if (process.platform === "darwin" && process.arch === "arm64") return "macos-arm64";
  if (process.platform === "linux" && process.arch === "x64") return "linux-x86_64";
  if (process.platform === "linux" && process.arch === "arm64") return "linux-aarch64";
  if (process.platform === "win32" && process.arch === "x64") return "windows-x86_64";
  fail(`This computer has no Strata CLI build (${process.platform}/${process.arch}).`);
}

function region() {
  const forced = (process.env.ENVOYDEV_STRATA_REGION ?? "").trim().toLowerCase();
  if (forced === "cn" || forced === "china") return "cn";
  if (forced === "global" || forced === "intl") return "global";
  const locales = [process.env.LC_ALL, process.env.LC_MESSAGES, process.env.LANG, process.env.LANGUAGE]
    .filter((value) => typeof value === "string" && value.trim() !== "")
    .map((value) => value.trim().toLowerCase().replace(/-/g, "_"));
  if (locales.some((value) => value.startsWith("zh_cn") || value === "zh" || value.startsWith("zh_hans"))) return "cn";
  const tz = (process.env.TZ ?? "").trim() || Intl.DateTimeFormat().resolvedOptions().timeZone;
  return CN_TIMEZONES.has(tz) ? "cn" : "global";
}

function urlsFor(pin) {
  const override = (process.env.ENVOYDEV_STRATA_CONTROL_URL ?? "").trim();
  if (override !== "") return [override];
  const github = `${GITHUB}/${pin.archiveName}`;
  const cdnBase = (process.env.ENVOYDEV_STRATA_CDN_BASE ?? CDN_BASE).replace(/\/+$/, "");
  const cdn = `${cdnBase}/${pin.cdnName}`;
  const proxies = PROXIES.map((proxy) => `${proxy}/${github}`);
  return region() === "cn" ? [cdn, ...proxies, github] : [github, ...proxies, cdn];
}

function sha256File(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function alreadyStaged() {
  for (const name of ["bin/strata", "bin/strata.cmd", "bin/strata.exe"]) {
    if (existsSync(path.join(destRoot, name))) return true;
  }
  return false;
}

async function download(url, dest) {
  const response = await fetch(url, {
    redirect: url.includes("download.envoymesh.cn") ? "error" : "follow",
  });
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(dest));
}

function findToolRoot(dir, depth = 0) {
  if (depth > 3) return undefined;
  for (const name of ["strata", "strata.cmd", "strata.exe"]) {
    if (existsSync(path.join(dir, "bin", name))) return dir;
  }
  let names = [];
  try {
    names = readdirSync(dir);
  } catch {
    return undefined;
  }
  for (const name of names) {
    const child = path.join(dir, name);
    try {
      if (!statSync(child).isDirectory()) continue;
    } catch {
      continue;
    }
    const found = findToolRoot(child, depth + 1);
    if (found !== undefined) return found;
  }
  return undefined;
}

function chmodTool(dir) {
  if (process.platform === "win32") return;
  for (const name of ["strata", "strata.exe"]) {
    const file = path.join(dir, "bin", name);
    if (existsSync(file)) chmodSync(file, 0o755);
  }
}

/**
 * `fs.cp` rewrites a relative symlink into an absolute path unless asked not to.
 * The first staging did that, then deleted the temp folder, so `python3` pointed
 * at a path that no longer existed and the shipped CLI could not start.
 */
export function copyStrataTree(src, dest) {
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(path.dirname(dest), { recursive: true });
  cpSync(src, dest, { recursive: true, verbatimSymlinks: true });
}

export function strataPythonReady(dir) {
  return ["python/bin/python3", "python/bin/python", "python/python.exe"].some((rel) =>
    existsSync(path.join(dir, rel)),
  );
}

/** Prefer System32 tar on Windows so Git's `C:\Program Files\...` path is never involved. */
function tarExecutable() {
  if (process.platform === "win32") {
    const system = path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe");
    if (existsSync(system)) return system;
  }
  return "tar";
}

function unpackArchive(archive, dest) {
  const tar = spawnSync(tarExecutable(), ["-xf", archive, "-C", dest], {
    stdio: "inherit",
    windowsHide: true,
  });
  if (tar.status === 0) return;

  // Windows zip: same Expand-Archive fallback EnvoyHome uses when tar is missing/old.
  if (process.platform === "win32" && archive.toLowerCase().endsWith(".zip")) {
    say("  tar extract failed — trying Expand-Archive…");
    const ps = spawnSync(
      "powershell.exe",
      [
        "-NoProfile",
        "-Command",
        `Expand-Archive -LiteralPath '${archive.replace(/'/g, "''")}' -DestinationPath '${dest.replace(/'/g, "''")}' -Force`,
      ],
      { stdio: "inherit", windowsHide: true },
    );
    if (ps.status === 0) return;
  }

  fail("Could not unpack the Strata CLI archive.");
}

async function main() {
  if (process.env.ENVOYDEV_SKIP_STRATA === "1") {
    say("ENVOYDEV_SKIP_STRATA=1 — the installer will not contain the Strata CLI.");
    return;
  }
  if (alreadyStaged() && process.env.ENVOYDEV_STRATA_FORCE !== "1") {
    say(`Strata CLI already staged at ${path.relative(root, destRoot)}.`);
    return;
  }
  const pin = PINS.find((item) => item.id === hostId());
  if (pin === undefined) fail("No Strata CLI pin for this computer.");
  const stamp = path.join(tmpdir(), `envoydev-strata-cli-${process.pid}`);
  rmSync(stamp, { recursive: true, force: true });
  mkdirSync(stamp, { recursive: true });
  const archive = path.join(stamp, pin.archiveName);
  let got = false;
  for (const url of urlsFor(pin)) {
    try {
      say(`Downloading Strata CLI from ${url}`);
      rmSync(archive, { force: true });
      await download(url, archive);
      const size = statSync(archive).size;
      const digest = sha256File(archive);
      if (digest !== pin.sha256 || size !== pin.sizeBytes) {
        throw new Error(`pin mismatch (sha ${digest.slice(0, 12)}…, ${size} bytes)`);
      }
      got = true;
      break;
    } catch (error) {
      say(`  skipped: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  if (!got) fail("Could not download a Strata CLI that matches the pin.");
  const extracted = path.join(stamp, "out");
  mkdirSync(extracted, { recursive: true });
  unpackArchive(archive, extracted);
  const toolRoot = findToolRoot(extracted);
  if (toolRoot === undefined) fail("The archive did not contain bin/strata.");
  copyStrataTree(toolRoot, destRoot);
  chmodTool(destRoot);
  rmSync(stamp, { recursive: true, force: true });
  if (!strataPythonReady(destRoot)) {
    fail("The Strata CLI was staged without a runnable Python. The copy must keep links inside the folder.");
  }
  say(`Strata CLI staged at ${path.relative(root, destRoot)}. Model files are not included.`);
}

const invoked =
  process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) await main();
