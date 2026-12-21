import { describe, expect, it } from "vitest";

import type { AgentRun, Project, Task } from "@envoydev/protocol";

import { historyEntriesFromRuns } from "../src/components/history-entries.js";

const project: Project = {
  id: "local::/work/api",
  path: "/work/api",
  label: "api",
  hostId: "local",
  addedAt: "2026-09-01T09:00:00.000Z",
};

const task: Task = {
  id: "task-1",
  projectId: project.id,
  cwd: "/work/api",
  title: "Add health check",
  harness: "envoy-harness",
  status: "done",
  createdAt: "2026-09-14T12:00:00.000Z",
  updatedAt: "2026-09-14T12:00:00.000Z",
  worktree: { path: "/work/api/.worktrees/health", branch: "health" },
};

const run: AgentRun = {
  id: "run-1",
  taskId: task.id,
  harness: "envoy-harness",
  hostId: "local",
  startedAt: "2026-09-14T12:01:00.000Z",
  status: "done",
};

describe("historyEntriesFromRuns", () => {
  it("maps title, task, and search keywords", () => {
    const [entry] = historyEntriesFromRuns([run], [task], [project], "Untitled");
    expect(entry).toEqual({
      id: "run-1",
      startedAt: run.startedAt,
      title: "Add health check",
      taskName: "api",
      status: "done",
      keywords: ["api", "/work/api", "envoy-harness", "health"],
    });
  });

  it("drops a run whose task is not in the current list", () => {
    expect(historyEntriesFromRuns([run], [], [project], "Untitled")).toEqual([]);
  });

  it("still produces a row for an untitled task", () => {
    const untitled = { ...task, title: "" };
    const [entry] = historyEntriesFromRuns([run], [untitled], [project], "Untitled");
    expect(entry?.title).toBe("Untitled");
    expect(entry?.taskName).toBe("api");
  });
});
