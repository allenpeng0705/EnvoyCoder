/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { installAppUpdate, runAppUpdateCheck } from "../src/client/app-update.js";
import { createTranslator } from "../src/i18n/translate.js";
import { dismissShellToast, getShellToast } from "../src/state/shell-toast.js";

const { t } = createTranslator("en");
const RELEASES = "https://github.com/allenpeng0705/EnvoyCoder/releases";
const check = { current: "1.0.0", latest: "1.1.0", updateAvailable: true, releasesUrl: RELEASES };

type Listener = (event: { payload: unknown }) => void;

function fakeShell(answer: object, install: () => Promise<unknown> = () => Promise.resolve()) {
  let progress: Listener | undefined;
  const unlisten = vi.fn();
  const invoke = vi.fn((command: string) => {
    if (command === "check_app_update") return Promise.resolve(answer);
    if (command === "install_app_update") return install();
    return Promise.resolve();
  });
  (globalThis as { __TAURI__?: unknown }).__TAURI__ = {
    core: { invoke },
    event: {
      listen: async (_: string, handler: Listener) => {
        progress = handler;
        return unlisten;
      },
    },
  };
  return { invoke, unlisten, emit: (payload: unknown) => progress?.({ payload }) };
}

beforeEach(() => dismissShellToast());
afterEach(() => {
  delete (globalThis as { __TAURI__?: unknown }).__TAURI__;
  window.sessionStorage.clear();
});

describe("app updates", () => {
  it("offers the download page when the update cannot be installed in place", async () => {
    const shell = fakeShell({ ...check, canInstall: false });
    await runAppUpdateCheck(t, "manual");
    const toast = getShellToast();
    expect(toast?.actionLabel).toBe("Open download page");
    toast?.onAction?.();
    expect(shell.invoke).toHaveBeenCalledWith("open_external_url", { url: RELEASES });
  });

  it("installs a signed update, shows progress, and reports a failed download", async () => {
    let fail = (_: object): void => {};
    const shell = fakeShell({ ...check, canInstall: true }, () => new Promise((_, reject) => (fail = reject)));
    await runAppUpdateCheck(t, "auto");
    expect(getShellToast()?.actionLabel).toBe("Install update");
    getShellToast()?.onAction?.();
    await vi.waitFor(() => expect(shell.invoke).toHaveBeenCalledWith("install_app_update", { version: "1.1.0" }));
    shell.emit({ phase: "downloading", percent: 40 });
    expect(getShellToast()?.message).toContain("40%");
    // A second install while one is running does nothing.
    await installAppUpdate(t, "1.1.0", RELEASES);
    expect(shell.invoke.mock.calls.filter(([c]) => c === "install_app_update")).toHaveLength(1);
    fail({ stage: "download", detail: "offline", daemonRestarted: false });
    await vi.waitFor(() => expect(getShellToast()?.tone).toBe("error"));
    expect(getShellToast()?.message).toBe(t("settings.appUpdate.downloadFailed"));
    expect(shell.unlisten).toHaveBeenCalled();
  });

  it("reports a failed install", async () => {
    fakeShell(check, () => Promise.reject({ stage: "unavailable", detail: "check again" }));
    await installAppUpdate(t, "1.1.0", RELEASES);
    expect(getShellToast()?.message).toBe(t("settings.appUpdate.installFailed"));
    expect(getShellToast()?.actionLabel).toBe("Open download page");
  });
});
