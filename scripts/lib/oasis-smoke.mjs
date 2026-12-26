/**
 * Start the Oasis runtime from a staged harness using the bundled Node runtime.
 * Uses only a local HTTP page, so the check needs no external website.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import http from "node:http";
import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { oasisNativePackageName } from "./oasis-runtime.mjs";

const self = fileURLToPath(import.meta.url);

export function oasisSmokeProblem(harness, resources) {
  const candidates = [
    path.join(resources, "node-runtime", "bin", "node"),
    path.join(resources, "node-runtime", "node.exe"),
  ];
  const node = candidates.find((candidate) => existsSync(candidate));
  if (!node) return "bundled Node runtime is missing";

  const work = mkdtempSync(path.join(os.tmpdir(), "envoydev-oasis-smoke-"));
  try {
    const result = spawnSync(node, [self, harness], {
      cwd: work,
      encoding: "utf8",
      timeout: 90_000,
      killSignal: "SIGKILL",
      windowsHide: true,
      env: { ...process.env, NODE_NO_WARNINGS: "1" },
    });
    if (result.error) return `Oasis smoke check failed: ${result.error.message}`;
    if (result.status !== 0) {
      return `Oasis smoke check exited ${result.status ?? result.signal}: ${`${result.stderr ?? ""}\n${result.stdout ?? ""}`.trim()}`;
    }
    return undefined;
  } finally {
    rmSync(work, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  }
}

function entryTarget(value) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    for (const key of ["node", "import", "default", "require"]) {
      const target = entryTarget(value[key]);
      if (target) return target;
    }
  }
  return undefined;
}

async function importStagedPackage(root, name) {
  const dir = path.join(root, "node_modules", ...name.split("/"));
  const pkg = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
  const exports = pkg.exports;
  const main =
    exports && typeof exports === "object" && !Array.isArray(exports) && "." in exports
      ? entryTarget(exports["."])
      : entryTarget(exports);
  return import(pathToFileURL(path.resolve(dir, main ?? pkg.main ?? "index.js")).href);
}

async function run(harness) {
  const root = path.resolve(harness);
  const load = (relative) => import(pathToFileURL(path.join(root, relative)).href);
  const { loadOasisRuntime, loadOasisBridgeSession } = await load("dist/tools/builtin/browser/oasis-runtime-loader.js");
  const runtime = await loadOasisRuntime();
  // Older pinned harness versions load the bridge together with the native runtime.
  const bridge = typeof loadOasisBridgeSession === "function"
    ? await loadOasisBridgeSession()
    : runtime.BridgeBrowserSession;
  if (typeof bridge !== "function") {
    throw new Error("Oasis Playwright bridge could not be loaded.");
  }
  for (const name of ["@oasiswww/browser", "@oasiswww/playwright", "playwright-core"]) {
    await importStagedPackage(root, name);
  }

  // Intel Macs have no Oasis native package; keep the existing packaging behavior there.
  if (oasisNativePackageName() === undefined) return;

  const marker = "EnvoyDev Oasis packaging check";
  const server = http.createServer((_req, res) => {
    res.setHeader("content-type", "text/html");
    res.end(`<!doctype html><title>${marker}</title><h1>${marker}</h1>`);
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  let session;
  try {
    session = new runtime.NativeOasisSession({
      id: "packaging-check",
      agentKey: "packaging-check",
      cwd: process.cwd(),
      config: {},
      launchOptions: {
        url: `http://127.0.0.1:${server.address().port}/`,
        allowPrivateNetwork: true,
      },
    });
    await session.start();
    const observed = await session.send("Oasis.observeSpatialScene", {});
    if (!JSON.stringify(observed).includes(marker)) {
      throw new Error("Oasis started but did not render the local test page.");
    }
    if (typeof runtime.SdkOasisSession === "function") {
      const { checkOasisMcp } = await import("./oasis-mcp-smoke.mjs");
      await checkOasisMcp(root, marker);
      const sdk = new runtime.SdkOasisSession({
        id: "packaging-check-sdk",
        agentKey: "packaging-check",
        cwd: process.cwd(),
        config: {},
        launchOptions: {
          html: `<!doctype html><title>${marker}</title><h1>${marker}</h1>`,
          allowPrivateNetwork: false,
        },
      });
      try {
        await sdk.start();
        const scene = await sdk.send("Oasis.observeSpatialScene", {});
        if (!JSON.stringify(scene).includes(marker)) {
          throw new Error("Oasis SDK started but did not render the test page.");
        }
      } finally {
        await sdk.close();
      }
      const printed = await runtime.ext.runPooledPrint({
        request: {
          html: `<!doctype html><title>${marker}</title><h1>${marker}</h1>`,
          format: "html",
          viewport: { width: 800, height: 600 },
          allowPrivateNetwork: false,
          blockedHostnames: [],
          dedicatedPrint: true,
        },
        cwd: process.cwd(),
        config: {},
        agentKey: "packaging-check",
      });
      if (!String(printed.text ?? "").includes(marker)) {
        throw new Error("Oasis print pool did not render the test page.");
      }
    }
  } finally {
    if (session) await session.close();
    await runtime.ext?.closeOasisPools();
    server.close();
    server.closeAllConnections();
  }
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(self)) {
  try {
    if (!process.argv[2]) throw new Error("usage: oasis-smoke.mjs <staged-harness>");
    await run(process.argv[2]);
    process.exit(0);
  } catch (error) {
    console.error(error instanceof Error ? error.stack ?? error.message : String(error));
    process.exit(1);
  }
}
