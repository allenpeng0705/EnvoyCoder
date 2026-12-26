/**
 * EnvoyCoder launches the peer envoy-harness over ACP. Oasis tools and skills
 * are usable when that launched tree is built, can load Oasis, and registers
 * domain tools on the default catalog so the model can select them.
 */
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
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

const extendedHarness = existsSync(
  path.join(siblingRoot, "dist", "tools", "builtin", "browser", "oasis-native-extended.js"),
);

const OASIS_TOOLS = [
  "oasis_native",
  "oasis_print",
  ...(extendedHarness ? ["oasis_batch"] : []),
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
  env: Record<string, string> = {},
): Promise<string[]> {
  const child = spawn(command, [...args], {
    cwd,
    stdio: ["pipe", "pipe", "pipe"],
    env: { ...process.env, ...env },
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

  it.skipIf(!extendedHarness)("registers and runs the additional Oasis MCP tools when enabled", async () => {
    const cwd = await mkdtemp(path.join(tmpdir(), "envoydev-oasis-mcp-"));
    cleanups.push(async () => {
      await rm(cwd, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    });
    const probe = probeHarness("envoy-harness");
    expect(probe.state).toBe("ready");
    const resolved = resolveHarnessCommand("envoy-harness", probe, {
      prompt: "",
      cwd,
      model: "ollama/llama3.2",
    });

    const enabled = await listHarnessTools(resolved.command, resolved.args, cwd, {
      ENVOY_OASIS_MCP: "1",
      ENVOY_OASIS_AUTH_DIR: path.join(cwd, "auth"),
    });
    const mcp = await import(
      pathToFileURL(path.join(siblingRoot, "dist", "mcp", "oasis-mcp.js")).href
    );
    const tools = mcp.makeOasisMcpTools() as Array<{
      name: string;
      execute: (args: unknown, ctx: unknown) => Promise<{ isError?: boolean; content: unknown }>;
    }>;
    expect(tools.length).toBeGreaterThan(0);
    for (const tool of tools) expect(enabled).toContain(tool.name);
    for (const name of OASIS_TOOLS) expect(enabled).toContain(name);

    const disabled = await listHarnessTools(resolved.command, resolved.args, cwd, {
      ENVOY_OASIS_MCP: "0",
    });
    expect(disabled.filter((name) => name.startsWith("mcp__oasis__"))).toEqual([]);
    for (const name of OASIS_TOOLS) expect(disabled).toContain(name);

    const ctx = {
      cwd,
      session: { id: "envoydev-oasis-mcp" },
      abortSignal: AbortSignal.timeout(60_000),
      sandboxPolicy: {
        mode: "workspace-write",
        approval: "on-request",
        backend: "none",
        writableRoots: [cwd],
        networkAccess: true,
        slashTmpWritable: true,
      },
    };
    const run = (name: string, args: unknown) => {
      const tool = tools.find((candidate) => candidate.name === `mcp__oasis__${name}`);
      if (!tool) throw new Error(`Missing Oasis MCP tool: ${name}`);
      return tool.execute(args, ctx);
    };
    try {
      const loaded = await run("oasis_load_html", { html: "<!doctype html><h1>EnvoyCoder MCP</h1>" });
      expect(loaded.isError, JSON.stringify(loaded.content)).not.toBe(true);
      const observed = await run("oasis_observe", {});
      expect(observed.isError, JSON.stringify(observed.content)).not.toBe(true);
      expect(JSON.stringify(observed.content)).toContain("EnvoyCoder MCP");
      const blocked = await run("oasis_navigate", { url: "http://127.0.0.1:9/" });
      expect(blocked.isError).toBe(true);
    } finally {
      await mcp.closeOasisMcp();
    }
  }, 90_000);

  it("can launch native Oasis through the harness tool", async () => {
    const cwd = await mkdtemp(path.join(tmpdir(), "envoydev-oasis-native-"));
    cleanups.push(async () => {
      await rm(cwd, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    });

    const { oasisNativeTool } = await import(
      pathToFileURL(path.join(siblingRoot, "dist", "tools", "builtin", "browser", "index.js"))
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

  it.skipIf(!extendedHarness)("verifies a web app fix after inspecting a mocked API failure", async () => {
    const cwd = await mkdtemp(path.join(tmpdir(), "envoydev-oasis-workflow-"));
    const app = path.join(cwd, "index.html");
    const server = createServer((req, res) => {
      if (req.url === "/api/profile") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ name: "Alice" }));
        return;
      }
      void readFile(app).then(
        (html) => {
          res.writeHead(200, { "content-type": "text/html" });
          res.end(html);
        },
        () => {
          res.writeHead(500);
          res.end();
        },
      );
    });
    cleanups.push(async () => {
      server.closeAllConnections();
      if (server.listening) await new Promise<void>((resolve) => server.close(() => resolve()));
      await rm(cwd, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("local server has no port");
    const url = `http://127.0.0.1:${address.port}/`;

    const page = (fixed: boolean) => `<!doctype html><html><body>
      <button id="load">Load profile</button><p id="status">Ready</p>
      <script>
        document.getElementById("load").addEventListener("click", async () => {
          const status = document.getElementById("status");
          const response = await fetch("/api/profile");
          ${fixed ? 'if (!response.ok) { status.textContent = "Profile unavailable"; return; }' : ""}
          const profile = await response.json();
          status.textContent = "Profile: " + profile.name;
        });
      </script>
    </body></html>`;
    await writeFile(app, page(false));

    const tools = await import(
      pathToFileURL(path.join(siblingRoot, "dist", "tools", "builtin", "browser", "index.js")).href
    );
    cleanups.push(async () => {
      await tools.closeAllBrowserToolSessions();
    });
    const ctx = {
      cwd,
      session: { id: "envoydev-oasis-workflow" },
      abortSignal: AbortSignal.timeout(90_000),
      sandboxPolicy: {
        mode: "workspace-write",
        approval: "on-request",
        backend: "none",
        writableRoots: [cwd],
        networkAccess: true,
        slashTmpWritable: true,
      },
    };
    const run = async (args: Record<string, unknown>) => {
      const result = await tools.oasisNativeTool.execute(
        { sessionId: "workflow", ...args },
        ctx,
      );
      expect(result.isError, `${String(args.action)}: ${String(result.content)}`).not.toBe(true);
      return String(result.content);
    };

    await run({
      action: "launch",
      url,
      options: {
        allowPrivateNetwork: true,
        networkRules: [{
          id: "failure",
          contains: "/api/profile",
          action: "fulfill",
          status: 503,
          body: { error: "unavailable" },
        }],
      },
    });
    await run({ action: "act", params: { operation: "click", target: "BUTTON:Load profile" } });
    await run({ action: "wait", params: { target: "Profile: undefined", timeoutMs: 5000 } });
    const events = await run({ action: "events", params: { contains: "/api/profile" } });
    expect(events).toContain("503");

    await writeFile(app, page(true));
    await run({ action: "history", params: { direction: "reload" } });
    await run({
      action: "scenario",
      params: {
        steps: [
          { action: "act", params: { operation: "click", target: "BUTTON:Load profile" } },
          { action: "wait", params: { target: "Profile unavailable", timeoutMs: 5000 } },
          { action: "assert", params: { text: "Profile unavailable" } },
        ],
      },
    });

    await run({ action: "network", params: { operation: "clear" } });
    await run({ action: "history", params: { direction: "reload" } });
    await run({
      action: "scenario",
      params: {
        steps: [
          { action: "act", params: { operation: "click", target: "BUTTON:Load profile" } },
          { action: "wait", params: { target: "Profile: Alice", timeoutMs: 5000 } },
          { action: "assert", params: { text: "Profile: Alice", response: { contains: "/api/profile", status: 200 } } },
          { action: "export", params: { format: "png" }, path: "fixed.png" },
        ],
      },
    });
    expect((await readFile(path.join(cwd, "fixed.png"))).subarray(1, 4).toString()).toBe("PNG");

    const batch = await tools.oasisBatchTool.execute(
      {
        items: [{ html: "<!doctype html><h1>First page</h1>" }, { url }],
        extract: [{ name: "content", target: "css:body" }],
        formats: ["html"],
        options: { allowPrivateNetwork: true },
      },
      ctx,
    );
    expect(batch.isError, String(batch.content)).not.toBe(true);
    expect(String(batch.content)).toContain("Oasis batch completed: 2/2 succeeded.");
    expect(String(batch.content)).toContain("First page");
  }, 120_000);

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
