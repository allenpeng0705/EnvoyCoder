#!/usr/bin/env node
/**
 * Turn the desktop installers in release/ into signed in-app updates and
 * write latest.json for a GitHub Release.
 *
 *   scripts/release.sh [tag] [--upload]   checks everything first
 *   npm run release:update -- [tag] [--notes "..."] [--dir <folder>] [--upload]
 *
 * <tag> must be the GitHub Release tag these files go on. Default: the version, such as 0.6.4.
 *
 * --upload adds the files to that Release, creating it as a draft when needed.
 * See docs/desktop-update.md.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  closeSync,
  createReadStream,
  createWriteStream,
  existsSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readFileSync,
  readSync,
  renameSync,
  rmSync,
  rmdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const REPO = "allenpeng0705/EnvoyCoder";
const NAME = "EnvoyDev";
const RELEASE_TITLE = "EnvoyCoder";
const PREFIX = "envoydev";
const TAG_ENV = "ENVOYDEV_RELEASE_TAG";
const INSTALL = "npm install";
/** GitHub refuses release assets of 2 GiB or more. */
const MAX_ASSET_BYTES = 2 * 1024 ** 3;
const APK = `${PREFIX}-android.apk`;
const root = resolve(fileURLToPath(import.meta.url), "..", "..");
const tauriDir = join(root, "apps/desktop/src-tauri");
const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const conf = readJson(join(tauriDir, "tauri.conf.json"));
const version = conf.version;

function run(cmd, args, options = {}) {
  const result = spawnSync(cmd, args, { encoding: "utf8", ...options });
  if (result.status !== 0) {
    const detail = (result.stderr || result.error?.message || "").trim();
    throw new Error(`${cmd} ${args.join(" ")} failed${detail ? `: ${detail}` : ""}`);
  }
  return result.stdout ?? "";
}

function signingEnv() {
  const env = { ...process.env };
  const keyDir = env.TAURI_UPDATER_KEY_DIR || join(homedir(), ".tauri");
  const defaultKey = env.TAURI_UPDATER_KEY_PATH || join(keyDir, `${PREFIX}.key`);
  if (env.TAURI_SIGNING_PRIVATE_KEY) {
    delete env.TAURI_SIGNING_PRIVATE_KEY_PATH;
  } else if (!env.TAURI_SIGNING_PRIVATE_KEY_PATH) {
    if (!existsSync(defaultKey)) throw new Error(`update signing key not found at ${defaultKey}. See docs/desktop-update.md.`);
    env.TAURI_SIGNING_PRIVATE_KEY_PATH = defaultKey;
  }
  if (!env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD) {
    const passwordFile = `${env.TAURI_SIGNING_PRIVATE_KEY_PATH || defaultKey}.password`;
    if (!existsSync(passwordFile)) throw new Error(`update key password not found at ${passwordFile}.`);
    env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD = readFileSync(passwordFile, "utf8").trim();
  }
  return env;
}

function tauriCli() {
  const cli = [join(root, "apps/desktop"), root]
    .map((dir) => join(dir, "node_modules/@tauri-apps/cli/tauri.js"))
    .find(existsSync);
  if (!cli) throw new Error(`@tauri-apps/cli is not installed. Run ${INSTALL}.`);
  return cli;
}

/** The 8-byte minisign key id inside a base64 Tauri key or signature. */
function keyId(encoded) {
  const line = Buffer.from(encoded.trim(), "base64").toString("utf8").split("\n")[1] ?? "";
  return Buffer.from(line.trim(), "base64").subarray(2, 10).toString("hex");
}

function sign(file, env) {
  rmSync(`${file}.sig`, { force: true });
  run(process.execPath, [tauriCli(), "signer", "sign", file], { env, stdio: ["ignore", "pipe", "pipe"] });
  const signature = readFileSync(`${file}.sig`, "utf8").trim();
  const expected = keyId(conf.plugins.updater.pubkey);
  if (expected.length !== 16 || keyId(signature) !== expected) {
    rmSync(`${file}.sig`, { force: true });
    throw new Error(`the update signing key does not match plugins.updater.pubkey in tauri.conf.json. Use ~/.tauri/${PREFIX}.key.`);
  }
  return signature;
}

