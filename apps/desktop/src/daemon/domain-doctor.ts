/**
 * Lightweight readiness hints for Envoy Harness Mobile / Web tool loops.
 *
 * Does not install anything — only reports what is missing so hosts can
 * surface Oasis / simulator readiness.
 *
 * Web tools are Oasis-first (`oasis_native`). Playwright packages stay optional
 * for `browser_*` / `oasis_browser` compatibility; Chromium is not a prerequisite.
 *
 * The Oasis probe follows the same harness EnvoyCoder will launch: bundled bin
 * first, then PATH, then the peer checkout. A sibling tree with Oasis must not
 * hide a launched harness that cannot load it.
 */

import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { probeHarness } from "@envoydev/agent-catalog";

import { otaHarnessPackageJson } from "./browser-runtime-ota.js";
import type { CoderPaths } from "@envoydev/host-bridge";

export type DomainDoctorKind = "mobile" | "webdev";

export type DomainDoctorHint = {
  kind: DomainDoctorKind;
  /** i18n key under task.composer.domain.doctor.* */
  messageKey: "task.composer.domain.doctor.mobile" | "task.composer.domain.doctor.webdev";
};

const OASIS_SKILL_MARKERS = ["oasis-browser", "oasis-native"] as const;
const OASIS_DIST_MARKERS = [
  path.join("dist", "protocol", "session-policy-ops.js"),
  path.join("dist", "tools", "register-domain-tools.js"),
  path.join("dist", "tools", "builtin", "browser", "oasis-native-tool.js"),
  path.join("dist", "tools", "builtin", "browser", "oasis-runtime", "native-oasis.mjs"),
] as const;

function onPath(bin: string): boolean {
  const which = process.platform === "win32" ? "where" : "which";
  const result = spawnSync(which, [bin], { encoding: "utf8" });
  return result.status === 0;
}

function oasisNativePackageName(): string | undefined {
  const names: Record<string, string> = {
    "darwin-arm64": "@oasiswww/browser-darwin-arm64",
    "win32-x64": "@oasiswww/browser-win32-x64",
    "win32-arm64": "@oasiswww/browser-win32-arm64",
    "linux-x64": "@oasiswww/browser-linux-x64",
    "linux-arm64": "@oasiswww/browser-linux-arm64",
  };
  return names[`${process.platform}-${process.arch}`];
}

function canResolveOasis(packageJson: string): boolean {
  try {
    // `@oasiswww/browser` exports only an `import` condition, so CJS `require.resolve`
    // of the package root fails. The `./package.json` subpath is exported and is enough
    // to prove the harness tree can load Oasis. The native platform package is resolved
    // from the browser package itself, which is where Oasis loads it.
    const browserManifest = createRequire(packageJson).resolve("@oasiswww/browser/package.json");
    const nativeName = oasisNativePackageName();
    if (nativeName !== undefined) {
      createRequire(browserManifest).resolve(`${nativeName}/package.json`);
    }
    return true;
  } catch {
    return false;
  }
}

function harnessRootFromPackageJson(packageJson: string): string {
  return path.dirname(packageJson);
}

function harnessHasOasisSurface(packageJson: string): boolean {
  const root = harnessRootFromPackageJson(packageJson);
  if (!OASIS_DIST_MARKERS.every((rel) => existsSync(path.join(root, rel)))) return false;
  return OASIS_SKILL_MARKERS.every((name) =>
    existsSync(path.join(root, "skills", name, "SKILL.md")),
  );
}

