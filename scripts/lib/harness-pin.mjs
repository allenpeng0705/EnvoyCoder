/**
 * The Envoy Harness commit a shipped bundle is built from — and the clone that puts exactly that
 * commit on disk.
 *
 * ## Why a pin, when the harness is only a peer
 *
 * The packaged desktop app **stages a built harness at package time** (`stage-desktop-bundle.mjs`), so
 * an installed EnvoyDev carries the agent runtime it was built with. The commit is the *only*
 * reliable handle on that runtime: harness package versions move together (or stay placeholder)
 * and do not identify a unique revision. Cloning the default branch HEAD at package time means two
 * builds of the same product tag can ship two different agent runtimes with nothing in the artifact
 * to say so. `scripts/envoy-harness.pin` is that missing handle: one line, the full commit.
 * `ENVOY_HARNESS_COMMIT` is the deliberate override (a release candidate, a bisect); the pin is the
 * default.
 *
 * ## Why the fetch names the commit, and what happens when it cannot be reached
 *
 * `git fetch --depth 1 <url> <sha>` is a *server* capability
 * (`uploadpack.allowReachableSHA1InWant` / `allowAnySHA1InWant`). GitHub answers it for a reachable
 * commit; a bare local clone may not, so a refusal falls back to a full fetch and then demands the
 * **same** commit. A branch tip is never an acceptable substitute — silently shipping `main` when the
 * pin is old is the exact failure this file exists to prevent — so an unreachable commit is a failed
 * build that names the sha and carries git's own words.
 */

import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** This repo's root (`scripts/lib/` → up two). */
export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

/** The tracked pin. One line, the full commit; the only file a deliberate bump has to touch. */
export const HARNESS_PIN_FILE = path.join(repoRoot, "scripts", "envoy-harness.pin");

const FULL_COMMIT = /^[0-9a-f]{40}$/;

/** The first non-empty line of git's stderr, so an error stays a sentence instead of a wall. */
function firstLine(text) {
  return (
    (text ?? "")
      .split("\n")
      .map((line) => line.trim())
      .find((line) => line.length > 0) ?? "(no output)"
  );
}

function git(dest, args) {
  const result = spawnSync("git", ["-C", dest, ...args], { encoding: "utf8" });
  if (result.error) throw new Error(`git ${args.join(" ")} failed to start: ${result.error.message}`);
  return result;
}

