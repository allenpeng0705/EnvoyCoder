import { describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { resolveEnvoyHarnessRuntime } from "../src/daemon/harness-runtime.js";

describe("resolveEnvoyHarnessRuntime", () => {
  it("reads the pin and package version from this checkout", () => {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
    const info = resolveEnvoyHarnessRuntime(root);
    expect(info).toBeDefined();
    const pin = readFileSync(path.join(root, "scripts", "envoy-harness.pin"), "utf8").trim();
    expect(info!.commit).toBe(pin);
    expect(info!.shortCommit).toBe(pin.slice(0, 7));
    expect(info!.version.length).toBeGreaterThan(0);
  });
});

describe("bundled Envoy Harness runtime", () => {
  it("reports the commit recorded in the installed bundle", () => {
    const root = mkdtempSync(path.join(os.tmpdir(), "envoydev-runtime-"));
    try {
      const harness = path.join(root, "envoy-harness");
      mkdirSync(harness);
      mkdirSync(path.join(root, "bin"));
      mkdirSync(path.join(root, "scripts"));
      writeFileSync(path.join(root, "scripts", "envoy-harness.pin"), `${"a".repeat(40)}\n`);
      writeFileSync(path.join(harness, "package.json"), JSON.stringify({ version: "0.5.0" }));
      const env = { ENVOYDEV_BUNDLED_BIN: path.join(root, "bin") };

      expect(resolveEnvoyHarnessRuntime(root, env)?.commit).toBe("a".repeat(40));

      writeFileSync(
        path.join(harness, "build-info.json"),
        JSON.stringify({ harness: { commit: "b".repeat(40), version: "0.5.0" } }),
      );
      expect(resolveEnvoyHarnessRuntime(root, env)).toEqual({
        version: "0.5.0",
        commit: "b".repeat(40),
        shortCommit: "bbbbbbb",
      });
      expect(resolveEnvoyHarnessRuntime(root, {})?.commit).toBe("a".repeat(40));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
