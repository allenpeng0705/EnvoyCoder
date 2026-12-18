/**
 * The local coding-model card: the shipped CLI is not an install step, a model
 * that does not fit the disk cannot be downloaded, and Enter on this card does
 * not save the cloud provider.
 *
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EnvoyLlmPanel } from "../src/components/settings/EnvoyLlmPanel.js";
import type { AgentActions, LocalEngineStatus } from "../src/state/agent-actions.js";

afterEach(() => cleanup());

function engine(over: Partial<LocalEngineStatus["strata"]> = {}): LocalEngineStatus {
  return {
    ollama: { up: false, modelIds: [] },
    strata: {
      phase: "installed",
      cliInstalled: true,
      bundled: true,
      serving: false,
      borrowed: false,
      hasApiKey: false,
      selected: false,
      memoryNote: false,
      diskOk: true,
      downloadRegion: "auto",
      effectiveRegion: "cn",
      catalog: [
        {
          id: "qwen3.8-flash-next-coder",
          family: "coder",
          model: "IQ1_M",
          fit: "fits",
          recommended: true,
          diskOk: true,
        },
        {
          id: "inkling-2-mini",
          family: "inkling-2-mini",
          model: "SQ-10",
          fit: "fits",
          recommended: false,
          diskOk: false,
        },
      ],
      ...over,
    },
  };
}

function panel(status: LocalEngineStatus) {
  const setEnvoyLlm = vi.fn(async () => ({ ok: true as const, apiKeySet: false, options: [] }));
  const setStrataDownloadRegion = vi.fn(async () => ({ ok: true as const, engine: status }));
  const uninstallStrata = vi.fn(async () => ({ ok: true as const, engine: status }));
  const agents = {
    getEnvoyLlm: async () => ({ ok: true as const, provider: "openai", model: "gpt-4o", apiKeySet: false, options: [] }),
    getLocalEngine: async () => ({ ok: true as const, engine: status }),
    setEnvoyLlm,
    setStrataDownloadRegion,
    installStrata: async () => ({ ok: true as const, engine: status }),
    downloadStrata: async () => ({ ok: true as const, engine: status }),
    startStrata: async () => ({ ok: true as const, engine: status }),
    stopStrata: async () => ({ ok: true as const, engine: status }),
    cancelStrata: async () => ({ ok: true as const, engine: status }),
    uninstallStrata,
  } as unknown as AgentActions;
  return { agents, setEnvoyLlm, setStrataDownloadRegion, uninstallStrata };
}

describe("Strata settings card", () => {
  it("offers a model download when the tool already shipped, and does not save a cloud provider", async () => {
    const harness = panel(engine());
    const view = render(<EnvoyLlmPanel agents={harness.agents} />);
    fireEvent.click(await screen.findByRole("button", { name: "Local coding model" }));
    expect((await screen.findByRole("button", { name: "Download" })).hasAttribute("disabled")).toBe(false);
    expect(screen.queryByRole("button", { name: "Install the local tool" })).toBeNull();
    expect((screen.getByRole("button", { name: "Start" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Downloads try China mirrors first.")).toBeTruthy();
    fireEvent.submit(view.container.querySelector("form")!);
    expect(harness.setEnvoyLlm).not.toHaveBeenCalled();
  });

  it("blocks a model the disk cannot hold, and deletes models only after the box is ticked", async () => {
    const harness = panel(engine());
    render(<EnvoyLlmPanel agents={harness.agents} />);
    fireEvent.click(await screen.findByRole("button", { name: "Local coding model" }));
    await screen.findByRole("button", { name: "Download" });
    fireEvent.change(screen.getByRole("combobox", { name: "Model" }), { target: { value: "inkling-2-mini" } });
    expect(screen.getByText("This model needs more free disk space than this drive has.")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Download" }) as HTMLButtonElement).disabled).toBe(true);
    const remove = screen.getByRole("button", { name: "Delete downloaded models" }) as HTMLButtonElement;
    expect(remove.disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox", { name: "Delete downloaded models" }));
    expect(remove.disabled).toBe(false);
    fireEvent.click(remove);
    expect(harness.uninstallStrata).toHaveBeenCalledWith(true);
  });

  it("keeps a chosen download location", async () => {
    const harness = panel(engine());
    render(<EnvoyLlmPanel agents={harness.agents} />);
    fireEvent.click(await screen.findByRole("button", { name: "Local coding model" }));
    fireEvent.change(await screen.findByRole("combobox", { name: "Download location" }), {
      target: { value: "global" },
    });
    expect(harness.setStrataDownloadRegion).toHaveBeenCalledWith("global");
  });
});
