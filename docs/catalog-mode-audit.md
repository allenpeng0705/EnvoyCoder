# ACP catalogue — mode / asking control audit

**Sources:** each entry’s `installLink` in `packages/agent-catalog/src/acp-catalog.ts`, plus ACP
protocol docs and (where the product page was silent) the vendor’s public ACP source or tests.
**Rule:** EnvoyDev only enables a composer mode picker when a **fixed list of mode ids** is
documented (or schema-tested) for `session/set_mode` / equivalent. Vague “modes exist” or
“discover at runtime” is not enough. `session/set_policy { autoRun }` (Settings / stop-asking)
is Envoy Harness only unless a vendor documents that exact wire.

## Verdict key

| Verdict | Meaning |
|---|---|
| **wire** | Documented controllable mode ids — safe to record on the catalogue entry |
| **discover** | Agent advertises modes at session start; docs forbid hard-coding |
| **cli-flag** | Asking changed by launch flags / env, not session modes |
| **none** | No documented EnvoyDev-controllable modes |
| **policy** | Accepts Envoy-style `session/set_policy { autoRun }` (none of the catalogue today) |

## Shipped harnesses (reference — not this catalogue)

See `packages/agent-catalog/src/index.ts`. Envoy Harness = **policy** + permission modes;
DeepSeek / Claude / Codex / Cursor = **mode-only** via measured modes.

## Catalogue entries (38)

| id | Doc / evidence | Modes claimed | set_mode? | set_policy? | Verdict |
|---|---|---|---|---|---|
| `agoragentic-acp` | Marketing site | — | — | — | **none** |
| `amp-acp` | GitHub adapter README | — | — | — | **none** |
| `auggie` | Augment site | — | — | — | **none** (CLI env disables auto-update only) |
| `autohand` | Product CLI page | — | — | — | **none** |
| `cline` | cline.bot/cli | — | — | — | **none** |
| `codebuddy-code` | Product CLI page | — | — | — | **none** |
| `codewhale` | Product site | — | — | — | **none** |
| `cortex-code` | Snowflake docs | — | — | — | **none** |
| `corust-agent` | GitHub releases | — | — | — | **none** |
| `crow-cli` | Product site | — | — | — | **none** |
| `cursor` | Cursor CLI docs | Overlaps shipped harness | shipped | — | Use **built-in** `cursor` |
| `deepagents` | LangChain docs | — | — | — | **none** |
| `devin` | cli.devin.ai/docs | — | — | — | **none** |
| `dimcode` | dimcode.dev/docs/acp.html | Launch only | — | — | **none** |
| `dirac` | Product site | — | — | — | **none** |
| `factory-droid` | factory.ai CLI | — | — | — | **none** |
| `fast-agent` | [fast-agent.ai/acp](https://fast-agent.ai/acp/) | “Each defined Agent appears as a Mode” (user-defined, not fixed) | implied | — | **discover** / custom; `--no-permissions` is **cli-flag** |
| `gemini` | [geminicli.com ACP](https://geminicli.com/docs/cli/acp-mode/) + [PR #18891](https://github.com/google-gemini/gemini-cli/pull/18891) / `buildAvailableModes` | `default`, `auto_edit`, `yolo` (`plan` only when agent enables it — not hard-coded) | `setSessionMode` → `modeId` | — | **wire** |
| `gjc` | Product site | — | — | — | **cli-flag** (`GJC_ACP_PERMISSION_MODE=prompt` in recipe) |
| `glm-acp-agent` | npm/GitHub description | model switch, not ask-modes | — | — | **none** |
| `goose` | Product docs; ACP PRs | Goose *client* maps modes onto other agents; as *server*, mode change historically rejected | ambiguous | — | **discover** (do not hard-code) |
| `grok` | xAI docs | — | — | — | **none** |
| `hermes` | [Hermes ACP](https://hermes-agent.nousresearch.com/docs/user-guide/features/acp) | Approval *options* on cards; host may auto-answer | no fixed mode list | — | **none** (answer cards only) |
| `junie` | [Junie ACP](https://junie.jetbrains.com/docs/junie-cli-acp.html) | Launch `--acp` only | — | — | **none** |
| `kilo` | kilo.ai CLI docs | — | — | — | **none** |
| `kimi` | Moonshot kimi-code GitHub | — | — | — | **none** (needs deeper source read) |
| `kiro` | [kiro.dev ACP](https://kiro.dev/docs/cli/acp/) + [v3 migration](https://kiro.dev/docs/cli/v3/acp-migration/) | `session/set_mode` exists; docs say **do not hard-code** — read advertised modes (`vibe` only as example) | yes | — | **discover** |
| `minimax-code` | Product site | — | — | — | **none** |
| `minion-code` | GitHub | — | — | — | **none** |
| `mistral-vibe` | GitHub | — | — | — | **none** |
| `nova` | Portfolio page | — | — | — | **none** |
| `poolside` | poolside CLI docs | — | — | — | **none** |
| `qoder` | Product site | — | — | — | **none** |
| `qwen-code` | ACP schema + [integration test](https://github.com/QwenLM/qwen-code/blob/407a66c9/integration-tests/acp-integration.test.ts) | `default`, `auto-edit`, `yolo`, `plan` | `session/set_mode` `{ modeId }` | — | **wire** |
| `sigit` | GitHub | — | — | — | **none** |
| `stakpak` | Product site | — | — | — | **none** |
| `traecli` | Trae CLI docs | — | — | — | **none** |
| `vtcode` | Zed ACP guide (fetch empty / sparse) | — | — | — | **none** until source read |

## Enabled in EnvoyDev from this audit

| id | modeParam | Mode ids | Asking posture (from vendor wording) |
|---|---|---|---|
| `gemini` | `modeId` | `default`, `auto_edit`, `yolo` | default = prompts; auto_edit / yolo = fewer / no asks (`plan` omitted until live advertise) |
| `qwen-code` | `modeId` | `default`, `auto-edit`, `yolo`, `plan` | same pattern; yolo auto-approves tools |

**Wire lists** stay as citations for the composer *before* the first session. After
`session/new` (or `coder.probeSessionOptions`), live `modes.availableModes` replace the list when
non-empty — same observed-not-promised path as models/thinking.

**Discover** agents (`kiro`, `goose`, `fast-agent`, …) are marked `modesAtSession` in the catalogue:
no hard-coded mode ids; the picker stays on `kind: "session"` until a probe/run records
`availableModes`. Do not invent discover ids here.

**Providers after Ask / a run:** `coder.listProviders` may also carry observed `models` /
`thinking` (and `canSetModel` / `canSetThinking`) from that session’s `configOptions`. Still do not
invent catalogue wire modes — only cite fixed ids under **Enabled** above when evidence is solid.
