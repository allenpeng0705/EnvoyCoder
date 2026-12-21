# Superagent control plane for EnvoyDev

**Status:** partially implemented (Phase 1–3 host path + Phase 4 manual GitHub observe poll; continuous Source / subscriptions still future)  
**Audience:** EnvoyCoder / envoy-harness maintainers  
**Sources:** sibling research prototype `../dsh-superagent-prototype` (esp. `docs/000–007`), this repo’s control-plane role (`README.md`, `AGENTS.md`), envoy-harness as ACP peer.

### Suitability review (EnvoyDev)

| Question | Answer |
| --- | --- |
| Fit EnvoyDev? | **Yes, as an additive control-plane layer** — same daemon/ACP host model; do not replace Tasks or team jobs |
| Existing team design? | **Yes, different kind of “team”** — see §15 |
| All coding agents? | **Workers via any ACP agent EnvoyDev already drives**; richness follows `capabilities`. Router may be host-side or a capable agent — not harness-only |

This document explains **what** DeepSeek’s dsh-superagent is doing, **why** it matters for Envoy, and a **full Envoy-shaped design** we could grow into—without adopting Cordis, GitHub/Feishu hardwiring, or “run without approvals.”

---

## 1. The problem in plain language

Today EnvoyDev is excellent at **one human ↔ one agent session**:

- You open a task, pick an agent, send a prompt.
- The daemon runs ACP, paints the transcript, asks for approvals, supports plan-first, continue/compact.

What it is *not* yet is a **team-scoped proactive agent** that:

- listens to work arriving from outside (Issues, PRs, chat),
- decides **whether it is allowed to start**,
- keeps a durable **work item** that outlives any one model session,
- only interrupts a person when they must decide or review,
- can run several work items with clear ownership and priority for human follow-ups.

DeepSeek published a research prototype that solves exactly that layer **on top of** DeepSeek Harness. Envoy already owns the right **product shell** (daemon, tasks, UI, protocol). The opportunity is to learn their **control-plane domain**, not to import their runtime.

---

## 2. Principles we keep (from their philosophy)

From `dsh-superagent-prototype/docs/000-philosophy.md`, restated for Envoy:

1. **Minimize human attention.** Every notification, question, and panel row must earn its cost.
2. **Act only when asked, or when a written rule allows.** Proactive work starts narrow (record-only), then widens.
3. **Speak only when a person must act or can use a result.** Quiet while working; structured questions when blocked.
4. **Few concepts.** Prefer attributes and prompts over new entity types.
5. **Honest status.** Blocked is blocked; drafts are unfinished; never infer “waiting on human” from free text.

EnvoyDev already shares some of this (headline-first UI, capability honesty, plan-review as a structured ask). The design below extends that discipline to **multi-work, channel-driven** operation.

---

## 3. Two layers (do not confuse them)

```mermaid
flowchart TB
  subgraph channels [Outside world — optional Sources]
    GH[GitHub / other Sources]
  end

  subgraph envoy [EnvoyDev control plane — this design]
    Eng[Work Engine]
    Store[(EnvoyDev state)]
    UI[Desktop / Mobile / Attention panel]
    Daemon[Daemon ACP host]
  end

  subgraph runtime [Agent runtime — peer, unchanged ownership]
    EH[envoy-harness ACP]
    Other[Other ACP agents]
  end

  GH -->|Triggers| Eng
  Eng --> Store
  Eng -->|Assignments / Inputs| Daemon
  Daemon -->|session/prompt, permissions| EH
  Daemon --> Other
  Eng --> UI
  Daemon --> UI
```

| Layer | Owner today | Superagent addition |
| --- | --- | --- |
| **Control plane** | EnvoyCoder (daemon, protocol, UI, task store) | Work Engine: authorize, tickets, stages, attention, outbox |
| **Agent runtime** | envoy-harness (and other ACP agents) | Still: loop, tools, plan mode, permissions, compaction |
| **Channels** | (none as first-class) | Pluggable Sources (start with none / manual; GitHub later) |

**Rule:** The Engine never calls the model directly. The harness never owns Ticket authorization. EnvoyDev’s daemon remains the only ACP host UI talks to.

---

## 4. Concept map (prototype → Envoy)

Use Envoy words in product UI; keep prototype words in this design for traceability.

