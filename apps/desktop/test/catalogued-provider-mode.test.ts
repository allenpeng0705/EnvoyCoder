/**
 * Catalogue providers with audited session modes: resolve and refuse the way shipped harnesses do.
 */
import { describe, expect, it } from "vitest";

import { cataloguedUnattendedModeId } from "@envoydev/agent-catalog/catalog";
import { coderErrorCode, ENVOYDEV_ERRORS, type AgentProviderConfig } from "@envoydev/protocol";

import { resolveCataloguedProviderMode } from "../src/daemon/run-options.js";
import { summarizeProvider } from "../src/daemon/summaries.js";

function geminiProvider(over: Partial<AgentProviderConfig> = {}): AgentProviderConfig {
  return {
    id: "gemini",
    label: "Gemini CLI",
    command: "gemini",
    args: ["--acp"],
    env: [],
    transport: "acp",
    catalogEntryId: "gemini",
    ...over,
  };
}

describe("resolveCataloguedProviderMode", () => {
  it("accepts an audited mode id without a stored modeParam", () => {
    expect(resolveCataloguedProviderMode(geminiProvider(), "yolo")).toBe("yolo");
    expect(resolveCataloguedProviderMode(geminiProvider(), undefined)).toBeUndefined();
  });

  it("Settings Off resolves catalogue YOLO the same way runs.ts does", () => {
    // Mirrors RunManager.start when requireApprovalForDestructive is false for a provider.
    const provider = geminiProvider();
    const unattended = cataloguedUnattendedModeId(provider.catalogEntryId);
    expect(unattended).toBe("yolo");
    expect(resolveCataloguedProviderMode(provider, unattended)).toBe("yolo");
    expect(cataloguedUnattendedModeId("qwen-code")).toBe("yolo");
  });

  it("refuses an unknown mode id and a catalogue row with no modes", () => {
    try {
      resolveCataloguedProviderMode(geminiProvider(), "telepathy");
      expect.unreachable();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      expect(coderErrorCode(message)).toBe(ENVOYDEV_ERRORS.badRequest);
    }
    try {
      resolveCataloguedProviderMode(
        { id: "goose", label: "goose", catalogEntryId: "goose" },
        "default",
      );
      expect.unreachable();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      expect(coderErrorCode(message)).toBe(ENVOYDEV_ERRORS.harnessUnsupported);
    }
  });
});