function readBytes(file, length, position = 0) {
  const buffer = Buffer.alloc(Math.max(0, Math.min(length, statSync(file).size - position)));
  const fd = openSync(file, "r");
  try {
    readSync(fd, buffer, 0, buffer.length, position);
  } finally {
    closeSync(fd);
  }
  return buffer;
}

/** Size plus the first and last MiB, enough to tell two builds of a .dmg apart. */
function fingerprint(file) {
  const { size } = statSync(file);
  const span = 1024 * 1024;
  return createHash("sha256")
    .update(String(size))
    .update(readBytes(file, span))
    .update(readBytes(file, span, Math.max(0, size - span)))
    .digest("hex");
}

/** The source .dmg's fingerprint is kept in the archive's gzip header comment. */
function readGzipComment(file) {
  const head = readBytes(file, 128);
  if (head[0] !== 0x1f || head[1] !== 0x8b || head[3] !== 16) return "";
  const end = head.indexOf(0, 10);
  return end > 10 ? head.toString("ascii", 10, end) : "";
}

async function addGzipComment(source, target, comment) {
  const head = readBytes(source, 10);
  if (head[3] !== 0) throw new Error("unexpected gzip header from tar");
  head[3] = 16;
  const out = createWriteStream(target);
  out.write(Buffer.concat([head, Buffer.from(`${comment}\0`, "ascii")]));
  await pipeline(createReadStream(source, { start: 10 }), out);
}

function checkMacApp(dmg, contents, arch) {
  const name = basename(dmg);
  const plist = join(contents, "Info.plist");
  if (!existsSync(plist)) throw new Error(`${name} does not contain ${conf.productName}.app`);
  const field = (key) => run("plutil", ["-extract", key, "raw", plist]).trim();
  const appVersion = field("CFBundleShortVersionString");
  if (appVersion !== version) throw new Error(`${name} contains version ${appVersion}, expected ${version}`);
  const identifier = field("CFBundleIdentifier");
  if (identifier !== conf.identifier) throw new Error(`${name} contains ${identifier}, expected ${conf.identifier}`);

  const binaryArchs = run("lipo", ["-archs", join(contents, "MacOS", field("CFBundleExecutable"))]).trim().split(/\s+/);
  const wanted = arch === "universal" ? ["arm64", "x86_64"] : [arch === "arm64" ? "arm64" : "x86_64"];
  for (const cpu of wanted) {
    if (!binaryArchs.includes(cpu)) throw new Error(`${name} is named ${arch} but the app is built for ${binaryArchs.join(", ")}`);
  }
}

async function packMacApp(dmg, output, arch) {
  const source = fingerprint(dmg);
  if (existsSync(output) && readGzipComment(output) === source) return;
  if (process.platform !== "darwin") throw new Error(`${basename(dmg)} has to be packaged on a Mac`);
  console.log(`Packing ${basename(output)}...`);
  const mount = mkdtempSync(join(tmpdir(), `${PREFIX}-dmg-`));
  const packed = `${output}.partial`;
  const partial = `${output}.partial2`;
  let attached = false;
  try {
    run("hdiutil", ["attach", dmg, "-nobrowse", "-readonly", "-noautoopen", "-mountpoint", mount]);
    attached = true;
    const app = `${conf.productName}.app`;
    checkMacApp(dmg, join(mount, app, "Contents"), arch);
    // The updater unpacks this with a plain tar reader.
    run(
      "tar",
      ["--no-mac-metadata", "--no-xattrs", "--no-fflags", "--format", "gnutar", "-czf", packed, "-C", mount, app],
      { env: { ...process.env, COPYFILE_DISABLE: "1" } },
    );
    await addGzipComment(packed, partial, source);
    renameSync(partial, output);
  } finally {
    rmSync(packed, { force: true });
    rmSync(partial, { force: true });
    if (attached) spawnSync("hdiutil", ["detach", mount, "-force"]);
    try {
      rmdirSync(mount);
    } catch {
      // Leave the mount folder behind rather than hide the real error.
    }
  }
}

/** Read one value from an .exe's version resource. */
function exeVersionField(head, key) {
  const needle = Buffer.from(`${key}\0`, "utf16le");
  const at = head.indexOf(needle);
  if (at < 0) return "";
  let start = at + needle.length;
  while (start + 1 < head.length && head.readUInt16LE(start) === 0) start += 2;
  let end = start;
  while (end + 1 < head.length && head.readUInt16LE(end) !== 0) end += 2;
  return head.toString("utf16le", start, end);
}

