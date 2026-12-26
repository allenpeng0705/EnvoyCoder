import { existsSync } from "node:fs"
import path from "node:path"

import { ACP_AGENT_CATALOG } from "@envoydev/agent-catalog/catalog"

import type { AcpMcpServer } from "./acp/protocol.js"
import { launchedHarnessPackageJson, oasisBrowserAvailable } from "./domain-doctor.js"

export interface ExternalOasisInput {
  agent: string
  cwd: string
  stateDir: string
  mode?: string | undefined
  planMode?: boolean
  catalogEntryId?: string | undefined
  path?: string | undefined
  env?: NodeJS.ProcessEnv
  enabled?: boolean
}

export function readOnlyMode(mode: string | undefined): boolean {
  if (mode === undefined) return false
  const value = mode.toLowerCase().split("#").at(-1) ?? ""
  return ["plan", "read-only", "readonly", "review", "ask"].includes(value)
}

/** Give another coding agent the bundled browser through the harness's guarded MCP server. */
export function externalOasisServers(input: ExternalOasisInput): AcpMcpServer[] {
  const env = input.env ?? process.env
  if (
    input.agent === "envoy-harness" ||
    env.ENVOY_OASIS_MCP === "0" ||
    env.ENVOYDEV_OASIS_EXTERNAL === "0" ||
    input.enabled !== true
  ) {
    return []
  }
  const catalogId = input.catalogEntryId ?? input.agent
  const catalog = ACP_AGENT_CATALOG.find((entry) => entry.id === catalogId)
  if (catalog?.params?.supportsMcpServers === false) return []

  const manifest = launchedHarnessPackageJson(env)
  if (manifest === undefined || !oasisBrowserAvailable(env)) return []
  const root = path.dirname(manifest)
  // Older harness builds expose a general MCP server; never fall back to it.
  const entry = path.join(root, "dist", "cli", "oasis-mcp-stdio.js")
  if (!existsSync(entry)) return []

  const bundledBin = (env.ENVOYDEV_BUNDLED_BIN ?? "").trim()
  const candidates = bundledBin
    ? [
        path.resolve(bundledBin, "..", "node-runtime", "bin", "node"),
        path.resolve(bundledBin, "..", "node-runtime", "node.exe"),
        path.resolve(bundledBin, "..", "node-runtime", "bin", "node.exe"),
      ]
    : []
  const command = candidates.find((candidate) => existsSync(candidate)) ?? process.execPath
  const sandbox =
    input.planMode === true || readOnlyMode(input.mode) ? "read-only" : "workspace-write"

  return [
    {
      name: "oasis",
      command,
      args: [entry, input.cwd, sandbox],
      env: [
        {
          name: "ENVOY_OASIS_AUTH_DIR",
          value: path.join(input.stateDir, "agents", "envoy-harness", "oasis-auth"),
        },
        ...(input.path !== undefined ? [{ name: "PATH", value: input.path }] : []),
      ],
    },
  ]
}
