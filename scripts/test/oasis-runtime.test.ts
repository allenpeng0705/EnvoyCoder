import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import {
  OASIS_DIST_FILES,
  OASIS_EXTENDED_DIST_FILES,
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

describe("extended Oasis runtime packaging checks", () => {
  it("supports older harness builds and detects missing extended runtime files", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "oasis-packaging-"));
    const write = (relative: string, content = "") => {
      const file = path.join(dir, relative);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, content);
    };
    try {
      for (const file of OASIS_DIST_FILES) write(file);
      expect(missingOasisDistFiles(dir)).toEqual([]);

      write("dist/tools/builtin/browser/oasis-tools.js", 'export { oasisNativeTool } from "./oasis-native-extended.js";');
      expect(missingOasisDistFiles(dir)).toEqual(
        OASIS_EXTENDED_DIST_FILES.filter((file) => !OASIS_DIST_FILES.includes(file)),
      );

      for (const file of OASIS_EXTENDED_DIST_FILES) write(file);
      expect(missingOasisDistFiles(dir)).toEqual([]);

      const missing = "dist/tools/builtin/browser/oasis-runtime/sdk-oasis-child.mjs";
      rmSync(path.join(dir, missing));
      expect(missingOasisDistFiles(dir)).toEqual([missing]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("packaged Oasis MCP checks", () => {
  const tool = {
    name: "oasis_navigate",
    inputSchema: {
      type: "object",
      properties: { url: { type: "string", description: "URL" } },
      required: ["url"],
    },
  };

  it("ignores presentation changes and reports added, removed, and changed tools", async () => {
    const { compareOasisMcpCatalog } = await import("../lib/oasis-mcp-smoke.mjs");
    expect(compareOasisMcpCatalog([tool], [{
      ...tool,
      inputSchema: {
        ...tool.inputSchema,
        properties: { url: { type: "string", description: "Address" } },
        additionalProperties: false,
      },
    }])).toEqual([]);
    expect(compareOasisMcpCatalog([tool], [])).toEqual([
      "packaged Oasis is missing MCP tool oasis_navigate",
    ]);
    expect(compareOasisMcpCatalog([], [tool])).toEqual([
      "packaged Oasis provides MCP tool oasis_navigate, which this harness does not register",
    ]);
    expect(compareOasisMcpCatalog([tool], [{
      ...tool,
      inputSchema: { type: "object", properties: { url: { type: "number" } }, required: ["url"] },
    }])).toEqual([
      "MCP tool oasis_navigate has different parameters in the packaged Oasis and the harness",
    ]);
  });

  it("starts the installed Oasis MCP server and checks its browser restrictions", async () => {
    const { checkOasisMcp } = await import("../lib/oasis-mcp-smoke.mjs");
    await checkOasisMcp(sibling, "Packaged Oasis MCP test");
  }, 60_000);
});