function walkForPinRoot(start: string): string | undefined {
  let dir = path.resolve(start);
  for (let i = 0; i < 10; i += 1) {
    if (existsSync(path.join(dir, "scripts", "envoy-harness.pin"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return undefined;
}

function packageJsonFromHarnessPath(entry: string): string | undefined {
  let current = path.resolve(entry);
  try {
    if (statSync(current).isFile()) current = path.dirname(current);
  } catch {
    return undefined;
  }

  const shimSibling = path.join(current, "..", "envoy-harness", "package.json");
  if (path.basename(current) === "bin" && existsSync(shimSibling)) return shimSibling;

  for (let i = 0; i < 8; i += 1) {
    const candidate = path.join(current, "package.json");
    if (existsSync(candidate)) {
      try {
        if (existsSync(path.join(current, "dist", "cli", "acp-stdio.js"))) return candidate;
      } catch {
        // Keep walking: a parent manifest is not necessarily the harness.
      }
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return undefined;
}

/** Harness package.json files whose node_modules can supply `@oasiswww/browser`. */
export function oasisHarnessPackageJsons(
  env: NodeJS.ProcessEnv = process.env,
  fromUrl: string = import.meta.url,
): string[] {
  const found: string[] = [];
  const push = (candidate: string) => {
    if (candidate && existsSync(candidate) && !found.includes(candidate)) found.push(candidate);
  };

  const bundledBin = (env.ENVOYDEV_BUNDLED_BIN ?? "").trim();
  if (bundledBin) {
    push(path.join(bundledBin, "..", "envoy-harness", "package.json"));
  }

  const roots = [
    walkForPinRoot(path.dirname(fileURLToPath(fromUrl))),
    walkForPinRoot(process.cwd()),
  ];
  for (const root of roots) {
    if (root === undefined) continue;
    push(path.join(root, "..", "envoy-harness", "packages", "envoy-harness", "package.json"));
    push(path.join(root, "build", "cache", "envoy-harness", "packages", "envoy-harness", "package.json"));
    push(
      path.join(root, "apps", "desktop", "src-tauri", "resources", "envoy-harness", "package.json"),
    );
  }
  return found;
}

/** The harness package.json EnvoyCoder would actually launch. */
export function launchedHarnessPackageJson(
  env: NodeJS.ProcessEnv = process.env,
  fromUrl: string = import.meta.url,
  paths?: CoderPaths,
): string | undefined {
  const otaPack = (env.ENVOYDEV_BROWSER_RUNTIME_PACK ?? "").trim();
  if (otaPack) {
    const pkg = path.join(otaPack, "package.json");
    if (existsSync(pkg)) return pkg;
  }
  if (paths) {
    const fromOta = otaHarnessPackageJson(paths);
    if (fromOta) return fromOta;
  }
  const bundledBin = (env.ENVOYDEV_BUNDLED_BIN ?? "").trim();
  if (bundledBin) {
    const bundledPkg = path.join(bundledBin, "..", "envoy-harness", "package.json");
    if (existsSync(path.join(bundledBin, process.platform === "win32" ? "envoy-harness.cmd" : "envoy-harness"))) {
      return existsSync(bundledPkg) ? bundledPkg : undefined;
    }
  }

  const probe = probeHarness("envoy-harness");
  if (probe.state === "ready" && probe.binaryPath) {
    const fromProbe = packageJsonFromHarnessPath(probe.binaryPath);
    if (fromProbe !== undefined) return fromProbe;
  }

  const sibling = oasisHarnessPackageJsons(env, fromUrl).find((candidate) =>
    candidate.includes(`${path.sep}envoy-harness${path.sep}packages${path.sep}envoy-harness${path.sep}`),
  );
  return sibling;
}

export function oasisBrowserAvailable(
  env: NodeJS.ProcessEnv = process.env,
  fromUrl: string = import.meta.url,
): boolean {
  const launched = launchedHarnessPackageJson(env, fromUrl);
  if (launched === undefined) return false;
  return canResolveOasis(launched) && harnessHasOasisSurface(launched);
}

/** Return a hint when the chosen domain's host tools look absent; otherwise undefined. */
export function domainDoctorHint(domain: DomainDoctorKind | undefined): DomainDoctorHint | undefined {
  if (domain === "mobile") {
    const ok = onPath("xcrun") || onPath("adb") || onPath("flutter");
    if (ok) return undefined;
    return { kind: "mobile", messageKey: "task.composer.domain.doctor.mobile" };
  }
  if (domain === "webdev") {
    if (oasisBrowserAvailable()) return undefined;
    return { kind: "webdev", messageKey: "task.composer.domain.doctor.webdev" };
  }
  return undefined;
}
