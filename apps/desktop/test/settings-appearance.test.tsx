/**
 * Appearance: theme and chat text size, as a user meets them.
 *
 * The catalogues and the store are covered elsewhere. This file proves the **rows**: both selects
 * are on the page, and changing chat text size asks the daemon to store the number.
 */

/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { CoderSettings } from "@envoydev/protocol";

import { SettingsPane } from "../src/components/SettingsPane.js";
import { en } from "../src/i18n/messages/en.js";
import { I18nProvider } from "../src/i18n/context.js";
import { wiredBindings, type ShortcutActions } from "../src/input/shortcuts.js";
import type { CoderState } from "../src/state/coderStore.js";
import { appScope } from "../src/state/settings-scope.js";
import { stubAgentActions } from "./fixtures/agent-actions.js";

afterEach(cleanup);

const settings: CoderSettings = {
  defaults: { harness: "envoy-harness" },
  requireApprovalForDestructive: true,
  keepTranscripts: true,
  language: "en",
  theme: "dark",
  contentFontSize: 15,
};

const WIRED: ShortcutActions = {
  "commandCenter.open": () => {},
  "search.find": () => {},
  newTask: () => {},
  "settings.open": () => {},
};

function stateWith(over: Partial<CoderState> = {}): CoderState {
  return {
    connection: { state: "connected", endpoint: { host: "127.0.0.1", port: 4770, path: "/ws" } },
    resolved: undefined,
    hello: {
      product: "EnvoyDev",
      version: "0.1.0",
      instanceId: "test",
      home: "/home/you/.envoymesh",
      stateDir: "/home/you/.envoymesh/EnvoyDev",
      startedAt: "2026-09-14T00:00:00.000Z",
      windowCount: 1,
      methods: [],
      mesh: { kind: "no-node" },
      notes: [],
    },
    projects: [],
    tasks: [],
    tasksKnown: true,
    settings,
    harnesses: [],
    providers: [],
    catalog: [],
    mesh: { kind: "no-node", reason: "" },
    runs: {},
    loaded: true,
    error: undefined,
    notes: [],
    ...over,
  };
}

function renderAppearance() {
  const onUpdate = vi.fn();
  render(
    <I18nProvider preference="en">
      <SettingsPane
        state={stateWith()}
        onClose={vi.fn()}
        onUpdate={onUpdate}
        scope={appScope("appearance")}
        layout="wide"
        shortcuts={wiredBindings(WIRED)}
        onNavigate={vi.fn()}
        agents={stubAgentActions()}
      />
    </I18nProvider>,
  );
  return { onUpdate };
}

describe("Appearance", () => {
  it("shows the theme select and the chat text size select", () => {
    renderAppearance();
    expect(screen.getByLabelText(en["settings.theme.aria"])).toBeTruthy();
    const size = screen.getByLabelText(en["settings.contentSize.aria"]) as HTMLSelectElement;
    expect(size.value).toBe("15");
    expect([...size.options].map((option) => option.value)).toEqual(
      ["10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21"],
    );
  });

  it("asks the daemon to store a new chat text size", () => {
    const { onUpdate } = renderAppearance();
    fireEvent.change(screen.getByLabelText(en["settings.contentSize.aria"]), { target: { value: "18" } });
    expect(onUpdate).toHaveBeenCalledWith({ contentFontSize: 18 });
  });
});