| Prototype | Envoy-shaped name | Meaning |
| --- | --- | --- |
| Source | **Source** | Stream of external events (GitHub, later others). Optional at first. |
| Trigger | **Trigger** | One immutable inbound event |
| Thread | **Conversation** | Ordered Triggers that belong together (e.g. one Issue + comments) |
| Eval | **Triage** | Gate + assessment → Decision |
| Mandate | **Mandate** | What accept granted (policy version, scope, strength) |
| Ticket | **Work item** (internal: Ticket) | Authorized unit of work; owns stage and reports |
| Assignment | **Assignment** | Binding of a Ticket to one agent run / session |
| Subscription | **Subscription** | Ticket listens to Conversations for follow-ups |
| Report | **Report** | Structured executor status (`progress` … `failed`) |
| Attention | **Attention** | One concrete question waiting on a person |
| Main Session | **Router agent** | Short-lived / lean ACP session for triage only |
| Executor Session | **Worker agent** | One ACP session (+ workspace) per Ticket |
| Effects / Outbox | **Effects** | Post-commit side effects (launch, deliver, reply) |
| Panel | **Attention view** | UI surface: only what needs a person |

Existing Envoy **Task** stays the user’s project-scoped chat container. A Ticket may **link** to a Task (or create one) when work is interactive in the window; proactive work can exist as Ticket-first with a Task created on demand.

---

## 5. End-to-end flow (how work moves)

```mermaid
flowchart LR
  A[Source emits Trigger] --> B[Intake: store once]
  B --> C{Subscribed Ticket owns it?}
  C -->|yes, human follow-up| D[Fan-out to Ticket as Input]
  C -->|no| E[Queue Triage on Conversation]
  E --> F[Gate: strength / admission]
  F --> G[Assessment: router agent]
  G --> H{Decision}
  H -->|accept| I[Create Ticket + Mandate + Assignment]
  H -->|ignore / stop| J[Record only]
  I --> K[Effect: launch worker]
  K --> L[Worker Reports]
  L --> M[Ticket stage]
  M --> N{Needs person?}
  N -->|yes| O[Attention view]
  N -->|no| P[Quiet / continue]
```

### 5.1 Intake

- Every Trigger is stored **once** (idempotent). Duplicates do not create duplicate Tickets.
- If a live Ticket **subscribes** to the Conversation and the Trigger is a person’s follow-up, it fans out as **Input** to that Ticket—**no new Triage** (authority stays the Mandate).
- Otherwise the Trigger queues for **Triage**.

### 5.2 Triage = Gate + Assessment

**Gate (deterministic, no model):**

- Who may ask (allow list / admission table per Source).
- Strength: `explicit` (addressed the agent, or allow-listed follow-up) vs `inferred` (candidate only).
- Accept mode: `off` | `observe` (record “would accept”) | `auto`.

**Assessment (model, Router agent):**

- Only for candidates that pass the gate.
- Decisions: `accept` | `attach` (to existing Ticket) | `ignore` | `stop`.
- Inferred accepts require assessment; explicit may short-path under policy.

**Accept is atomic:** Ticket + Mandate + first Assignment + Subscriptions + acknowledgement effect.

### 5.3 Execution

- Worker gets its own ACP session and workspace directory (prepare command optional: e.g. `git worktree`).
- Worker tools are **role-scoped** (full work tools). Router tools are **lean** (read triage graph, decide, no long shells).
- Worker emits **structured Reports**, not prose status:

| Report | Meaning |
| --- | --- |
| `progress` | Still working; optional note |
| `waiting` | Turn idle; may wake on Trigger |
| `ready` | Result ready for human review |
| `blocked` | Needs a decision (pairs with Attention) |
| `failed` | Cannot continue without retry / human |
| `dropped` | Nothing useful to do |

### 5.4 Ticket stage (derived, not free text)

First matching row wins (same idea as prototype `docs/003-execution.md`):

| Stage | When | Attention view label |
| --- | --- | --- |
| `person/delivery` | Input delivery to worker failed | Input undelivered |
| `person/answer` | Open Attention | Awaiting answer |
| `person/review` | Latest Report `ready` | Awaiting review |
| `person/blocked` | Latest `blocked`/`failed`, no human message since | Blocked / Failed |
| `working/queued` | No assignment or pending launch | Queued |
| `idle` | Latest `waiting` or assignment ended | Waiting |
| `working` | Else | Working |

**`person/*` means the product must surface the Ticket.** Healthy `working` / `idle` takes little or no space.

---

## 6. Envoy architecture (modules)

