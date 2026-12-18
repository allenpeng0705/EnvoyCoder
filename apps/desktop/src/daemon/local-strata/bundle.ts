/**
 * The Strata CLI the installer staged beside the app.
 *
 * Same idea as EnvoyHome's Obscura bundle: the tool ships with the desktop app,
 * model files do not. The shell sets `ENVOYDEV_STRATA_CLI`. A checkout that has
 * already run the stager is found next to the daemon as well.
 */

import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

const RELS = ["bin/strata", "bin/strata.cmd", "bin/strata.exe", "strata", "strata.cmd", "strata.exe"] as const;

export function findBundledStrataCli(
  env: NodeJS.ProcessEnv = process.env,
  entry: string | undefined = process.argv[1],
): string | undefined {
  const named = (env.ENVOYDEV_STRATA_CLI ?? "").trim();
  if (named !== "" && existsSync(named)) return named;
  if (entry === undefined || entry === "") return undefined;
  const dir = dirname(entry);
  const roots = [
    join(dir, "..", "strata"),
    join(dir, "..", "src-tauri", "resources", "strata"),
    join(dir, "..", "..", "src-tauri", "resources", "strata"),
  ];
  for (const root of roots) {
    for (const rel of RELS) {
      const candidate = join(root, rel);
      if (existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}
