/**
 * Oasis runtime checks shared by packaging scripts.
 *
 * `@oasiswww/browser` loads its platform package from its own tree, which may be
 * nested (`browser/node_modules/@oasiswww/browser-<platform>`) or hoisted
 * (`node_modules/@oasiswww/browser-<platform>`). A directory check that only
 * looks at the hoisted path misses a working install.
 */

import { existsSync, readdirSync, statSync } from "node:fs";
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
  return OASIS_DIST_FILES.filter((rel) => !existsSync(path.join(harnessRoot, rel)));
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
