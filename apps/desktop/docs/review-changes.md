# Review changes (Envoy Harness only)

EnvoyDev’s **Review changes** control calls the harness peer’s ACP `session/review`
(REPL `/review` parity). It does **not** reimplement a reviewer LLM, Autofix, or GitHub
Bugbot. The window shows the control only when the task harness is `envoy-harness` and the
catalogue advertises `capabilities.sessionReview`.

## Peer source

Cited against envoy-harness **0.3.0** (`ad5cf9f`):

- ACP method: `../envoy-harness/packages/envoy-harness/src/protocol/acp-server.ts:572`
  (`session/review`)
- Backend: `.../src/protocol/agent-backend.ts:798` `sessionReview`
- Diff + model: `.../src/protocol/session-ops.ts:204` `runSessionReview`
  (`git diff` / `git diff --cached`; empty → `"no changes to review"` at `:215`)

## Product path

1. UI → `coder.reviewChanges` `{ taskId, staged? }`
2. Daemon: if a **live idle** ACP session already exists for the task (e.g. auth-tax
   keep-alive), call `session/review` on it; otherwise open a **short-lived one-shot**
   session, record findings, and tear down. Production `envoy-harness` has no
   `authMethodId` keep-alive, so the one-shot path is the usual case.
3. Findings return as a single markdown string and are recorded as `run.output`

One-shot review runs are `reviewOnly` (no `drive()` loop): `send` refuses rather than
queueing into a surrogate that would discard the message, and **Stop** finishes the run as
cancelled (so a late review cannot rewrite it to `done`). The task’s conversation `runId`
is restored after the review so reload/resume stay on the real chat; the review slice
remains in history via `rememberRun`. Live keep-alive sets `reviewInFlight` so
`session/review` and `session/prompt` cannot overlap, and idle teardown waits until review
clears.

Other catalogued agents keep their own review tools; EnvoyDev stays silent for them.
