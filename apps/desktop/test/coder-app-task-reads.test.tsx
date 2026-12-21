/**
 * Opening a task asks the daemon for the history and the worktree listing the pane polls.
 *
 * Those two reads are effects, so a missing store method fails as a TypeError rather than as a
 * missing row. The shell fixtures share `stubShellReads` for the same reason.
 */

/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { CoderSettings, Project, Task } from "@envoydev/protocol";

import { CoderApp } from "../src/components/CoderApp.js";
import { I18nProvider } from "../src/i18n/context.js";
import type { CoderState, CoderStore } from "../src/state/coderStore.js";
import { stubShellReads } from "./fixtures/shell-store.js";

afterEach(cleanup);

const settings: CoderSettings = {
  defaults: { harness: "envoy-harness" },
  requireApprovalForDestructive: true,
  keepTranscripts: true,
  language: "en",
};

const project: Project = {
  id: "local::/work/api",
  path: "/work/api",
  label: "api",
  hostId: "local",
  addedAt: "2026-09-01T09:00:00.000Z",
};

const task: Task = {
  id: "local::/work/api::task::1",
  projectId: project.id,
  cwd: project.path,
  title: "Add health check",
  harness: "envoy-harness",
  status: "idle",
  createdAt: "2026-09-14T12:00:00.000Z",
  updatedAt: "2026-09-14T12:00:00.000Z",
  hostId: "local",
};

function stateWith(): CoderState {
  return {
    connection: { state: "connected", endpoint: { host: "127.0.0.1", port: 4770, path: "/ws" } },
    resolved: undefined,
    hello: undefined,
    projects: [project],
    tasks: [task],
    tasksKnown: true,
    settings,
    harnesses: [],
    providers: [],
    catalog: [],
    mesh: { kind: "no-node", reason: "" },
    runs: {},
    loaded: true,
    error: undefined,
    notes: [],
  };
}

describe("the reads the shell issues for the open task", () => {
  it("asks for remembered runs and the worktree listing", async () => {
    const reads = stubShellReads();
    const actions = {
      ...reads,
      createTask: vi.fn(),
      startRun: vi.fn(),
      updateTask: vi.fn(),
      addProject: vi.fn(),
      removeProject: vi.fn(),
      archiveTask: vi.fn(),
      updateProject: vi.fn(),
      sendToRun: vi.fn(),
      cancelRun: vi.fn(),
      answerApproval: vi.fn(),
      updateSettings: vi.fn(),
      clearError: vi.fn(),
    } as unknown as CoderStore;

    render(
      <I18nProvider preference="en">
        <CoderApp state={stateWith()} actions={actions} />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByTestId(`task-${task.id}`));

    await vi.waitFor(() => expect(reads.openTaskHistory).toHaveBeenCalledWith(task.id));
    await vi.waitFor(() => expect(reads.listWorktreeChanges).toHaveBeenCalledWith(task.cwd));
  });
});
