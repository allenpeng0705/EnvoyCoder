/**
 * Past runs, newest first, sectioned by when.
 *
 * The data half is `@envoydev/task-model`'s `buildHistory`. This file is the renderer: it asks
 * the daemon for every remembered run, maps them, and opens the task a row belongs to. There is
 * no second transcript viewer — `TaskPane` already shows a task's runs.
 */

import type { JSX } from "react";

import { useEffect, useMemo, useRef, useState } from "react";

import type { AgentRun, Project, Task, TaskStatus } from "@envoydev/protocol";
import { buildHistory, type HistorySection } from "@envoydev/task-model";

import { useI18n, useT } from "../i18n/context.js";
import { localize, statusKey, type Refusal } from "../i18n/notice.js";
import { formatAgo } from "../i18n/when.js";
import type { MessageKey } from "../i18n/messages/en.js";
import { historyEntriesFromRuns } from "./history-entries.js";

/** How many runs the daemon is asked for. Search has to see more than the first screen. */
const FETCH = 500;
/** How many matching rows are drawn before Load more. */
const PAGE = 50;

const SECTION_KEY: Record<HistorySection, MessageKey> = {
  Recent: "history.section.recent",
  Today: "history.section.today",
  Yesterday: "history.section.yesterday",
  "This week": "history.section.thisWeek",
  "This month": "history.section.thisMonth",
  Older: "history.section.older",
};

export function HistoryView(props: {
  tasks: readonly Task[];
  projects: readonly Project[];
  listAllRuns: (limit?: number) => Promise<{ ok: true; runs: readonly AgentRun[] } | Refusal>;
  onOpenRun: (input: { taskId: string; runId: string }) => void;
}): JSX.Element {
  const t = useT();
  const { locale } = useI18n();
  const [query, setQuery] = useState("");
  const [displayLimit, setDisplayLimit] = useState(PAGE);
  const [fetchLimit, setFetchLimit] = useState(FETCH);
  const [runs, setRuns] = useState<readonly AgentRun[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [failure, setFailure] = useState<Refusal | undefined>(undefined);
  const listAllRuns = useRef(props.listAllRuns);
  listAllRuns.current = props.listAllRuns;

  useEffect(() => {
    let cancelled = false;
    void listAllRuns.current(fetchLimit).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        // Keep whatever rows we already showed: a failed refresh is not an empty list.
        setFailure(result);
        setLoaded(true);
        return;
      }
      setRuns(result.runs);
      setFailure(undefined);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchLimit]);

  const entries = useMemo(
    () => historyEntriesFromRuns(runs, props.tasks, props.projects, t("task.untitled")),
    [runs, props.tasks, props.projects, t],
  );
  const matchedCount = useMemo(
    () =>
      buildHistory(entries, { query, now: new Date() }).reduce(
        (count, group) => count + group.entries.length,
        0,
      ),
    [entries, query],
  );
  const groups = useMemo(
    () => buildHistory(entries, { query, now: new Date(), limit: displayLimit }),
    [entries, query, displayLimit],
  );
  const runById = useMemo(() => new Map(runs.map((run) => [run.id, run])), [runs]);
  // A full daemon window may hide older runs, including matches the search has not seen yet.
  const hitFetchCap = runs.length >= fetchLimit;
  const canLoadMore = matchedCount > displayLimit || hitFetchCap;

  return (
    <div className="history" data-testid="history-view">
      <h2 className="history__title">{t("history.title")}</h2>
      <div className="sidebar__search">
        <input
          className="input"
          value={query}
          placeholder={t("history.search.placeholder")}
          aria-label={t("history.search.aria")}
          onChange={(event) => {
            setQuery(event.target.value);
            setDisplayLimit(PAGE);
          }}
        />
      </div>

      {!loaded ? (
        <div className="work__empty">
          <h2>{t("history.loading")}</h2>
        </div>
      ) : null}

      {failure !== undefined ? (
        <div className="sidebar__empty" role="status">
          <p className="sidebar__empty-title">{t("history.empty.cannotLoadTitle")}</p>
          <p className="sidebar__empty-body">{t("history.empty.cannotLoadBody")}</p>
          <p className="sidebar__empty-reason">{localize(t, failure) ?? failure.message}</p>
        </div>
      ) : null}

      {loaded && failure === undefined && entries.length === 0 ? (
        <div className="work__empty">
          <h2>{t("history.empty.title")}</h2>
          <p>{t("history.empty.body")}</p>
        </div>
      ) : null}

      {loaded && entries.length > 0 && matchedCount === 0 ? (
        <div className="work__empty">
          <h2>{t("history.empty.noMatch", { query })}</h2>
        </div>
      ) : null}

      {groups.map((group) => (
        <section key={group.section} className="history__section">
          <div className="history__section-label">{t(SECTION_KEY[group.section])}</div>
          {group.entries.map((entry) => {
            const run = runById.get(entry.id);
            if (run === undefined) return null;
            const status = (entry.status ?? run.status) as TaskStatus;
            return (
              <div key={entry.id} className="task-row">
                <button
                  type="button"
                  className="task-row__select"
                  data-testid={`history-run-${entry.id}`}
                  onClick={() => props.onOpenRun({ taskId: run.taskId, runId: run.id })}
                >
                  <span
                    className={`dot ${dotClassFor(status)}`}
                    aria-label={t(statusKey(status))}
                    title={t(statusKey(status))}
                  />
                  <span className="task-row__body">
                    <span className="task-row__title-line">
                      <span className="task-row__title">{entry.title}</span>
                    </span>
                    <span className="task-row__sub">
                      {entry.taskName ? <span>{entry.taskName}</span> : null}
                      <span>{formatAgo(entry.startedAt, locale, Date.now())}</span>
                    </span>
                  </span>
                </button>
              </div>
            );
          })}
        </section>
      ))}

      {canLoadMore ? (
        <button
          type="button"
          className="button button--ghost"
          onClick={() => {
            if (matchedCount > displayLimit) {
              setDisplayLimit((current) => current + PAGE);
              return;
            }
            if (hitFetchCap) setFetchLimit((current) => current + FETCH);
          }}
        >
          {t("history.loadMore")}
        </button>
      ) : null}
    </div>
  );
}

function dotClassFor(status: TaskStatus): string {
  switch (status) {
    case "running":
      return "dot--running";
    case "needs-attention":
      return "dot--warn";
    case "failed":
      return "dot--danger";
    case "done":
      return "dot--ok";
    case "queued":
      return "dot--queued";
    case "idle":
    case "cancelled":
      return "dot--quiet";
  }
}
