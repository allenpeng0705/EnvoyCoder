/**
 * The pane, rendered from real run events.
 *
 * ## What this adds over `transcript.test.ts`
 *
 * That test proves the folding; this one proves the folding reaches the screen and that the controls
 * are wired to the right events. The distinction is not academic — the scaffold's own lesson is that
 * a component which throws on a missing field passes every unit test in the library beneath it
 * (`AGENTS.md`, "Tests and the bundle are different proofs").
 *
 * Two things here are M3's actual acceptance, in a form a test can hold: an escalation is rendered
 * as a **card in the transcript** with the agent's own options, and answering it sends the option id
 * back — and the composer's two modes send *different* values, which is the only way "Queue and
 * Steer behave differently" is checkable without reading the daemon's code.
 */

/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { HarnessSummary, Project, RunEvent, Task } from "@envoydev/protocol";
import { withMessageRef } from "@envoydev/protocol";

import { canApplyModel, canApplyThinking, harnessModels, harnessThinking, HARNESS_CATALOG } from "@envoydev/agent-catalog";

import { TaskPane } from "../src/components/TaskPane.js";

// Testing-library only auto-cleans when vitest globals are on, which this repo does not use.
afterEach(() => {
  cleanup();
  // The folder chooser belongs to the shell, so a test that lends the window one has to take it back:
  // "this window has no chooser" is itself an assertion in the tests below.
  delete (globalThis as { __TAURI__?: unknown }).__TAURI__;
});

const task: Task = {
  id: "w1",
  projectId: "local::/repo",
  cwd: "/repo",
  title: "Add idempotency keys",
  harness: "deepseek-harness",
  model: "deepseek-official/deepseek-v4-flash",
  status: "needs-attention",
  createdAt: "2026-09-13T10:00:00.000Z",
  updatedAt: "2026-09-13T10:01:00.000Z",
  runId: "r1",
};

const project: Project = {
  id: "local::/repo",
  path: "/repo",
  label: "payments-api",
  hostId: "local",
  addedAt: "2026-09-01T09:00:00.000Z",
};

const base = { runId: "r1", taskId: "w1", at: "2026-09-13T10:00:00.000Z" };
let seq = 0;
function event(payload: Record<string, unknown>): RunEvent {
  seq += 1;
  return { ...base, seq, ...payload } as RunEvent;
}

/**
 * One agent, exactly as `coder.listHarnesses` carries it.
 *
 * The entries here are the real ones, because the *point* of these controls is that the wire
 * decides what they offer. Modes and `agentMode` are read from the catalogue, so a change to what it
 * claims shows up here instead of being shadowed by a stale copy.
 */
function harnessFor(
  id: "envoy-harness" | "deepseek-harness" | "codex" | "cursor",
  over: Partial<HarnessSummary> = {},
): HarnessSummary {
  const capabilities = {
    resume: true,
    cancel: true,
    approvals: true,
    structuredTools: true,
    streaming: true,
    images: false,
    agentMode: HARNESS_CATALOG[id].capabilities.agentMode,
    model: canApplyModel(id),
    thinking: canApplyThinking(id),
    // The fourth delivery flag, added by settings slice 1, and read from the catalogue like the three
    // above rather than typed out: this is what the settings pane's approvals row is enabled on
    // (`session/set_policy`), and a copy written here would let the wire and that row disagree.
    approvalPolicy: HARNESS_CATALOG[id].capabilities.approvalPolicy,
    sessionReview: HARNESS_CATALOG[id].capabilities.sessionReview,
    sessionSteer: false,
  };
  return {
    id,
    label: HARNESS_CATALOG[id].label,
    tier: HARNESS_CATALOG[id].tier,
    summary: "…",
    modes: { kind: "listed", options: [...HARNESS_CATALOG[id].modes], source: "test" },
    models: harnessModels(id),
    // Read from the catalogue rather than typed out here, on the same principle as `models`: a change to
    // what the catalogue claims shows up in this test instead of being shadowed by a stale copy. For
    // `envoy-harness`, Codex, and Cursor that is the observed-none answer; for `deepseek-harness` it
    // is "publishes its levels only inside a session", which is the state the pill's "not told yet"
    // sentence exists for.
    thinking: harnessThinking(id),
    capabilities,
    availability: { state: "ready" as const, binary: "/usr/local/bin/agent" },
    // The auth fact, at the value a running daemon sends before anything has probed: `unknown`, which asserts
    // nothing. `...over` still comes last, so a test that wants it changed can say so.
    auth: { state: "unknown" as const },
    evidence: "cited in `@envoydev/agent-catalog`",
    ...over,
  };
}

/** Give this window a shell with a folder chooser, the way the desktop app has one. */
function lendShell(invoke: () => Promise<unknown>): void {
  (globalThis as { __TAURI__?: unknown }).__TAURI__ = { core: { invoke } };
}

function renderPane(
  events: RunEvent[],
  overrides: Partial<Parameters<typeof TaskPane>[0]> = {},
): ReturnType<typeof render> & {
  onSend: ReturnType<typeof vi.fn>;
  onAnswer: ReturnType<typeof vi.fn>;
  onStart: ReturnType<typeof vi.fn>;
  onCancel: ReturnType<typeof vi.fn>;
} {
  const onSend = vi.fn();
  const onAnswer = vi.fn();
  const onStart = vi.fn();
  const onCancel = vi.fn();
  const result = render(
    <TaskPane
      task={task}
      project={project}
      events={events}
      runLive
      onSend={onSend}
      onAnswer={onAnswer}
      onStart={onStart}
      onCancel={onCancel}
      {...overrides}
    />,
  );
  return Object.assign(result, { onSend, onAnswer, onStart, onCancel });
}

describe("the pane's header", () => {
  it("says what the work is on, without naming this machine when the task is local", () => {
    renderPane([]);
    // Local work is the default: a permanent "This machine" chip is noise. The rail already hides
    // `hostId === "local"` the same way. Remote hosts still appear (next test).
    expect(screen.queryByText("This machine")).toBeNull();
    expect(screen.getByText("payments-api")).toBeTruthy();
    expect(screen.getByText("DeepSeek")).toBeTruthy();
    expect(screen.getByText("deepseek-official/deepseek-v4-flash")).toBeTruthy();
    // Dot + short status word (same vocabulary as the rail), not a chip.
    expect(screen.getByTestId("pane-status-label").textContent).toBe("Needs your answer");
  });

  it("names a remote host when the task is not on this machine", () => {
    renderPane([], { task: { ...task, hostId: "workstation" } });
    expect(screen.getByText("workstation")).toBeTruthy();
    expect(screen.queryByText("This machine")).toBeNull();
  });

  it("teaches a new user what will happen, rather than showing a blank panel", () => {
    // No run yet — the teaching hero is only for a task that has never started.
    renderPane([], { task: { ...task, runId: undefined, status: "idle" } });
    const transcript = screen.getByTestId("transcript");
    expect(within(transcript).getByTestId("task-empty-hero")).toBeTruthy();
    expect(within(transcript).getByText("Start this task")).toBeTruthy();
    expect(within(transcript).getByText(/the agent works in/i)).toBeTruthy();
  });

  it("does not flash the empty hero while a turn's events are still loading", () => {
    renderPane([], { task: { ...task, runId: "r-new" }, runLive: true });
    const transcript = screen.getByTestId("transcript");
    expect(within(transcript).queryByTestId("task-empty-hero")).toBeNull();
    expect(within(transcript).getByTestId("task-transcript-loading")).toBeTruthy();
  });
});

