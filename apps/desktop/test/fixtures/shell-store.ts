/**
 * Reads `CoderApp` issues as soon as a task is on screen.
 *
 * Opening a task asks the daemon for that task's remembered runs (`openTaskHistory`) and for the
 * worktree listing the composer pill polls (`listWorktreeChanges`). A store double that omits those
 * methods throws in an effect, and the test that meant to assert a refusal then fails as a TypeError.
 */

import { vi } from "vitest";

import type { CoderStore } from "../../src/state/coderStore.js";

export function stubShellReads(): Pick<
  CoderStore,
  "openRun" | "openTaskHistory" | "listAllRuns" | "listDirectory" | "listWorktreeChanges"
> {
  return {
    openRun: vi.fn(async () => undefined),
    openTaskHistory: vi.fn(async () => undefined),
    listAllRuns: vi.fn(async () => ({ ok: true as const, runs: [] })),
    listDirectory: vi.fn(async () => ({ ok: true as const, entries: [] })),
    listWorktreeChanges: vi.fn(async () => ({
      ok: true as const,
      repo: false,
      changes: [],
    })),
  };
}
