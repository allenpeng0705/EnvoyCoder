/**
 * Desktop app updates from GitHub Releases — not browser-runtime OTA.
 */

import { hasWorkTools } from "./work-tools.js";
import type { Translator } from "../i18n/translate.js";
import { showShellToast } from "../state/shell-toast.js";

export const APP_RELEASES_URL = "https://github.com/allenpeng0705/EnvoyCoder/releases";

export type AppUpdateCheck = {
  current: string;
  latest?: string;
  updateAvailable: boolean;
  canInstall?: boolean;
  releasesUrl: string;
  checkError?: string;
};

type UpdateProgress = { phase?: string; percent?: number | null };
type UpdateError = { stage?: string; detail?: string; daemonRestarted?: boolean };

type UpdateBridge = {
  core?: { invoke?: (c: string, args?: object) => Promise<unknown> };
  event?: { listen?: (event: string, handler: (event: { payload: unknown }) => void) => Promise<() => void> };
};

function bridge(): UpdateBridge | undefined {
  return (globalThis as { __TAURI__?: UpdateBridge }).__TAURI__;
}

function bridgeInvoke(command: string, args?: object): Promise<unknown> {
  const invoke = bridge()?.core?.invoke;
  if (!invoke) return Promise.resolve(undefined);
  return args ? invoke(command, args) : invoke(command);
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

let installing = false;
let reloading = false;
const FAILED_KEY = "envoydev.appUpdate.failed";

function showInstallFailure(t: Translator["t"], message: string, releasesUrl: string): void {
  showShellToast(message, {
    tone: "error",
    ttlMs: 20_000,
    actionLabel: t("settings.appUpdate.openReleases"),
    onAction: () => void openReleasesPage(releasesUrl),
  });
}

/** Download, install and relaunch. The shell keeps the daemon running until the download is verified. */
export async function installAppUpdate(t: Translator["t"], version: string, releasesUrl: string): Promise<void> {
  if (installing) return;
  installing = true;
  const say = (message: string): void => {
    showShellToast(message, { tone: "ok", ttlMs: 0 });
  };
  say(t("settings.appUpdate.downloading", { percent: 0 }));
  let unlisten: (() => void) | undefined;
  try {
    unlisten = await bridge()?.event?.listen?.("app-update-progress", ({ payload }) => {
      const { phase, percent } = (payload ?? {}) as UpdateProgress;
      if (phase === "installing") say(t("settings.appUpdate.installing"));
      else if (phase === "relaunching") say(t("settings.appUpdate.relaunching"));
      else if (phase === "downloading") {
        say(
          typeof percent === "number"
            ? t("settings.appUpdate.downloading", { percent })
            : t("settings.appUpdate.downloadingUnknown"),
        );
      }
    });
    await bridgeInvoke("install_app_update", { version });
  } catch (error) {
    installing = false;
    unlisten?.();
    unlisten = undefined;
    const failure = (error ?? {}) as UpdateError;
    const message = t(
      failure.stage === "download" ? "settings.appUpdate.downloadFailed" : "settings.appUpdate.installFailed",
    );
    if (failure.daemonRestarted) {
      // The restarted daemon has a new identity; the window connects to it after a reload.
      reloading = true;
      try {
        window.sessionStorage.setItem(FAILED_KEY, releasesUrl);
        window.location.reload();
        return;
      } catch {
        // Fall through and report here.
      }
    }
    showInstallFailure(t, message, releasesUrl);
  } finally {
    unlisten?.();
  }
}

/**
 * @param t i18n translate
 */
export async function runAppUpdateCheck(
  t: Translator["t"],
  mode: AppUpdateCheckMode = "manual",
): Promise<void> {
  const auto = mode === "auto";
  if (installing) return;
  if (!hasWorkTools()) {
    if (!auto) {
      void openReleasesPage(APP_RELEASES_URL);
      showShellToast(t("settings.appUpdate.browserHint"), { tone: "ok" });
    }
    return;
  }
  if (!auto) showShellToast(t("settings.appUpdate.checking"), { tone: "ok", ttlMs: 2500 });
  const r = await fetchAppUpdateCheck();
  if (installing) return;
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
    const installable = r.canInstall === true;
    showShellToast(
      t(installable ? "settings.appUpdate.installToast" : "settings.appUpdate.availableToast", { current, latest }),
      {
        tone: "ok",
        ttlMs: auto ? 14_000 : 20_000,
        actionLabel: t(installable ? "settings.appUpdate.install" : "settings.appUpdate.openReleases"),
        onAction: () =>
          void (installable ? installAppUpdate(t, latest, releasesUrl) : openReleasesPage(releasesUrl)),
      },
    );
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
  t: Translator["t"],
): void {
  if (!hasWorkTools() || autoScheduled) return;
  autoScheduled = true;
  // Another window of this app may have restarted the daemon while trying to update.
  void bridge()
    ?.event?.listen?.("app-update-progress", ({ payload }) => {
      if ((payload as UpdateProgress | null)?.phase === "restored" && !installing && !reloading) {
        window.location.reload();
      }
    })
    .catch(() => undefined);
  let failedUrl: string | null = null;
  try {
    failedUrl = window.sessionStorage.getItem(FAILED_KEY);
    window.sessionStorage.removeItem(FAILED_KEY);
  } catch {
    // No session storage.
  }
  if (failedUrl) {
    showInstallFailure(t, t("settings.appUpdate.installFailed"), failedUrl);
    return;
  }
  window.setTimeout(() => {
    void runAppUpdateCheck(t, "auto");
  }, 5000);
}