describe("the transcript", () => {
  it("renders what the agent said, and the user's own message as joined or waiting", () => {
    renderPane([
      event({ kind: "run.message", text: "add the keys", mode: "steer", delivered: "steered" }),
      event({ kind: "run.output", stream: "assistant", text: "On it.", messageId: "m1" }),
    ]);

    expect(screen.getByText("add the keys")).toBeTruthy();
    expect(screen.getByText("On it.")).toBeTruthy();
    // Mid-run delivery label — how this follow-up reached the agent.
    expect(screen.getByText(/Sent now/)).toBeTruthy();
  });

  it("renders assistant answers as markdown — headings, lists, and fenced code", () => {
    renderPane([
      event({
        kind: "run.output",
        stream: "assistant",
        messageId: "m1",
        text: "## Fix\n\n- use a map\n\n```ts\nconst m = new Map()\n```",
      }),
    ]);
    const transcript = screen.getByTestId("transcript");
    expect(within(transcript).getByRole("heading", { level: 2, name: "Fix" })).toBeTruthy();
    expect(within(transcript).getByText("use a map")).toBeTruthy();
    // Highlight splits the line across token spans — match the code element's text.
    expect(transcript.querySelector("code.hljs")?.textContent).toBe("const m = new Map()");
    expect(within(transcript).getByRole("button", { name: "Copy" })).toBeTruthy();
    expect(within(transcript).getByText("ts")).toBeTruthy();
    expect(transcript.textContent).not.toContain("```");
  });

  it("keeps a mermaid fence as source while the run is still live", () => {
    renderPane(
      [
        event({
          kind: "run.output",
          stream: "assistant",
          messageId: "m1",
          text: "```mermaid\nflowchart TD\n  A-->B\n```",
        }),
      ],
      { runLive: true },
    );
    // Streaming answer stays outside Steps — the fence label is readable as source.
    const transcript = screen.getByTestId("transcript");
    expect(within(transcript).queryByTestId("transcript-steps")).toBeNull();
    expect(within(transcript).getByText("mermaid")).toBeTruthy();
  });

  it("puts reasoning behind a summary instead of in the reader's way", () => {
    renderPane(
      [
        event({ kind: "run.thought", text: "perhaps the parser is wrong", messageId: "m1" }),
        event({ kind: "run.output", stream: "assistant", text: "The parser is wrong.", messageId: "m2" }),
      ],
      { runLive: false },
    );
    // Thoughts fold into collapsed Steps; the settled answer stays the hero outside.
    const steps = screen.getByTestId("transcript-steps");
    const outer = steps.querySelector("details");
    expect(outer?.open).toBe(false);
    expect(within(screen.getByTestId("transcript")).getByText("The parser is wrong.")).toBeTruthy();
    fireEvent.click(within(steps).getByText("Thought", { selector: ".row__steps-summary-label" }));
    expect(outer?.open).toBe(true);
    // Nested Thought disclosure stays closed until asked.
    fireEvent.click(within(steps).getAllByText("Thought")[1]!);
    expect(within(steps).getByText(/perhaps the parser is wrong/)).toBeTruthy();
  });

  it("streams Working… as muted markdown when the user expands live Steps", () => {
    renderPane(
      [
        event({
          kind: "run.thought",
          text: "## Plan\n\n- check the parser",
          messageId: "th1",
        }),
      ],
      { runLive: true },
    );
    const steps = screen.getByTestId("transcript-steps");
    expect(steps.querySelector("details")?.open).toBe(false);
    fireEvent.click(within(steps).getByText(/Working/, { selector: ".row__steps-summary-label" }));
    expect(steps.querySelector("details")?.open).toBe(true);
    const stream = screen.getByTestId("transcript-steps-live-stream");
    expect(stream.querySelector(".row__steps-live-stream-md")).toBeTruthy();
    expect(within(stream).getByRole("heading", { name: /Plan/ })).toBeTruthy();
    expect(within(stream).getByText(/check the parser/)).toBeTruthy();
  });

  it("keeps live Steps collapsed and pins a Working peek above the composer", () => {
    renderPane(
      [
        event({
          kind: "run.thought",
          text: "thinking about the parser",
          messageId: "th1",
        }),
      ],
      { runLive: true, task: { ...task, status: "running" } },
    );
    const steps = screen.getByTestId("transcript-steps");
    expect(steps.querySelector("details")?.open).toBe(false);
    expect(within(steps).getByText(/Working/, { selector: ".row__steps-summary-label" })).toBeTruthy();
    expect(steps.className).toMatch(/row--steps-live/);
    const peek = screen.getByTestId("composer-session-status-working");
    expect(within(peek).getByTestId("composer-working-peek-summary").textContent).toMatch(
      /thinking about the parser/,
    );
    // Peek is phase + detail — no muted stream dump above the composer.
    expect(within(peek).queryByText(/thinking about the parser/, { selector: "p.composer__working-peek-text" })).toBeNull();
  });

  it("prefers a live tool headline over a stale thought in Steps and the peek", () => {
    renderPane(
      [
        event({
          kind: "run.thought",
          text: "thinking about the parser",
          messageId: "th1",
        }),
        event({
          kind: "run.tool",
          callId: "t-edit",
          name: "apply_patch",
          status: "running",
          input: { path: "/repo/src/parser.ts" },
        }),
      ],
      { runLive: true, task: { ...task, status: "running" } },
    );
    const steps = screen.getByTestId("transcript-steps");
    expect(within(steps).getByText(/Editing src\/parser\.ts/, { selector: ".row__steps-summary-label" })).toBeTruthy();
    expect(screen.getByTestId("composer-working-peek-summary").textContent).toMatch(
      /Editing src\/parser\.ts/,
    );
  });

  it("collapses Steps when the run settles", () => {
    renderPane(
      [
        event({
          kind: "run.thought",
          text: "thinking",
          messageId: "th1",
        }),
        event({
          kind: "run.output",
          stream: "assistant",
          text: "Done.",
          messageId: "m1",
        }),
      ],
      { runLive: false },
    );
    const steps = screen.getByTestId("transcript-steps");
    expect(steps.querySelector("details")?.open).toBe(false);
    expect(screen.queryByTestId("composer-session-status-working")).toBeNull();
  });

  it("says when the history is incomplete rather than rendering a plausible lie", () => {
    const first = event({ kind: "run.output", stream: "assistant", text: "one", messageId: "m1" });
    renderPane([
      first,
      {
        ...base,
        seq: first.seq + 8,
        kind: "run.output",
        stream: "assistant",
        text: "nine",
        messageId: "m2",
      } as RunEvent,
    ]);
    expect(screen.getByText(/did not arrive/)).toBeTruthy();
  });
});

describe("an approval, composer takeover", () => {
  const approval = event({
    kind: "run.approval-requested",
    requestId: "req-1",
    question: "Allow the agent to run “shell”?",
    detail: "It has stopped before this step and will not continue until you answer.",
    options: [
      { id: "allow-once", label: "Allow once" },
      { id: "reject-once", label: "Reject", destructive: true },
    ],
  });
  const withApprovals = { harnesses: [harnessFor("deepseek-harness")] };

  it("owns the composer chrome with the agent's options — not a modal, not stacked on the field", () => {
    renderPane([approval], withApprovals);

    const takeover = screen.getByTestId("approval-takeover");
    expect(takeover.getAttribute("role")).toBe("alertdialog");
    expect(within(takeover).getByText("Allow the agent to run “shell”?")).toBeTruthy();
    expect(within(takeover).getByRole("button", { name: "Allow once" })).toBeTruthy();
    expect(within(takeover).getByRole("button", { name: "Reject" })).toBeTruthy();
    // Transcript keeps a deferred marker — no second set of choices.
    expect(within(screen.getByTestId("transcript")).queryByRole("button", { name: "Allow once" })).toBeNull();
    expect(screen.getByText("Answer in the composer below")).toBeTruthy();
    // Field stays mounted but inert so a draft survives; Send is gone under takeover.
    const field = screen.getByLabelText("Message the agent");
    expect(field.getAttribute("aria-hidden")).toBe("true");
    expect(field.className).toContain("composer__input--inert");
    expect(screen.queryByRole("button", { name: "Send" })).toBeNull();
  });

  it("answers with the option the agent offered, by id", () => {
    const pane = renderPane([approval], withApprovals);
    fireEvent.click(
      within(screen.getByTestId("approval-takeover")).getByRole("button", { name: "Allow once" }),
    );
    expect(pane.onAnswer).toHaveBeenCalledWith("req-1", "allow-once");
  });

  it("offers session and machine stop-asking when the agent accepts an approval policy", () => {
    const pane = renderPane([approval], {
      harnesses: [harnessFor("envoy-harness")],
      canStopAskingApprovals: true,
    });
    const takeover = screen.getByTestId("approval-takeover");
    expect(within(takeover).getByTestId("approval-stop-asking-scopes")).toBeTruthy();
    const session = within(takeover).getByTestId("approval-stop-asking-session");
    const machine = within(takeover).getByTestId("approval-stop-asking-machine");
    expect(session.className).toContain("button--secondary");
    expect(machine.className).toContain("button--secondary");
    expect(within(takeover).getByTestId("approval-settings-hint")).toBeTruthy();
    fireEvent.click(session);
    expect(pane.onAnswer).toHaveBeenCalledWith("req-1", "allow-once", {
      stopAsking: true,
      stopAskingScope: "session",
    });
  });

  it("picks an allow-* option id for machine stop-asking when several non-destructive choices exist", () => {
    const pane = renderPane(
      [
        event({
          kind: "run.approval-requested",
          requestId: "req-2",
          question: "Allow the agent to run “shell”?",
          options: [
            { id: "proceed", label: "Proceed" },
            { id: "allow-once", label: "Allow once" },
            { id: "reject-once", label: "Reject", destructive: true },
          ],
        }),
      ],
      {
        harnesses: [harnessFor("envoy-harness")],
        canStopAskingApprovals: true,
      },
    );
    fireEvent.click(screen.getByTestId("approval-stop-asking-machine"));
    expect(pane.onAnswer).toHaveBeenCalledWith("req-2", "allow-once", {
      stopAsking: true,
      stopAskingScope: "machine",
    });
  });

  it("hides stop-asking when the agent has no approval policy", () => {
    renderPane([approval], withApprovals);
    expect(screen.queryByTestId("approval-stop-asking-session")).toBeNull();
    expect(screen.queryByTestId("approval-stop-asking-machine")).toBeNull();
    expect(screen.queryByTestId("approval-settings-hint")).toBeNull();
  });

  it("clears Plan before answering Implement on a plan-review ask", async () => {
    const onToggleFeature = vi.fn().mockResolvedValue(undefined);
    const onAnswer = vi.fn().mockResolvedValue(undefined);
    renderPane(
      [
        event({
          kind: "run.approval-requested",
          requestId: "req-plan",
          question: "Approve this plan and leave plan mode?",
          detail: "# Title\n\n## Phase 0\n\n- Do work",
          selection: "one",
          options: [
            { id: "0", label: "Approve plan and continue" },
            { id: "1", label: "Reject" },
          ],
        }),
      ],
      {
        ...withApprovals,
        onToggleFeature,
        onAnswer,
      },
    );
    fireEvent.click(screen.getByRole("button", { name: "Implement plan" }));
    await waitFor(() => expect(onToggleFeature).toHaveBeenCalledWith("plan_mode", false));
    await waitFor(() => expect(onAnswer).toHaveBeenCalledWith("req-plan", "0"));
    expect(onToggleFeature.mock.invocationCallOrder[0]!).toBeLessThan(
      onAnswer.mock.invocationCallOrder[0]!,
    );
  });

  it("stacks long plan actions under the body when choices stay on the transcript card", () => {
    // Agent without composer takeover — same side-vs-footer bug as takeover.
    const base = harnessFor("deepseek-harness");
    renderPane(
      [
        event({
          kind: "run.approval-requested",
          requestId: "req-inline-plan",
          question: "Approve this plan and leave plan mode?",
          detail: "# Title\n\n## Phase 0\n\n- Do work",
          selection: "one",
          options: [
            { id: "0", label: "Approve plan and continue" },
            { id: "1", label: "Reject" },
          ],
        }),
      ],
      {
        harnesses: [
          {
            ...base,
            capabilities: { ...base.capabilities, approvals: false },
          },
        ],
      },
    );
    const card = screen.getByRole("alertdialog", { name: "The agent needs your answer" });
    expect(card.className).toContain("approval--stack");
    expect(within(card).getByRole("button", { name: "Implement plan" })).toBeTruthy();
    expect(within(card).getByRole("button", { name: "Keep planning" })).toBeTruthy();
  });

  it("keeps a long plan review readable — body once in takeover, deferred transcript is a pointer", () => {
    renderPane(
      [
        event({
          kind: "run.approval-requested",
          requestId: "req-plan",
          question: "Approve this plan and leave plan mode?",
          detail:
            "# Veda — Make the memory work\n\n## Phase 0\n\n- Fix the suite\n\n## Phase 1\n\n- Wire RAG",
          selection: "one",
          options: [
            { id: "0", label: "Approve plan and continue" },
            { id: "1", label: "Reject" },
          ],
        }),
      ],
      withApprovals,
    );

    const takeover = screen.getByTestId("approval-takeover");
    expect(takeover.className).toContain("approval--takeover-long");
    // Remapped to Implement this plan? / Implement plan — not the harness raw copy.
    expect(within(takeover).getByText("Implement this plan?")).toBeTruthy();
    expect(within(takeover).getByTestId("approval-detail")).toBeTruthy();
    // Markdown heading, not the raw `#` source — only in the takeover.
    expect(within(takeover).getByRole("heading", { name: /Veda/ })).toBeTruthy();
    expect(within(takeover).getByText("Pick one. This answer is only for this question.")).toBeTruthy();
    expect(within(takeover).getByRole("button", { name: "Implement plan" })).toBeTruthy();
    expect(within(takeover).getByRole("button", { name: "Keep planning" })).toBeTruthy();
    // Deferred transcript is a compact pointer — do not duplicate the plan body.
    const transcript = screen.getByTestId("transcript");
    expect(within(transcript).queryByRole("heading", { name: /Veda/ })).toBeNull();
    expect(within(transcript).queryByTestId("approval-detail")).toBeNull();
    expect(screen.getByText("Answer in the composer below")).toBeTruthy();
  });

  it("lets you tick several options and confirm them together", () => {
    const pane = renderPane(
      [
        event({
          kind: "run.approval-requested",
          requestId: "req-2",
          question: "Which files?",
          selection: "many",
          options: [
            { id: "0", label: "App" },
            { id: "1", label: "Tests" },
          ],
        }),
      ],
      withApprovals,
    );
    const takeover = screen.getByTestId("approval-takeover");
    const confirm = within(takeover).getByRole("button", { name: "Confirm" }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.click(within(takeover).getByRole("checkbox", { name: "App" }));
    fireEvent.click(within(takeover).getByRole("checkbox", { name: "Tests" }));
    expect(confirm.disabled).toBe(false);
    fireEvent.click(confirm);
    expect(pane.onAnswer).toHaveBeenCalledWith("req-2", ["0", "1"]);
  });

  it("stops being a question once it is answered, and stays where it was", () => {
    renderPane(
      [
        approval,
        event({ kind: "run.approval-resolved", requestId: "req-1", optionId: "allow-once", by: "you" }),
        event({ kind: "run.output", stream: "assistant", text: "done", messageId: "m1" }),
      ],
      withApprovals,
    );

    expect(screen.queryByTestId("approval-takeover")).toBeNull();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByText("Answered: Allow once")).toBeTruthy();
    expect(screen.getByLabelText("Message the agent")).toBeTruthy();
  });

  it("does not invent a takeover when the agent cannot do approvals", () => {
    renderPane([approval], {
      harnesses: [
        harnessFor("deepseek-harness", {
          capabilities: {
            resume: true,
            cancel: true,
            approvals: false,
            structuredTools: true,
            streaming: true,
            images: false,
            agentMode: false,
            model: false,
            thinking: false,
            approvalPolicy: false, sessionReview: false,
            sessionSteer: false,
          },
        }),
      ],
    });
    expect(screen.queryByTestId("approval-takeover")).toBeNull();
    // Choices stay on the transcript card — the only honest surface without the capability.
    const card = within(screen.getByTestId("transcript")).getByRole("alertdialog");
    expect(within(card).getByRole("button", { name: "Allow once" })).toBeTruthy();
  });
});

