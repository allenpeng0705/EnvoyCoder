/**
 * Resolve the exact Envoy Harness commit and Oasis versions for one packaging run.
 *
 * Default packaging follows envoy-harness `main` and the public npm `latest` tags.
 * Explicit harness selections keep the Oasis versions that harness declares, so an
 * older build can be reproduced. The release workflow resolves everything once and
 * passes exact values to every platform.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { readHarnessCommit } from "./harness-pin.mjs";
import { resolveOasisRuntime } from "./oasis-runtime.mjs";

export const DEFAULT_HARNESS_URL = "https://github.com/allenpeng0705/envoy-harness.git";
export const BUILD_INFO_FILE = "build-info.json";

const FULL_COMMIT = /^[0-9a-f]{40}$/;
const EXACT_VERSION =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

export const OASIS_OVERRIDES = {
  "@oasiswww/browser": "ENVOY_OASIS_BROWSER_VERSION",
  "@oasiswww/playwright": "ENVOY_OASIS_PLAYWRIGHT_VERSION",
};

function value(env, name) {
  return (env[name] ?? "").trim();
}

function exactVersion(version, label) {
  if (typeof version !== "string" || !EXACT_VERSION.test(version)) {
    throw new Error(`${label} is not an exact version: ${JSON.stringify(version)}`);
  }
  return version;
}

export function latestHarnessCommit(url = DEFAULT_HARNESS_URL, spawn = spawnSync) {
  const result = spawn("git", ["ls-remote", "--exit-code", url, "refs/heads/main"], {
    encoding: "utf8",
    timeout: 60_000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    windowsHide: true,
  });
  if (result.error || result.status !== 0) {
    const detail = result.error?.message ?? (result.stderr ?? "").trim();
    throw new Error(
      `Could not resolve the latest Envoy Harness commit from ${url}: ${detail || `git exited ${result.status}`}.\n` +
        "  Packaging will not substitute an older commit. Retry, or set ENVOY_HARNESS_COMMIT to build a specific commit.",
    );
  }
  for (const line of (result.stdout ?? "").split(/\r?\n/)) {
    const [commit, ref] = line.trim().split(/\s+/);
    if (ref === "refs/heads/main" && FULL_COMMIT.test(commit ?? "")) return commit;
  }
  throw new Error(`${url} did not return a full commit for refs/heads/main.`);
}

function githubBranchApi(url) {
  let owner;
  let repo;
  const scp = /^git@github\.com:([^/]+)\/([^/]+)$/i.exec(url);
  if (scp) {
    [, owner, repo] = scp;
  } else {
    try {
      const parsed = new URL(url);
      if (
        parsed.hostname.toLowerCase() !== "github.com" ||
        !["https:", "ssh:"].includes(parsed.protocol)
      ) {
        return undefined;
      }
      const parts = parsed.pathname.replace(/\/$/, "").split("/").filter(Boolean);
      if (parts.length !== 2) return undefined;
      [owner, repo] = parts;
    } catch {
      return undefined;
    }
  }
  repo = repo.replace(/\.git$/i, "");
  if (!/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(repo)) return undefined;
  return `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/ref/heads/main`;
}

function runGitLookup(url, { signal, timeout, http11 = false }) {
  return new Promise((resolve, reject) => {
    const args = [
      ...(http11 ? ["-c", "http.version=HTTP/1.1"] : []),
      "ls-remote",
      "--exit-code",
      url,
      "refs/heads/main",
    ];
    const child = spawn("git", args, {
      env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    let settled = false;

    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      if (error) reject(error);
      else resolve(result);
    };
    const stop = (message) => {
      // Git for Windows can launch a child process that keeps the output pipes open.
      child.kill("SIGKILL");
      child.stdout.destroy();
      child.stderr.destroy();
      finish(new Error(message));
    };
    const abort = () => stop("Git lookup cancelled.");
    const timer = setTimeout(
      () => stop(`git ls-remote timed out after ${Math.round(timeout / 1000)} seconds.`),
      timeout,
    );
    signal.addEventListener("abort", abort, { once: true });
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => finish(error));
    child.on("close", (status) => {
      if (status !== 0) {
        finish(new Error(stderr.trim() || `git exited ${status}`));
        return;
      }
      for (const line of stdout.split(/\r?\n/)) {
        const [commit, ref] = line.trim().split(/\s+/);
        if (ref === "refs/heads/main" && FULL_COMMIT.test(commit ?? "")) {
          finish(undefined, commit);
          return;
        }
      }
      finish(new Error(`${url} did not return a full commit for refs/heads/main.`));
    });
    if (signal.aborted) abort();
  });
}

async function githubApiCommit(api, { signal, timeout, fetchImpl }) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, timeout);
  try {
    const headers = {
      accept: "application/vnd.github+json",
      "cache-control": "no-cache",
      "user-agent": "envoydev-packaging",
    };
    const response = await fetchImpl(api, {
      headers,
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`GitHub API returned HTTP ${response.status}`);
    const data = await response.json();
    const commit = data?.object?.sha;
    if (
      data?.ref !== "refs/heads/main" ||
      data?.object?.type !== "commit" ||
      typeof commit !== "string" ||
      !FULL_COMMIT.test(commit)
    ) {
      throw new Error("GitHub API did not return a full commit for refs/heads/main.");
    }
    return commit;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", abort);
  }
}

/**
 * GitHub's Git and REST endpoints can fail independently. Both report the current
 * head of main; neither path substitutes a previously recorded commit.
 */