const ELF_CPUS = { x64: 62, arm64: 183 };

function checkInstaller({ file, arch }) {
  const name = basename(file);
  const { size } = statSync(file);
  if (size === 0) throw new Error(`${file} is empty`);
  if (file.endsWith(".exe")) {
    const head = readBytes(file, 1024 * 1024);
    if (head.toString("ascii", 0, 2) !== "MZ") throw new Error(`${name} is not a Windows installer`);
    const product = exeVersionField(head, "ProductName");
    if (product && product !== conf.productName) throw new Error(`${name} is an installer for ${product}`);
    const exeVersion = exeVersionField(head, "ProductVersion");
    if (exeVersion && exeVersion !== version) throw new Error(`${name} contains version ${exeVersion}, expected ${version}`);
  } else if (file.endsWith(".deb")) {
    if (readBytes(file, 8).toString("ascii") !== "!<arch>\n") throw new Error(`${name} is not a .deb package`);
  } else if (file.endsWith(".AppImage")) {
    const head = readBytes(file, 20);
    if (head.length < 20 || head.toString("hex", 0, 4) !== "7f454c46") throw new Error(`${name} is not an AppImage`);
    if (head.readUInt16LE(18) !== ELF_CPUS[arch]) throw new Error(`${name} is not built for ${arch}`);
  }
}

const ARCHES = { arm64: ["aarch64"], x64: ["x86_64"], universal: ["aarch64", "x86_64"] };
const OS = { macos: "darwin", windows: "windows", linux: "linux" };
const INSTALLERS = { macos: [".dmg"], windows: ["-setup.exe"], linux: [".AppImage", ".deb"] };

function findInstallers(dir) {
  const escaped = version.replace(/[.+]/g, "\\$&");
  const pattern = new RegExp(`^${PREFIX}-desktop-${escaped}-(macos|windows|linux)-([A-Za-z0-9]+)(-setup\\.exe|\\.[A-Za-z]+)$`);
  const found = [];
  for (const name of readdirSync(dir).sort()) {
    const match = pattern.exec(name);
    if (!match) continue;
    const [, os, arch, suffix] = match;
    if (!INSTALLERS[os].includes(suffix)) continue;
    if (!ARCHES[arch] || (arch === "universal" && os !== "macos")) {
      throw new Error(`${name} names an unsupported architecture "${arch}". Rename it to x64 or arm64.`);
    }
    found.push({ os, arch, file: join(dir, name), deb: suffix === ".deb" });
  }
  return found;
}

function checkVersions() {
  run(process.execPath, [join(root, "scripts/sync-desktop-version.mjs"), "--check"]);
  const updater = conf.plugins?.updater;
  if (!updater?.pubkey) throw new Error("plugins.updater.pubkey is missing from tauri.conf.json");
  const endpoint = `https://github.com/${REPO}/releases/latest/download/latest.json`;
  if (updater.endpoints?.[0] !== endpoint) throw new Error(`plugins.updater.endpoints in tauri.conf.json should be ${endpoint}`);
  for (const name of ["tauri.conf.bundle.json", "tauri.conf.unsigned-build.json"]) {
    const other = readJson(join(tauriDir, name));
    if (other.version !== undefined && other.version !== version) throw new Error(`${name} overrides the version with ${other.version}`);
    if (other.plugins?.updater !== undefined) throw new Error(`${name} overrides plugins.updater`);
  }
}

function previousNotes(dir) {
  try {
    const manifest = readJson(join(dir, "latest.json"));
    return manifest.version === version && typeof manifest.notes === "string" ? manifest.notes : undefined;
  } catch {
    return undefined;
  }
}

function checkTag(tag) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(tag) || tag.includes("..") || tag.endsWith(".") || tag.endsWith(".lock")) {
    throw new Error(`invalid release tag "${tag}". Use letters, numbers, dots, dashes or underscores.`);
  }
  const product = [PREFIX, RELEASE_TITLE.toLowerCase()].join("|");
  const conventional = new RegExp(`^(?:(?:v|${product})-?v?)?(\\d+[.-]\\d+[.-]\\d+)$`, "i").exec(tag);
  if (conventional && conventional[1].replaceAll("-", ".") !== version) {
    throw new Error(`release tag ${tag} does not match version ${version}`);
  }
}

