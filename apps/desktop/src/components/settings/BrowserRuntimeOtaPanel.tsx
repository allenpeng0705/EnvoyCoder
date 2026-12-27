import type { JSX } from "react";

import { useCallback, useEffect, useState } from "react";

import { useI18n } from "../../i18n/context.js";
import { localize, localNotice, type Notice } from "../../i18n/notice.js";
import type { AgentActions, BrowserRuntimeStatusWire } from "../../state/agent-actions.js";
import { SettingRow } from "../SettingsRows.js";

export function BrowserRuntimeOtaPanel(props: { agents: AgentActions }): JSX.Element {
  const { t } = useI18n();
  const [runtime, setRuntime] = useState<BrowserRuntimeStatusWire | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | undefined>(undefined);

  const refresh = useCallback(async () => {
    const answer = await props.agents.getBrowserRuntimeStatus();
    if (!answer.ok) {
      setNotice(answer);
      return;
    }
    setRuntime(answer.runtime);
  }, [props.agents]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const short = (commit: string | null | undefined) =>
    commit && commit.length >= 7 ? commit.slice(0, 7) : "—";

  const run = async (action: "check" | "apply" | "revert") => {
    setBusy(true);
    setNotice(undefined);
    try {
      if (action === "check") {
        const answer = await props.agents.checkBrowserRuntimeUpdate();
        if (!answer.ok) setNotice(answer);
        else setRuntime(answer.runtime);
        return;
      }
      if (action === "apply") {
        if (!window.confirm(t("settings.browserRuntime.applyConfirm"))) return;
        const answer = await props.agents.applyBrowserRuntimeUpdate();
        if (!answer.ok) setNotice(answer);
        else {
          setNotice(localNotice("settings.browserRuntime.restartHint"));
          await refresh();
        }
        return;
      }
      if (!window.confirm(t("settings.browserRuntime.revertConfirm"))) return;
      const answer = await props.agents.revertBrowserRuntime();
      if (!answer.ok) setNotice(answer);
      else {
        setNotice(localNotice("settings.browserRuntime.restartHint"));
        await refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SettingRow
        title={t("settings.browserRuntime.title")}
        detail={t("settings.browserRuntime.detail")}
        developerNote="coder.getBrowserRuntimeStatus"
      >
        {runtime === null ? (
          <span className="chip chip--quiet">…</span>
        ) : (
          <span className="chip chip--quiet" data-testid="browser-runtime-active">
            {runtime.active?.harnessCommit
              ? short(runtime.active.harnessCommit)
              : t("settings.browserRuntime.bundledOnly")}
          </span>
        )}
      </SettingRow>

      {runtime !== null ? (
        <p className="settings__note">
          {t("settings.browserRuntime.bundled")}: {short(runtime.bundledCommit)} ·{" "}
          {t("settings.browserRuntime.active")}:{" "}
          {runtime.active ? short(runtime.active.harnessCommit) : t("settings.browserRuntime.bundledOnly")}
          {runtime.updateAvailable && runtime.latestCommit
            ? ` · ${t("settings.browserRuntime.updateAvailable")} ${short(runtime.latestCommit)}`
            : null}
          {runtime.checkError ? ` · ${runtime.checkError}` : null}
        </p>
      ) : null}

      {notice !== undefined ? <p className="settings__note">{localize(t, notice)}</p> : null}

      <div className="settings__row-actions">
        <button type="button" className="button button--secondary" disabled={busy} onClick={() => void run("check")}>
          {t("settings.browserRuntime.check")}
        </button>{" "}
        <button
          type="button"
          className="button button--secondary"
          disabled={busy || !runtime?.updateAvailable || runtime?.minEnvoyDevOk === false}
          onClick={() => void run("apply")}
        >
          {t("settings.browserRuntime.apply")}
        </button>{" "}
        <button
          type="button"
          className="button button--ghost"
          disabled={busy || !runtime?.active}
          onClick={() => void run("revert")}
        >
          {t("settings.browserRuntime.revert")}
        </button>
      </div>
      <p className="settings__note">{t("settings.browserRuntime.restartHint")}</p>
    </>
  );
}