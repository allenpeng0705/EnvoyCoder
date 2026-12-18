/**
 * Coder-owned Strata: argv, fail-closed install, and the rule that a turn never starts the engine.
 */

import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { coderPaths } from "@envoydev/host-bridge";
import { afterEach, describe, expect, it } from "vitest";

import { strataLaunchArgs } from "../src/daemon/local-strata/args.js";
import { findBundledStrataCli } from "../src/daemon/local-strata/bundle.js";
import { strataCatalog } from "../src/daemon/local-strata/catalog.js";
import { effectiveMemoryBytes } from "../src/daemon/local-strata/hardware.js";
import { sha256Hex, type CliResult, type StrataIo } from "../src/daemon/local-strata/io.js";
import { strataControlPin, type StrataControlPin } from "../src/daemon/local-strata/manifest.js";
import { CODER_STRATA_PORT } from "../src/daemon/local-strata/ports.js";
import { controlDownloadUrls, packSourceOrder, resolveStrataRegion, STRATA_MIN_ARCHIVE_BYTES } from "../src/daemon/local-strata/region.js";
import { StrataController } from "../src/daemon/local-strata/service.js";
import { copyStrataTree, strataPythonReady } from "../../../scripts/fetch-strata-cli.mjs";

const homes: string[] = [];

afterEach(() => {
  for (const home of homes.splice(0)) rmSync(home, { recursive: true, force: true });
});

function home(): ReturnType<typeof coderPaths> {
  const dir = mkdtempSync(join(tmpdir(), "envoydev-strata-"));
  homes.push(dir);
  return coderPaths(dir);
}

function io(runImpl?: StrataIo["run"], pin?: StrataControlPin): { io: StrataIo; calls: { command: string; args: string[] }[] } {
  const calls: { command: string; args: string[] }[] = [];
  const built: StrataIo = {
    platform: "macos",
    arch: "arm64",
    totalMemoryBytes: 64 * 1024 * 1024 * 1024,
    ...(pin !== undefined ? { pin } : {}),
    freeBytes: async () => 200 * 1024 * 1024 * 1024,
    run: (command, args) => {
      calls.push({ command, args: [...args] });
      if (runImpl !== undefined) return runImpl(command, args, {});
      const done = Promise.resolve<CliResult>({ code: 0, stdout: "{}\n", stderr: "" });
      return { done, cancel: () => undefined };
    },
    fetchBytes: async () => new Uint8Array(),
    unpack: async () => undefined,
    findCli: async () => "/opt/strata",
  };
  return { io: built, calls };
}

const quiet = {
  ollama: async () => ({ ok: false, modelIds: [] as string[] }),
  foreign: async () => undefined,
  ours: async () => ({ ok: false, modelIds: [] as string[] }),
};

