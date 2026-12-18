/** Directories under the EnvoyDev home. Never Home's or Mesh's pack dirs. */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { CoderPaths } from "@envoydev/host-bridge";

export function engineRoot(paths: CoderPaths): string {
  return join(paths.stateDir, "local-engine");
}

export function strataLayout(paths: CoderPaths): {
  root: string;
  cliRoot: string;
  dataDir: string;
  xdg: string;
  configPath: string;
  servingPath: string;
  keyPath: string;
} {
  const root = engineRoot(paths);
  return {
    root,
    cliRoot: join(root, "strata"),
    dataDir: join(root, "strata-data"),
    xdg: join(root, "strata-xdg"),
    configPath: join(root, "strata-config.json"),
    servingPath: join(root, "strata-serving.json"),
    keyPath: join(paths.secretsDir, "strata-key.json"),
  };
}

/** Sync so a launch can refuse a dead local model without starting one. */
export function readStrataServingSync(paths: CoderPaths): boolean {
  try {
    const raw = JSON.parse(readFileSync(strataLayout(paths).servingPath, "utf8")) as { serving?: boolean };
    return raw.serving === true;
  } catch {
    return false;
  }
}
