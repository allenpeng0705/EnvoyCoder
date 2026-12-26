import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { describe, expect, it, vi } from "vitest"

import { AcpClient } from "../src/daemon/acp/client.js"

describe("ACP browser server attachment", () => {
  it.each(["new", "resume", "load"] as const)("passes browser servers when using session/%s", async (kind) => {
    const dir = await mkdtemp(path.join(tmpdir(), "envoydev-acp-browser-"))
    const script = path.join(dir, "agent.mjs")
    const log = path.join(dir, "requests.jsonl")
    await writeFile(script, `
      import { appendFileSync } from "node:fs";
      import { createInterface } from "node:readline";
      createInterface({ input: process.stdin }).on("line", (line) => {
        const m = JSON.parse(line);
        if (m.id === undefined) return;
        let response;
        if (m.method === "initialize") {
          response = { result: { protocolVersion: 1, agentCapabilities: {} } };
        } else {
          appendFileSync(${JSON.stringify(log)}, JSON.stringify({ method: m.method, params: m.params }) + "\\n");
          if (m.method === "session/resume" && ${JSON.stringify(kind)} === "load") {
            response = { error: { code: -32601, message: "Method not found" } };
          } else {
            response = { result: { sessionId: "session-1" } };
          }
        }
        process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, ...response }) + "\\n");
      });
    `)
    const servers = [{ name: "oasis", command: process.execPath, args: ["browser.js"], env: [] }]
    let client: AcpClient | undefined
    try {
      client = await AcpClient.start({
        launch: { command: process.execPath, args: [script], cwd: dir, mcpServers: servers },
        onUpdate: () => {},
        ...(kind === "new" ? {} : { resumeSessionId: "session-1" }),
      })
      const requests = (await readFile(log, "utf8")).trim().split("\n").map((line) => JSON.parse(line))
      expect(requests.at(-1)).toMatchObject({ method: `session/${kind}`, params: { mcpServers: servers } })
      for (const request of requests) expect(request.params.mcpServers).toEqual(servers)
    } finally {
      await client?.stop()
      await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
    }
  })

  it("discards a late approval after the agent connection starts closing", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "envoydev-acp-close-"))
    const script = path.join(dir, "agent.mjs")
    await writeFile(script, `
      import { createInterface } from "node:readline";
      const alive = setInterval(() => {}, 1000);
      const send = (m) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...m }) + "\\n");
      const input = createInterface({ input: process.stdin });
      input.on("line", (line) => {
        const m = JSON.parse(line);
        if (m.method === "initialize") send({ id: m.id, result: { protocolVersion: 1, agentCapabilities: {} } });
        else if (m.method === "session/new") {
          send({ id: m.id, result: { sessionId: "session-1" } });
          send({ id: "approval", method: "session/request_permission", params: { sessionId: "session-1" } });
        } else if (m.method === "session/close") send({ id: m.id, result: {} });
      });
      input.on("close", () => {
        send({ method: "session/update", params: { sessionId: "session-1", update: { sessionUpdate: "agent_message_chunk", content: { type: "text", text: "closing" } } } });
        setTimeout(() => clearInterval(alive), 300);
      });
    `)
    let approve!: (value: string | null) => void
    let asked!: () => void
    let closing!: () => void
    const approvalAsked = new Promise<void>((resolve) => { asked = resolve })
    const connectionClosing = new Promise<void>((resolve) => { closing = resolve })
    let client: AcpClient | undefined
    try {
      client = await AcpClient.start({
        launch: { command: process.execPath, args: [script], cwd: dir },
        onUpdate: () => closing(),
        onPermissionRequest: () => new Promise((resolve) => {
          approve = resolve
          asked()
        }),
      })
      await approvalAsked
      const internal = client as unknown as {
        child: { stdin: NodeJS.WritableStream }
        request: (method: string, params: unknown, timeout: number) => Promise<unknown>
      }
      const writes = vi.spyOn(internal.child.stdin, "write")
      const stopped = client.stop()
      await connectionClosing
      approve(null)
      await new Promise((resolve) => setTimeout(resolve, 20))
      expect(writes.mock.calls.some(([chunk]) => String(chunk).includes('"id":"approval"'))).toBe(false)
      await expect(internal.request("session/test", {}, 1000)).rejects.toThrow("The agent is no longer running.")
      await stopped
    } finally {
      approve?.(null)
      await client?.stop()
      await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
    }
  })
})