```mermaid
flowchart TB
  subgraph packages [packages — proposed]
    WM["@envoydev/work-model\nTicket, Mandate, Report, Stage"]
    WP["protocol additions\nwork.* RPC + events"]
  end

  subgraph daemon [apps/desktop daemon]
    Eng[WorkEngine]
    Eff[Effects runner]
    Src[Source adapters]
    Runs[Existing RunManager]
  end

  subgraph ui [UI]
    Att[Attention view]
    Task[Existing TaskPane]
  end

  WM --> Eng
  WP --> Eng
  Src --> Eng
  Eng --> Eff
  Eff -->|startRun / sendToRun| Runs
  Eng --> Att
  Runs --> Task
```

### 6.1 `@envoydev/work-model` (pure domain)

- Types + pure functions: `ticketStage`, `waitsForPerson`, gate helpers.
- **No I/O.** All writes go through Engine transactions in the daemon.
- Heavy unit tests (prototype’s `tests/core-engine.spec.ts` style).

### 6.2 `WorkEngine` (daemon)

Single writer of Triggers, Conversations, Decisions, Tickets, Assignments.

Patterns to copy:

- **Synchronous domain commands** inside one DB/state transaction.
- Ports enqueue **Effects**; adapters run **after commit**.
- Role-narrowed façades: Sources / Router / Worker / People / Settings see different methods.

### 6.3 Effects (outbox)

Effect kinds (minimum set):

| Effect | After commit does |
| --- | --- |
| `launch` | Ensure Task (optional), `startRun` with worker framing + cwd |
| `deliver` | Idempotent `sendToRun` / queue Inputs into live session |
| `assess` | Start/steer Router session for pending Triage |
| `reply` | Source-specific outbound (comment, etc.) when Sources exist |
| `notify` | Raise Attention / desktop notice for `person/*` stages |

**Idempotent delivery:** each Input has an id; delivery receipts survive restart (prototype `AgentDelivery`). Maps cleanly onto Envoy’s queue/steer and reconnect.

### 6.4 Router vs Worker (envoy-harness)

Do **not** embed Cordis presets. Express the same idea with **Envoy catalog + harness modes/tools**:

| Role | Harness posture | Envoy responsibility |
| --- | --- | --- |
| Router | Small tool set; no long foreground shell; no plan mode needed | Triage tools as host-provided ACP tools or structured prompts + RPC |
| Worker | Normal coding tools; plan mode **allowed** when task is large | Existing plan-first / plan-review UX |
| Subagent | Optional trimmed child (future) | Harness `task` tool; Ticket still owns Reports |

Envoy keeps **approvals honest**: workers use real `session/request_permission` when the agent advertises approvals—unlike the prototype’s “no approval as OS user” trust model.

### 6.5 Concurrency

- Cap concurrent worker Assignments (config).
- **One extra slot** reserved for human follow-up / status wake so new launches cannot starve a person continuing a Ticket (prototype §Concurrency).

### 6.6 Policy

Versioned document:

- Allow lists / admission (per Source, when present).
- Accept mode `off | observe | auto`.
- Scope rules (what kinds of work may be accepted).

Mandate records **policy version**. On policy change: notify live Tickets; revalidate Mandate on resume; **do not** mass-cancel mid-work.

---

## 7. How this meets today’s EnvoyDev UX

| Today | With Work Engine |
| --- | --- |
| Task list / rail | Unchanged for interactive chats |
| TaskPane transcript | Worker Assignment streams here when linked |
| Plan-first / Implement | Worker path only; Router never plan-gates triage |
| Approval takeover | Unchanged for tool permissions |
| **New: Attention view** | Tickets in `person/*` stages, one question at a time |
| Settings | Policy + Sources + concurrency (few settings; prompts for soft behavior) |

**Attention view rules** (from prototype panel doctrine):

1. Sort by “needs me now” first.
2. One concrete question (Attention), not a wall of logs.
3. Healthy working Tickets collapsed or absent.
4. Actions: Answer, Retry, Stop, Open Task, Re-triage.

---

## 8. Protocol sketch (capabilities honesty)

Add only what the surface can actually do. Illustrative—not frozen wire names:

```
work.listTickets        → tickets with stage, attention?, linked taskId?
work.getTicket          → full read model
work.answerAttention    → { ticketId, text | optionId }
work.retryTicket
work.stopTicket
work.reevaluateTrigger  → (when Sources exist)

Events (or polled read models):
  work.ticket-changed   → id, stage, report?, attention?
```

Router/Worker **host tools** (if exposed into ACP sessions) must be declared in catalog capabilities so UI never invents controls.

---

## 9. Phased delivery (how we actually build this)

### Phase 0 — Design lock (this doc)

Agree boundaries: Engine in EnvoyDev; harness stays ACP peer; no Cordis.

### Phase 1 — Ticket + Report without Sources (“manual superagent”)