export async function latestHarnessCommitResilient(
  url = DEFAULT_HARNESS_URL,
  {
    fetchImpl = fetch,
    gitLookup = runGitLookup,
    hedgeAfter = 10_000,
    timeout = 30_000,
    log = (message) => process.stderr.write(`${message}\n`),
  } = {},
) {
  const api = githubBranchApi(url);
  const controller = new AbortController();
  const errors = [];

  try {
    return await new Promise((resolve, reject) => {
      let pending = 0;
      let done = false;
      let apiStarted = false;
      let retried = false;
      let hedge;

      const start = (label, lookup) => {
        pending++;
        Promise.resolve()
          .then(lookup)
          .then(
            (commit) => {
              if (done) return;
              done = true;
              clearTimeout(hedge);
              if (label !== "git") log(`Resolved the latest Envoy Harness commit using ${label}.`);
              controller.abort();
              resolve(commit);
            },
            (error) => {
              pending--;
              if (done) return;
              errors.push(`${label}: ${error instanceof Error ? error.message : String(error)}`);
              if (api && !apiStarted) {
                startApi();
              } else if (pending === 0 && !retried) {
                retried = true;
                log("Could not resolve the latest Envoy Harness commit; retrying Git over HTTP/1.1…");
                start("Git retry", () =>
                  gitLookup(url, { signal: controller.signal, timeout, http11: true }),
                );
              } else if (pending === 0) {
                done = true;
                clearTimeout(hedge);
                reject(
                  new Error(
                    `Could not resolve the latest Envoy Harness commit from ${url}.\n` +
                      errors.map((line) => `  ${line}\n`).join("") +
                      "  Packaging will not substitute an older commit. Retry, or set ENVOY_HARNESS_COMMIT to build a specific commit.",
                  ),
                );
              }
            },
          );
      };

      const startApi = () => {
        if (done || apiStarted || !api) return;
        apiStarted = true;
        clearTimeout(hedge);
        log("Git has not returned the latest Envoy Harness commit; checking the GitHub API…");
        start("GitHub API", () =>
          githubApiCommit(api, { signal: controller.signal, timeout, fetchImpl }),
        );
      };

      start("git", () => gitLookup(url, { signal: controller.signal, timeout }));
      if (api) hedge = setTimeout(startApi, hedgeAfter);
    });
  } finally {
    controller.abort();
  }
}

