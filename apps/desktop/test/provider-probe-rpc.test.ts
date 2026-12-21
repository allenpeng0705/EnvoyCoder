/**
 * A declared provider is asked over the same wire as a shipped harness.
 *
 * `session-probe.test.ts` proves the decision against a port object. The window's Ask button
 * does not call that object — it calls `coder.probeSessionOptions` and then re-reads
 * `coder.listProviders`. This file is that path: an unobserved ACP provider must not invent
 * a model list, a successful probe must publish what the session listed, and a second ask
 * must reuse the cache unless the user forces it.
 */
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { afterEach, describe, expect, it } from "vitest"
import WebSocket from "ws"

import { DEFAULT_DAEMON_PATH } from "@envoydev/protocol"
import { coderPaths } from "@envoydev/host-bridge"

import { AcpClient } from "../src/daemon/acp/client.js"
import { startCoderDaemon } from "../src/daemon/serve.js"

const FAKE_AGENT = join(dirname(fileURLToPath(import.meta.url)), "fixtures", "fake-acp-agent.mjs")

const cleanups: (() => Promise<void>)[] = []

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

async function connect(port: number): Promise<{
  call(method: string, params?: Record<string, unknown>): Promise<unknown>
  close(): void
}> {
  const socket = new WebSocket(`ws://127.0.0.1:${port}${DEFAULT_DAEMON_PATH}`)
  await new Promise<void>((resolve, reject) => {
    socket.once("open", () => resolve())
    socket.once("error", reject)
  })
  let counter = 0
  const pending = new Map<string, { resolve: (value: unknown) => void; reject: (error: Error) => void }>()
  socket.on("message", (raw: Buffer) => {
    const message = JSON.parse(raw.toString("utf8")) as {
      id?: string
      result?: unknown
      error?: { message: string }
      event?: string
    }
    if (message.event !== undefined || message.id === undefined) return
    const entry = pending.get(message.id)
    if (!entry) return
    pending.delete(message.id)
    if (message.error) entry.reject(new Error(message.error.message))
    else entry.resolve(message.result)
  })
  return {
    call(method, params) {
      const id = `c${(counter += 1)}`
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject })
        socket.send(JSON.stringify({ id, method, params: params ?? {} }))
      })
    },
    close() {
      socket.close()
    },
  }
}

describe("asking a declared provider what it offers", () => {
  it("publishes listed models and thinking on coder.listProviders after a probe", async () => {
    const home = await mkdtemp(join(tmpdir(), "envoydev-provider-probe-"))
    cleanups.push(async () => rm(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }))

    let spawns = 0
    const daemon = await startCoderDaemon({
      port: 0,
      home,
      paths: coderPaths(home),
      skipMeshAttach: true,
      resolveLaunch: () => ({
        command: process.execPath,
        args: [FAKE_AGENT],
        cwd: home,
        env: { FAKE_ACP_PUBLISH_OPTIONS: "1" },
      }),
      startClient: async (options) => {
        spawns += 1
        return AcpClient.start(options)
      },
    })
    cleanups.push(async () => daemon.stop())

    const client = await connect(daemon.port)
    cleanups.push(async () => {
      client.close()
    })

    await client.call("coder.addProvider", {
      id: "my-gemini",
      label: "My Gemini",
      command: process.execPath,
      args: ["--acp"],
      transport: "acp",
    })

    const before = (await client.call("coder.listProviders")) as {
      providers: {
        id: string
        models?: { kind: string }
        thinking?: { kind: string }
        canSetModel?: boolean
        canSetThinking?: boolean
      }[]
    }
    const unobserved = before.providers.find((row) => row.id === "my-gemini")
    expect(unobserved?.models).toBeUndefined()
    expect(unobserved?.thinking?.kind).toBe("session")
    expect(unobserved?.canSetModel).toBeUndefined()
    expect(unobserved?.canSetThinking).toBe(false)

    const listed = (await client.call("coder.probeSessionOptions", { harness: "my-gemini" })) as {
      harness: string
      outcome: string
    }
    expect(listed.harness).toBe("my-gemini")
    expect(listed.outcome).toBe("listed")
    expect(spawns).toBe(1)

    const after = (await client.call("coder.listProviders")) as {
      providers: {
        id: string
        models?: { kind: string; options: { id: string }[] }
        thinking?: { kind: string; options: { value: string }[] }
        canSetModel?: boolean
        canSetThinking?: boolean
      }[]
    }
    const observed = after.providers.find((row) => row.id === "my-gemini")
    expect(observed?.models?.kind).toBe("listed")
    expect(observed?.models?.options.map((model) => model.id)).toEqual(["fake/flash", "fake/pro"])
    expect(observed?.thinking?.kind).toBe("listed")
    expect(observed?.thinking?.options.map((level) => level.value)).toEqual(["off", "low", "high", "max"])
    expect(observed?.canSetModel).toBe(true)
    expect(observed?.canSetThinking).toBe(true)

    await client.call("coder.probeSessionOptions", { harness: "my-gemini" })
    expect(spawns).toBe(1)
    await client.call("coder.probeSessionOptions", { harness: "my-gemini", force: true })
    expect(spawns).toBe(2)
  }, 60_000)
})