- Create Ticket from an existing Task (“promote to work item”) or “New work item” with a Mandate = “user asked in UI” (explicit).
- Worker Assignment = today’s `startRun`.
- Worker (or host adapter) records structured Reports (even if initially host-inferred from plan-review / run.ended).
- Attention view for `ready` / `blocked` / `failed`.
- **Value:** attention UX + stage machine without channel complexity.

### Phase 2 — Effects outbox + idempotent delivery

- Formalize launch/deliver/notify effects.
- Survive daemon restart without duplicate steers.
- Extra concurrency slot for human wake.

### Phase 3 — Router agent for triage (still no GitHub)

- Inbox of “candidate” items pasted or filed manually.
- Gate + observe/auto modes.
- Router session with lean tools calling `work.*` RPCs.

### Phase 4 — First Source (likely GitHub)

- Source plugin interface only; GitHub as first adapter.
- Triggers, Conversations, Subscriptions, Channel replies.
- Keep Source words out of core Engine (translate at boundary).

### Phase 5 — Hardening

- Policy versioning UX, Mandate revalidation, retention for Triggers.
- Mobile Attention parity.
- Metrics: attention cost (messages/day), time-to-ready, false accepts in observe mode.

---

## 10. What we explicitly will not copy

| Prototype choice | Why not |
| --- | --- |
| Cordis / `@deepseek-ai/dsh-*` bundle | Vendor lock-in; Envoy peers via ACP + EnvoyMesh |
| Workers without tool approvals | Violates capability honesty and safety posture |
| Plan mode banned for all sessions | Envoy wants plan-first for large **worker** tasks |
| `process.platform` in feature presets | Family rule: `@envoydev/platform` |
| GitHub/Feishu types inside core Engine | Coupling; Sources translate at the edge |
| Unbounded Trigger retention | Operational debt; add retention early |
| tmux/`dsh` process model | Envoy daemon + Tauri already own lifecycle |

---

## 11. Worked example (so the design is concrete)

1. (Phase 4) GitHub Source sees `@envoy-bot please fix the flaky test in auth`.
2. Intake stores Trigger; Conversation = that Issue thread.
3. Gate: author on allow list + mention → **explicit**.
4. Router assesses → **accept**, Mandate scope = “fix flaky auth test”, strength explicit.
5. Engine creates Ticket `T-184`, Assignment pending; Effect `launch` starts worker via ACP in a worktree.
6. Worker Reports `progress`, then `ready` with PR link (Channel reply effect).
7. Stage becomes `person/review`. Attention view shows **Awaiting review** with one action group: Merge guidance / Comment / Stop.
8. Human comments on the PR; Subscription fan-out delivers Input; stage → `working`; no new Triage.
9. PR merges; Source closes Conversation; Ticket ends `merged`; Subscriptions kept so a later human comment can resume under the same Mandate.

Phases 1–3 can simulate steps 4–8 with a Task-linked Ticket and no GitHub.

---

## 12. Success criteria

We will know this design is working when:

1. A person can see **only** Tickets that need them, in one place.
2. Status never depends on parsing assistant prose for “waiting on you.”
3. Human follow-ups never wait behind a queue of new proactive launches.
4. Restarting the daemon does not double-send steers or lose Attention.
5. envoy-harness remains swappable; another ACP agent can be a Worker if it meets capabilities.
6. Observe mode lets a team watch “would have accepted” before turning `auto` on.

---

## 13. Locked decisions

| Topic | Decision |
| --- | --- |
| Task ↔ Ticket | Ticket primary; **0..1 `taskId`**. Promote Task → Ticket. Many Tickets per project. |
| Reports Phase 1 | **Host-inferred** from run / plan-review events. No new harness tool yet. |
| Reports later | Optional `work.report` when the agent can expose it; never envoy-harness-only. |
| Router | **Phase 3:** host-side triage first; ACP router only if needed. |
| Storage | `<home>/EnvoyDev/work/` — not task JSON. |
| Policy Phase 1 | `off` \| `observe` \| `auto` (default **`observe`**). Product kill switch `enabled` defaults **false** until polish. `auto` creates Tickets only after Phase 3 triage (manual candidates / assessed inferred). |
| Agents | Any catalog ACP worker via `RunManager`; gate unattended on `capabilities.approvals`. |
| Sources | **Phase 4:** operator **`gh` CLI** first. |
| UI copy | User-facing **Work item**; protocol **Ticket**. |
| Lanes | Solo chat · Team jobs/collaboration · Work Engine — **do not merge** Tickets into JobSteps. |

---

## 14. Summary

