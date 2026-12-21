/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AgentRun, CoderSettings, Project, Task } from "@envoydev/protocol";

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

const past: AgentRun = {
  id: "run-past",
  taskId: task.id,
  harness: "envoy-harness",
  hostId: "local",
  startedAt: new Date().toISOString(),
  status: "done",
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

function show() {
  const reads = stubShellReads();
  reads.listAllRuns = vi.fn(async () => ({ ok: true as const, runs: [past] }));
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
  return { reads };
}

describe("History in the shell", () => {
  it("opens from the rail", async () => {
    show();
    fireEvent.click(screen.getByTestId("sidebar-history"));
    expect(await screen.findByTestId("history-view")).toBeTruthy();
    expect(await screen.findByTestId("history-run-run-past")).toBeTruthy();
  });

  it("opens the task pane for a past run and closes History", async () => {
    const { reads } = show();
    fireEvent.click(screen.getByTestId("sidebar-history"));
    fireEvent.click(await screen.findByTestId("history-run-run-past"));
    expect(screen.queryByTestId("history-view")).toBeNull();
    expect(screen.getByTestId(`task-${task.id}`)).toBeTruthy();
    expect(reads.openRun).toHaveBeenCalledWith(past.id);
  });

  it("closes History when a rail task is selected", async () => {
    show();
    fireEvent.click(screen.getByTestId("sidebar-history"));
    expect(await screen.findByTestId("history-view")).toBeTruthy();
    fireEvent.click(screen.getByTestId(`task-${task.id}`));
    expect(screen.queryByTestId("history-view")).toBeNull();
  });

  it("does not leave the previous task marked current while History is open", async () => {
    show();
    fireEvent.click(screen.getByTestId(`task-${task.id}`));
    fireEvent.click(screen.getByTestId("sidebar-history"));
    expect(await screen.findByTestId("history-view")).toBeTruthy();
    expect(screen.getByTestId(`task-${task.id}`).closest(".task-row")?.className).not.toContain(
      "task-row--active",
    );
  });
});