export async function latestOasisVersion(name, fetchImpl = fetch) {
  const url = `https://registry.npmjs.org/-/package/${encodeURIComponent(name)}/dist-tags`;
  try {
    const response = await fetchImpl(url, {
      headers: { accept: "application/json", "cache-control": "no-cache" },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const tags = await response.json();
    return exactVersion(tags?.latest, `${name} latest`);
  } catch (error) {
    throw new Error(
      `Could not resolve the latest ${name} from the public npm registry: ${error instanceof Error ? error.message : String(error)}.\n` +
        `  Packaging will not substitute an older version. Retry, or set ${OASIS_OVERRIDES[name]} to an exact version.`,
    );
  }
}

export function resolvePackagingHarness(
  env = process.env,
  { url = env.ENVOY_HARNESS_REPO_URL ?? DEFAULT_HARNESS_URL, latest = latestHarnessCommit } = {},
) {
  if (value(env, "ENVOY_HARNESS_COMMIT")) return readHarnessCommit(env);
  if (value(env, "ENVOY_HARNESS_USE_PIN") === "1") return readHarnessCommit(env);
  const commit = latest(url);
  const selected = (resolved) => ({
    commit: resolved,
    from: `${url} refs/heads/main`,
    source: "latest",
  });
  return typeof commit?.then === "function" ? commit.then(selected) : selected(commit);
}

/**
 * Oasis versions to install. A package omitted from the result keeps the version
 * declared by the explicitly selected harness.
 */
export async function resolvePackagingOasis(
  env = process.env,
  { latest = latestOasisVersion } = {},
) {
  const explicitHarness =
    Boolean(value(env, "ENVOY_HARNESS_DIR")) ||
    Boolean(value(env, "ENVOY_HARNESS_COMMIT")) ||
    value(env, "ENVOY_HARNESS_USE_PIN") === "1";
  const entries = await Promise.all(
    Object.entries(OASIS_OVERRIDES).map(async ([name, variable]) => {
      const override = value(env, variable);
      if (override) return [name, exactVersion(override, variable)];
      if (explicitHarness) return [name, undefined];
      return [name, exactVersion(await latest(name), name)];
    }),
  );
  return Object.fromEntries(entries.filter(([, version]) => version !== undefined));
}

/** Update every existing declaration without changing whether a package is optional. */
export function applyOasisVersions(pkg, versions) {
  let changed = false;
  for (const [name, version] of Object.entries(versions)) {
    exactVersion(version, name);
    for (const group of ["dependencies", "optionalDependencies", "peerDependencies", "devDependencies"]) {
      if (pkg[group]?.[name] !== undefined && pkg[group][name] !== version) {
        pkg[group][name] = version;
        changed = true;
      }
    }
  }
  return changed;
}

export function updateHarnessOasisManifest(source, versions) {
  const file = path.join(source, "packages", "envoy-harness", "package.json");
  const pkg = JSON.parse(readFileSync(file, "utf8"));
  const changed = applyOasisVersions(pkg, versions);
  if (changed) writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
  return changed;
}

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

function installedPackage(packageJson, name) {
  // Some Oasis packages do not export ./package.json. Look only inside the
  // staged tree so a dependency on the build machine cannot satisfy this check.
  const root = path.dirname(path.resolve(packageJson));
  const direct = path.join(root, "node_modules", ...name.split("/"), "package.json");
  if (existsSync(direct)) return readJson(direct).version;

  const require = createRequire(packageJson);
  for (const dir of require.resolve.paths(name) ?? []) {
    const relative = path.relative(root, dir);
    if (relative.startsWith("..") || path.isAbsolute(relative)) continue;
    const manifest = path.join(dir, ...name.split("/"), "package.json");
    if (existsSync(manifest)) return readJson(manifest).version;
  }
  throw new Error(`${name} is not installed in ${root}`);
}

export function installedOasisVersions(packageJson) {
  const runtime = resolveOasisRuntime(packageJson);
  const result = {
    "@oasiswww/browser": readJson(runtime.browserManifest).version,
    "@oasiswww/playwright": installedPackage(packageJson, "@oasiswww/playwright"),
    "playwright-core": installedPackage(packageJson, "playwright-core"),
  };
  if (runtime.nativeName !== undefined) {
    const native = readJson(runtime.nativeManifest);
    const browser = readJson(runtime.browserManifest);
    const expected = browser.optionalDependencies?.[runtime.nativeName];
    if (expected !== undefined && native.version !== expected) {
      throw new Error(
        `${runtime.nativeName} is ${native.version}, but @oasiswww/browser requires ${expected}.`,
      );
    }
    result[runtime.nativeName] = native.version;
  }
  return result;
}

export function writeBuildInfo(dest, { commit, source, dirty = false }) {
  const packageJson = path.join(dest, "package.json");
  const pkg = readJson(packageJson);
  const oasis = installedOasisVersions(packageJson);
  for (const name of Object.keys(OASIS_OVERRIDES)) {
    if (pkg.dependencies?.[name] !== oasis[name]) {
      throw new Error(
        `Staged ${name} is ${oasis[name]}, but the bundle requested ${pkg.dependencies?.[name]}.`,
      );
    }
  }
  const info = {
    harness: { commit: commit ?? null, version: pkg.version ?? null, source, dirty },
    oasis,
  };
  writeFileSync(path.join(dest, BUILD_INFO_FILE), `${JSON.stringify(info, null, 2)}\n`);
  return info;
}

export function buildInfoProblem(dest, env = process.env) {
  try {
    const file = path.join(dest, BUILD_INFO_FILE);
    if (!existsSync(file)) return `${BUILD_INFO_FILE} is missing; stage the bundle again`;
    const info = readJson(file);
    const commit = info.harness?.commit;
    if (commit !== null && !FULL_COMMIT.test(commit ?? "")) {
      return `${BUILD_INFO_FILE} has an invalid harness commit`;
    }
    if (commit === null && info.harness?.source !== "directory") {
      return `${BUILD_INFO_FILE} does not record the harness commit`;
    }
    const expectedCommit = value(env, "ENVOY_HARNESS_COMMIT");
    if (!value(env, "ENVOY_HARNESS_DIR") && expectedCommit && commit !== expectedCommit) {
      return `staged harness is ${commit}, but ENVOY_HARNESS_COMMIT is ${expectedCommit}`;
    }
    const packageJson = path.join(dest, "package.json");
    const installed = installedOasisVersions(packageJson);
    const pkg = readJson(packageJson);
    for (const [name, version] of Object.entries(installed)) {
      if (info.oasis?.[name] !== version) {
        return `${name} is ${version}, but ${BUILD_INFO_FILE} records ${info.oasis?.[name]}`;
      }
    }
    for (const [name, variable] of Object.entries(OASIS_OVERRIDES)) {
      if (pkg.dependencies?.[name] !== installed[name]) {
        return `${name} is ${installed[name]}, but package.json requests ${pkg.dependencies?.[name]}`;
      }
      const expected = value(env, variable);
      if (expected && installed[name] !== expected) {
        return `${name} is ${installed[name]}, but ${variable} is ${expected}`;
      }
    }
    return undefined;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}