describe("the composer", () => {
  it("sends the mode the user chose, so the two controls are not decorative", () => {
    const pane = renderPane([]);
    // `fireEvent.change` rather than assigning `.value`: a controlled input's state lives in React,
    // and a raw DOM event leaves React's copy stale — which would make this test pass on a component
    // that ignored typing entirely.
    fireEvent.change(screen.getByLabelText("Message the agent"), {
      target: { value: "and make it idempotent too" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(pane.onSend).toHaveBeenCalledWith("and make it idempotent too", "queue");

    // Sending clears the box — asserted here because the second send below would otherwise be a
    // duplicate of the first rather than a test of the other mode.
    expect((screen.getByLabelText("Message the agent") as HTMLTextAreaElement).value).toBe("");
    pane.onSend.mockClear();
    fireEvent.change(screen.getByLabelText("Message the agent"), {
      target: { value: "and make it idempotent too" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    // **`queue`, always, and it is said on the button rather than chosen in a picker.** The Queue/Steer select was
    // two words in a control nobody could explain without a tooltip (`docs/settings-parity.md` §7.33): the owner
    // asked what they meant. A message sent while the agent is working waits for the turn in flight, and the
    // button's own tooltip says so — `steer` is still on the wire for a client that offers it.
    expect(pane.onSend).toHaveBeenCalledWith("and make it idempotent too", "queue");
  });

  it("says on the button what pressing it will do, instead of offering the words Queue and Steer", () => {
    renderPane([], { runLive: true, task: { ...task, status: "running" } });
    // Nothing in the field yet: no primary action is drawn at all (see the leg below), so this one types first.
    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: "and then this" } });
    const send = screen.getByRole("button", { name: "Send" });
    expect(send.getAttribute("data-hint") ?? "").toMatch(/Will send when the agent finishes this reply/);
    expect(send.getAttribute("data-hint") ?? "").toMatch(/Shift-click|Alt\+Enter/);
    // And the picker is gone: one fewer control on the row, and no unexplained vocabulary on it.
    expect(screen.queryByLabelText("How to deliver the message")).toBeNull();
    expect(screen.queryByText("Queue")).toBeNull();
    expect(screen.queryByText("Steer")).toBeNull();
  });

  it("steers once when Send is Shift-clicked while a turn is live", () => {
    const pane = renderPane([], { runLive: true, task: { ...task, status: "running" } });
    fireEvent.change(screen.getByLabelText("Message the agent"), {
      target: { value: "change course" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }), { shiftKey: true });
    expect(pane.onSend).toHaveBeenCalledWith("change course", "steer");
  });

  it("steers once when Alt+Enter is pressed while a turn is live", () => {
    const pane = renderPane([], { runLive: true, task: { ...task, status: "running" } });
    const field = screen.getByLabelText("Message the agent");
    fireEvent.change(field, { target: { value: "change course from keyboard" } });
    fireEvent.keyDown(field, { key: "Enter", altKey: true });
    expect(pane.onSend).toHaveBeenCalledWith("change course from keyboard", "steer");
  });

  it("shows one queue status line while running, without repeating it in the placeholder", () => {
    renderPane([], { runLive: true, task: { ...task, status: "running" } });
    // Envoy can steer — status names the Shift/Alt one-shot; agents that must queue stay quieter.
    expect(screen.getByTestId("composer-queue-status").textContent).toBe(
      "Will send when the agent finishes this reply · Shift-click or Alt+Enter sends now instead",
    );
    const field = screen.getByLabelText("Message the agent") as HTMLTextAreaElement;
    expect(field.placeholder).toBe("Add a follow-up");
  });

  it("shows Ready (not Working/queue) while Cursor idle keep-alive holds the session open", () => {
    renderPane([], { runLive: true, task: { ...task, status: "idle" } });
    expect(screen.getByTestId("pane-status-label").textContent).toBe("Ready");
    expect(screen.getByTestId("composer-session-status-ready").textContent).toMatch(/Ready/);
    expect(screen.queryByTestId("composer-session-status-working")).toBeNull();
    expect(screen.queryByTestId("composer-queue-status")).toBeNull();
    // Session still open — follow-up copy, not the first-message "Describe the task".
    const field = screen.getByLabelText("Message the agent") as HTMLTextAreaElement;
    expect(field.placeholder).toBe("Add a follow-up");
  });

  it("drops Ready and shows queue chrome after a follow-up is sent during idle keep-alive", () => {
    const pane = renderPane([], { runLive: true, task: { ...task, status: "idle" } });
    fireEvent.change(screen.getByLabelText("Message the agent"), {
      target: { value: "next question" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(pane.onSend).toHaveBeenCalledWith("next question", "queue");
    expect(screen.queryByTestId("composer-session-status-ready")).toBeNull();
    expect(screen.getByTestId("composer-session-status-working")).toBeTruthy();
    expect(screen.getByTestId("composer-queue-status")).toBeTruthy();
  });

  it("keeps the composer when a file tab is open so approvals stay reachable", async () => {
    renderPane(
      [
        event({
          kind: "run.tool",
          callId: "t-read",
          name: "read-file",
          status: "completed",
          input: { path: "/repo/a.ts" },
        }),
      ],
      {
        runLive: false,
        onReadFile: async () => ({
          ok: true as const,
          file: {
            path: "/repo/a.ts",
            name: "a.ts",
            kind: "text" as const,
            size: 12,
            content: "const x = 1\n",
          },
        }),
      },
    );
    fireEvent.click(screen.getByTestId("tool-card-open-path"));
    await waitFor(() => expect(screen.getByRole("tab", { name: "a.ts" })).toBeTruthy());
    expect(document.querySelector(".composer")).toBeTruthy();
    expect(screen.getByLabelText("Message the agent")).toBeTruthy();
    expect(document.querySelector(".pane--file")).toBeNull();
  });

  it("starts a task when nothing is running, rather than sending to a run that does not exist", () => {
    const pane = renderPane([], { runLive: false });
    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: "bump the SDK" } });
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    // The task's model travels with the first message: `task` here remembers
    // `deepseek-official/deepseek-v4-flash`, and a run started from this pane has to be the run on the
    // model the pane shows. The mode is `undefined` because this pane was given no harness summary.
    expect(pane.onStart).toHaveBeenCalledWith(
      "bump the SDK",
      undefined,
      "deepseek-official/deepseek-v4-flash",
      // `undefined` for the thinking level, on the same terms as the mode: `deepseek-harness` accepts
      // one, and this task has none chosen and no session observed to choose from, so the run leaves the
      // decision to the agent rather than sending a level nobody picked.
      undefined,
    );
    expect(pane.onSend).not.toHaveBeenCalled();
  });

  it("auto-plans a large send: persists Plan, then starts framed with displayPrompt", async () => {
    const onToggleFeature = vi.fn().mockResolvedValue(undefined);
    const onStart = vi.fn().mockResolvedValue(undefined);
    const big = "Refactor the entire architecture of this codebase";
    renderPane([], {
      runLive: false,
      task: {
        ...task,
        harness: "envoy-harness",
        model: "gpt-5.5",
        planMode: false,
        runId: undefined,
        status: "idle",
      },
      harnesses: [harnessFor("envoy-harness")],
      onToggleFeature,
      onStart,
    });
    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: big } });
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await waitFor(() => expect(onToggleFeature).toHaveBeenCalledWith("plan_mode", true));
    await waitFor(() => expect(onStart).toHaveBeenCalled());
    const args = onStart.mock.calls[0] as unknown[];
    expect(String(args[0])).toContain("[Plan carefully");
    expect(String(args[0])).toContain(big);
    // displayPrompt is the last arg when framing differs from what the user typed.
    expect(args[6]).toBe(big);
  });

  it("does not frame a large send when Plan cannot be persisted", async () => {
    const onStart = vi.fn().mockResolvedValue(undefined);
    const big = "Refactor the entire architecture of this codebase";
    renderPane([], {
      runLive: false,
      task: {
        ...task,
        harness: "envoy-harness",
        model: "gpt-5.5",
        planMode: false,
        runId: undefined,
        status: "idle",
      },
      harnesses: [harnessFor("envoy-harness")],
      onStart,
      // no onToggleFeature
    });
    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: big } });
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await waitFor(() => expect(onStart).toHaveBeenCalled());
    const args = onStart.mock.calls[0] as unknown[];
    expect(args[0]).toBe(big);
    expect(String(args[0])).not.toContain("[Plan carefully");
  });

  it("resumes when the transcript named a resumable session and the agent can rejoin", () => {
    // Wire + daemon already accept `resume`; this is the UI half of paseo-feature-parity #2. Idle,
    // a resumable `run.session`, and `capabilities.resume` → the send control says Resume and the
    // start call carries `resume: true`.
    const pane = renderPane(
      [
        event({
          kind: "run.session",
          sessionId: "sess-1",
          resumable: true,
          resumed: false,
        }),
      ],
      {
        runLive: false,
        harnesses: [harnessFor("deepseek-harness")],
      },
    );
    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: "continue" } });
    const send = screen.getByRole("button", { name: "Resume — continue the previous session" });
    expect(send.getAttribute("data-hint")).toContain("Resume");
    fireEvent.click(send);
    expect(pane.onStart).toHaveBeenCalled();
    const args = pane.onStart.mock.calls[0] as unknown[];
    expect(args[0]).toBe("continue");
    expect(args[5]).toBe(true);
  });

  it("offers Stop only while there is something to stop", () => {
    const running = renderPane([]);
    expect(screen.getByRole("button", { name: "Stop" })).toBeTruthy();
    running.onCancel.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(running.onCancel).toHaveBeenCalled();

    cleanup();
    renderPane([], { runLive: false });
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  });
});

