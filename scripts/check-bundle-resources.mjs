/**
 * What the bundle config embeds must exist after staging — and be runnable, not merely present.
 *
 * A packaged app is only self-contained if four directories are staged beside it
 * (`apps/desktop/src-tauri/resources/`): the **daemon**, a **Node runtime** to run it with, **Envoy Harness**, and
 * the **bin** shims. `tauri.conf.bundle.json` embeds exactly those globs, and the failure mode this guards is the
 * one that shipped once: a build that embeds nothing, succeeds, and produces an app whose daemon cannot start on
 * any machine but the developer's — where the shell falls back to the checkout.
 *
 * It is deliberately **not** part of `npm run gates`: it can only pass after `stage-desktop-bundle.mjs` has run,
 * which needs the network (a Node runtime download and an Envoy Harness clone and build). The release lane runs
 * staging and then this; a person checks a build with the same two commands.
 */

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildInfoProblem } from "./lib/packaging-versions.mjs";
import { oasisSmokeProblem } from "./lib/oasis-smoke.mjs";
import {
  missingOasisDistFiles,
  missingOasisSkills,
  oasisNativePackageName,
  oasisRuntimeProblem,
} from "./lib/oasis-runtime.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const configFile = path.join(root, "apps/desktop", "src-tauri", "tauri.conf.bundle.json");
const resources = path.join(root, "apps", "desktop", "src-tauri", "resources");

const config = JSON.parse(readFileSync(configFile, "utf8"));
const embedded = (config?.bundle?.resources ?? [])
  .filter((entry) => typeof entry === "string" && entry.startsWith("resources/"))
  .map((entry) => entry.split("/")[1]);
if (embedded.length === 0) {
  console.error(`bundle resources: ${path.relative(root, configFile)} embeds no resources/ paths`);
  process.exit(1);
}

const failures = [];
for (const name of [...new Set(embedded)].sort()) {
  const dir = path.join(resources, name);
  if (!existsSync(dir)) {
    failures.push(`${name}: not staged (${path.relative(root, dir)} does not exist)`);
    continue;
  }
  const entries = readdirSync(dir);
  if (entries.length === 0) {
    failures.push(`${name}: staged but empty`);
    continue;
  }
  const bytes = entries.reduce((total, entry) => {
    try {
      return total + statSync(path.join(dir, entry)).size;
    } catch {
      return total;
    }
  }, 0);
  console.log(`  ok   ${name} (${entries.length} entr${entries.length === 1 ? "y" : "ies"}, ${bytes} bytes)`);
}

/**
 * **The daemon is the one resource whose shape matters, not just its presence.**
 *
 * It must be an *installed-style* bundle: the entry point plus the `node_modules` beside it, because the daemon
 * imports its workspace packages by name and Node resolves a bare import upward from the importing file. A copy of
 * `main.mjs` alone is exactly the payload that once failed with `Cannot find package 'zod'`.
 */
const daemon = path.join(resources, "daemon");
if (existsSync(daemon)) {
  if (!existsSync(path.join(daemon, "main.mjs"))) {
    failures.push("daemon: no main.mjs — the bundle config would embed a daemon with no entry point");
  }
  if (!existsSync(path.join(daemon, "node_modules"))) {
    failures.push(
      "daemon: no node_modules beside it — the daemon imports its packages by name and cannot start without them",
    );
  }
}

/**
 * Envoy Harness must be an installed-style tree the shell can exec: launcher,
 * CLI entry, and the skills/ playbooks (resolved at runtime as ../../skills
 * from dist/skills/*.js — copying only dist/ once shipped a mute catalog).
 */
