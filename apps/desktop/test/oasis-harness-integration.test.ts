/**
 * EnvoyCoder launches the peer envoy-harness over ACP. Oasis tools and skills
 * are usable when that launched tree is built, can load Oasis, and registers
 * domain tools on the default catalog so the model can select them.
 */
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { pathToFileURL, fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

import { probeHarness, resolveHarnessCommand } from "@envoydev/agent-catalog";

import { AcpClient } from "../src/daemon/acp/client.js";
import { launchedHarnessPackageJson } from "../src/daemon/domain-doctor.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const siblingRoot = path.join(repoRoot, "..", "envoy-harness", "packages", "envoy-harness");
const siblingReady =
  existsSync(path.join(siblingRoot, "dist", "cli", "acp-stdio.js")) &&
  existsSync(path.join(siblingRoot, "skills", "oasis-native", "SKILL.md"));

const OASIS_TOOLS = [
  "oasis_native",
  "oasis_print",
  "oasis_visual_diff",
  "oasis_markdown_pdf",
  "oasis_browser",
  "browser_navigate",
  "browser_snapshot",
  "browser_click",
  "browser_type",
  "browser_press",
  "browser_screenshot",
  "browser_console",
  "browser_network",
  "browser_close",
] as const;

const OASIS_SKILLS = [
  "oasis-browser",
  "oasis-native",
  "oasis-playwright-testing",
  "oasis-print-publishing",
  "oasis-spatial-apps",
  "oasis-photopea",
  "oasis-web-research",
  "oasis-structured-data",
  "oasis-visual-qa",
  "oasis-report-builder",
  "oasis-web-debug",
  "oasis-profile-sessions",
  "vite-react",
  "nextjs",
  "frontend-debug",
] as const;

async function listHarnessTools(
  command: string,
  args: readonly string[],
  cwd: string,
): Promise<string[]> {
  const child = spawn(command, [...args], {
    cwd,
    stdio: ["pipe", "pipe", "pipe"],
  });
  cleanups.push(async () => {
    child.kill("SIGTERM");
  });
  const lines = createInterface({ input: child.stdout! });
  const pending = new Map<
    number,
    { resolve: (value: unknown) => void; reject: (error: Error) => void }
  >();
  lines.on("line", (line) => {
    try {
      const message = JSON.parse(line) as {
        id?: number;
        result?: unknown;
        error?: { message?: string };
      };
      if (typeof message.id !== "number") return;
      const waiter = pending.get(message.id);
      if (waiter === undefined) return;
      pending.delete(message.id);
      if (message.error !== undefined) {
        waiter.reject(new Error(message.error.message ?? "ACP error"));
        return;
      }
      waiter.resolve(message.result);
    } catch {
      // ACP stdout can include non-JSON diagnostics; ignore them here.
    }
  });
  let nextId = 1;
  const request = (method: string, params: unknown) =>
    new Promise<unknown>((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`timed out waiting for ${method}`));
      }, 30_000);
      pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      });
      child.stdin!.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });
  await request("initialize", {});
  await request("session/new", { cwd });
  const listed = (await request("tools/list", {})) as {
    tools?: Array<{ name: string }>;
  };
  return (listed.tools ?? []).map((tool) => tool.name);
}

const cleanups: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

