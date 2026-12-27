/**
 * Desktop app installer update check (GitHub Releases) — not browser-runtime OTA.
 */

import { hasWorkTools } from "./work-tools.js";
import { showShellToast } from "../state/shell-toast.js";

export const APP_RELEASES_URL = "https://github.com/allenpeng0705/EnvoyCoder/releases";

export type AppUpdateCheck = {
  current: string;
  latest?: string;
  updateAvailable: boolean;
  releasesUrl: string;
  checkError?: string;
};

function bridgeInvoke(command: string): Promise<unknown> {
  const invoke = (globalThis as { __TAURI__?: { core?: { invoke?: (c: string) => Promise<unknown> } } })
    .__TAURI__?.core?.invoke;
  if (!invoke) return Promise.resolve(undefined);
  return invoke(command);
}

export async function fetchAppProductVersion(): Promise<string | undefined> {
  if (!hasWorkTools()) return undefined;
  try {
    const ver = await bridgeInvoke("app_product_version");
    return typeof ver === "string" && ver.trim() ? ver.trim() : undefined;
  } catch {
    return undefined;
  }
}

export async function fetchAppUpdateCheck(): Promise<AppUpdateCheck | undefined> {
  if (!hasWorkTools()) return undefined;
  try {
    return (await bridgeInvoke("check_app_update")) as AppUpdateCheck;
  } catch {
    return undefined;
  }
}

export async function openReleasesPage(url: string): Promise<void> {
  const href = url.trim() || APP_RELEASES_URL;
  if (!hasWorkTools()) {
    window.open(href, "_blank", "noopener,noreferrer");
    return;
  }
  const invoke = (globalThis as { __TAURI__?: { core?: { invoke?: (c: string, a: object) => Promise<unknown> } } })
    .__TAURI__?.core?.invoke;
  try {
    await invoke?.("open_external_url", { url: href });
  } catch {
    window.open(href, "_blank", "noopener,noreferrer");
  }
}

export type AppUpdateCheckMode = "manual" | "auto";

/**
 * @param t i18n translate
 */
export async function runAppUpdateCheck(
  t: (key: string, params?: Record<string, string>) => string,
  mode: AppUpdateCheckMode = "manual",
): Promise<void> {
  const auto = mode === "auto";
  if (!hasWorkTools()) {
    if (!auto) {
      void openReleasesPage(APP_RELEASES_URL);
      showShellToast(t("settings.appUpdate.browserHint"), { tone: "ok" });
    }
    return;
  }
  if (!auto) showShellToast(t("settings.appUpdate.checking"), { tone: "ok", ttlMs: 2500 });
  const r = await fetchAppUpdateCheck();
  if (!r) {
    if (!auto) {
      showShellToast(t("settings.appUpdate.checkFailed"), { tone: "error" });
      void openReleasesPage(APP_RELEASES_URL);
    }
    return;
  }
  const releasesUrl = r.releasesUrl || APP_RELEASES_URL;
  if (r.checkError) {
    if (r.checkError === "disabled" || auto) return;
    showShellToast(t("settings.appUpdate.checkFailed"), { tone: "error" });
    void openReleasesPage(releasesUrl);
    return;
  }
  if (r.updateAvailable && r.latest) {
    const current = r.current || "—";
    const latest = r.latest;
    if (auto) {
      showShellToast(t("settings.appUpdate.availableToast", { current, latest }), {
        tone: "ok",
        ttlMs: 14_000,
        actionLabel: t("settings.appUpdate.openReleases"),
        onAction: () => void openReleasesPage(releasesUrl),
      });
      return;
    }
    showShellToast(t("settings.appUpdate.availableToast", { current, latest }), {
      tone: "ok",
      ttlMs: 20_000,
      actionLabel: t("settings.appUpdate.openReleases"),
      onAction: () => void openReleasesPage(releasesUrl),
    });
    return;
  }
  if (!auto) {
    showShellToast(t("settings.appUpdate.upToDate", { version: r.current || r.latest || "—" }), {
      tone: "ok",
    });
  }
}

let autoScheduled = false;

/** Once per window launch after the shell has settled. */
export function scheduleAutoAppUpdateCheck(
  t: (key: string, params?: Record<string, string>) => string,
): void {
  if (!hasWorkTools() || autoScheduled) return;
  autoScheduled = true;
  window.setTimeout(() => {
    void runAppUpdateCheck(t, "auto");
  }, 5000);
}