async function prepare({ dir, tag, notes }) {
  if (!existsSync(dir)) throw new Error(`${dir} does not exist`);
  const installers = findInstallers(dir);
  if (installers.length === 0) throw new Error(`no ${PREFIX}-desktop-${version}-* installers in ${dir}`);
  const owners = new Map();
  const platformKey = ({ os, deb }, cpu) => `${OS[os]}-${cpu}${deb ? "-deb" : ""}`;
  for (const installer of installers) {
    checkInstaller(installer);
    for (const cpu of ARCHES[installer.arch]) {
      const platform = platformKey(installer, cpu);
      if (owners.has(platform)) {
        throw new Error(`more than one installer for ${platform}: ${owners.get(platform)} and ${basename(installer.file)}`);
      }
      owners.set(platform, basename(installer.file));
    }
  }
  const env = signingEnv();
  tauriCli();
  // A manifest from an earlier run must not outlive a failed one.
  const manifest = join(dir, "latest.json");
  rmSync(manifest, { force: true });

  const platforms = {};
  const assets = new Set();
  for (const installer of installers) {
    const { os, arch, file } = installer;
    let update = file;
    if (os === "macos") {
      update = file.replace(/\.dmg$/, ".app.tar.gz");
      await packMacApp(file, update, arch);
    }
    const entry = {
      signature: sign(update, env),
      url: `https://github.com/${REPO}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(basename(update))}`,
    };
    for (const cpu of ARCHES[arch]) {
      const platform = platformKey(installer, cpu);
      platforms[platform] = entry;
      console.log(`  ${platform}: ${basename(update)}`);
    }
    assets.add(file).add(update);
  }

  const apk = join(dir, APK);
  if (existsSync(apk)) assets.add(apk);
  for (const asset of assets) {
    if (statSync(asset).size >= MAX_ASSET_BYTES) throw new Error(`${basename(asset)} is 2 GB or larger, too big for a GitHub Release`);
  }

  writeFileSync(
    `${manifest}.tmp`,
    `${JSON.stringify({ version, notes, pub_date: new Date().toISOString(), platforms }, null, 2)}\n`,
  );
  renameSync(`${manifest}.tmp`, manifest);
  console.log(`Wrote ${manifest} for Release ${tag}`);
  return { assets: [...assets], manifest, platforms: Object.keys(platforms) };
}

/** Fail before signing when a usual release file is missing. */
function checkRelease(dir, allowMissing) {
  if (!existsSync(dir)) throw new Error(`${dir} does not exist`);

  const installers = findInstallers(dir);
  for (const installer of installers) checkInstaller(installer);
  const files = (os) => installers.filter((installer) => installer.os === os).map(({ file }) => file);
  const apk = join(dir, APK);
  if (existsSync(apk) && readBytes(apk, 2).toString("ascii") !== "PK") throw new Error(`${apk} is not an Android .apk`);
  const expected = [
    ["macOS .dmg", files("macos")],
    [`Windows ${PREFIX}-desktop-${version}-windows-x64-setup.exe`, files("windows")],
    [APK, [apk].filter(existsSync)],
  ];
  if (files("linux").length > 0) expected.push(["Linux packages", files("linux")]);
  const missing = [];
  console.log(`Checking ${NAME} ${version} in ${dir}`);
  for (const [label, found] of expected) {
    if (found.length === 0) {
      missing.push(label);
      console.log(`  MISSING  ${label}`);
    }
    for (const file of found) console.log(`  OK       ${basename(file)}`);
  }

  const versioned = new RegExp(`^${PREFIX}-desktop-\\d`);
  const stale = readdirSync(dir).filter((name) => versioned.test(name) && !name.startsWith(`${PREFIX}-desktop-${version}-`));
  if (stale.length > 0) console.log(`  Ignoring ${stale.length} file(s) from other versions.`);
  if (missing.length > 0 && !allowMissing) {
    throw new Error(`missing ${missing.join(", ")}. Copy them into ${dir}, or rerun with --allow-missing.`);
  }
  if (missing.length > 0) console.log(`  Continuing without ${missing.join(", ")}.`);
}