describe("strata launch args", () => {
  it("serves on 18795, loopback, vision off, and never Home's port", () => {
    const args = strataLaunchArgs({
      family: "coder",
      model: "IQ1_M",
      dataDir: "/data",
      apiKey: "secret",
    });
    expect(args).toContain(String(CODER_STRATA_PORT));
    expect(args).toContain("--access");
    expect(args).toContain("local");
    expect(args).toContain("--vision");
    expect(args).toContain("off");
    expect(args.join(" ")).not.toContain("18794");
    expect(args.join(" ")).not.toContain("18792");
    expect(strataLaunchArgs({ family: "coder", dataDir: "/data", apiKey: "x", stop: true })).toEqual([
      "launch",
      "--stop",
      "--data-dir",
      "/data",
    ]);
    expect(packSourceOrder("cn")[0]).toBe("modelscope");
    expect(packSourceOrder("global")[0]).toBe("huggingface");
  });

  it("lists the coding pack first when it fits", () => {
    const rows = strataCatalog({ totalMemoryBytes: 64 * 1024 * 1024 * 1024, platform: "macos" });
    expect(rows[0]?.id).toBe("qwen3.8-flash-next-coder");
    expect(rows[0]?.recommended).toBe(true);
    expect(rows.find((row) => row.id === "qwen3.6-35b-a3b")?.fit).toBe("does-not-fit");
  });

  it("picks a larger quant on a larger computer and a smaller one when memory is tight", () => {
    const gb = 1024 * 1024 * 1024;
    const tight = strataCatalog({ totalMemoryBytes: 13 * gb, platform: "macos" });
    expect(tight.find((row) => row.id === "inkling-2-mini")?.model).toBe("SQ-10");
    const roomy = strataCatalog({ totalMemoryBytes: 80 * gb, platform: "linux" });
    expect(roomy.find((row) => row.id === "qwen3.8-flash-next")?.model).toBe("IQ3_S");
    expect(roomy.find((row) => row.id === "qwen3.6-35b-a3b")?.model).toBe("Q8_0");
    expect(effectiveMemoryBytes({ accel: "metal", systemRamBytes: 64 * gb })).toBe(64 * gb);
    expect(effectiveMemoryBytes({ accel: "cpu", systemRamBytes: 64 * gb })).toBe(48 * gb);
  });

  it("tries China mirrors first for a Chinese locale and GitHub first otherwise", () => {
    const pin = strataControlPin("macos", "arm64");
    expect(pin).toBeDefined();
    expect(resolveStrataRegion({ preference: "auto", env: { LANG: "zh_CN.UTF-8" } })).toBe("cn");
    expect(resolveStrataRegion({ preference: "auto", env: {}, timeZone: "Asia/Shanghai" })).toBe("cn");
    expect(resolveStrataRegion({ preference: "global", env: { LANG: "zh_CN.UTF-8" } })).toBe("global");
    expect(controlDownloadUrls(pin!, "cn")[0]).toContain("download.envoymesh.cn");
    expect(controlDownloadUrls(pin!, "global")[0]).toContain("github.com/Niko1221/Strata");
  });
});