dsh-superagent is a **proactive control plane**: authorize → durable work item → structured reports → attention-minimizing UI, sitting on a coding harness.

EnvoyDev grows the **same control plane** in Envoy vocabulary and ACP boundaries:

- **Work Engine + Tickets + Reports + Attention** in EnvoyCoder,
- workers via any ACP agent EnvoyDev already drives,
- **Sources** as optional edge adapters (Phase 4),
- **never** by forking DeepSeek’s Cordis bundle.

---

## 16. Phase milestones

### Phase 1 — Team-ready skeleton (no GitHub)

Promote/create Work items; Attention for `person/*`; policy settings (`observe` default); normal chat untouched.

### Phase 2 — Effects outbox

`launch` / `deliver` / `notify` with receipts; human-priority concurrency slot; restart-safe delivery.

### Phase 3 — Host triage

Manual candidate inbox; gate + observe/auto; host-side Decision → Ticket.

### Phase 4 — GitHub via `gh`

Source port + `gh` adapter. **Shipped:** Settings → Work → **Poll now**; opt-in automatic poll (`githubPollIntervalMs`, persisted repo); honest `{ ok, error, ackFailed? }` poll results; `@name` mention detection; Tickets from GitHub keep `externalRef`; observe records `would-accept`; auto creates a Ticket and posts an acknowledgement; Channel replies on `ready` / `blocked` / `failed` to the same Issue/PR thread.

**Still future:** full `WorkSource` plugin lifecycle / subscriptions / Conversation resume; GitHub App / OAuth.

---

## 15. Suitability vs existing EnvoyDev “team” surfaces

EnvoyDev **already has team-oriented design and code** — but it solves a **different problem** than Work Engine.

### 15.1 What exists today

| Surface | What it is | Evidence |
| --- | --- | --- |
| **Task collaboration (M5)** | Several participants on **one task** with roles `plan` / `implement` / `review` / `observe`; handoff between local agents or EnvoyDev peers | `TaskCollaboration` in `packages/protocol/src/domain.ts`; errors under `error.collaboration.*` |
| **Teams / Jobs / JobSteps** | Host a **team**, invite another EnvoyDev, run collaborative **steps** on the same Git project; share via Git, not the mesh | `coder.team*` RPCs, `apps/desktop/src/daemon/teams.ts`, UI `TeamsSection` / `TeamJobCreateSheet`, product copy on envoymesh.cn |
| **Paired homes / mesh** | Reach another machine’s daemon | Existing mesh pairing |

Referenced narrative doc `docs/envoydev-collaboration.md` is cited from protocol but may be absent from a thin checkout; the **wire model in `domain.ts` is the source of truth** here.

### 15.2 How Work Engine relates (complement, don’t replace)

| | Existing team jobs / collaboration | Work Engine (this design) |
| --- | --- | --- |
| Who coordinates | Humans + EnvoyDev peers assign roles / steps | Policy + triage; optional external Sources (GitHub…) |
| Unit of work | Task / JobStep | Ticket (authorized work item) |
| Interrupt style | Whoever is active on the task/job | Attention view: only `person/*` stages |
| Typical team | People + agents across machines | People + **one proactive agent identity** serving a repo/channel |

**Verdict:** Suitable for EnvoyDev **if** we treat Work Engine as a **third lane**:

1. Solo / normal task chat (today)  
2. Multi-participant collaboration & team jobs (today)  
3. Proactive authorized Tickets + Attention (proposed)

Do **not** merge Tickets into JobSteps without a separate design pass — overlapping words (“team”, “orchestrate”) will confuse the product.

### 15.3 All coding agents, or only envoy-harness?

**Control plane:** agent-agnostic (Engine lives in EnvoyDev).

**Worker execution:** any agent EnvoyDev already starts via ACP/`RunManager`, subject to honesty:

| Capability | If missing |
| --- | --- |
| Cancel | Weaker stop / slot recovery |
| Approvals | Host must not invent approval UI; policy may refuse “unattended worker” |
| Resume / session | Follow-up Inputs harder; more new Assignments |
| Structured Reports | Host infers coarse stage from `run.ended` / plan-review, or require a reporting tool |

**Router (triage):** preferably a **small host-side decision** or a lean ACP agent with a tiny tool set — not “must be envoy-harness.” Prefer agents that stay responsive (no long blocking shells).

**Plan-first / plan-review:** only for workers that support plan mode / ask_user the way EnvoyDev already remaps — same as today’s TaskPane.

So: **not envoy-harness-only**; **not magically equal** on every CLI. Catalog `capabilities` remain the gate.
