/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { BrowserLoginsPanel } from "../src/components/settings/BrowserLoginsPanel.js"
import type { BrowserLoginView } from "../src/state/agent-actions.js"
import { stubAgentActions } from "./fixtures/agent-actions.js"

afterEach(cleanup)

const login: BrowserLoginView = {
  id: `${"a".repeat(32)}/work.json`,
  name: "work",
  sites: ["example.com"],
  workspace: "/projects/app",
  scope: "workspace",
  savedAt: Date.now(),
  expiresAt: Date.now() + 86_400_000,
}

describe("saved browser logins settings", () => {
  it("shows an empty state", async () => {
    render(<BrowserLoginsPanel agents={stubAgentActions()} />)
    expect(await screen.findByText("No saved browser logins")).toBeTruthy()
  })

  it("confirms deletion, preserves the login after failure, and removes it after success", async () => {
    const remove = vi.fn()
      .mockResolvedValueOnce({ ok: false, message: "failed" })
      .mockResolvedValueOnce({ ok: true, logins: [] })
    const agents = stubAgentActions({
      listBrowserLogins: vi.fn(async () => ({ ok: true as const, logins: [login] })),
      deleteBrowserLogin: remove,
    })
    render(<BrowserLoginsPanel agents={agents} />)
    expect(await screen.findByText("example.com")).toBeTruthy()
    expect(screen.getByText(/Shared in this project/u)).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Delete work" }))
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }))
    expect(remove).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "Delete work" }))
    fireEvent.click(screen.getByRole("button", { name: "Delete" }))
    expect(await screen.findByText("Couldn’t delete this saved login. Try again.")).toBeTruthy()
    expect(screen.getByText("work")).toBeTruthy()

    await waitFor(() => expect((screen.getByRole("button", { name: "Delete" }) as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(screen.getByRole("button", { name: "Delete" }))
    expect(await screen.findByText("No saved browser logins")).toBeTruthy()
    expect(remove).toHaveBeenLastCalledWith(login.id)
  })

  it("allows retrying after a loading failure", async () => {
    const list = vi.fn()
      .mockResolvedValueOnce({ ok: false, message: "failed" })
      .mockResolvedValueOnce({ ok: true, logins: [login] })
    render(<BrowserLoginsPanel agents={stubAgentActions({ listBrowserLogins: list })} />)
    expect(await screen.findByText("Couldn’t load saved browser logins. Try refreshing.")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }))
    expect(await screen.findByText("work")).toBeTruthy()
  })
})