function must(dest, args) {
  const result = git(dest, args);
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed in ${dest}: ${firstLine(result.stderr)}`);
  }
  return result;
}

/**
 * The commit to build, from the pin or from `ENVOY_HARNESS_COMMIT`.
 *
 * Returned with its *source* as well as its value: the stager prints which of the two it is about to
 * build, because "which harness is in this artifact" is the question the pin exists to answer, and a
 * build log that does not say whether an override was in play answers it only halfway.
 */
export function readHarnessCommit(env = process.env) {
  const override = (env.ENVOY_HARNESS_COMMIT ?? "").trim();
  if (override.length > 0) {
    if (!FULL_COMMIT.test(override)) {
      throw new Error(
        `ENVOY_HARNESS_COMMIT is not a full 40-character commit: ${JSON.stringify(override)}.\n` +
          "  Only a full commit identifies a harness revision (package versions are not unique).",
      );
    }
    return { commit: override, from: "ENVOY_HARNESS_COMMIT", source: "override" };
  }
  let pinned;
  try {
    pinned = readFileSync(HARNESS_PIN_FILE, "utf8").trim();
  } catch {
    throw new Error(
      `the Envoy Harness pin is missing: ${path.relative(repoRoot, HARNESS_PIN_FILE)}\n` +
        "  Recreate it with the commit to ship (docs/upgrading.md §3), or set ENVOY_HARNESS_COMMIT.",
    );
  }
  if (!FULL_COMMIT.test(pinned)) {
    throw new Error(
      `${path.relative(repoRoot, HARNESS_PIN_FILE)} does not name a full 40-character commit: ` +
        `${JSON.stringify(pinned)}.\n` +
        "  Fix the pin (docs/upgrading.md §3), or set ENVOY_HARNESS_COMMIT to override it.",
    );
  }
  return { commit: pinned, from: path.relative(repoRoot, HARNESS_PIN_FILE), source: "pin" };
}

function fetchLocalCommit(dest, local, commit) {
  // Require a repository root so Git cannot walk up into the enclosing EnvoyCoder repo.
  if (!existsSync(path.join(local, ".git"))) return false;
  const present = spawnSync(
    "git",
    ["-C", local, "cat-file", "-e", `${commit}^{commit}`],
    { encoding: "utf8", timeout: 10_000, windowsHide: true },
  );
  if (present.status !== 0) return false;
  const fetched = git(dest, [
    "fetch",
    "--quiet",
    "--depth",
    "1",
    "--no-tags",
    pathToFileURL(path.resolve(local)).href,
    commit,
  ]);
  return fetched.status === 0;
}

/**
 * Clone `url` at exactly `commit` into `dest`, which is wiped first.
 *
 * The wipe is deliberate rather than tidy: a reused tree can carry a previous commit's sources or a
 * stale `dist/`, and a pin that inherits either is not reproducible. The pnpm store lives outside the
 * checkout, so the fresh `pnpm install` that follows still links from cache.
 *
 * Throws — never falls back to a branch — when the commit cannot be fetched or checked out.
 */
export function checkoutHarnessCommit({ dest, url, commit, localSources, onLocalSource }) {
  if (!FULL_COMMIT.test(commit)) {
    throw new Error(`refusing to check out a non-commit: ${JSON.stringify(commit)}`);
  }
  if (!localSources) return checkoutInto(dest, url, commit, []);

  // Keep the previous cache only long enough to copy Git objects into a fresh tree.
  let backupRoot;
  const sources = [];
  try {
    let stat;
    try {
      stat = lstatSync(dest);
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
    if (stat?.isDirectory() && existsSync(path.join(dest, ".git"))) {
      mkdirSync(path.dirname(dest), { recursive: true });
      backupRoot = mkdtempSync(path.join(path.dirname(dest), ".envoy-harness-previous-"));
      const backup = path.join(backupRoot, "checkout");
      try {
        renameSync(dest, backup);
        sources.push(backup);
      } catch {
        // A locked directory on Windows can still be handled by the normal remote checkout.
      }
    }
    sources.push(...localSources);
    return checkoutInto(dest, url, commit, sources, onLocalSource);
  } finally {
    if (backupRoot) {
      try {
        rmSync(backupRoot, { recursive: true, force: true, maxRetries: 3 });
      } catch (error) {
        // Windows may still hold a file open in the old cache. The new checkout is independent.
        process.stderr.write(
          `Could not remove previous Envoy Harness cache ${backupRoot}: ${error instanceof Error ? error.message : String(error)}\n`,
        );
      }
    }
  }
}

function checkoutInto(dest, url, commit, localSources, onLocalSource) {
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  must(dest, ["init", "--quiet"]);
  must(dest, ["remote", "add", "origin", url]);

  for (const local of localSources) {
    if (path.resolve(local) === path.resolve(dest)) continue;
    if (fetchLocalCommit(dest, local, commit)) {
      const checkout = git(dest, ["checkout", "--detach", "--force", commit]);
      if (checkout.status === 0) {
        const head = (must(dest, ["rev-parse", "HEAD"]).stdout ?? "").trim();
        if (head === commit) {
          onLocalSource?.(local);
          return { commit: head };
        }
      }
    }
  }

  // Shallow first: one commit instead of the repository's whole history. A server that refuses an
  // arbitrary sha (see the module head) sends us to the full fetch, which still ends at `commit`.
  let shallow = git(dest, ["fetch", "--depth", "1", "origin", commit]);
  if (shallow.status !== 0 && localSources.length > 0) {
    shallow = git(dest, ["-c", "http.version=HTTP/1.1", "fetch", "--depth", "1", "origin", commit]);
  }
  if (shallow.status !== 0) {
    const full = git(dest, ["fetch", "origin"]);
    if (full.status !== 0) {
      throw new Error(
        `could not fetch Envoy Harness from ${url} to reach ${commit}.\n` +
          `  shallow fetch: ${firstLine(shallow.stderr)}\n` +
          `  full fetch:    ${firstLine(full.stderr)}`,
      );
    }
  }

  const checkout = git(dest, ["checkout", "--detach", "--force", commit]);
  if (checkout.status !== 0) {
    throw new Error(
      `Envoy Harness ${commit} is not a commit in ${url}.\n` +
        `  git: ${firstLine(checkout.stderr)}\n` +
        "  Fix the pin deliberately (docs/upgrading.md §3) — this build refuses to fall back to a " +
        "branch tip.",
    );
  }

  const head = (must(dest, ["rev-parse", "HEAD"]).stdout ?? "").trim();
  if (head !== commit) {
    throw new Error(
      `Envoy Harness checkout landed on ${head || "(nothing)"}, not the pinned ${commit}.`,
    );
  }
  return { commit: head };
}
