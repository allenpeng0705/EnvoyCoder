/**
 * Map daemon runs into the History view model.
 *
 * `@envoydev/task-model`'s `buildHistory` is deliberately decoupled from the wire: it takes a
 * minimal entry, so this file is the one place that knows how an `AgentRun` becomes a row.
 * Untitled labels are passed in so the mapper stays language-agnostic.
 */

import type { AgentRun, Project, Task } from "@envoydev/protocol";
import type { HistoryEntry } from "@envoydev/task-model";

export function historyEntriesFromRuns(
  runs: readonly AgentRun[],
  tasks: readonly Task[],
  projects: readonly Project[],
  untitledLabel: string,
): HistoryEntry[] {
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const projectById = new Map(projects.map((project) => [project.id, project]));
  const entries: HistoryEntry[] = [];
  for (const run of runs) {
    const task = taskById.get(run.taskId);
    // A run whose task is gone cannot be opened from the rail, so History does not invent a row.
    if (task === undefined) continue;
    const project = projectById.get(task.projectId);
    const title = task.title || untitledLabel;
    // Second line is the project, not a repeat of the task title — History rows are runs, and the
    // title already names the task.
    const taskName = project?.label;
    const keywords: string[] = [];
    if (project?.label) keywords.push(project.label);
    if (task.cwd) keywords.push(task.cwd);
    if (run.harness) keywords.push(run.harness);
    if (task.worktree?.branch) keywords.push(task.worktree.branch);
    entries.push({
      id: run.id,
      startedAt: run.startedAt,
      title,
      ...(taskName !== undefined && taskName !== "" ? { taskName } : {}),
      status: run.status,
      keywords,
    });
  }
  return entries;
}
