# UI polish — composer, feedback, transcript (DSH-inspired)

**Authority for six polish slices.** Parent laws: [`envoydev-ui.md`](envoydev-ui.md).
Tokens: [`design-tokens.md`](design-tokens.md) (`apps/desktop/src/design/tokens.css`).
Agent judgment: [`.cursor/skills/envoydev-ui-ux/SKILL.md`](../.cursor/skills/envoydev-ui-ux/SKILL.md).

Inspired by DeepSeek Harness’s web client feel (composer takeover, inert field, toast lifetime,
typed tool cards, empty hero). **Not** a port: no Cordis, slots, `/api/remote.mux`, or `--dsw-*`.

**Scope defaults**

| Default | Why |
|---|---|
| Desktop window first | Phone stays a thin client; no new Flutter toast stack in this pass |
| Keep EnvoyDev `--*` tokens and weight/size scales | Settings titles may use 600; do not adopt DSH’s 500 cap |
| Approvals capability-gated | Never invent a PermissionDock modal |
| Send-while-running = **queue** | Desktop queues by default; Shift/Alt steers once. Steer preference stays for mobile / other clients |

---

## 0. Baseline → target

| Area | Baseline | Target |
|---|---|---|
| Approvals | `ApprovalCard` in transcript; composer placeholder when pending | Composer **takeover** owns the decision; transcript keeps history |
| Running send | Field mounted; always queues; weak chrome | Status line: “Will send when this turn finishes” |
| Ephemeral feedback | Local `notice` dies with Settings/sheet | Shell **toast** outlives the pane |
| Markdown | Block-split + paced reveal already freeze finished blocks | Keep; verify no remount of finished blocks |
| Tools | Name + raw `<pre>` | Typed cards (read / edit / shell) + generic fallback |
| Empty task | Sparse `transcript__empty` | Hero: title, one line, suggestion CTAs; composer stays |

```text
┌─ transcript ─────────────────────────────────────┐
│  … tool row …                                    │
│  ApprovalCard (answered / history)               │
└──────────────────────────────────────────────────┘
┌─ composer ───────────────────────────────────────┐
│  [queue status] or [ApprovalTakeover]            │
│  textarea (inert while approval)                 │
│  toolbar … [Send]                                │
└──────────────────────────────────────────────────┘
```

---

## 1. Composer takeover for approvals

**Rule:** Exactly one pending human decision owns the composer chrome.

When `transcript.pendingApprovalId` is set and the agent’s `capabilities.approvals` is true:

1. Render **`ApprovalTakeover`** in the composer card — same headline, detail, and `ApprovalChoices`
   as today’s card (daemon-authored question via `localizeText`).
2. Keep an **`ApprovalCard`** in the transcript for history; once answered it stays as `answered`.
3. Auto-scroll the transcript so the related tool row is in view when takeover appears.
4. Keep the textarea **mounted but inert** (disabled / `aria-disabled`) so draft text survives.
5. No window modal. No second competing dock.

When the agent cannot do approvals, do not show takeover.

**Copy:** Headline first (user language), detail second, developer fields last and small
([`envoydev-ui.md`](envoydev-ui.md) §6). Long `ask_user` prompts are split into that headline plus a
scrollable markdown body (daemon `splitAskPrompt`); answer actions stay pinned under the scroll
region on desktop takeover and mobile sticky chrome.

**Files:** `apps/desktop/src/components/TaskPane.tsx`,
`apps/desktop/src/components/ApprovalChoices.tsx`,
`apps/desktop/src/daemon/ask-prompt.ts`,
`apps/desktop/src/styles.css` (composer / approval),
`apps/mobile/lib/widgets/transcript_row.dart`.

---

## 2. Queue + inert composer

**Rule:** The field is always mounted. While `running && !approvalOpen`:

* Show one status line above the field: **Will send when this turn finishes.**
* Send stays enabled; submit uses `onSend(..., "queue")` by default.
* **One-shot steer:** Shift-click Send or Alt+Enter sends `mode: "steer"` for that press only.
* Placeholders already distinguish idle / running / approval — keep them honest.
* Cancel stays a single stop control (header today).

