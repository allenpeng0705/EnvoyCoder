/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AgentRun, Project, Task } from "@envoydev/protocol";

import { HistoryView } from "../src/components/HistoryView.js";
import { I18nProvider } from "../src/i18n/context.js";

afterEach(cleanup);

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
  cwd: project.path,
  title: "Add health check",
  harness: "envoy-harness",
  status: "done",
  createdAt: "2026-09-14T12:00:00.000Z",
  updatedAt: "2026-09-14T12:00:00.000Z",
};

const other: Task = {
  ...task,
  id: "task-2",
  title: "Review the migration",
};

function run(over: Partial<AgentRun> & { id: string; taskId: string }): AgentRun {
  return {
    harness: "envoy-harness",
    hostId: "local",
    startedAt: new Date().toISOString(),
    status: "done",
    ...over,
  };
}

function show(over: {
  listAllRuns?: (limit?: number) => Promise<
    { ok: true; runs: readonly AgentRun[] } | { ok: false; message: string }
  >;
  onOpenRun?: (input: { taskId: string; runId: string }) => void;
} = {}) {
  const onOpenRun = over.onOpenRun ?? vi.fn();
  const listAllRuns =
    over.listAllRuns ??
    (async () => ({
      ok: true as const,
      runs: [
        run({ id: "run-1", taskId: task.id }),
        run({ id: "run-2", taskId: other.id }),
      ],
    }));
  render(
    <I18nProvider preference="en">
      <HistoryView
        tasks={[task, other]}
        projects={[project]}
        listAllRuns={listAllRuns}
        onOpenRun={onOpenRun}
      />
    </I18nProvider>,
  );
  return { onOpenRun };
}

describe("HistoryView", () => {
  it("renders sections from fixture runs", async () => {
    show();
    expect(await screen.findByText("Past runs")).toBeTruthy();
    expect(await screen.findByText("Recent")).toBeTruthy();
    expect(screen.getByTestId("history-run-run-1")).toBeTruthy();
    expect(screen.getByTestId("history-run-run-2")).toBeTruthy();
    expect(screen.getAllByText("api").length).toBeGreaterThan(0);
  });

  it("asks the daemon for a window larger than one page", async () => {
    const listAllRuns = vi.fn(async () => ({
      ok: true as const,
      runs: [run({ id: "run-1", taskId: task.id })],
    }));
    show({ listAllRuns });
    await screen.findByTestId("history-run-run-1");
    expect(listAllRuns).toHaveBeenCalledWith(500);
  });

  it("reveals later rows with Load more", async () => {
    const runs = Array.from({ length: 51 }, (_, index) =>
      run({
        id: `run-${index + 1}`,
        taskId: task.id,
        startedAt: new Date(Date.now() - index * 1000).toISOString(),
      }),
    );
    show({ listAllRuns: async () => ({ ok: true, runs }) });
    await screen.findByTestId("history-run-run-1");
    expect(screen.queryByTestId("history-run-run-51")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Load more" }));
    expect(screen.getByTestId("history-run-run-51")).toBeTruthy();
  });

  it("hides rows that do not match the search", async () => {
    show();
    await screen.findByTestId("history-run-run-1");
    fireEvent.change(screen.getByLabelText("Search past runs"), {
      target: { value: "migration" },
    });
    expect(screen.queryByTestId("history-run-run-1")).toBeNull();
    expect(screen.getByTestId("history-run-run-2")).toBeTruthy();
  });

  it("says there are no past runs yet when the list is empty", async () => {
    show({ listAllRuns: async () => ({ ok: true, runs: [] }) });
    expect(await screen.findByText("No past runs yet")).toBeTruthy();
    expect(screen.getByText("Runs you start appear here, newest first.")).toBeTruthy();
  });

  it("says the list could not be read when listAllRuns refuses", async () => {
    show({
      listAllRuns: async () => ({ ok: false, message: "daemon unreachable" }),
    });
    expect(await screen.findByText("Could not read past runs")).toBeTruthy();
    expect(screen.getByText(/daemon unreachable/)).toBeTruthy();
  });

  it("opens the run's task when a row is clicked", async () => {
    const { onOpenRun } = show();
    fireEvent.click(await screen.findByTestId("history-run-run-1"));
    expect(onOpenRun).toHaveBeenCalledWith({ taskId: task.id, runId: "run-1" });
  });
});