describe.skipIf(!siblingReady)("EnvoyCoder Oasis integration with envoy-harness", () => {
  it("launches the sibling harness that ships Oasis tools and skills", async () => {
    expect(launchedHarnessPackageJson()).toBe(path.join(siblingRoot, "package.json"));

    const tools = await import(
      pathToFileURL(path.join(siblingRoot, "dist", "tools", "builtin", "browser", "index.js")).href
    );
    expect(tools.BROWSER_TOOL_NAMES).toEqual([...OASIS_TOOLS]);

    const skills = await import(
      pathToFileURL(path.join(siblingRoot, "dist", "skills", "fs-provider.js")).href
    );
    const provider = skills.createFilesystemSkillProvider({ homeDir: path.join(tmpdir(), "envoydev-no-home") });
    const listed = await provider.list({ cwd: repoRoot, signal: AbortSignal.timeout(5_000) });
    const names = listed.map((skill: { name: string }) => skill.name);
    for (const skill of OASIS_SKILLS) {
      expect(names).toContain(skill);
    }
  });

  it("registers Oasis tools on a default session without a domain preset", async () => {
    const cwd = await mkdtemp(path.join(tmpdir(), "envoydev-oasis-acp-"));
    cleanups.push(async () => {
      await rm(cwd, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    });

    const probe = probeHarness("envoy-harness");
    expect(probe.state).toBe("ready");
    // `--provider` is required for ACP to build the live catalog.
    // Without it the harness serves a demo backend whose `tools/list` is only `bash`.
    const resolved = resolveHarnessCommand("envoy-harness", probe, {
      prompt: "",
      cwd,
      model: "ollama/llama3.2",
    });

    const client = await AcpClient.start({
      launch: {
        command: resolved.command,
        args: resolved.args,
        cwd,
      },
      sessionPolicy: { sandbox: "workspace-write" },
      requestTimeoutMs: 60_000,
    });
    cleanups.push(async () => client.stop());

    expect(client.sessionId).toBeTruthy();

    const policyOps = await import(
      pathToFileURL(path.join(siblingRoot, "dist", "protocol", "session-policy-ops.js")).href
    );
    expect(typeof policyOps.setSessionPolicy).toBe("function");

    const listed = await listHarnessTools(resolved.command, resolved.args, cwd);
    for (const name of OASIS_TOOLS) {
      expect(listed).toContain(name);
    }
    expect(listed).toContain("device_list");
  }, 90_000);

  it("can launch native Oasis through the harness tool", async () => {
    const cwd = await mkdtemp(path.join(tmpdir(), "envoydev-oasis-native-"));
    cleanups.push(async () => {
      await rm(cwd, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    });

    const { oasisNativeTool } = await import(
      pathToFileURL(path.join(siblingRoot, "dist", "tools", "builtin", "browser", "oasis-native-tool.js"))
        .href
    );
    const { closeAllOasisToolSessions } = await import(
      pathToFileURL(path.join(siblingRoot, "dist", "tools", "builtin", "browser", "oasis-managers.js")).href
    );
    cleanups.push(async () => {
      await closeAllOasisToolSessions();
    });

    const ctx = {
      cwd,
      session: { id: "envoydev-oasis" },
      abortSignal: AbortSignal.timeout(60_000),
      sandboxPolicy: {
        mode: "workspace-write",
        approval: "on-request",
        backend: "none",
        writableRoots: [cwd],
        networkAccess: false,
        slashTmpWritable: true,
      },
    };
    const launched = await oasisNativeTool.execute(
      {
        action: "launch",
        url: "https://example.com",
        sessionId: "envoydev-oasis",
      },
      ctx,
    );
    expect(launched.isError, String(launched.content)).not.toBe(true);
    const launchedJson = String(launched.content).trim().split("\n").at(-1) ?? "";
    const payload = JSON.parse(launchedJson) as { ok?: boolean; text?: string };
    expect(payload.ok, String(payload.text ?? launched.content)).toBe(true);

    const observed = await oasisNativeTool.execute(
      { action: "observe", sessionId: "envoydev-oasis" },
      ctx,
    );
    expect(observed.isError, String(observed.content)).not.toBe(true);

    const closed = await oasisNativeTool.execute(
      { action: "close", sessionId: "envoydev-oasis" },
      { ...ctx, abortSignal: AbortSignal.timeout(15_000) },
    );
    expect(closed.isError).not.toBe(true);
  }, 90_000);

  it("can run the remaining Oasis tools from the launched harness", async () => {
    const cwd = await mkdtemp(path.join(tmpdir(), "envoydev-oasis-tools-"));
    cleanups.push(async () => {
      await rm(cwd, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    });

    const tools = await import(
      pathToFileURL(path.join(siblingRoot, "dist", "tools", "builtin", "browser", "oasis-tools.js")).href
    );
    const { closeAllOasisToolSessions } = await import(
      pathToFileURL(path.join(siblingRoot, "dist", "tools", "builtin", "browser", "oasis-managers.js")).href
    );
    cleanups.push(async () => {
      await closeAllOasisToolSessions();
    });

    const ctx = {
      cwd,
      session: { id: "envoydev-oasis-tools" },
      abortSignal: AbortSignal.timeout(90_000),
      sandboxPolicy: {
        mode: "workspace-write",
        approval: "on-request",
        backend: "none",
        writableRoots: [cwd],
        networkAccess: false,
        slashTmpWritable: true,
      },
    };

    const browserStatus = await tools.oasisBrowserTool.execute({ action: "status" }, ctx);
    expect(browserStatus.isError, String(browserStatus.content)).not.toBe(true);

    const printed = await tools.oasisPrintTool.execute(
      { html: "<!doctype html><title>Oasis</title><h1>Oasis</h1>", format: "html", path: "print.html" },
      ctx,
    );
    expect(printed.isError, String(printed.content)).not.toBe(true);

    const pdf = await tools.oasisMarkdownPdfTool.execute(
      { markdown: "# Oasis\n\nEnvoyCoder", path: "report.pdf" },
      ctx,
    );
    expect(pdf.isError, String(pdf.content)).not.toBe(true);

    const { writeFile } = await import("node:fs/promises");
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    );
    await writeFile(path.join(cwd, "a.png"), png);
    await writeFile(path.join(cwd, "b.png"), png);
    const diff = await tools.oasisVisualDiffTool.execute(
      { baseline: "a.png", current: "b.png" },
      ctx,
    );
    expect(diff.isError, String(diff.content)).not.toBe(true);
  }, 120_000);
});
