import type { JSX } from "react";

import { useCallback, useEffect, useState } from "react";

import { APP_VERSION } from "../../app-version.js";
import {
  APP_RELEASES_URL,
  fetchAppProductVersion,
  openReleasesPage,
  runAppUpdateCheck,
} from "../../client/app-update.js";
import { hasWorkTools } from "../../client/work-tools.js";
import { useI18n } from "../../i18n/context.js";
import { SettingRow } from "../SettingsRows.js";

export function AppUpdatePanel(): JSX.Element {
  const { t } = useI18n();
  const [installed, setInstalled] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refreshVersion = useCallback(async () => {
    if (APP_VERSION) {
      setInstalled(APP_VERSION);
      return;
    }
    if (!hasWorkTools()) {
      setInstalled(null);
      return;
    }
    const ver = await fetchAppProductVersion();
    if (ver) setInstalled(ver);
  }, []);

  useEffect(() => {
    void refreshVersion();
  }, [refreshVersion]);

  return (
    <>
      <SettingRow
        title={t("settings.appUpdate.title")}
        detail={t("settings.appUpdate.detail")}
        developerNote="check_app_update"
      >
        <span className="chip chip--quiet" data-testid="app-update-installed">
          {installed ?? (hasWorkTools() ? "…" : t("settings.appUpdate.shellOnly"))}
        </span>
      </SettingRow>
      <p className="settings__note">{t("settings.appUpdate.hint")}</p>
      <div className="settings__row-actions">
        <button
          type="button"
          className="button button--secondary"
          disabled={busy || !hasWorkTools()}
          onClick={() => {
            setBusy(true);
            void runAppUpdateCheck(t, "manual").finally(() => setBusy(false));
          }}
        >
          {t("settings.appUpdate.check")}
        </button>{" "}
        <button
          type="button"
          className="button button--ghost"
          onClick={() => void openReleasesPage(APP_RELEASES_URL)}
        >
          {t("settings.appUpdate.openReleases")}
        </button>
      </div>
    </>
  );
}