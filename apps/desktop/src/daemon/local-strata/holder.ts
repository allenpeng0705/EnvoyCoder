/** One controller per state directory, shared by RPC handlers and boot restore. */

import type { CoderPaths } from "@envoydev/host-bridge";

import type { CoderStore } from "../store.js";
import { defaultStrataIo } from "./io.js";
import { StrataController } from "./service.js";

const controllers = new Map<string, StrataController>();

export function strataController(paths: CoderPaths, store: CoderStore): StrataController {
  const existing = controllers.get(paths.stateDir);
  if (existing !== undefined) return existing;
  const created = new StrataController(paths, store, defaultStrataIo());
  controllers.set(paths.stateDir, created);
  return created;
}
