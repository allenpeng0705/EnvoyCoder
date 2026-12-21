/**
 * The rail's History row — Paseo's second nav item, and the only one this slice ships.
 *
 * Search already lives as the rail field; Schedules is undesigned. The row uses the same
 * `.task-row` anatomy as a task so the rail stays one list of places to go, not a second
 * button family.
 */

import type { JSX } from "react";

import { isDarkTheme } from "../design/applyTheme.js";
import { useT } from "../i18n/context.js";
import { HistoryIcon, MoonIcon, SunIcon } from "./icons.js";

/** Which local task the rail should mark current. History is a place, so no task stays current. */
export function railActiveTaskId(input: {
  historyOpen?: boolean;
  activeHomeId?: string;
  activeTaskId?: string;
}): string | undefined {
  if (input.historyOpen === true) return undefined;
  if (input.activeHomeId === undefined || input.activeHomeId === "local") return input.activeTaskId;
  return undefined;
}

export function SidebarThemeToggle(props: {
  theme?: "light" | "dark" | "system";
  onSetTheme: (theme: "light" | "dark") => void;
}): JSX.Element {
  const t = useT();
  // Prefer the stored preference so the icon flips with settings state; `"system"` falls back
  // to the resolved paint (`data-theme` / OS).
  const dark = props.theme === "light" ? false : props.theme === "dark" ? true : isDarkTheme();
  const label = dark ? t("sidebar.theme.toLight") : t("sidebar.theme.toDark");
  return (
    <button
      type="button"
      className="button button--ghost button--icon"
      onClick={() => props.onSetTheme(dark ? "light" : "dark")}
      title={label}
      aria-label={label}
      data-testid="sidebar-theme-toggle"
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

export function SidebarNav(props: {
  active: boolean;
  onOpenHistory: () => void;
}): JSX.Element {
  const t = useT();
  return (
    <div className="sidebar__nav">
      <div className={`task-row${props.active ? " task-row--active" : ""}`}>
        <button
          type="button"
          className="task-row__select"
          onClick={props.onOpenHistory}
          title={t("sidebar.history.title")}
          aria-current={props.active ? "page" : undefined}
          data-testid="sidebar-history"
        >
          <HistoryIcon />
          <span className="task-row__title">{t("sidebar.history")}</span>
        </button>
      </div>
    </div>
  );
}