/** The GitHub Release for this tag, or null when it does not exist yet. */
function findGitHubRelease(tag) {
  const view = spawnSync("gh", ["release", "view", tag, "--repo", REPO, "--json", "isDraft,isPrerelease"], {
    encoding: "utf8",
  });
  if (view.error) throw new Error("the gh CLI is needed for --upload");
  if (view.status === 0) return JSON.parse(view.stdout);
  if (/not found/i.test(view.stderr)) return null;
  throw new Error(`gh release view failed: ${view.stderr.trim()}`);
}

function upload(tag, existing, { assets, manifest }, notes) {
  if (!existing) {
    run("gh", ["release", "create", tag, "--repo", REPO, "--draft", "--title", `${RELEASE_TITLE}-${version}`, "--notes", notes], {
      stdio: "inherit",
    });
    console.log(`Created draft Release ${tag}.`);
  }
  // Upload latest.json last so it never points at a file that is not there yet.
  run("gh", ["release", "upload", tag, "--repo", REPO, "--clobber", ...assets], { stdio: "inherit" });
  run("gh", ["release", "upload", tag, "--repo", REPO, "--clobber", manifest], { stdio: "inherit" });
  if (!existing || existing.isDraft) console.log(`Uploaded. Publish Release ${tag} and mark it Latest to turn updates on.`);
  else if (existing.isPrerelease) console.log(`Uploaded. Release ${tag} is a pre-release; updates stay off until it is a full release marked Latest.`);
  else console.log(`Uploaded to Release ${tag}. Make sure it is marked Latest.`);
}

const quote = (value) => (/^[\w./-]+$/.test(value) ? value : `'${value.replaceAll("'", "'\\''")}'`);

async function main(args) {
  const defaultDir = resolve(root, process.env.OUT_DIR || "release");
  let tag = "";
  let dir = defaultDir;
  let notes;
  let shouldUpload = false;
  let release = false;
  let allowMissing = false;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--") continue;
    if (arg === "--upload") shouldUpload = true;
    else if (arg === "--release") release = true;
    else if (arg === "--allow-missing") allowMissing = true;
    else if ((arg === "--dir" || arg === "--notes") && args[i + 1] && !args[i + 1].startsWith("--")) {
      const value = args[(i += 1)];
      if (arg === "--dir") dir = resolve(value);
      else notes = value;
    } else if (!arg.startsWith("-") && !tag) tag = arg;
    else throw new Error(`unknown argument: ${arg}. Usage: [tag] [--notes text] [--dir folder] [--upload]`);
  }
  tag ||= process.env[TAG_ENV] || version;
  checkTag(tag);
  checkVersions();
  if (release) {
    checkRelease(dir, allowMissing);
    console.log("");
  }
  const existing = shouldUpload ? findGitHubRelease(tag) : null;
  if (existing && !existing.isDraft) console.log(`Release ${tag} is already published; uploading replaces its files.`);
  notes ??= previousNotes(dir) ?? `${NAME} ${version}`;
  const result = await prepare({ dir, tag, notes });
  if (shouldUpload) {
    upload(tag, existing, result, notes);
    return;
  }
  console.log(`\nUpload these files to the GitHub Release tagged ${tag}:`);
  for (const file of [...result.assets, result.manifest]) {
    const bytes = statSync(file).size;
    const size = bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${Math.round(bytes / 1024 / 1024)} MB`;
    console.log(`  ${file}  (${size})`);
  }
  if (release) {
    if (result.platforms.includes("darwin-aarch64") && !result.platforms.includes("darwin-x86_64")) {
      console.log("\nNote: Intel Macs will not get an in-app update from this release.");
    }
    console.log("\nNo need to upload the .sig files. Their signatures are inside latest.json.");
    console.log(`Keep the tag exactly ${tag}, publish the Release, and mark it Latest.`);
    const dirArg = dir === defaultDir ? "" : ` --dir ${quote(dir)}`;
    console.log(`To upload with this script instead: scripts/release.sh ${tag}${dirArg} --upload${allowMissing ? " --allow-missing" : ""}`);
  }
}

main(process.argv.slice(2)).catch((error) => {
  console.error(`error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