describe("a task that has not started yet", () => {
  it("starts the run from the first message, with no mode to choose", () => {
    // This is the state "+ New" leaves a task in: created, selected, nothing running. The composer is
    // the form — so the first thing typed starts the work rather than queueing behind a run that does
    // not exist, and the queue/steer picker is absent because there is no turn to join.
    const { onStart, onSend } = renderPane([], {
      task: { ...task, title: "", runId: undefined },
      runLive: false,
    });
    const field = screen.getByLabelText("Message the agent");
    fireEvent.change(field, { target: { value: "Add a health check endpoint" } });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(onStart).toHaveBeenCalledWith(
      "Add a health check endpoint",
      undefined,
      "deepseek-official/deepseek-v4-flash",
      undefined,
    );
    expect(onSend).not.toHaveBeenCalled();
    expect(screen.queryByLabelText("How to deliver the message")).toBeNull();
  });

  it("calls an unnamed task by this app's word for it", () => {
    renderPane([], { task: { ...task, title: "", runId: undefined }, runLive: false });
    expect(screen.getByText("Untitled")).toBeTruthy();
  });
});

describe("the new chat, which is where a session starts", () => {
  it("offers a way in, and the chip fills the field without sending it", () => {
    // An empty composer with no idea what to type is the other half of "hard to use". The chip is a
    // sentence the user can edit; sending it for them would be a surprise, not help.
    const { onStart } = renderPane([], { task: { ...task, title: "", runId: undefined }, runLive: false });
    fireEvent.click(screen.getByRole("button", { name: "Explain what this project does" }));

    const field = screen.getByLabelText("Message the agent") as HTMLTextAreaElement;
    expect(field.value).toBe("Explain what this project does");
    expect(onStart).not.toHaveBeenCalled();
  });

  it("keeps the keyboard contract on the field, not on the row", () => {
    // It was a line of small print beside the send button — *"Enter to send · Shift+Enter for a new line"* — and
    // the owner asked for it off the row. It is the tooltip of the field it is about now, which is where a user
    // looks when they wonder how to add a line.
    renderPane([], { runLive: false });
    const field = screen.getByLabelText("Message the agent");
    expect(field.getAttribute("title")).toBe("Enter to send · Shift+Enter for a new line");
    expect(screen.queryByText("Enter to send · Shift+Enter for a new line", { selector: ".composer__hint" })).toBeNull();
  });

  it("keeps the field and the send action in one card, so the composer reads as one control", () => {
    renderPane([], { runLive: false });
    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: "Add a health check" } });
    const card = document.querySelector(".composer__card");
    expect(card).toBeTruthy();
    expect(card?.contains(screen.getByLabelText("Message the agent"))).toBe(true);
    expect(card?.contains(screen.getByRole("button", { name: "Start" }))).toBe(true);
  });

  it("keeps the message when the send is refused, so nothing is lost to a stale run", async () => {
    // **The other half of the owner's report.** The field used to be cleared the moment the call was dispatched, so
    // a refusal — *"That run has already finished…"* — erased what they had written and answered with a sentence
    // about a run instead. The answer decides now: cleared when it lands, kept when it does not.
    const onSend = vi.fn(async () => ({
      ok: false as const,
      message: "That run has already finished, so there is nothing to send to it.",
      key: "error.runFinished" as const,
    }));
    renderPane([], { runLive: true, onSend });
    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: "and now the tests" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    await waitFor(() => expect(onSend).toHaveBeenCalled());
    expect((screen.getByLabelText("Message the agent") as HTMLTextAreaElement).value).toBe("and now the tests");
  });

  it("clears the message when the send lands", async () => {
    // The other direction, so "kept" cannot become "never cleared".
    const onSend = vi.fn(async () => undefined);
    renderPane([], { runLive: true, onSend });
    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: "and now the tests" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    await waitFor(() =>
      expect((screen.getByLabelText("Message the agent") as HTMLTextAreaElement).value).toBe(""),
    );
  });

  it("draws no send action at all until there is something to send, and then draws a glyph", () => {
    // **The owner's second style ask**: *"no text, no send button, when inputting, the icon button displayed"* —
    // the reference product's own rule (`resolvePrimaryActionKind`: `hasSendableContent` → the send action, and
    // nothing otherwise). The button carries no visible text: its name is a `visually-hidden` sentence, so a
    // screen reader still reads "Send" and the row draws only a glyph.
    renderPane([], { runLive: true });
    expect(screen.queryByRole("button", { name: "Send" })).toBeNull();

    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: "x" } });
    const send = screen.getByRole("button", { name: "Send" });
    // A glyph and a hidden sentence: no visible word at all.
    expect(send.textContent).toBe("Send");
    expect(send.querySelector("svg")).toBeTruthy();
    expect(send.querySelector(".visually-hidden")?.textContent).toBe("Send");

    // Whitespace is not content: a field holding only spaces draws nothing.
    cleanup();
    renderPane([], { runLive: true });
    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: "   " } });
    expect(screen.queryByRole("button", { name: "Send" })).toBeNull();
  });

  it("draws the user's own turn as a bubble, not a row with a coloured rule", () => {
    // Alignment is what lets a reader find their last message without re-reading the screen — the thing
    // a transcript of identically-shaped rows cannot do.
    renderPane([event({ kind: "run.message", text: "add the keys", mode: "steer", delivered: "steered" })]);
    const row = document.querySelector(".row--user");
    expect(row).toBeTruthy();
    expect(row?.querySelector(".row__text")?.textContent).toBe("add the keys");
  });
});

/**
 * The two controls above the field: the task's folder, and the agent's own mode.
 *
 * Three things are asserted, and each is a way the naive version lies:
 *
 *   1. **The folder shown is the folder used.** Truncated for the pill, whole in its `title` — a user
 *      deciding "is my agent in the right repository?" reads the end of a path, not the beginning.
 *   2. **The picker's enabled state comes off the wire.** `capabilities.agentMode` is the only thing
 *      that turns it on; an agent with modes it cannot be *set* into gets a disabled picker and a
 *      sentence saying so, and an agent we have not been told about gets a *different* sentence.
 *   3. **A live run is said once, not once per control.** The agent is launched with `task.cwd` and put
 *      into its mode right after `session/new`, so no control can move or re-mode a run already going —
 *      and pretending otherwise is how a user concludes the app ignored them. That fact is now one line
 *      under the row (`composer-notes.test.tsx` holds the count); what each control carries here is its
 *      **own** reason, on itself, when it cannot be used.
 */