describe("summarizeProvider modes", () => {
  it("surfaces gemini modes from catalogue evidence even without stored modeParam", () => {
    const summary = summarizeProvider(
      geminiProvider(),
      (provider) => ({ id: provider.id, state: "ready", binaryPath: "/usr/bin/gemini" }),
      process.env,
    );
    expect(summary.agentMode).toBe(true);
    expect(summary.modes?.kind).toBe("listed");
    expect(summary.modes?.options.map((mode) => mode.id)).toEqual(["default", "auto_edit", "yolo"]);
  });

  it("keeps the mode picker off for discover catalogue rows until a session advertises modes", () => {
    const summary = summarizeProvider(
      {
        id: "goose",
        label: "goose",
        command: "goose",
        args: ["acp"],
        env: [],
        transport: "acp",
        catalogEntryId: "goose",
      },
      (provider) => ({ id: provider.id, state: "ready", binaryPath: "/usr/bin/goose" }),
      process.env,
    );
    expect(summary.agentMode).toBe(false);
    expect(summary.modes?.kind).toBe("session");
  });

  it("does not invent modes from a bare provider id that collides with a catalogue entry", () => {
    const handTyped = {
      id: "gemini",
      label: "My custom gemini",
      command: "gemini",
      args: ["--acp"],
      env: [] as string[],
      transport: "acp" as const,
      // No catalogEntryId — hand-typed, not a catalogue Add.
    };
    const summary = summarizeProvider(
      handTyped,
      (provider) => ({ id: provider.id, state: "ready", binaryPath: "/usr/bin/gemini" }),
      process.env,
    );
    expect(summary.agentMode).toBe(false);
    expect(summary.modes?.kind).toBe("none");
    try {
      resolveCataloguedProviderMode(handTyped, "yolo");
      expect.unreachable();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      expect(coderErrorCode(message)).toBe(ENVOYDEV_ERRORS.harnessUnsupported);
    }
  });

  it("does not invent modeParam on launch for a hand-typed provider without observations", async () => {
    const { launchForProvider } = await import("../src/daemon/launch.js");
    const { mkdtemp, rm, writeFile, chmod } = await import("node:fs/promises");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const { coderPaths } = await import("@envoydev/host-bridge");
    const home = await mkdtemp(join(tmpdir(), "envoydev-modeparam-"));
    const bin = join(home, "bin");
    const { mkdir } = await import("node:fs/promises");
    await mkdir(bin);
    const binary = join(bin, "my-agent");
    await writeFile(binary, "#!/bin/sh\n", "utf8");
    await chmod(binary, 0o755);
    try {
      const without = launchForProvider({
        provider: {
          id: "mine",
          label: "Mine",
          command: "my-agent",
          args: [],
          env: [],
          transport: "acp",
        },
        cwd: home,
        paths: coderPaths(home),
        searchDirs: [bin],
      });
      expect(without.modeParam).toBeUndefined();

      const withObserved = launchForProvider({
        provider: {
          id: "mine",
          label: "Mine",
          command: "my-agent",
          args: [],
          env: [],
          transport: "acp",
        },
        cwd: home,
        paths: coderPaths(home),
        searchDirs: [bin],
        hasObservedModes: true,
      });
      expect(withObserved.modeParam).toBe("modeId");

      const discover = launchForProvider({
        provider: {
          id: "goose",
          label: "goose",
          command: "my-agent",
          args: ["acp"],
          env: [],
          transport: "acp",
          catalogEntryId: "goose",
        },
        cwd: home,
        paths: coderPaths(home),
        searchDirs: [bin],
      });
      expect(discover.modeParam).toBe("modeId");
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  });

  it("enables modes after a session advertises availableModes", () => {
    const summary = summarizeProvider(
      {
        id: "goose",
        label: "goose",
        command: "goose",
        args: ["acp"],
        env: [],
        transport: "acp",
        catalogEntryId: "goose",
      },
      (provider) => ({ id: provider.id, state: "ready", binaryPath: "/usr/bin/goose" }),
      process.env,
      undefined,
      {
        harness: "goose",
        observedAt: "2026-12-18T00:00:00.000Z",
        options: [],
        modes: [
          { id: "default", label: "Default" },
          { id: "yolo", label: "YOLO", unattended: true },
        ],
      },
    );
    expect(summary.agentMode).toBe(true);
    expect(summary.modes?.kind).toBe("listed");
    expect(summary.modes?.options.map((m) => m.id)).toEqual(["default", "yolo"]);
    expect(resolveCataloguedProviderMode(
      {
        id: "goose",
        label: "goose",
        catalogEntryId: "goose",
      },
      "yolo",
      ["default", "yolo"],
    )).toBe("yolo");
  });
});

describe("summarizeProvider session facts", () => {
  const ready = (provider: AgentProviderConfig) => ({
    id: provider.id,
    state: "ready" as const,
    binaryPath: `/usr/bin/${provider.command ?? provider.id}`,
  });

  it("marks unobserved ACP thinking as session so Ask can appear, without inventing models", () => {
    const summary = summarizeProvider(geminiProvider(), ready, process.env);
    expect(summary.models).toBeUndefined();
    expect(summary.canSetModel).toBeUndefined();
    expect(summary.thinking?.kind).toBe("session");
    expect(summary.canSetThinking).toBe(false);
  });

  it("enables model and thinking only after a session lists them", () => {
    const summary = summarizeProvider(geminiProvider(), ready, process.env, undefined, {
      harness: "gemini",
      observedAt: "2026-12-18T00:00:00.000Z",
      options: [
        {
          configId: "model",
          label: "Model",
          category: "model",
          values: [
            { value: "gemini-2.5-flash", label: "Flash" },
            { value: "gemini-2.5-pro", label: "Pro" },
          ],
        },
        {
          configId: "effort",
          label: "Effort",
          category: "thought_level",
          values: [
            { value: "low", label: "Low" },
            { value: "high", label: "High" },
          ],
        },
      ],
    });
    expect(summary.models?.kind).toBe("listed");
    expect(summary.models?.options.map((model) => model.id)).toEqual([
      "gemini-2.5-flash",
      "gemini-2.5-pro",
    ]);
    expect(summary.canSetModel).toBe(true);
    expect(summary.thinking?.kind).toBe("listed");
    expect(summary.thinking?.options.map((level) => level.value)).toEqual(["low", "high"]);
    expect(summary.canSetThinking).toBe(true);
  });

  it("records an empty observation as none, not as still-unknown", () => {
    const summary = summarizeProvider(geminiProvider(), ready, process.env, undefined, {
      harness: "gemini",
      observedAt: "2026-12-18T00:00:00.000Z",
      options: [],
    });
    expect(summary.models?.kind).toBe("none");
    expect(summary.canSetModel).toBe(false);
    expect(summary.thinking?.kind).toBe("none");
    expect(summary.canSetThinking).toBe(false);
  });

  it("does not invent session facts for a non-ACP provider", () => {
    const summary = summarizeProvider(
      {
        id: "cli-agent",
        label: "CLI Agent",
        command: "cli-agent",
        args: [],
        env: [],
        transport: "cli",
      },
      ready,
      process.env,
    );
    expect(summary.models).toBeUndefined();
    expect(summary.thinking).toBeUndefined();
    expect(summary.canSetThinking).toBeUndefined();
  });
});
