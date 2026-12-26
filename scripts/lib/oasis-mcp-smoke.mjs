import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { isDeepStrictEqual } from "node:util";
import { pathToFileURL } from "node:url";

/** Ignore presentation text and the harness's stricter rejection of unknown arguments. */
function normalize(value, key) {
  if (Array.isArray(value)) {
    const items = value.map((item) => normalize(item));
    if (key === "required" || key === "enum") {
      return items.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    }
    return items;
  }
  if (value && typeof value === "object") {
    const result = {};
    for (const [name, child] of Object.entries(value)) {
      if (name === "description" || name === "title" || name === "additionalProperties") continue;
      if (name === "properties" && child && typeof child === "object") {
        result[name] = Object.fromEntries(
          Object.entries(child).map(([property, schema]) => [property, normalize(schema)]),
        );
      } else {
        result[name] = normalize(child, name);
      }
    }
    return result;
  }
  return value;
}

export function compareOasisMcpCatalog(expected, actual) {
  const problems = [];
  const left = new Map(expected.map((tool) => [tool.name, tool]));
  const right = new Map(actual.map((tool) => [tool.name, tool]));
  for (const name of left.keys()) {
    if (!right.has(name)) problems.push(`packaged Oasis is missing MCP tool ${name}`);
  }
  for (const [name, tool] of right) {
    const known = left.get(name);
    if (!known) {
      problems.push(`packaged Oasis provides MCP tool ${name}, which this harness does not register`);
    } else if (!isDeepStrictEqual(normalize(known.inputSchema), normalize(tool.inputSchema))) {
      problems.push(`MCP tool ${name} has different parameters in the packaged Oasis and the harness`);
    }
  }
  return problems;
}

async function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  await new Promise((resolve) => {
    const timer = setTimeout(() => child.kill("SIGKILL"), 1500);
    child.once("exit", () => {
      clearTimeout(timer);
      resolve();
    });
    child.once("error", () => {
      clearTimeout(timer);
      resolve();
    });
    child.stdin.end();
    child.kill("SIGTERM");
  });
}

/** Start the packaged official MCP server, compare its catalog, and render a page. */
export async function checkOasisMcp(harness, marker) {
  const root = path.resolve(harness);
  const load = (relative) => import(pathToFileURL(path.join(root, relative)).href);
  const { OASIS_MCP_CATALOG } = await load("dist/mcp/oasis-mcp-catalog.js");
  const manifestPath = createRequire(path.join(root, "package.json")).resolve(
    "@oasiswww/browser/package.json",
  );
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const bin = typeof manifest.bin === "string" ? manifest.bin : manifest.bin?.oasis;
  if (typeof bin !== "string") throw new Error("Packaged Oasis does not declare its MCP executable.");

  const env = { ...process.env, NODE_NO_WARNINGS: "1" };
  delete env.OASIS_ALLOW_PRIVATE_NETWORK;
  const child = spawn(process.execPath, [path.resolve(path.dirname(manifestPath), bin), "mcp"], {
    cwd: process.cwd(),
    env,
    stdio: ["pipe", "pipe", "pipe"],
    windowsHide: true,
  });
  let stderr = "";
  child.stderr.on("data", (chunk) => {
    stderr = (stderr + String(chunk)).slice(-4000);
  });
  const pending = new Map();
  let nextId = 0;
  const failAll = (error) => {
    for (const waiter of pending.values()) waiter.reject(error);
    pending.clear();
  };
  child.on("error", failAll);
  child.on("exit", (code, signal) => {
    failAll(new Error(`Oasis MCP server exited (${code ?? signal}). ${stderr}`.trim()));
  });
  child.stdin.on("error", failAll);
  const lines = createInterface({ input: child.stdout });
  lines.on("line", (line) => {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      return;
    }
    const waiter = pending.get(message.id);
    if (!waiter) return;
    pending.delete(message.id);
    if (message.error) waiter.reject(new Error(message.error.message ?? "Oasis MCP error"));
    else waiter.resolve(message.result);
  });
  const request = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`Oasis MCP check timed out waiting for ${method}. ${stderr}`.trim()));
      }, 20_000);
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
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });

  try {
    await request("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "envoydev-packaging-check", version: "1" },
    });
    child.stdin.write(
      `${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`,
    );
    const tools = [];
    let cursor;
    do {
      const page = await request("tools/list", cursor ? { cursor } : {});
      if (!Array.isArray(page?.tools)) throw new Error("Oasis MCP server returned no tool list.");
      tools.push(...page.tools);
      cursor = page.nextCursor;
    } while (cursor);
    const problems = compareOasisMcpCatalog(OASIS_MCP_CATALOG, tools);
    if (problems.length) throw new Error(problems.join("\n"));

    const resources = await request("resources/list");
    if (!resources?.resources?.some((resource) => resource.uri === "oasis://scene/current")) {
      throw new Error("Oasis MCP server does not provide the current scene resource.");
    }
  } finally {
    lines.close();
    await stop(child);
  }

  // Exercise the same guarded wrapper that agents use.
  const mcp = await load("dist/mcp/oasis-mcp.js");
  const tools = mcp.makeOasisMcpTools();
  const cwd = process.cwd();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  const ctx = {
    cwd,
    session: { id: "envoydev-packaging-mcp" },
    abortSignal: controller.signal,
    sandboxPolicy: {
      mode: "workspace-write",
      approval: "on-request",
      backend: "none",
      writableRoots: [cwd],
      networkAccess: true,
      slashTmpWritable: true,
    },
  };
  try {
    const run = async (name, args) => {
      const tool = tools.find((candidate) => candidate.name === `mcp__oasis__${name}`);
      if (!tool) throw new Error(`Harness is missing Oasis MCP tool ${name}.`);
      return tool.execute(args, ctx);
    };
    const loaded = await run("oasis_load_html", {
      html: `<!doctype html><title>${marker}</title><h1>${marker}</h1>`,
    });
    if (loaded.isError) throw new Error(`Oasis MCP could not load the test page: ${JSON.stringify(loaded.content)}`);
    const observed = await run("oasis_observe", {});
    if (observed.isError || !JSON.stringify(observed.content).includes(marker)) {
      throw new Error("Oasis MCP started but did not render the test page.");
    }
    const blocked = await run("oasis_navigate", { url: "http://127.0.0.1:9/" });
    if (!blocked.isError) throw new Error("Oasis MCP allowed access to a private address without permission.");
  } finally {
    clearTimeout(timer);
    await mcp.closeOasisMcp();
  }
}