describe("the folder control", () => {
  const nested = { ...task, cwd: "/repo/packages/api" };

  it("names where the task runs — the project, and the part of it below the project", () => {
    // **Moved here from the composer, and this is why.** The task's folder used to be a pill above the message
    // box carrying the path, which the owner read as *"we needn't to show the folder path on the inputting
    // field"*: the header is where the location belongs, and the composer's row is a toolbar of agent settings
    // now. The chip is the control too, so the place and the way to change it are the same thing.
    renderPane([], { task: nested });
    const chip = screen.getByLabelText("Change this task's folder");
    // The project's label is part of it: this chip is the only place naming the project, so `packages/api`
    // alone would leave a reader unable to tell which project they are in.
    expect(chip.textContent).toBe("payments-api/packages/api");
    // Nothing is hidden: the full path is one hover away. (The title *contains* it rather than being it, because
    // a window with no chooser appends the reason to the same hover — see the leg below.)
    expect(chip.getAttribute("title")).toContain("/repo/packages/api");
  });

  it("says the project's own name when the task runs in the project's folder", () => {
    // The third case of `taskLocationLabel`: no repetition of a path the user already gave a name to.
    renderPane([], { task });
    expect(screen.getByLabelText("Change this task's folder").textContent).toBe("payments-api");
  });

  it("is disabled with the reason on itself when this window has no chooser", () => {
    // A browser dev server, or Linux without zenity. A button that silently does nothing is worse than one that
    // says why it cannot — and "why" now travels **on the pill**: its tooltip for a pointer, and a
    // `visually-hidden` paragraph its `aria-describedby` names for a screen reader. It is not a paragraph under
    // the row, because a permanent property of the window is not news (§7.30).
    renderPane([], { task: nested, onChangeFolder: vi.fn() });
    const pill = screen.getByLabelText("Change this task's folder") as HTMLButtonElement;
    expect(pill.disabled).toBe(true);
    expect(pill.title).toContain("no folder chooser");
    // The path is still in the title too: both answers come from the same hover.
    expect(pill.title).toContain("/repo/packages/api");
    const describedBy = pill.getAttribute("aria-describedby");
    expect(document.getElementById(describedBy as string)?.textContent).toMatch(/no folder chooser/i);
    // Nothing visible was added for it: the reason is attached to the chip. And the composer draws no line for
    // the run either, since §7.33 moved that fact onto the controls themselves.
    expect(document.querySelectorAll(".composer__control-note")).toHaveLength(0);
  });

  it("shows a failed chooser under the header, where the press was", async () => {
    // §7.27's rule, moved with the control: the picker refusing is news the user caused, so it is read at the
    // chip — not as a paragraph above the message box (which no longer exists for the folder) and not in the
    // window's own bar. The shell here lends a picker that resolves with nothing, so the pane reports why.
    // A shell whose chooser *throws* — the other failure shape, where `pickFolder` answers `unavailable` rather
    // than `cancelled` (a closed dialog is not an error, and the leg above pins that).
    lendShell(async () => {
      throw new Error("zenity: command not found");
    });
    renderPane([], { task: nested, onChangeFolder: vi.fn() });
    fireEvent.click(screen.getByLabelText("Change this task's folder"));

    await waitFor(() => expect(document.querySelector(".pane__notice")).toBeTruthy());
    expect(document.querySelector(".pane__notice")?.textContent ?? "").toMatch(/could not open/i);
    // The composer drew nothing about it: the failure belongs to the header, where the press was.
    expect(document.querySelectorAll(".composer__control-note")).toHaveLength(0);
  });

  it("changes the folder through the shell's picker when there is one", async () => {
    lendShell(async () => "/elsewhere/deep/api");
    const onChangeFolder = vi.fn();
    renderPane([], { task: nested, onChangeFolder });

    const pill = screen.getByLabelText("Change this task's folder") as HTMLButtonElement;
    expect(pill.disabled).toBe(false);
    fireEvent.click(pill);

    // The chosen path, not the one on screen: the click is a request, and the daemon is what decides
    // whether the folder exists.
    await waitFor(() => expect(onChangeFolder).toHaveBeenCalledWith("/elsewhere/deep/api"));
  });

  it("says a closed dialog changed nothing, and does not invent a failure for it", async () => {
    lendShell(async () => null);
    const onChangeFolder = vi.fn();
    renderPane([], { task: nested, onChangeFolder });
    fireEvent.click(screen.getByLabelText("Change this task's folder"));

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onChangeFolder).not.toHaveBeenCalled();
    expect(screen.queryByText(/could not open/i)).toBeNull();
  });

  it("states a live run's rule on the controls, and names no path anywhere on the row", () => {
    lendShell(async () => null);
    renderPane([], { task: nested, runLive: true, onChangeFolder: vi.fn() });
    // Not a disabled control: the choice is real and will be used. It is the *running* agent that keeps the
    // settings it started with, and that fact is on the controls (§7.33) rather than in a line under them.
    expect(document.querySelectorAll(".composer__control-note")).toHaveLength(0);
    for (const label of ["Mode", "Model", "Thinking"]) {
      const control = screen.getByLabelText(label);
      expect(control.closest(".composer__chip")?.getAttribute("data-hint")).not.toContain(
        "Applies to the next run.",
      );
      expect(document.getElementById(control.getAttribute("aria-describedby") as string)?.textContent).toContain(
        "Applies to the next run.",
      );
    }
    // And no path on the row: the composer talks about the agent, the header about the place.
    expect(document.querySelector(".composer__controls")?.textContent ?? "").not.toContain("/repo/packages/api");
    expect(screen.queryByText(/still working in/)).toBeNull();
  });
});

describe("the agent's mode control", () => {
  const envoyTask = { ...task, harness: "envoy-harness" as const };

  it("offers the modes the wire declares, in our language, and saves the choice", async () => {
    const onChangeMode = vi.fn();
    renderPane([], { task: envoyTask, harnesses: [harnessFor("envoy-harness")], onChangeMode });

    const picker = screen.getByLabelText("Mode") as HTMLSelectElement;
    expect(picker.disabled).toBe(false);
    // The labels come from the catalogue, by key, because *we* wrote them — an agent's own mode names
    // would arrive without keys and be shown as the agent wrote them.
    expect([...picker.options].map((option) => option.textContent)).toEqual([
      "Read only",
      "Project change",
      "Full access",
    ]);

    fireEvent.change(picker, { target: { value: "read-only" } });
    expect(onChangeMode).toHaveBeenCalledWith("read-only");
  });

  it("is disabled with the reason shown for an agent that offers no modes", () => {
    // Synthetic: an agent with an empty list and a daemon that cannot set one. DeepSeek is not this
    // shape — it offers Read only, Project change, and Full access.
    const base = harnessFor("deepseek-harness");
    renderPane([], {
      task,
      harnesses: [
        {
          ...base,
          modes: { kind: "none", options: [], source: "test" },
          capabilities: { ...base.capabilities, agentMode: false },
        },
      ],
    });
    const picker = screen.getByLabelText("Mode") as HTMLSelectElement;
    expect(picker.disabled).toBe(true);
    // The reason is on the control — its tooltip and its `aria-describedby` — rather than as a paragraph under
    // the row (§7.30's rule, applied to the reason as well).
    expect(picker.closest(".composer__chip")?.getAttribute("data-hint")).toBe(
      "How much this agent may do without asking",
    );
    const describedBy = picker.getAttribute("aria-describedby");
    expect(document.getElementById(describedBy as string)?.textContent).toContain(
      "DeepSeek Harness does not offer selectable modes.",
    );
  });

  it("is disabled even when modes are declared, if the daemon cannot set one", () => {
    // The state the wire permits and the catalogue really uses: a `catalogued` CLI entry declares its
    // modes (they come from Paseo's provider manifest) while `capabilities.agentMode` is false, because
    // we cannot drive that agent at all. A picker keyed on "the agent has modes" alone would be enabled
    // here, and every choice a user made would go nowhere.
    const declared = harnessFor("envoy-harness", {
      capabilities: { ...harnessFor("envoy-harness").capabilities, agentMode: false },
    });
    renderPane([], { task: envoyTask, harnesses: [declared] });

    const picker = screen.getByLabelText("Mode") as HTMLSelectElement;
    expect(picker.disabled).toBe(true);
    // …and the options are still *listed*, so a user can see what the agent offers even though this
    // build cannot choose for it.
    expect([...picker.options].map((option) => option.textContent)).toEqual([
      "Read only",
      "Project change",
      "Full access",
    ]);
    expect(screen.getByText(/not wired up yet/)).toBeTruthy();
  });

  it("says it has not been told yet, which is not the same as 'this agent has none'", () => {
    // The list arrives asynchronously, and a pane with no daemon has none at all. Reporting an agent's
    // *lack* of modes when the truth is our own ignorance is the mistake this asserts against.
    renderPane([], { task: envoyTask });
    expect(
      screen.getByText(/Ask Envoy Harness what it offers — EnvoyDev has not learned its modes yet/),
    ).toBeTruthy();
    expect(screen.getByLabelText("Mode").closest(".composer__chip")?.getAttribute("data-hint") ?? "").not.toContain(
      "does not offer selectable modes",
    );
  });

  it("sends the chosen mode with the first message, so the picker is not decorative", () => {
    const { onStart } = renderPane([], {
      task: envoyTask,
      harnesses: [harnessFor("envoy-harness")],
      runLive: false,
    });
    fireEvent.change(screen.getByLabelText("Mode"), { target: { value: "read-only" } });
    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: "plan it out" } });
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    // Four arguments: mode, model, thinking. The fixture's task still carries a DeepSeek model id
    // from the shared sample, but this pane is on `envoy-harness` — `displayModelId` drops a listed
    // id the new agent does not publish, so the run starts with the agent's own default rather than
    // yesterday's model. Thinking is none: envoy-harness offers no level.
    expect(onStart).toHaveBeenCalledWith(
      "plan it out",
      "read-only",
      undefined,
      undefined,
    );
  });

  it("sends no mode at all when the picker is off, so the agent's own default stands", () => {
    // The negative half of the test above, and the reason `onStart`'s second argument is optional: an
    // app that always sent something would override whatever the user configured in the agent itself.
    const { onStart } = renderPane([], {
      task,
      harnesses: [
        {
          ...harnessFor("deepseek-harness"),
          modes: { kind: "none", options: [], source: "test" },
          capabilities: { ...harnessFor("deepseek-harness").capabilities, agentMode: false },
        },
      ],
      runLive: false,
    });
    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: "just do it" } });
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    expect(onStart).toHaveBeenCalledWith(
      "just do it",
      undefined,
      "deepseek-official/deepseek-v4-flash",
      undefined,
    );
  });

  it("says a live run keeps its settings, on the controls and nowhere else", () => {
    renderPane([], { task: envoyTask, runLive: true, harnesses: [harnessFor("envoy-harness")] });
    // The three per-control "your choice applies to the next run" sentences were the same fact three times over;
    // then one line (§7.30); now no line at all, with the fact on each control's own tooltip and description.
    expect(document.querySelectorAll(".composer__control-note")).toHaveLength(0);
    expect(screen.queryByText(/keeps the mode it started with/)).toBeNull();
    expect(screen.queryByText(/still working in/)).toBeNull();
  });
});