describe("StrataController", () => {
  it("does not spawn when the pack is not on disk", async () => {
    const { io: fake, calls } = io();
    const controller = new StrataController(home(), undefined, fake, quiet);
    const status = await controller.start();
    expect(status.strata.lastErrorKind).toBe("pack-missing");
    expect(calls).toHaveLength(0);
  });

  it("does not spawn a second pack when another Strata is already listening", async () => {
    const { io: fake, calls } = io();
    const paths = home();
    const controller = new StrataController(paths, undefined, fake, {
      ...quiet,
      foreign: async () => 18794,
    });
    const { writeFile, mkdir } = await import("node:fs/promises");
    const root = join(paths.stateDir, "local-engine");
    await mkdir(root, { recursive: true });
    await writeFile(
      join(root, "strata-config.json"),
      JSON.stringify({ cliPath: "/opt/strata", packReady: false, launchPreference: "cloud", enabled: false, region: "global" }),
    );
    const status = await controller.download("qwen3.8-flash-next-coder");
    expect(status.strata.lastErrorKind).toBe("borrowed");
    expect(calls).toHaveLength(0);
  });

  it("treats exit 0 plus no-engine as failure", async () => {
    const { io: fake, calls } = io(() => ({
      done: Promise.resolve({ code: 0, stdout: "no engine for this computer\n", stderr: "" }),
      cancel: () => undefined,
    }));
    const paths = home();
    const { writeFile, mkdir } = await import("node:fs/promises");
    const root = join(paths.stateDir, "local-engine");
    await mkdir(root, { recursive: true });
    await writeFile(
      join(root, "strata-config.json"),
      JSON.stringify({ cliPath: "/opt/strata", packReady: false, launchPreference: "cloud", enabled: false, region: "global" }),
    );
    const controller = new StrataController(paths, undefined, fake, quiet);
    const status = await controller.download("qwen3.8-flash-next-coder");
    expect(status.strata.lastErrorKind).toBe("download-failed");
    expect(calls).toHaveLength(1);
    expect(calls[0]?.args.join(" ")).toContain("--plan");
    expect(calls[0]?.args.join(" ")).not.toContain("18795");
    expect(calls[0]?.args.join(" ")).not.toContain("18794");
  });

  it("starts the quant already on disk instead of a larger one", async () => {
    const { io: fake, calls } = io();
    const paths = home();
    const { writeFile, mkdir } = await import("node:fs/promises");
    const root = join(paths.stateDir, "local-engine");
    await mkdir(root, { recursive: true });
    await writeFile(
      join(root, "strata-config.json"),
      JSON.stringify({
        cliPath: "/opt/strata",
        packReady: true,
        familyId: "inkling-2-mini",
        launchModel: "SQ-10",
        launchPreference: "local",
        enabled: true,
        region: "global",
      }),
    );
    const controller = new StrataController(paths, undefined, fake, quiet);
    await controller.start("inkling-2-mini");
    const joined = calls.map((call) => call.args.join(" ")).join("\n");
    expect(joined).toContain("SQ-10");
    expect(joined).not.toContain("SQ-20");
    expect(joined).toContain("18795");
  });

  it("refuses an archive whose sha256 does not match the pin", async () => {
    const bytes = new TextEncoder().encode("not-the-archive");
    const pin: StrataControlPin = {
      platformKey: "macos-arm64",
      archiveName: "strata-control.tar.gz",
      sha256: sha256Hex(new TextEncoder().encode("other")),
      sizeBytes: bytes.byteLength,
      archiveKind: "tar.gz",
    };
    const { io: fake, calls } = io(undefined, pin);
    fake.fetchBytes = async () => bytes;
    const controller = new StrataController(home(), undefined, fake, quiet);
    const status = await controller.install();
    expect(status.strata.lastErrorKind).toBe("install-failed");
    expect(calls).toHaveLength(0);
  });

  it("uses the CLI shipped with the app and does not download another", async () => {
    const { io: fake, calls } = io();
    fake.bundledCli = "/Applications/EnvoyDev.app/Contents/Resources/strata/bin/strata";
    let fetched = 0;
    fake.fetchBytes = async () => {
      fetched += 1;
      return new Uint8Array();
    };
    const controller = new StrataController(home(), undefined, fake, quiet);
    const status = await controller.status();
    expect(status.strata.cliInstalled).toBe(true);
    expect(status.strata.bundled).toBe(true);
    const installed = await controller.install();
    expect(installed.strata.phase).toBe("installed");
    expect(fetched).toBe(0);
    expect(calls).toHaveLength(0);
    await controller.download("inkling-2-mini");
    expect(calls[0]?.command).toBe(fake.bundledCli);
  });

  it("waits until the server answers after the CLI has returned", async () => {
    const { io: fake } = io();
    fake.bundledCli = "/opt/EnvoyDev/strata/bin/strata";
    fake.readyDelayMs = 1;
    let probes = 0;
    const controller = new StrataController(home(), undefined, fake, {
      ...quiet,
      ours: async () => {
        probes += 1;
        return probes < 3
          ? { ok: false, modelIds: [] }
          : { ok: true, modelIds: ["served-coder"] };
      },
    });
    const status = await controller.download("inkling-2-mini");
    expect(status.strata.phase).toBe("serving");
    expect(status.strata.modelId).toBe("served-coder");
    expect(probes).toBeGreaterThanOrEqual(3);
  });

  it("keeps the download location when models are deleted, and reports a disk that is too small", async () => {
    const { io: fake } = io();
    fake.bundledCli = "/Applications/EnvoyDev.app/Contents/Resources/strata/bin/strata";
    fake.freeBytes = async () => 1024;
    const paths = home();
    const { writeFile, mkdir, readFile } = await import("node:fs/promises");
    const root = join(paths.stateDir, "local-engine");
    await mkdir(root, { recursive: true });
    await writeFile(
      join(root, "strata-config.json"),
      JSON.stringify({
        packReady: true,
        familyId: "inkling-2-mini",
        launchModel: "SQ-10",
        launchPreference: "local",
        enabled: false,
        region: "cn",
      }),
    );
    const controller = new StrataController(paths, undefined, fake, quiet);
    const before = await controller.status();
    expect(before.strata.catalog.every((row) => row.diskOk === false)).toBe(true);
    const after = await controller.uninstall(true);
    expect(after.strata.downloadRegion).toBe("cn");
    expect(after.strata.cliInstalled).toBe(true);
    expect(after.strata.familyId).toBeUndefined();
    const saved = JSON.parse(await readFile(join(root, "strata-config.json"), "utf8")) as { region?: string; packReady?: boolean };
    expect(saved.region).toBe("cn");
    expect(saved.packReady).toBe(false);
  });

  it("copies the CLI without pointing Python at the temporary folder", () => {
    const dir = mkdtempSync(join(tmpdir(), "envoydev-strata-copy-"));
    homes.push(dir);
    const src = join(dir, "src");
    mkdirSync(join(src, "python", "bin"), { recursive: true });
    writeFileSync(join(src, "python", "bin", "python3.12"), "python");
    symlinkSync("python3.12", join(src, "python", "bin", "python3"));
    mkdirSync(join(src, "bin"), { recursive: true });
    writeFileSync(join(src, "bin", "strata"), "#!/bin/sh\n");
    const dest = join(dir, "staged");
    copyStrataTree(src, dest);
    expect(readlinkSync(join(dest, "python", "bin", "python3"))).toBe("python3.12");
    expect(lstatSync(join(dest, "python", "bin", "python3")).isSymbolicLink()).toBe(true);
    expect(existsSync(join(dest, "python", "bin", "python3"))).toBe(true);
    expect(strataPythonReady(dest)).toBe(true);
    expect(readlinkSync(join(dest, "python", "bin", "python3"))).not.toContain(tmpdir());
  });

  it("finds a staged CLI beside the daemon and keeps the fetch pin in step", () => {
    const dir = mkdtempSync(join(tmpdir(), "envoydev-strata-bundle-"));
    homes.push(dir);
    const entry = join(dir, "daemon", "main.mjs");
    const cli = join(dir, "strata", "bin", "strata");
    mkdirSync(join(dir, "strata", "bin"), { recursive: true });
    writeFileSync(cli, "");
    expect(findBundledStrataCli({}, entry)).toBe(cli);
    const manifest = readFileSync(new URL("../src/daemon/local-strata/manifest.ts", import.meta.url), "utf8");
    const fetcher = readFileSync(new URL("../../../scripts/fetch-strata-cli.mjs", import.meta.url), "utf8");
    const digests = manifest.match(/[a-f0-9]{64}/g) ?? [];
    expect(digests.length).toBeGreaterThan(0);
    for (const digest of digests) expect(fetcher).toContain(digest);
  });

  it("accepts the China CDN copy when the GitHub file does not match the pin", async () => {
    const bytes = new Uint8Array(STRATA_MIN_ARCHIVE_BYTES);
    const pin: StrataControlPin = {
      platformKey: "macos-arm64",
      archiveName: "strata-control-0.1.77-macos-arm64.tar.gz",
      sha256: "deadbeef",
      sizeBytes: 1,
      archiveKind: "tar.gz",
    };
    const { io: fake, calls } = io(undefined, pin);
    const seen: string[] = [];
    fake.fetchBytes = async (url) => {
      seen.push(url);
      return bytes;
    };
    fake.unpack = async (_archive, dest) => {
      const { mkdir } = await import("node:fs/promises");
      await mkdir(dest, { recursive: true });
    };
    const previous = process.env.ENVOYDEV_STRATA_REGION;
    process.env.ENVOYDEV_STRATA_REGION = "cn";
    try {
      const controller = new StrataController(home(), undefined, fake, quiet);
      const status = await controller.install();
      expect(status.strata.cliInstalled).toBe(true);
      expect(seen[0]).toContain("download.envoymesh.cn");
      expect(calls).toHaveLength(0);
    } finally {
      if (previous === undefined) delete process.env.ENVOYDEV_STRATA_REGION;
      else process.env.ENVOYDEV_STRATA_REGION = previous;
    }
  });
});
