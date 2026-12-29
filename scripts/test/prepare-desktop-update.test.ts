import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const version = readFileSync(path.join(root, "VERSION"), "utf8").trim();
const dirs: string[] = [];

function prepare(files: Record<string, string | Buffer>, args: string[] = []) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "envoydev-release-"));
  dirs.push(dir);
  for (const [name, body] of Object.entries(files)) writeFileSync(path.join(dir, name), body);
  const env = { ...process.env, TAURI_UPDATER_KEY_DIR: path.join(dir, "no-keys") } as NodeJS.ProcessEnv;
  for (const key of ["TAURI_SIGNING_PRIVATE_KEY", "TAURI_SIGNING_PRIVATE_KEY_PATH", "TAURI_UPDATER_KEY_PATH", "ENVOYDEV_RELEASE_TAG"]) {
    delete env[key];
  }
  const result = spawnSync(process.execPath, [path.join(root, "scripts/prepare-desktop-update.mjs"), "--dir", dir, ...args], {
    encoding: "utf8",
    env,
  });
  return { code: result.status, output: result.stdout + result.stderr };
}

function exe(product: string, productVersion: string): Buffer {
  return Buffer.concat([
    Buffer.from("MZ"),
    Buffer.from(`ProductName\0\0${product}\0\0ProductVersion\0\0${productVersion}\0`, "utf16le"),
  ]);
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("prepare-desktop-update", () => {
  const windows = `envoydev-desktop-${version}-windows-x64-setup.exe`;

  it("refuses a tag for another version", () => {
    expect(prepare({}, ["99.0.0"]).output).toContain("does not match version");
    expect(prepare({}, ["EnvoyCoder-99-0-0"]).output).toContain("does not match version");
  });

  it("lists what a release is missing", () => {
    const { code, output } = prepare({ [windows]: exe("EnvoyDev", version) }, ["--release"]);
    expect(code).toBe(1);
    expect(output).toContain(`OK       ${windows}`);
    expect(output).toContain("MISSING  macOS .dmg");
    expect(output).toContain("MISSING  envoydev-android.apk");
  });

  it("refuses installers with the wrong version, product or architecture", () => {
    expect(prepare({ [windows]: exe("EnvoyDev", "0.0.1") }).output).toContain("contains version 0.0.1");
    expect(prepare({ [windows]: exe("Other", version) }).output).toContain("installer for Other");
    const unknown = prepare({ [`envoydev-desktop-${version}-windows-unknown-setup.exe`]: exe("EnvoyDev", version) });
    expect(unknown.output).toContain("unsupported architecture");
  });

  it("accepts Linux packages and then asks for the signing key", () => {
    const appImage = Buffer.alloc(32);
    Buffer.from("7f454c46", "hex").copy(appImage);
    appImage.writeUInt16LE(62, 18);
    const { output } = prepare({
      [`envoydev-desktop-${version}-linux-x64.AppImage`]: appImage,
      [`envoydev-desktop-${version}-linux-x64.deb`]: "!<arch>\ndebian-binary",
    });
    expect(output).toContain("update signing key not found");
  });
});