/**
 * The model control on screen.
 *
 * ## The three shapes, and why this is not one component
 *
 * A published list is a `<select>`; an agent that publishes nothing and takes a value is a **text
 * field**; an agent that takes no model is disabled with the reason under it. The middle case is the one
 * worth rendering rather than reasoning about: `deepseek-harness` is the agent this app's default task
 * runs on, it has no list before a session exists, and a control that decided from `options.length`
 * would render it as a dead pill.
 *
 * The last test is the one that proves the choice is not decorative: the model the user picked has to
 * travel on `onStart`, which is the argument the daemon launches the agent with.
 */
describe("the model control", () => {
  const envoyTask = { ...task, harness: "envoy-harness" as const, model: undefined };

  it("lists only the model saved for Envoy Harness", () => {
    renderPane([], {
      task: envoyTask,
      harnesses: [
        harnessFor("envoy-harness", {
          models: {
            kind: "listed",
            options: [
              {
                id: "minimax/MiniMax-M3",
                label: "MiniMax-M3",
                provider: "minimax",
                model: "MiniMax-M3",
              },
            ],
            source: "settings",
          },
        }),
      ],
      runLive: false,
    });

    const picker = screen.getByLabelText("Model") as HTMLSelectElement;
    expect(picker.tagName).toBe("SELECT");
    expect(picker.disabled).toBe(false);
    // Envoy Harness always offers Custom… so a provider/model outside the list can still be set.
    expect([...picker.options].map((option) => option.textContent)).toEqual([
      "MiniMax-M3",
      "Custom…",
    ]);
    expect(picker.value).toBe("minimax/MiniMax-M3");
    // Header and composer agree: with one configured model and nothing stored, both name it.
    expect(screen.getByTitle("minimax/MiniMax-M3").textContent).toBe("minimax/MiniMax-M3");
  });

  it("does not keep a previous agent's model id on the header after the list under the field changes", () => {
    // The bug: switching agent refreshed the composer options, but the title still printed `task.model`
    // raw — including an id that is not in the new agent's list.
    renderPane([], {
      task: {
        ...task,
        harness: "envoy-harness",
        model: "deepseek-official/deepseek-v4-flash",
      },
      harnesses: [
        harnessFor("envoy-harness", {
          models: {
            kind: "listed",
            options: [
              {
                id: "anthropic/claude-sonnet-4-6",
                label: "claude-sonnet-4-6",
                provider: "anthropic",
                model: "claude-sonnet-4-6",
              },
              {
                id: "openai/gpt-4o",
                label: "gpt-4o",
                provider: "openai",
                model: "gpt-4o",
              },
            ],
            source: "settings",
          },
        }),
      ],
      runLive: false,
    });

    // Stranded DeepSeek id must leave both the title and any model meta link.
    expect(screen.queryByText("deepseek-official/deepseek-v4-flash")).toBeNull();
    const header = document.querySelector(".pane__header");
    expect(header?.textContent ?? "").not.toContain("deepseek-official/deepseek-v4-flash");
  });

  it("gives an agent with no published list a usable text field, not a disabled pill", () => {
    // `deepseek-harness`'s models live in a live session's `configOptions`. There is nothing to list
    // here and still something to set, so the control is a field — and the sentence under it says which
    // shape the value has to be, because that is the one thing a user cannot guess.
    renderPane([], { task: { ...task, harness: "deepseek-harness" as const, model: undefined }, harnesses: [harnessFor("deepseek-harness")], runLive: true });

    const field = screen.getByLabelText("Model") as HTMLInputElement;
    expect(field.tagName).toBe("INPUT");
    expect(field.disabled).toBe(false);
    expect(field.placeholder).toBe("provider/model");
    // The instruction about the value's shape travels **with the field** — its tooltip, and the paragraph its
    // `aria-describedby` names — instead of as a paragraph under the row.
    expect(field.closest(".composer__chip")?.getAttribute("data-hint")).toBe("Change model");
    const describedBy = field.getAttribute("aria-describedby");
    expect(document.getElementById(describedBy as string)?.textContent).toMatch(
      /publishes its models only inside a running session/,
    );
    // And a live run adds no line: the fact is on each control, not under the row (§7.33).
    expect(document.querySelectorAll(".composer__control-note")).toHaveLength(0);
    // Not the refusal sentences: nothing here is being refused.
    expect(screen.queryByText(/does not take a model/)).toBeNull();
    expect(screen.queryByText(/not wired up yet/)).toBeNull();
  });

  it("commits a complete value from the text field, and holds a half-typed one back", () => {
    // A draft is not a model. Saving `deepseek` on the way to `deepseek/deepseek-chat` would store a
    // value that makes the next run refuse, so only a value naming both halves is handed upwards.
    const onChangeModel = vi.fn();
    renderPane([], {
      task: { ...task, harness: "deepseek-harness" as const, model: undefined },
      harnesses: [harnessFor("deepseek-harness")],
      runLive: false,
      onChangeModel,
    });

    const field = screen.getByLabelText("Model");
    fireEvent.change(field, { target: { value: "deepseek" } });
    fireEvent.blur(field);
    expect(onChangeModel).not.toHaveBeenCalled();

    fireEvent.change(field, { target: { value: "deepseek/deepseek-chat" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(onChangeModel).toHaveBeenCalledWith("deepseek/deepseek-chat");
  });

  it("sends the model the user picked with the first message, so the control is not decorative", () => {
    const { onStart } = renderPane([], {
      task: envoyTask,
      harnesses: [harnessFor("envoy-harness")],
      runLive: false,
    });
    // Id must be one `harnessModels("envoy-harness")` actually lists — a retired id never reaches onStart.
    fireEvent.change(screen.getByLabelText("Model"), {
      target: { value: "anthropic/claude-sonnet-5-5" },
    });
    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: "use sonnet" } });
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    // The third argument is what `coder.startRun` carries, and the daemon is what turns it into
    // `--provider`/`--model` (envoy-harness) or the session config (deepseek-harness). The fourth is
    // `undefined` here because this agent declared no thinking levels in the summary, which is the
    // "not told yet" state — the run is started without a level rather than with an invented one.
    expect(onStart).toHaveBeenCalledWith(
      "use sonnet",
      "workspace-write",
      "anthropic/claude-sonnet-5-5",
      undefined,
    );
  });

  it("clears the model when the user picks the agent's own default, rather than storing nothing", () => {
    // `""` is the request "the agent's own default" — the only way to undo a model without replacing it
    // — and it must reach the daemon as-is, because the daemon is what decides to drop the stored key
    // instead of saving an empty string that would show up as a model chip on the task header.
    const onChangeModel = vi.fn();
    renderPane([], {
      task: { ...task, model: "deepseek-official/deepseek-v4-flash" },
      harnesses: [harnessFor("deepseek-harness")],
      onChangeModel,
    });

    const field = screen.getByLabelText("Model");
    fireEvent.change(field, { target: { value: "" } });
    fireEvent.blur(field);
    expect(onChangeModel).toHaveBeenCalledWith("");
  });

  it("disables the control with the reason, and shows the published models anyway", () => {
    // A catalogued CLI that records a model flag but cannot be launched: the list stays visible so the
    // gap reads as "this build cannot do it yet", not as "this agent has no models".
    const declared = harnessFor("envoy-harness", {
      id: "claudecode",
      label: "Claude Code",
      tier: "catalogued",
      capabilities: { ...harnessFor("envoy-harness").capabilities, model: false },
    });
    renderPane([], { task: { ...envoyTask, harness: "claudecode" }, harnesses: [declared] });

    const picker = screen.getByLabelText("Model") as HTMLSelectElement;
    expect(picker.disabled).toBe(true);
    expect([...picker.options].length).toBe(8);
    expect(screen.getByText(/not wired up yet/)).toBeTruthy();
  });

  it("says it has not been told yet, rather than blaming the agent", () => {
    // The same distinction the mode picker makes: the harness list arrives asynchronously, and a pane
    // rendered without a daemon has none at all. Reporting the agent's *lack* of models when the truth
    // is our own ignorance is the mistake this asserts against.
    renderPane([], { task: envoyTask });
    expect(
      screen.getByText(/Ask Envoy Harness what it offers — EnvoyDev has not learned which models/),
    ).toBeTruthy();
    expect(screen.queryByText(/does not take a model/)).toBeNull();
  });
});

/**
 * The thinking control on screen.
 *
 * ## The state this test exists for
 *
 * A thought level is knowable only from a session, so the interesting rendering is not the picker — it is
 * the two ways there is no picker, and telling them apart. `deepseek-harness` publishes its levels inside
 * a session and nobody has opened one yet ("we have not looked"); `envoy-harness` has no such method at
 * all ("it offers none"). A component that rendered one sentence for both would tell the user their agent
 * cannot think in steps, which one run disproves.
 *
 * The observed state is the third: a list a real session published, said out loud to be what it is,
 * because a level is derived from the model that session resolved and may not survive a model change.
 */