**Steer** remains on the wire (`coder.sendToRun { mode: "steer" }`) for mobile and other clients
that expose a preference. The desktop window does **not** show a Queue/Steer Settings picker.

**Files:** `TaskPane.tsx`, optionally helpers in `composer/controls.ts`, i18n keys under
`task.composer.*`.

---

## 3. Toast host that outlives the pane

### Feedback lifetime

| Lifetime | Surface | Examples |
|---|---|---|
| Outlives closing Settings / sheet; auto-dismiss ~4s | Shell **toast** on `CoderApp` | Invite copied; rail/composer write refusals; window read / daemon-skew failures |
| Tied to a form / control | In-place notice beside the control | Settings row / FixRunner / palette / attachment validation |
| Durable “cannot load” (not a strip) | Connection chip + empty rail copy | Disconnect reason; `state.error` feeding empty-state text only |

**Rules**

* Toast = transient success or failure (including write refusals and window read failures). Never pending states.
* No top **banner** strip and no sticky composer/rail error line — those stuck until dismiss / unrelated success.
* Form-tied refusals (settings, palette, FixRunner) stay in-place beside the control.
* Toast state lives in the shell (`shell-toast` module), not in a panel’s local state that dies on unmount.
* Report success and failure; do not toast “still working”.

**Files:** `CoderApp.tsx`, `coderStore.ts` (or small `shell-toast` module), migrate ephemeral
Teams / settings copy that currently dies with the panel.

---

## 4. Streaming markdown / tool-card polish

### Markdown

Keep `splitMarkdownBlocks` + `useRevealedText` + memoized block parse
(`apps/desktop/src/components/markdown/`). Finished blocks must not remount while the live tail
streams. No stack change — tests guard the freeze.

### Tool cards

Client derives presentation from existing transcript `tool` / `tools` entries
(`state/transcript.ts`, `state/tool-buckets.ts`). No new session-log kinds for “how to draw”.

| Kind | Presentation |
|---|---|
| read / search | Path + short excerpt |
| edit / write | Path + diff / change summary |
| shell | Command line + exit / status |
| unknown | Today’s name + summarized pre (**fallback**) |

Unknown or malformed tool data always falls back to the generic form.

**Files:** `TaskPane.tsx` `ToolRow`, new small presenters under
`apps/desktop/src/components/tools/` if size demands a split.

---

## 5. Empty project / task hero

**Task with no messages:** Hero in the transcript region — one title, one supporting line
(shortened `cwd`), suggestion chips as CTAs that fill the composer (do not auto-send). Composer
stays the bottom plane. No cards in the hero.

**No project selected:** Rail empty teaching copy unchanged; pane may show a short “Add a project”
hero with one CTA (reuse empty-draft behaviour in `CoderApp`). Not a dashboard.

**Files:** `TaskPane.tsx` empty branch, related CSS / i18n; optionally `CoderApp` empty pane.

---

## 6. UX skill

[`.cursor/skills/envoydev-ui-ux/SKILL.md`](../.cursor/skills/envoydev-ui-ux/SKILL.md) — judgment for
product-visible desktop UI: reuse, tokens, toast vs notice vs strip, overlays, loading, platform
clearance, family copy order. Explicit non-import of DSH Cordis / `--dsw-*`.

---

## Implementation order

1. Docs + skill (this document + skill + `envoydev-ui.md` patches)
2. Toast host
3. Approval takeover + queue status chrome
4. Empty hero
5. Typed tool cards

Each phase: tests for the new surface; keep new modules under ~500 lines.

---

## Non-goals

* Cordis / slot architecture, DSH Remote mux, workspace-centric IA
* Restoring a Queue/Steer dropdown
* Mobile Flutter toast redesign in the same pass
* Changing ACP permission protocol or inventing capabilities the agent does not advertise
