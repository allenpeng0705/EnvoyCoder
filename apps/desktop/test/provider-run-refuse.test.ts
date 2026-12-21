/**
 * A provider run must not name a model or thinking level the agent was never asked about.
 *
 * Shipped harnesses resolve those choices from the catalogue before spawn. A user-declared ACP
 * provider has no catalogue row: the only honest source is a session observation. Applying a
 * choice anyway would label the run with a model the agent never received.
 */
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"

import { coderErrorRef } from "@envoydev/protocol"
import { coderPaths } from "@envoydev/host-bridge"

import { RunManager } from "../src/daemon/runs.js"
import { CoderStore } from "../src/daemon/store.js"

const cleanups: (() => Promise<void>)[] = []

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})

async function bench(options: { model?: string; thinkingLevel?: string } = {}) {
  const home = await mkdtemp(join(tmpdir(), "envoydev-provider-run-"))
  const paths = coderPaths(home)
  const store = await CoderStore.open({ paths })
  const project = await store.addProject({ path: join(home, "repo") })
  await store.addProvider({
    id: "my-gemini",
    label: "My Gemini",
    command: "gemini",
    args: ["--acp"],
    env: [],
    transport: "acp",
  })
  const task = await store.createTask({
    projectId: project.project.id,
    title: "a provider task",
    harness: "my-gemini",
    ...(options.model !== undefined ? { model: options.model } : {}),
  })
  if (options.thinkingLevel !== undefined) {
    await store.updateTask({ id: task!.id, thinkingLevel: options.thinkingLevel })
  }

  const manager = new RunManager({
    paths,
    store,
    onEvent: () => {},
  })

  cleanups.push(async () => {
    await manager.stopAll()
    await rm(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 })
  })

  return { manager, store, taskId: task!.id }
}

async function refusalOf(start: () => Promise<unknown>): Promise<string> {
  try {
    await start()
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
  throw new Error("the run started — this test needs a refusal")
}

describe("a provider run before Ask", () => {
  it("refuses a chosen model until a session has listed what the agent offers", async () => {
    const b = await bench({ model: "gemini-2.5-flash" })
    const wire = await refusalOf(() => b.manager.start({ taskId: b.taskId, prompt: "hello" }))
    expect(coderErrorRef(wire)?.key).toBe("error.modelNeedsObservation")
    expect(coderErrorRef(wire)?.values).toEqual({ harness: "My Gemini" })
  })

  it("refuses a chosen thinking level until a session has listed what the agent offers", async () => {
    const b = await bench({ thinkingLevel: "high" })
    const wire = await refusalOf(() => b.manager.start({ taskId: b.taskId, prompt: "hello" }))
    expect(coderErrorRef(wire)?.key).toBe("error.thinkingNeedsObservation")
    expect(coderErrorRef(wire)?.values).toEqual({ harness: "My Gemini" })
  })

  it("refuses a model the last session did not publish", async () => {
    const b = await bench({ model: "not-a-listed-model" })
    await b.store.recordSessionOptions({
      harness: "my-gemini",
      observedAt: "2026-12-18T00:00:00.000Z",
      options: [
        {
          configId: "model",
          label: "Model",
          category: "model",
          values: [{ value: "gemini-2.5-flash", label: "Flash" }],
        },
      ],
    })
    const wire = await refusalOf(() => b.manager.start({ taskId: b.taskId, prompt: "hello" }))
    expect(coderErrorRef(wire)?.key).toBe("error.modelUnknown")
    expect(coderErrorRef(wire)?.values).toEqual({
      harness: "My Gemini",
      model: "not-a-listed-model",
    })
  })

  it("refuses thinking when the last session published no thought_level option", async () => {
    const b = await bench({ thinkingLevel: "high" })
    await b.store.recordSessionOptions({
      harness: "my-gemini",
      observedAt: "2026-12-18T00:00:00.000Z",
      options: [
        {
          configId: "model",
          label: "Model",
          category: "model",
          values: [{ value: "gemini-2.5-flash", label: "Flash" }],
        },
      ],
    })
    const wire = await refusalOf(() => b.manager.start({ taskId: b.taskId, prompt: "hello" }))
    expect(coderErrorRef(wire)?.key).toBe("error.thinkingUnsupported")
    expect(coderErrorRef(wire)?.values).toEqual({ harness: "My Gemini" })
  })
})