const harness = path.join(resources, "envoy-harness");
if (existsSync(harness)) {
  if (!existsSync(path.join(harness, "bin", "envoy-harness.mjs"))) {
    failures.push("envoy-harness: no bin/envoy-harness.mjs — the shell has nothing to spawn");
  }
  if (!existsSync(path.join(harness, "dist", "cli", "index.js"))) {
    failures.push("envoy-harness: no dist/cli/index.js — the launcher import would fail");
  }
  const skills = path.join(harness, "skills");
  if (!existsSync(skills)) {
    failures.push(
      "envoy-harness: no skills/ — package:envoy mobile/webdev playbooks would be missing from the installer",
    );
  } else {
    const skillDirs = readdirSync(skills).filter((name) => {
      try {
        return statSync(path.join(skills, name)).isDirectory();
      } catch {
        return false;
      }
    });
    if (skillDirs.length === 0) {
      failures.push("envoy-harness: skills/ is empty — no playbook directories staged");
    } else {
      console.log(`  ok   envoy-harness/skills (${skillDirs.length} playbook${skillDirs.length === 1 ? "" : "s"})`);
    }
    const missingSkills = missingOasisSkills(skills);
    if (missingSkills.length > 0) {
      failures.push(
        `envoy-harness: missing Oasis skills (${missingSkills.join(", ")}) — oasis_* playbooks would be absent`,
      );
    } else {
      console.log("  ok   envoy-harness/skills oasis playbooks");
    }
  }
  const stagedPkg = path.join(harness, "package.json");
  const oasisProblem = existsSync(stagedPkg) ? oasisRuntimeProblem(stagedPkg) : "package.json missing";
  if (oasisProblem !== undefined) {
    failures.push(
      `envoy-harness: Oasis runtime is not loadable — native Oasis tools would be missing from the installer (${oasisProblem})`,
    );
  } else {
    const nativeName = oasisNativePackageName();
    console.log(
      `  ok   envoy-harness/@oasiswww/browser${nativeName ? ` + ${nativeName}` : ""}`,
    );
  }
  const missingDist = missingOasisDistFiles(harness);
  if (missingDist.length > 0) {
    failures.push(
      `envoy-harness: missing ${missingDist.join(", ")} — oasis_native / webdev tool registration would fail`,
    );
  } else {
    console.log("  ok   envoy-harness oasis dist (native tool + webdev registration)");
  }
  const infoProblem = buildInfoProblem(harness);
  if (infoProblem !== undefined) {
    failures.push(`envoy-harness: bundled version check failed — ${infoProblem}`);
  } else {
    console.log("  ok   envoy-harness build-info.json (recorded versions match)");
  }
  if (oasisProblem === undefined && missingDist.length === 0 && infoProblem === undefined) {
    const smokeProblem = oasisSmokeProblem(harness, resources);
    if (smokeProblem !== undefined) {
      failures.push(`envoy-harness: ${smokeProblem}`);
    } else {
      console.log("  ok   envoy-harness Oasis smoke check");
    }
  }
}

/**
 * The Strata CLI ships with the app. A model pack must not: this directory is the
 * tool archive only (`scripts/fetch-strata-cli.mjs`).
 */
const strata = path.join(resources, "strata");
if (existsSync(strata)) {
  const tool = ["bin/strata", "bin/strata.cmd", "bin/strata.exe"].find((rel) =>
    existsSync(path.join(strata, rel)),
  );
  if (tool === undefined) {
    failures.push("strata: no bin/strata — the app would still ask the user to install the local tool");
  } else if (
    !["python/bin/python3", "python/bin/python", "python/python.exe"].some((rel) =>
      existsSync(path.join(strata, rel)),
    )
  ) {
    failures.push(
      "strata: the CLI is staged but its Python does not resolve — a copied symlink must stay inside the folder",
    );
  } else {
    console.log(`  ok   strata/${tool}`);
  }
}

if (failures.length > 0) {
  console.error("bundle resources: the app would ship without something it embeds:");
  for (const failure of failures) console.error(`  - ${failure}`);
  console.error("Stage them first: node scripts/stage-desktop-bundle.mjs");
  process.exit(1);
}
console.log("bundle resources OK — everything the bundle config embeds is staged, and the daemon can start");