describe("the thinking control", () => {
  const deepseek = { ...task, harness: "deepseek-harness" as const, thinkingLevel: undefined };
  const LEVELS = {
    kind: "listed" as const,
    options: [
      { value: "off", label: "Off", description: "Use for simple tasks." },
      { value: "low", label: "Low" },
      { value: "high", label: "High" },
      { value: "max", label: "Max" },
    ],
    observedAt: "2026-09-14T05:23:00.000Z",
    source: "observed from the session opened at …",
  };

  it("lists the levels a session published, with the agent's own words and a way back to the default", () => {
    renderPane([], {
      task: deepseek,
      harnesses: [harnessFor("deepseek-harness", { thinking: LEVELS })],
      runLive: false,
    });

    const picker = screen.getByLabelText("Thinking") as HTMLSelectElement;
    expect(picker.tagName).toBe("SELECT");
    expect(picker.disabled).toBe(false);
    // The agent's own words, untranslated, because they are the values it validates: `Off` is not German
    // in German, it is what the agent accepts.
    expect([...picker.options].map((option) => option.textContent)).toEqual([
      "Default",
      "Off",
      "Low",
      "High",
      "Max",
    ]);
    // The empty option is the state a task is in before anybody chooses, and the only way to undo a
    // choice — an id is never empty, so the two cannot be confused.
    expect(picker.value).toBe("");
    expect([...picker.options].map((option) => option.value)).toEqual(["", "off", "low", "high", "max"]);
  });

  it("says the list came from a session, and when, instead of promising it", () => {
    // **The sentence that makes the control honest.** A model or a level an agent lists is per machine
    // and per credential, so this is a record of one session — and the date is what tells a user whether
    // that session was this morning or last month. It is the one thing on this row that a fixed string
    // could not say.
    renderPane([], {
      task: deepseek,
      harnesses: [harnessFor("deepseek-harness", { thinking: LEVELS })],
      runLive: false,
    });
    const note = screen.getByText(/thinking levels DeepSeek Harness offered when EnvoyDev last opened a session/);
    expect(note.textContent).toMatch(/2026/);
    // Not the refusal sentences: nothing here is being refused.
    expect(screen.queryByText(/does not offer a thinking level/)).toBeNull();
    expect(screen.queryByText(/only lists its thinking levels inside a session/)).toBeNull();
  });

  it("sends the chosen level with the first message, so the control is not decorative", () => {
    // The whole point of the row: the value has to travel on `coder.startRun`, which is what the daemon
    // turns into `session/set_config_option`. A picker whose choice is dropped is the bug this control
    // row exists to prevent, and only a test that reads the call can catch it.
    const { onStart } = renderPane([], {
      task: deepseek,
      harnesses: [harnessFor("deepseek-harness", { thinking: LEVELS })],
      runLive: false,
    });
    fireEvent.change(screen.getByLabelText("Thinking"), { target: { value: "max" } });
    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: "think hard" } });
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    // All four arguments, because they are one call: the model this task remembers, the permission
    // level a new DeepSeek task shows (Project change — the process default), and the level the
    // user just chose.
    expect(onStart).toHaveBeenCalledWith(
      "think hard",
      "workspace-write",
      "deepseek-official/deepseek-v4-flash",
      "max",
    );
  });

  it("remembers the choice on the task, so a run after a restart keeps it", () => {
    const onChangeThinking = vi.fn();
    renderPane([], {
      task: deepseek,
      harnesses: [harnessFor("deepseek-harness", { thinking: LEVELS })],
      runLive: false,
      onChangeThinking,
    });
    fireEvent.change(screen.getByLabelText("Thinking"), { target: { value: "low" } });
    expect(onChangeThinking).toHaveBeenCalledWith("low");

    // And `""` is the request "the agent's own default" — the only way to undo a choice — which must
    // reach the daemon as-is, because the daemon is what drops the stored key instead of saving a level
    // called nothing.
    fireEvent.change(screen.getByLabelText("Thinking"), { target: { value: "" } });
    expect(onChangeThinking).toHaveBeenLastCalledWith("");
  });

  it("shows the task's stored level as chosen", () => {
    renderPane([], {
      task: { ...deepseek, thinkingLevel: "high" },
      harnesses: [harnessFor("deepseek-harness", { thinking: LEVELS })],
      runLive: false,
    });
    expect((screen.getByLabelText("Thinking") as HTMLSelectElement).value).toBe("high");
  });

  it("is off with 'we have not seen a session yet' for the agent that publishes them per session", () => {
    // `deepseek-harness` before its first run, which is the state a fresh install is in. The control is
    // disabled and the sentence is about *our* ignorance, with the one step that would fix it.
    renderPane([], { task: deepseek, harnesses: [harnessFor("deepseek-harness")], runLive: false });

    const picker = screen.getByLabelText("Thinking") as HTMLSelectElement;
    expect(picker.disabled).toBe(true);
    expect(
      screen.getByText(/Ask DeepSeek Harness what it offers — it only lists thinking levels/),
    ).toBeTruthy();
    // Not "it offers none", and not "not wired up yet": three different facts, three sentences.
    expect(screen.queryByText(/does not offer a thinking level/)).toBeNull();
    expect(screen.queryByText(/Choosing how much/)).toBeNull();
  });

  it("is off with 'it offers none' for the agent with no thought-level method", () => {
    // The other disabled state, and the reason both are asserted: `envoy-harness` answers
    // `session/set_config_option` with `-32601 method not found`, verified against the built peer, so
    // there is genuinely nothing to offer and the sentence says so about the agent.
    renderPane([], {
      task: { ...deepseek, harness: "envoy-harness" },
      harnesses: [harnessFor("envoy-harness")],
      runLive: false,
    });
    const picker = screen.getByLabelText("Thinking") as HTMLSelectElement;
    expect(picker.disabled).toBe(true);
    expect(screen.getByText(/does not offer a thinking level/)).toBeTruthy();
    expect(screen.queryByText(/has not opened a session/)).toBeNull();
  });

  it("is off with 'it offers none' for Codex and Cursor, which measured no thought_level", () => {
    // Codex's 2026-09-26 measurement offered no settable thought_level and refused every
    // `reasoning_effort` set; Cursor publishes no thought_level and carries effort in model ids.
    // Both are `"none"`, so the pill says the agent offers none — not that we have not asked yet.
    for (const id of ["codex", "cursor"] as const) {
      const { unmount } = renderPane([], {
        task: { ...deepseek, harness: id, model: undefined },
        harnesses: [harnessFor(id)],
        runLive: false,
      });
      const picker = screen.getByLabelText("Thinking") as HTMLSelectElement;
      expect(picker.disabled, id).toBe(true);
      expect(screen.getByText(/does not offer a thinking level/), id).toBeTruthy();
      expect(screen.queryByText(/only lists thinking levels inside a session/), id).toBeNull();
      expect(screen.queryByText(/Choosing how much/), id).toBeNull();
      unmount();
    }
  });

  it("puts the run's rule on every control, without a line of its own", () => {
    // The shared property of the row, said once per control *on* the control: a user who changed only the
    // thinking level is not told about the folder or the model, because there is no shared paragraph at all.
    renderPane([], {
      task: deepseek,
      harnesses: [harnessFor("deepseek-harness", { thinking: LEVELS })],
      runLive: true,
    });
    expect(screen.queryByText(/keeps the thinking level it started with/)).toBeNull();
    expect(screen.queryByText(/keeps the model it started on/)).toBeNull();
    expect(document.querySelectorAll(".composer__control-note")).toHaveLength(0);
    for (const label of ["Mode", "Model", "Thinking"]) {
      const control = screen.getByLabelText(label);
      expect(control.closest(".composer__chip")?.getAttribute("data-hint")).not.toContain(
        "Applies to the next run.",
      );
      expect(document.getElementById(control.getAttribute("aria-describedby") as string)?.textContent).toContain(
        "Applies to the next run.",
      );
    }
  });
});

/**
 * The model list when it came from a session rather than from the agent's own source.
 *
 * The same sentence as the thinking control's, for the same reason — and the state that closes slice 2's
 * recorded gap: `deepseek-harness` publishes its models only inside a session, so before a run there is a
 * text field and after one there is the list it actually enumerated.
 */
describe("the model control when the list came from a session", () => {
  const observed = {
    kind: "listed" as const,
    options: [
      {
        id: "deepseek-official/deepseek-v4-flash",
        label: "DeepSeek-V4-Flash",
        description: "Fast, efficient, and economical.",
        provider: "deepseek-official",
        model: "deepseek-v4-flash",
      },
      {
        id: "deepseek-official/deepseek-v4-pro",
        label: "DeepSeek-V4-Pro",
        provider: "deepseek-official",
        model: "deepseek-v4-pro",
      },
    ],
    observedAt: "2026-09-14T05:23:00.000Z",
    source: "observed",
  };

  it("prefers the published options over the text field, and says where they came from", () => {
    renderPane([], {
      task: { ...task, harness: "deepseek-harness", model: undefined },
      harnesses: [harnessFor("deepseek-harness", { models: observed })],
      runLive: false,
    });

    const picker = screen.getByLabelText("Model") as HTMLSelectElement;
    expect(picker.tagName).toBe("SELECT");
    expect([...picker.options].map((option) => option.textContent)).toEqual([
      "Default",
      "DeepSeek-V4-Flash",
      "DeepSeek-V4-Pro",
    ]);
    // The agent's own provider id, decoded from its opaque value — `deepseek-official`, not `deepseek`,
    // which is the name a catalogue list would have got wrong.
    expect([...picker.options][1]?.value).toBe("deepseek-official/deepseek-v4-flash");
    expect(screen.getByText(/models DeepSeek Harness listed when EnvoyDev last opened a session/)).toBeTruthy();
    // The free-text instruction is gone, because there is no longer a field to type into.
    expect(screen.queryByText(/publishes its models only inside a running session/)).toBeNull();
  });
});

/* ────────────────────────────── the pre-flight probe, on screen ────────────────────────────── */

/**
 * The four states of the probe, rendered.
 *
 * `composer-controls.test.ts` proves the *decision*; this proves the decision reaches the screen and that
 * the pane's own state machine — ask once, keep the answer against the agent, never re-ask on a re-render —
 * behaves. The distinction matters here more than usual: the failure mode being guarded against is a control
 * that looks like it knows something it does not, and only a render can show that.
 */
