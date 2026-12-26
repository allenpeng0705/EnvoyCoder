import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  domainDoctorHint,
  launchedHarnessPackageJson,
  oasisBrowserAvailable,
  oasisHarnessPackageJsons,
} from "../src/daemon/domain-doctor.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const siblingHarness = path.join(
  repoRoot,
  "..",
  "envoy-harness",
  "packages",
  "envoy-harness",
  "package.json",
);

describe("domainDoctorHint", () => {
  it("returns nothing when domain is unset", () => {
    expect(domainDoctorHint(undefined)).toBeUndefined();
  });

  it("names a message key when probing mobile or webdev", () => {
    // Presence of tools depends on the machine; we only assert the shape when a hint appears.
    const mobile = domainDoctorHint("mobile");
    if (mobile !== undefined) {
      expect(mobile.messageKey).toBe("task.composer.domain.doctor.mobile");
    }
    const web = domainDoctorHint("webdev");
    if (web !== undefined) {
      expect(web.messageKey).toBe("task.composer.domain.doctor.webdev");
    }
  });
});

describe("oasisBrowserAvailable", () => {
  it("finds the sibling harness package that can resolve Oasis", () => {
    expect(existsSync(siblingHarness)).toBe(true);
    expect(oasisHarnessPackageJsons()).toContain(siblingHarness);
    expect(launchedHarnessPackageJson()).toBe(siblingHarness);
    expect(oasisBrowserAvailable()).toBe(true);
    expect(domainDoctorHint("webdev")).toBeUndefined();
  });

  it("looks beside a packaged ENVOYDEV_BUNDLED_BIN tree", () => {
    const bundled = path.join(repoRoot, "apps", "desktop", "src-tauri", "resources", "bin");
    const staged = path.join(
      repoRoot,
      "apps",
      "desktop",
      "src-tauri",
      "resources",
      "envoy-harness",
      "package.json",
    );
    const found = oasisHarnessPackageJsons({ ENVOYDEV_BUNDLED_BIN: bundled });
    if (existsSync(staged)) {
      expect(found).toContain(staged);
    } else {
      expect(found).not.toContain(staged);
    }
  });

  it("does not treat a sibling Oasis install as ready when the bundled harness is the launch target", () => {
    const bundled = path.join(repoRoot, "apps", "desktop", "src-tauri", "resources", "bin");
    const staged = path.join(
      repoRoot,
      "apps",
      "desktop",
      "src-tauri",
      "resources",
      "envoy-harness",
      "package.json",
    );
    if (!existsSync(path.join(bundled, "envoy-harness")) || !existsSync(staged)) return;
    expect(launchedHarnessPackageJson({ ENVOYDEV_BUNDLED_BIN: bundled })).toBe(staged);
    if (!existsSync(path.join(path.dirname(staged), "node_modules", "@oasiswww", "browser"))) {
      expect(oasisBrowserAvailable({ ENVOYDEV_BUNDLED_BIN: bundled })).toBe(false);
    }
  });
});
