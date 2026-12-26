import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import {
  missingOasisDistFiles,
  missingOasisSkills,
  oasisNativePackageName,
  resolveOasisRuntime,
} from "../lib/oasis-runtime.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const sibling = path.join(root, "..", "envoy-harness", "packages", "envoy-harness");

describe("Oasis runtime packaging checks", () => {
  it("resolves the sibling harness browser and native packages", () => {
    expect(existsSync(path.join(sibling, "package.json"))).toBe(true);
    const resolved = resolveOasisRuntime(path.join(sibling, "package.json"));
    expect(resolved.browserManifest).toContain(`${path.sep}@oasiswww${path.sep}browser${path.sep}`);
    const nativeName = oasisNativePackageName();
    if (nativeName !== undefined) {
      expect(resolved.nativeManifest).toContain(nativeName.replace("@oasiswww/", ""));
    }
  });

  it("finds Oasis dist files and skills on the sibling harness", () => {
    expect(missingOasisDistFiles(sibling)).toEqual([]);
    expect(missingOasisSkills(path.join(sibling, "skills"))).toEqual([]);
  });
});