describe("asking the agent what it offers, before the first run", () => {
  /**
   * What the daemon puts on the wire for one of the two answers that are not a list.
   *
   * Built with `withMessageRef`, which is what `keyed()` wraps on the daemon's side, so the string here is
   * the shape the window actually receives — key marker and all — rather than a hand-written approximation
   * of it.
   */
  const daemonSaid = (key: string, sentence: string, values: Record<string, string | number>): string =>
    withMessageRef(sentence, { key, values });

  it("asks by itself, and says what the ask costs while it runs", async () => {
    let release: (answer: {
      ok: true;
      outcome: "none";
      detail: string;
    }) => void = () => undefined;
    const ask = vi.fn(
      () =>
        new Promise<{ ok: true; outcome: "none"; detail: string }>((resolve) => {
          release = resolve;
        }),
    );

    renderPane([], {
      task: { ...task, harness: "deepseek-harness", model: undefined },
      harnesses: [harnessFor("deepseek-harness")],
      probeSupported: true,
      onProbeAgent: ask,
    });

    // The composer asks without being pressed: the agent publishes its options only inside a session, and
    // making the user find a button for our ignorance is the product rule this row exists to break.
    await waitFor(() => expect(ask).toHaveBeenCalledTimes(1));
    expect(ask).toHaveBeenCalledWith("deepseek-harness", { force: false });

    // **The state the brief names.** While the probe runs there is no list — and the control says *that*,
    // including what it costs, instead of showing an empty picker as if the agent had none.
    expect(screen.getByText(/Asking DeepSeek Harness what it offers/)).toBeTruthy();
    expect(screen.getByText(/starts it, asks, and closes it again/)).toBeTruthy();
    // And the one button on screen is disabled while it runs rather than inviting a second process.
    const button = screen.getByRole("button", { name: /Ask DeepSeek Harness again/ });
    expect((button as HTMLButtonElement).disabled).toBe(true);

    release({
      ok: true,
      outcome: "none",
      detail: daemonSaid(
        "task.composer.probe.none",
        "DeepSeek Harness answered and published nothing to choose from, so there is still no list here — type a value it documents, or pick one after the first run.",
        { agent: "DeepSeek Harness" },
      ),
    });

    // **A fact about the agent, in the daemon's words, in the user's language.** Rendered through the key
    // the daemon sent — not the English sentence it also sent — which is what keeps a German window German
    // when the sentence came from another process.
    await waitFor(() =>
      expect(
        screen.getByText(/answered and published nothing to choose from, so there is still no list here/),
      ).toBeTruthy(),
    );
    // The second ask is offered, and it is the deliberate one.
    expect(screen.getByRole("button", { name: /Ask DeepSeek Harness again/ })).toBeTruthy();
  });

  it("says it could not ask, and never reports that as the agent publishing nothing", async () => {
    const ask = vi.fn(async () => ({
      ok: false as const,
      message: "The daemon does not know coder.probeSessionOptions.",
      key: "error.daemonTooOld" as const,
      values: { method: "coder.probeSessionOptions" },
    }));

    renderPane([], {
      task: { ...task, harness: "deepseek-harness", model: undefined },
      harnesses: [harnessFor("deepseek-harness")],
      probeSupported: true,
      onProbeAgent: ask,
    });

    // A failed *call* is the same statement to a user as an agent we could not reach, and the refusal
    // already carries its own key — so the window renders it rather than composing a second sentence.
    await waitFor(() => expect(screen.getByText(/daemon.*does not know coder\.probeSessionOptions/)).toBeTruthy());
    expect(screen.queryByText(/answered and published nothing/)).toBeNull();
  });

  it("asks a second time only when pressed, and then with force", async () => {
    const ask = vi.fn(async () => ({
      ok: true as const,
      outcome: "unreachable" as const,
      detail: daemonSaid(
        "task.composer.probe.failed",
        "EnvoyDev could not ask DeepSeek Harness what it offers: spawn ENOENT Nothing you see has changed.",
        { agent: "DeepSeek Harness", reason: "spawn ENOENT" },
      ),
    }));

    renderPane([], {
      task: { ...task, harness: "deepseek-harness", model: undefined },
      harnesses: [harnessFor("deepseek-harness")],
      probeSupported: true,
      onProbeAgent: ask,
    });

    await waitFor(() => expect(ask).toHaveBeenCalledTimes(1));
    expect(screen.getByText(/could not ask DeepSeek Harness what it offers/)).toBeTruthy();

    // A re-render — the transcript, a keystroke — must not ask again: the answer is already here.
    fireEvent.change(screen.getByLabelText("Message the agent"), { target: { value: "hello" } });
    await waitFor(() => expect(ask).toHaveBeenCalledTimes(1));

    // The user pressing the button does, and it forces: the daemon's cache must not answer a press.
    fireEvent.click(screen.getByRole("button", { name: /Ask DeepSeek Harness again/ }));
    await waitFor(() => expect(ask).toHaveBeenCalledTimes(2));
    expect(ask).toHaveBeenLastCalledWith("deepseek-harness", { force: true });
  });

  it("offers nothing to press for an agent whose options the catalogue already answers", async () => {
    const ask = vi.fn();
    renderPane([], {
      // `envoy-harness`: a model list published in its own source, and no thought-level surface at all —
      // so a probe would spend a process to learn nothing, and the pane does not offer one.
      task: { ...task, harness: "envoy-harness" },
      harnesses: [harnessFor("envoy-harness")],
      probeSupported: true,
      onProbeAgent: ask,
    });

    expect(screen.queryByRole("button", { name: /Ask Envoy Harness/ })).toBeNull();
    expect(ask).not.toHaveBeenCalled();
  });

  it("offers nothing either when the daemon is an older build than this window", async () => {
    const ask = vi.fn();
    renderPane([], {
      task: { ...task, harness: "deepseek-harness", model: undefined },
      harnesses: [harnessFor("deepseek-harness")],
      // `coder.hello` did not list the method: this window is attached to a daemon that predates it (the
      // shell attaches to whichever build owns the port). No button, rather than one that comes back
      // "Method not found" — the global version-skew notice is the sentence for that.
      probeSupported: false,
      onProbeAgent: ask,
    });

    expect(screen.queryByRole("button", { name: /Ask DeepSeek Harness/ })).toBeNull();
    expect(ask).not.toHaveBeenCalled();
  });
});

describe("fast and plan", () => {
  it("shows Codex Plan (not unwired Fast), flips it, and uses Work/Plan for Envoy", () => {
    const onToggleFeature = vi.fn();
    const shown = renderPane([], {
      task: { ...task, harness: "codex", model: "gpt-5.5" },
      onToggleFeature,
    });
    // Fast has no ACP wire — hide rather than show a dead toggle (Wave 3B).
    expect(screen.queryByRole("button", { name: "Toggle fast mode" })).toBeNull();
    const plan = screen.getByRole("button", { name: "Toggle plan mode" });
    expect(plan.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(plan);
    expect(onToggleFeature).toHaveBeenCalledWith("plan_mode", true);
    expect(plan.getAttribute("aria-pressed")).toBe("true");
    shown.unmount();

    onToggleFeature.mockClear();
    renderPane([], { task: { ...task, harness: "envoy-harness" }, onToggleFeature });
    expect(screen.queryByRole("button", { name: "Toggle plan mode" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Toggle fast mode" })).toBeNull();
    const work = screen.getByLabelText("Work") as HTMLSelectElement;
    expect([...work.options].map((option) => option.textContent)).toEqual(["Agent", "Plan"]);
    expect(work.value).toBe("agent");
    fireEvent.change(work, { target: { value: "plan" } });
    expect(onToggleFeature).toHaveBeenCalledWith("plan_mode", true);
  });
});

describe("attachments", () => {
  function chooseFile(kind: "file" | "image", file: File): void {
    const input = document.querySelector(`input[data-attach="${kind}"]`) as HTMLInputElement;
    Object.defineProperty(input, "files", { configurable: true, value: [file] });
    fireEvent.change(input);
  }

  it("shows a file above the field and sends it with the message", async () => {
    const pane = renderPane([]);
    chooseFile("file", new File(["export const n = 1;\n"], "lib.ts", { type: "text/plain" }));

    expect(await screen.findByText("lib.ts")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(pane.onSend).toHaveBeenCalledWith(
      expect.stringContaining("export const n = 1;"),
      "queue",
    );
    const sent = pane.onSend.mock.calls[0]?.[0] as string;
    expect(sent.startsWith("Attached: lib.ts")).toBe(true);
  });

  it("sends a picture even when the field is empty, and a removed pill is not sent", async () => {
    const pane = renderPane([]);
    const file = new File([Uint8Array.from([1, 2, 3])], "shot.png", { type: "image/png" });
    chooseFile("image", file);

    expect(await screen.findByText("shot.png")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Remove shot.png" }));
    expect(screen.queryByText("shot.png")).toBeNull();
    expect(screen.queryByRole("button", { name: "Send" })).toBeNull();

    chooseFile("image", file);
    expect(await screen.findByText("shot.png")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(pane.onSend.mock.calls[0]?.[0]).toContain("Look at the attached image.");
    expect(pane.onSend.mock.calls[0]?.[2]).toEqual([
      expect.objectContaining({ mimeType: "image/png" }),
    ]);
  });
});

// **The pane no longer removes a task, and the two tests that used to live here moved rather than
// died.** The control is the task's own row in the rail (`sidebar.test.tsx`, "a task's row menu"), which
// is the surface the action changes: the row is what leaves. What those two tests encoded — *ask before
// removing, and Cancel removes nothing* — is asserted there, against the same `task.remove.*` copy this
// header used to render. There is deliberately nothing to assert here: a pane that removed a task would
// be a second control for one destructive action, which is the thing the move was made to avoid.

describe("Review changes (envoy-harness only)", () => {
  it("hides the control for DeepSeek even when a callback is offered", () => {
    renderPane([], {
      harnesses: [harnessFor("deepseek-harness")],
      onReviewChanges: vi.fn(),
    });
    expect(screen.queryByTestId("composer-review-changes")).toBeNull();
    expect(screen.queryByTestId("composer-review-staged")).toBeNull();
  });

  it("hides the control for Cursor — catalogue sessionReview is false", () => {
    const cursor: HarnessSummary = {
      ...harnessFor("deepseek-harness"),
      id: "cursor",
      label: "Cursor",
      capabilities: {
        ...harnessFor("deepseek-harness").capabilities,
        sessionReview: false,
        sessionSteer: false,
      },
    };
    renderPane([], {
      task: { ...task, harness: "cursor" },
      harnesses: [cursor],
      onReviewChanges: vi.fn(),
    });
    expect(screen.queryByTestId("composer-review-changes")).toBeNull();
  });

  it("shows Review changes for Envoy Harness and passes staged", async () => {
    const onReviewChanges = vi.fn(async () => undefined);
    renderPane([], {
      task: { ...task, harness: "envoy-harness", status: "idle", runId: undefined },
      runLive: false,
      harnesses: [harnessFor("envoy-harness")],
      onReviewChanges,
    });
    const button = screen.getByTestId("composer-review-changes");
    expect(button).toBeTruthy();
    expect(screen.getByTestId("composer-review-staged")).toBeTruthy();

    fireEvent.click(button);
    await waitFor(() => expect(onReviewChanges).toHaveBeenCalledWith(undefined));

    fireEvent.click(screen.getByTestId("composer-review-staged"));
    fireEvent.click(screen.getByTestId("composer-review-changes"));
    await waitFor(() => expect(onReviewChanges).toHaveBeenCalledWith({ staged: true }));
  });

  it("stays hidden for Envoy Harness when the window has no review path", () => {
    renderPane([], {
      task: { ...task, harness: "envoy-harness" },
      harnesses: [harnessFor("envoy-harness")],
    });
    expect(screen.queryByTestId("composer-review-changes")).toBeNull();
  });
});
