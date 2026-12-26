/**
 * Oasis runtime checks shared by packaging scripts.
 *
 * `@oasiswww/browser` loads its platform package from its own tree, which may be
 * nested (`browser/node_modules/@oasiswww/browser-<platform>`) or hoisted
 * (`node_modules/@oasiswww/browser-<platform>`). A directory check that only
 * looks at the hoisted path misses a working install.
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

export const OASIS_SKILL_DIRS = [
  "oasis-browser",
  "oasis-native",
  "oasis-playwright-testing",
  "oasis-print-publishing",
  "oasis-spatial-apps",
  "oasis-photopea",
  "oasis-web-research",
  "oasis-structured-data",
  "oasis-visual-qa",
  "oasis-report-builder",
  "oasis-web-debug",
  "oasis-profile-sessions",
  "vite-react",
  "nextjs",
  "frontend-debug",
];

export const OASIS_DIST_FILES = [
  "dist/cli/acp-stdio.js",
  "dist/protocol/session-policy-ops.js",
  "dist/tools/register-domain-tools.js",
  "dist/tools/builtin/browser/oasis-native-tool.js",
  "dist/tools/builtin/browser/oasis-runtime/native-oasis.mjs",
];

/** Files required by harness builds that include the SDK backend and warm pools. */
export const OASIS_EXTENDED_DIST_FILES = [
  "dist/tools/builtin/browser/oasis-native-extended.js",
  "dist/tools/builtin/browser/oasis-batch-tool.js",
  "dist/tools/builtin/browser/oasis-permissions.js",
  "dist/mcp/oasis-mcp.js",
  "dist/mcp/oasis-mcp-catalog.js",
  ...[
    "auth-store",
    "events",
    "network-rules",
    "pdf-options",
    "playwright-extensions",
    "pool",
    "pool-child",
    "request-policy",
    "sdk-controller",
    "sdk-oasis",
    "sdk-oasis-child",
    "watchers",
  ].map((name) => `dist/tools/builtin/browser/oasis-runtime/${name}.mjs`),
];

export function oasisNativePackageName(
  platform = process.platform,
  arch = process.arch,
) {
  return {
    "darwin-arm64": "@oasiswww/browser-darwin-arm64",
    "win32-x64": "@oasiswww/browser-win32-x64",
    "win32-arm64": "@oasiswww/browser-win32-arm64",
    "linux-x64": "@oasiswww/browser-linux-x64",
    "linux-arm64": "@oasiswww/browser-linux-arm64",
  }[`${platform}-${arch}`];
}

/** Resolve Oasis from a harness package.json, including the native platform package. */
export function resolveOasisRuntime(packageJson) {
  const require = createRequire(packageJson);
  const browserManifest = require.resolve("@oasiswww/browser/package.json");
  const nativeName = oasisNativePackageName();
  let nativeManifest;
  if (nativeName !== undefined) {
    nativeManifest = createRequire(browserManifest).resolve(`${nativeName}/package.json`);
  }
  return { browserManifest, nativeName, nativeManifest };
}

export function oasisRuntimeProblem(packageJson) {
  try {
    resolveOasisRuntime(packageJson);
    return undefined;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

export function missingOasisSkills(skillsDir) {
  if (!existsSync(skillsDir)) return [...OASIS_SKILL_DIRS];
  return OASIS_SKILL_DIRS.filter((name) => {
    const skill = path.join(skillsDir, name, "SKILL.md");
    try {
      return !statSync(skill).isFile();
    } catch {
      return true;
    }
  });
}

export function missingOasisDistFiles(harnessRoot) {
  const browser = path.join(harnessRoot, "dist", "tools", "builtin", "browser");
  // Preserve support for previously pinned harness builds.
  let extended =
    existsSync(path.join(harnessRoot, "src", "tools", "builtin", "browser", "oasis-native-extended.ts")) ||
    OASIS_EXTENDED_DIST_FILES.some((rel) =>
      !rel.endsWith("/request-policy.mjs") && existsSync(path.join(harnessRoot, rel)),
    );
  if (!extended) {
    for (const name of ["oasis-tools.js", "oasis-runtime-loader.js"]) {
      const file = path.join(browser, name);
      if (existsSync(file) && /oasis-native-extended|sdk-oasis\.mjs|oasis-batch-tool/u.test(readFileSync(file, "utf8"))) {
        extended = true;
      }
    }
  }
  const required = extended ? [...OASIS_DIST_FILES, ...OASIS_EXTENDED_DIST_FILES] : [...OASIS_DIST_FILES];
  // These modules were added after the initial MCP integration.
  const later = [
    ["oasis-local-proxy", ["dist/mcp/oasis-local-proxy.js"]],
    ["oasis-external-server", ["dist/mcp/oasis-external-server.js", "dist/cli/oasis-mcp-stdio.js"]],
  ];
  for (const [name, files] of later) {
    let present =
      existsSync(path.join(harnessRoot, "src", "mcp", `${name}.ts`)) ||
      files.some((rel) => existsSync(path.join(harnessRoot, rel)));
    if (!present) {
      for (const importer of ["dist/mcp/oasis-mcp.js", "dist/cli/run/mcp.js"]) {
        const file = path.join(harnessRoot, importer);
        if (existsSync(file) && readFileSync(file, "utf8").includes(`${name}.js`)) present = true;
      }
    }
    if (present) required.push(...files);
  }
  return required.filter((rel) => !existsSync(path.join(harnessRoot, rel)));
}

export function skillDirNames(skillsDir) {
  if (!existsSync(skillsDir)) return [];
  return readdirSync(skillsDir).filter((name) => {
    try {
      return statSync(path.join(skillsDir, name)).isDirectory();
    } catch {
      return false;
    }
  });
}
