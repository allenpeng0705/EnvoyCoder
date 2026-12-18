/**
 * Which models each agent documents, and how a chosen one reaches it.
 *
 * ## Why this is a separate module
 *
 * The mode facts live on the entries in `index.ts` because a mode is *our* list of what an agent
 * declares — three ids, in the agent's order, with labels we wrote. A model is not that shape. It is a
 * list somebody else publishes (or an admission that nobody does), it needs a **provenance line per
 * agent** rather than one per entry, and it has a second question attached that the modes never had:
 * *how does the value get there?* Two agents answer that two different ways — one through argv, one
 * through the session the agent just opened — so the two facts belong next to each other and not
 * spread down a 900-line catalogue.
 *
 * ## The rule, and the mistake it exists to prevent
 *
 * **An empty list must never mean "you cannot set a model."** Those are different claims about
 * somebody else's product, and getting them backwards is the whole failure mode of this feature:
 *
 *   * `kind: "listed"` — the agent publishes the models it accepts; `options` is that list.
 *   * `kind: "free-text"` — the agent takes a model and publishes no list we can read. The composer
 *     shows a **text field**, because there is genuinely something to set.
 *   * `kind: "none"` — the agent takes no model at all. Only this one disables the control.
 *
 * `deepseek-harness` is the middle case, and it is the reason the middle case exists: it *does* report
 * a model list, but only inside the `session/new` response of a live session
 * (`../deepseek-harness/packages/acp/acp/README.md:76` — "opaque provider/model choices from the live
 * LLM service catalog"), which a composer has no access to before a run exists. Cataloguing a list for
 * it would mean inventing provider names and model ids from memory, which the family's rule forbids
 * outright: **never a list we invented.** So it gets free text and a sentence, not a fabricated menu.
 *
 * ## What "honoured" means for each delivery
 *
 * A picker whose choice is dropped is the bug this whole control row exists to avoid, so both wired
 * agents are wired *concretely*, and neither is best-effort:
 *
 *   * `envoy-harness` — the model travels as **argv** (`--provider` / `--model`). That is not a
 *     stylistic choice: its `--acp` dispatch builds a live agent only when `--provider` is present and
 *     otherwise falls back to a hermetic demo backend (`.../src/cli/run/acp.ts:100-106`), where
 *     `session/set_model` is not even implemented. A bare `--model` is therefore **silently ignored**,
 *     which is why the provider is not optional in our argv.
 *   * `deepseek-harness` — the model travels through the agent's own session configuration
 *     (`session/set_config_option`, `configId: "model"`). See `SessionModelConfig` for the encoding and
 *     the two versions it was verified in.
 */

import type { AgentModel, AgentModels, HarnessId } from "@envoydev/protocol";

/** Re-exported so a caller reads the model facts and the model types from one place. */
export type { AgentModel, AgentModels };

/** What an agent accepts, and where that answer came from. */
export type HarnessModels = AgentModels;

/**
 * The providers `envoy-harness` documents a default model for, with the display name we show.
 *
 * The names are brand names and are deliberately **not** in the translation catalogue — the same rule
 * `HarnessDefinition.label` follows ("Claude Code" is not German in German).
 */
const PROVIDER_LABELS: Readonly<Record<string, string>> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  deepseek: "DeepSeek",
  minimax: "MiniMax",
  glm: "GLM (Zhipu)",
  qwen: "Qwen (Alibaba)",
  ollama: "Ollama",
  strata: "Strata",
};

/**
 * `envoy-harness`'s own `DEFAULT_PROVIDER_MODELS`, one option per provider.
 *
 * **Copied, not imported**, and that is a decision worth stating. The peer publishes this table
 * "public so callers can show them in help text"
 * (`../envoy-harness/packages/envoy-harness/src/llm/index.ts:110-126`), which is exactly what we do
 * with it — but this package links only `@envoydev/protocol` and `@envoydev/platform`
 * (`packages/agent-catalog/package.json`), and adding a `file:` dependency on the peer checkout would
 * make the whole catalogue unloadable on a machine that has not cloned it. The family's rule is that
 * the harness is a peer a product clones, not a package it vendors; the catalogue's job is to *record*
 * what the peer says, with the citation, which is how every other fact in it is handled.
 *
 * The values are the peer's, verbatim, in its order — a model id we prettified is a model id the agent
 * refuses.
 */
const ENVOY_HARNESS_DEFAULTS: readonly (readonly [provider: string, model: string])[] = [
  ["openai", "gpt-6.2-sol"],
  ["anthropic", "claude-sonnet-5-5"],
  ["deepseek", "deepseek-flash"],
  ["minimax", "MiniMax-M3.1-Flash"],
  ["glm", "glm-4.7-flash"],
  ["qwen", "qwen-plus"],
  ["ollama", "llama3.2"],
];

/**
 * Coding-focused model ids per Envoy Harness provider — a curated shortlist, not a closed allowlist.
 *
 * Live `/models` (daemon) merges on top when a key is set. Private gateway ids stay reachable via
 * Custom free-text. Defaults above are always first in each provider's list.
 *
 * Citations: OpenAI models page (GPT-6.2 family); Anthropic models overview (5.5 line);
 * DeepSeek API docs (`deepseek-flash` / `deepseek-v4-pro`); MiniMax platform text models;
 * Zhipu BigModel free flash (`glm-4.7-flash`); DashScope Qwen commercial aliases; Ollama library tags.
 */
const ENVOY_PROVIDER_MODEL_CATALOG: Readonly<Record<string, readonly string[]>> = {
  openai: ["gpt-6.2-sol", "gpt-6.2-astra", "gpt-6-luna", "gpt-5.5", "gpt-5.4", "gpt-4.1"],
  anthropic: [
    "claude-sonnet-5-5",
    "claude-opus-5-5",
    "claude-haiku-5-5",
    "claude-sonnet-4-6",
    "claude-haiku-4-5",
  ],
  deepseek: ["deepseek-flash", "deepseek-v4-pro"],
  minimax: ["MiniMax-M3.1-Flash", "MiniMax-M3"],
  glm: ["glm-4.7-flash", "glm-4.5-flash", "glm-4-flash", "glm-4-plus"],
  qwen: ["qwen-plus", "qwen3.7-plus", "qwen3.7-flash", "qwen-max", "qwen-flash"],
  ollama: ["llama3.2", "llama3.1", "qwen3", "qwen2.5-coder", "mistral"],
};

export interface EnvoyCatalogModel {
  id: string;
  provider: string;
  model: string;
  label: string;
}

/**
 * The provider/model pairs Envoy Harness publishes as defaults — public so the Agents LLM panel and
 * the launch inject path share one list with the catalogue picker.
 */
export function envoyHarnessDefaultModels(): readonly EnvoyCatalogModel[] {
  return ENVOY_HARNESS_DEFAULTS.map(([provider, model]) => ({
    id: modelIdFor(provider, model),
    provider,
    model,
    label: model,
  }));
}

/** Curated coding models for one Envoy provider (aliases normalized). Empty when unknown. */
export function envoyProviderCatalogModels(provider: string): readonly EnvoyCatalogModel[] {
  const key = normalizeEnvoyProvider(provider);
  const models = ENVOY_PROVIDER_MODEL_CATALOG[key];
  if (models === undefined) return [];
  return models.map((model) => ({
    id: modelIdFor(key, model),
    provider: key,
    model,
    label: model,
  }));
}

/** Every curated Envoy model across providers — Settings suggestions before a provider is fixed. */
export function envoyAllCatalogModels(): readonly EnvoyCatalogModel[] {
  return Object.keys(ENVOY_PROVIDER_MODEL_CATALOG).flatMap((provider) =>
    envoyProviderCatalogModels(provider),
  );
}

/** Canonical provider id (`zhipu`→`glm`, `dashscope`→`qwen`). */
export function normalizeEnvoyProvider(provider: string): string {
  const lower = provider.toLowerCase();
  if (lower === "zhipu") return "glm";
  if (lower === "dashscope") return "qwen";
  return lower;
}

/**
 * Merge curated + live + saved ids for one provider. Order: saved first (if any), then curated,
 * then remaining live — de-duplicated by bare model id.
 */
export function mergeEnvoyProviderModels(input: {
  provider: string;
  curated?: readonly EnvoyCatalogModel[];
  liveModelIds?: readonly string[];
  savedModel?: string;
}): EnvoyCatalogModel[] {
  const provider = normalizeEnvoyProvider(input.provider);
  const curated = input.curated ?? envoyProviderCatalogModels(provider);
  const seen = new Set<string>();
  const out: EnvoyCatalogModel[] = [];
  const push = (model: string): void => {
    const bare = model.includes("/") ? model.slice(model.indexOf("/") + 1) : model;
    if (bare === "" || seen.has(bare)) return;
    seen.add(bare);
    out.push({ id: modelIdFor(provider, bare), provider, model: bare, label: bare });
  };
  if (input.savedModel !== undefined && input.savedModel !== "") push(input.savedModel);
  for (const entry of curated) push(entry.model);
  for (const live of input.liveModelIds ?? []) push(live);
  return out;
}

/**
 * Which environment variable Envoy Harness reads for a provider's API key — or `undefined` when the
 * provider is keyless (`ollama`). Aliases (`zhipu`→`glm`, `dashscope`→`qwen`) match the peer's
 * `createProviderAdapter` switch.
 */
export function envoyProviderApiKeyEnv(provider: string): string | undefined {
  switch (provider.toLowerCase()) {
    case "openai":
      return "OPENAI_API_KEY";
    case "anthropic":
      return "ANTHROPIC_API_KEY";
    case "deepseek":
      return "DEEPSEEK_API_KEY";
    case "minimax":
      return "MINIMAX_API_KEY";
    case "glm":
    case "zhipu":
      return "ZHIPU_API_KEY";
    case "qwen":
    case "dashscope":
      return "DASHSCOPE_API_KEY";
    case "ollama":
      return undefined;
    case "strata":
      return "STRATA_API_KEY";
    default:
      return undefined;
  }
}

/** A provider Envoy Harness can be asked to use — including keyless `ollama`. */
export function isEnvoyHarnessProvider(provider: string): boolean {
  switch (provider.toLowerCase()) {
    case "openai":
    case "anthropic":
    case "deepseek":
    case "minimax":
    case "glm":
    case "zhipu":
    case "qwen":
    case "dashscope":
    case "ollama":
    case "strata":
      return true;
    default:
      return false;
  }
}

/**
 * A provider-qualified id, which is the value that travels and the value stored on the task.
 *
 * `provider/model` is already the documented shape of `TaskDefaults.model` in the protocol
 * (`packages/protocol/src/domain.ts:187-188`), so this introduces no second vocabulary.
 */
export function modelIdFor(provider: string, model: string): string {
  return `${provider}/${model}`;
}

function listedModels(): AgentModel[] {
  return ENVOY_HARNESS_DEFAULTS.map(([provider, model]) => ({
    id: modelIdFor(provider, model),
    label: model,
    ...(PROVIDER_LABELS[provider] !== undefined ? { description: PROVIDER_LABELS[provider] } : {}),
    provider,
    model,
  }));
}

/* ────────────────────────────── how a model travels ───────────────────────────── */

/** A model choice taken apart, which is the shape both delivery wires need. */
export interface ModelChoice {
  /** Provider-qualified, exactly as it is stored on the task. */
  id: string;
  provider: string;
  model: string;
}

/** Why a stored or typed model cannot be handed to this agent. */
export interface ModelUnresolvable {
  ok: false;
  /** English, for the log and for a caller with no translator; the daemon sends a key alongside it. */
  reason: string;
  /** Which refusal it is, so the daemon can pick the translated sentence. */
  code: "noModelSupport" | "unknownModel" | "notProviderQualified";
}

export type ModelResolution = ({ ok: true } & ModelChoice) | ModelUnresolvable;

/**
 * The agent's own session-configuration option for the model, plus how to encode a choice into it.
 *
 * ## The encoding is the agent's, and it is opaque
 *
 * `deepseek-harness` advertises the model as a standard ACP `select` option whose values are
 * documented as **opaque** — "opaque provider/model choices from the live LLM service catalog"
 * (`../deepseek-harness/packages/acp/acp/README.md:76`, and the option itself at
 * `.../packages/acp/acp/src/model-control.ts:188-195`). What "opaque" means concretely, in both
 * versions we could read, is a JSON array of the two strings:
 * `JSON.stringify([provider, model])` (`.../src/model-control.ts:235-237`, identical in the published
 * `@deepseek-ai/dsh-acp` 0.1.2-rc.1, `lib/index.js:525-527`).
 *
 * We therefore construct that value rather than asking for a list first — which is the only way free
 * text can be honoured at all. The risk is real and it is bounded in the right direction: an id the
 * agent's catalog does not have is **refused by the agent**, loudly, with its own words
 * (`AcpModelConfigError: unknown model option: …`, raised at
 * `.../src/model-control.ts:105-111` and mapped to `invalid params` at `.../src/index.ts:340-342`).
 * It is never quietly ignored, which is the property that makes constructing it acceptable instead of
 * reckless.
 */
/**
 * How a session-config agent spells a model value on the wire.
 *
 *   * `"json-pair"` — DeepSeek's opaque `JSON.stringify([provider, model])`.
 *   * `"bare-id"` — Claude / Codex / Cursor select values (`haiku`, `gpt-5.5`, …): the model half alone.
 */
export type ModelValueShape = "json-pair" | "bare-id";

export interface SessionModelConfig {
  /** The agent's own config-option id. */
  configId: string;
  /** The agent's own encoding of a provider + model choice. */
  encode: (choice: { provider: string; model: string }) => string;
  /**
   * How values look in `session/new` and what free text may commit.
   *
   * Defaults to `"json-pair"` when omitted (DeepSeek's shape). Bare-id agents must set `"bare-id"`
   * so observation and resolution do not demand a slash the agent never uses.
   */
  valueShape: ModelValueShape;
  /** Where the id and the encoding were read from. */
  source: string;
}

/**
 * The model wiring for the three agents driven over ACP, which is **one fact** and not three.
 *
 * Declared before the table that spreads it because a `const` is in its temporal dead zone until its
 * own statement runs — the same trap `session-options.ts`' `NOT_LAUNCHABLE` documents.
 *
 * Verified against the real agents on 2026-09-14, one call each, with the value the agent's own option
 * listed (a value outside the published list is refused by at least one of them, which is how the
 * first attempt at this went wrong and why the values below are named):
 *
 *   * `@agentclientprotocol/claude-agent-acp` 0.77.0 — `{configId: "model", value: "haiku"}` accepted;
 *     the option state echoed `currentValue: "haiku"`.
 *   * `@agentclientprotocol/codex-acp` 1.11.0 — `{configId: "model", value: "gpt-5.5"}` accepted; the
 *     option state echoed `currentValue: "gpt-5.5"`.
 *   * `cursor-agent` 2026.06.24 — `{configId: "model", value: "composer-2.5[fast=true]"}` accepted.
 *
 * `session/set_model` is NOT the method, and trying it would have been the plausible-looking mistake:
 * both bridges answer `-32601 "Method not found": session/set_model`. It is one config option among
 * several, which is exactly what `session/set_config_option` is for.
 */
const ACP_SESSION_MODEL_DELIVERY: Readonly<
  Record<"claudecode" | "codex" | "cursor", ModelDelivery>
> = {
  claudecode: {
    kind: "session-config",
    configId: "model",
    encode: ({ model }) => model,
    valueShape: "bare-id",
    source:
      "session/new → configOptions includes {id: 'model', category: 'model', type: 'select'}; " +
      "session/set_config_option {configId: 'model', value: 'haiku'} → accepted, echoed as current. " +
      "@agentclientprotocol/claude-agent-acp 0.77.0.",
  },
  codex: {
    kind: "session-config",
    configId: "model",
    encode: ({ model }) => model,
    valueShape: "bare-id",
    source:
      "session/new → configOptions includes {id: 'model', category: 'model', type: 'select'} with six " +
      "values; session/set_config_option {configId: 'model', value: 'gpt-5.5'} → accepted, echoed as " +
      "current, and the returned state also gained a `reasoning_effort` option. " +
      "@agentclientprotocol/codex-acp 1.11.0.",
  },
  cursor: {
    kind: "session-config",
    configId: "model",
    encode: ({ model }) => model,
    valueShape: "bare-id",
    source:
      "session/new → configOptions includes {id: 'model', category: 'model', type: 'select'} with seven " +
      "values; session/set_config_option {configId: 'model', value: 'composer-2.5[fast=true]'} → " +
      "accepted. cursor-agent 2026.06.24, over `cursor-agent acp`.",
  },
};

/**
 * How this daemon hands a model to a given agent — or that it cannot.
 *
 * `argv` means the flags are built in the catalogue entry's `buildArgs` (`index.ts`), where every other
 * launch fact lives; the `source` here names the file that proves the flags are the ones the agent
 * reads. `session-config` means the value is set on the session the agent just opened, which is what
 * `AcpClient` does after `session/new`.
 */
export type ModelDelivery =
  | { kind: "argv"; source: string }
  | ({ kind: "session-config" } & SessionModelConfig);

/**
 * The model wiring, per agent. Absent means **this daemon cannot apply one**, and the composer says so
 * on screen instead of offering a control that would be dropped.
 *
 * The entries that are absent are the ones this build cannot launch at all: `copilot`, `opencode`,
 * `omp` and `pi` do not speak ACP, so `isDrivableByAcpAdapter` refuses them and no model could reach
 * them even if one were chosen — the same distinction, and the same honest answer, as
 * `capabilities.agentMode` for those entries. Their own `buildArgs` may well record a model flag; what
 * is missing is a process to hand it to.
 */
export const HARNESS_MODEL_DELIVERY: Readonly<Partial<Record<HarnessId, ModelDelivery>>> = {
  "envoy-harness": {
    kind: "argv",
    // `--model <id>` is "LLM model identifier" and `--provider <name>` is the provider, both documented
    // in the peer's own help (`../envoy-harness/packages/envoy-harness/src/cli/argv-help.ts:23-24`).
    // That the *pair* is required is the `--acp` dispatch's rule, not ours:
    // `.../src/cli/run/acp.ts:100-106` reads `--model` only when `--provider` is set.
    source:
      "argv-help.ts:23-24 documents `--model <id>` / `--provider <name>`; " +
      "cli/run/acp.ts:100-106 (`resolveLiveModel`) reads `--model` only when `--provider` is set.",
  },
  "deepseek-harness": {
    kind: "session-config",
    // `session/set_config_option` is the method (`.../packages/acp/README.md:70`), and the model is one
    // of the two options it updates: the option list is the "opaque provider/model choices" the README
    // describes at :76, `configId` is `MODEL_CONFIG_ID = 'model'` in the source.
    configId: "model",
    encode: ({ provider, model }) => JSON.stringify([provider, model]),
    valueShape: "json-pair",
    source:
      "packages/acp/acp/README.md:70,76; packages/acp/acp/src/index.ts:196-231 (session/new answers " +
      "{sessionId, configOptions}) and :388 (session/set_config_option); " +
      "packages/acp/acp/src/model-control.ts:188-195 (the `model` select) and :235-237 (the value " +
      "encoding, JSON.stringify([provider, model])).",
  },

  /**
   * The three agents reached over a bridge or a vendor ACP subcommand — **one delivery, verified three
   * times over**, and it is the same shape as `deepseek-harness` with a different encoding.
   *
   * All three publish a `model` option in the `session/new` response with `category: "model"`, and all
   * three accept a change through `session/set_config_option {sessionId, configId: "model", value}`:
   * the returned option state came back naming the value that was sent, which is what makes this a
   * delivery rather than a hope. The values are the agents' own — `gpt-5.5`, `haiku`,
   * `composer-2.5[fast=true]` — with no groups and no JSON encoding, which is the **one** difference
   * from `deepseek-harness` and the reason `encode` differs.
   *
   * ## Why the encoding drops the provider half, and why that is stated rather than hidden
   *
   * `ModelChoice` is `provider/model` because that is the single vocabulary our tasks store
   * (`packages/protocol/src/domain.ts:187-188`), and the picker needs one. These agents have no
   * provider field at all: their option's values *are* model ids, so the provider half is the part of
   * our own convention that does not travel. `anthropic/haiku` and `acme/haiku` therefore reach the
   * agent as the same value, `haiku`. That is worth knowing rather than guessing at, and it is why this
   * is a `session-config` delivery with a bare-id `encode` rather than a second token vocabulary.
   */
  ...ACP_SESSION_MODEL_DELIVERY,
};

/* ────────────────────────────── the catalogue ───────────────────────────── */

/**
 * What each agent publishes about its models.
 *
 * One entry per harness, including the ones with nothing to publish: a missing key would be a third
 * state ("nobody wrote this down") that a client cannot tell from `"none"`, and that ambiguity is
 * exactly what `AgentModels.kind` was added to remove.
 */
export const HARNESS_MODELS: Readonly<Record<HarnessId, HarnessModels>> = {
  "envoy-harness": {
    kind: "listed",
    options: listedModels(),
    source:
      "DEFAULT_PROVIDER_MODELS, read from ../envoy-harness/packages/envoy-harness/src/llm/index.ts:110-126 " +
      "(\"Default models per provider. Public so callers can show them in help text\"). The ids are " +
      "copied verbatim — a translated or prettified model id is one `createProviderAdapter` routes to " +
      "nothing. NOT a closed list: the peer's `--model` is documented as a free-form \"LLM model " +
      "identifier\" (cli/argv-help.ts:23). A task id that is not in this list is still accepted when it " +
      "is `provider/model` and the provider is one Envoy Harness documents (`isEnvoyHarnessProvider`); " +
      "anything else is refused rather than guessed, because we cannot know which provider it belongs to.",
  },

  "deepseek-harness": {
    kind: "free-text",
    options: [],
    // **Verified against the real binary, and the result is more interesting than "no list".**
    // `dsh --profile acp` *does* publish a model list — in the `session/new` response, as a standard ACP
    // `select` option. A raw JSON-RPC probe on the machine this was written on returned:
    //
    //   {id: "model", category: "model", type: "select",
    //    currentValue: '["deepseek-official","deepseek-v4-flash"]',
    //    options: [{group: "deepseek-official", name: "DeepSeek", options: [
    //      {value: '["deepseek-official","deepseek-v4-flash"]', name: "DeepSeek-V4-Flash"}, …]}]}
    //
    // That list is why this entry is `free-text` rather than `none`, and why it is not `listed` either:
    // it exists **only per session**, so a composer has nothing to render before a run, and its values
    // are the agent's own catalog ids (`deepseek-official`, not `deepseek`) — ids nobody can guess from
    // outside the agent. Enumerating them at `coder.listHarnesses` time would mean spawning an agent per
    // call, and a list that depends on which credentials a machine has is not a fact about the agent that
    // belongs in a catalogue. So: free text, the shape named on screen, and the agent's own refusal when
    // the value is not one it has. Both directions were reproduced against the real binary with *our own*
    // resolver and encoding:
    //
    //   typed `deepseek-official/deepseek-v4-flash` → we send '["deepseek-official","deepseek-v4-flash"]'
    //     → ACCEPTED, the session opened.
    //   typed `deepseek/deepseek-chat` → we send '["deepseek","deepseek-chat"]'
    //     → refused, `invalid params: unknown model option: ["deepseek","deepseek-chat"]`.
    //
    // The second is the honest cost of free text and the first is why it is still worth offering. The
    // method name itself is pinned credential-independently in
    // `apps/desktop/test/acp-transport.test.ts`, so a wrong spelling cannot pass on a machine that has
    // no model credentials at all.
    //
    // Showing the real list needs a channel this slice does not add: the run would have to report the
    // options it observed, and a summary would carry the **last observed** list with its staleness
    // stated. Inventing a static list here is the shortcut that makes the picker a lie the first time
    // somebody's catalog differs.
    source:
      "No published list, and no static one invented. The agent reports its models over the wire " +
      "instead: `session/new` answers {sessionId, configOptions} and the `model` option enumerates the " +
      "live catalog (../deepseek-harness/packages/acp/acp/README.md:70,76; " +
      "packages/acp/acp/src/index.ts:196-231; packages/acp/acp/src/model-control.ts:144-195). VERIFIED " +
      "against the real `dsh --profile acp` here: the select carried one group, `deepseek-official`, with " +
      "three models, and its values are opaque JSON pairs (`[\"deepseek-official\",\"deepseek-v4-flash\"]`). " +
      "Per-session only, so free text plus the shape sentence is the honest answer for a composer that " +
      "renders before a run exists.",
  },

  // The three agents now driven over ACP. Their models are published **per session**, in the same
  // place `deepseek-harness` publishes its own, so the catalogue's answer before a run exists is
  // free text with the shape named — and their value encodings are bare ids, which is why the delivery
  // above takes the model half (`ACP_SESSION_MODEL_DELIVERY`). Their lists are deliberately **not**
  // enumerated here: they are a function of the user's account and of the agent's own catalog, exactly
  // as `deepseek-harness`'s are, and a list copied out of one machine's session would be a promise
  // about somebody else's.
  claudecode: {
    kind: "free-text",
    options: [],
    source:
      "Published per session, not catalogued: `session/new` answers with a `model` option in the " +
      "`model` category. Observed on 2026-09-14 through @agentclientprotocol/claude-agent-acp 0.77.0: " +
      "`default`, `opus`, `sonnet`, `haiku`, `MiniMax-M2.7-highspeed` — the last two as this machine's " +
      "Claude Code is pointed at a custom provider, which is the point: the list belongs to the " +
      "installation. The values are bare ids, so what travels is `ModelChoice.model`.",
  },

  codex: {
    kind: "free-text",
    options: [],
    source:
      "Published per session, not catalogued: `session/new` answers with a `model` option in the " +
      "`model` category. Observed on 2026-09-14 through @agentclientprotocol/codex-acp 1.11.0: 31 " +
      "entries, `gpt-6-astra[low]` … `gpt-5.2`, and the bridge composes them from the reasoning " +
      "suffixes it supports. Bare ids again, so what travels is `ModelChoice.model`.",
  },

  cursor: {
    kind: "free-text",
    options: [],
    source:
      "Published per session, not catalogued: `session/new` answers with a `model` option in the " +
      "`model` category. Observed on 2026-09-14 through `cursor-agent acp` (2026.06.24): seven entries, " +
      "`default[]`, `composer-2.5[fast=true]`, `grok-4.6[effort=high,fast=true]`, … with the account's " +
      "own model names. Bare ids, so what travels is `ModelChoice.model`.",
  },

  copilot: {
    kind: "none",
    options: [],
    source:
      "This entry records no model flag at all (copilot.buildArgs passes only the prompt), and its " +
      "non-interactive surface has not been read — so the honest answer is that we do not know of a " +
      "model to set, not that it has none. Worth revisiting with the adapter that makes it runnable.",
  },

  opencode: {
    kind: "free-text",
    options: [],
    source:
      "unverified — `opencode run --model <id>` is assumed (opencode.buildArgs). Paseo's CLI reference " +
      "shows provider-qualified values there (`paseo run --provider claude/opus-4.6`), which is where " +
      "the provider-qualified convention came from. The entry has no adapter of ours, so the flag is " +
      "recorded rather than usable.",
  },

  omp: {
    kind: "free-text",
    options: [],
    source:
      "Read from Paseo v0.8.0, not run here: `<binary> --mode rpc [--model M] [--session S]` " +
      "(paseo providers/pi/runtime.ts:119-140). Our entry spawns it in one-shot mode instead, and " +
      "refuses it before launch, so the flag is recorded rather than usable.",
  },

  pi: {
    kind: "free-text",
    options: [],
    source:
      "unverified, and recorded as wrong about the protocol: Paseo drives Pi as " +
      "`<binary> --mode rpc [--model M] [--session S]` (providers/pi/runtime.ts:119-140), while this " +
      "catalogue's entry launches it in one-shot text mode and passes no model flag at all.",
  },
};

/** What an agent publishes. Total, so no caller has to decide what a missing entry would mean. */
export function harnessModels(id: HarnessId): HarnessModels {
  return HARNESS_MODELS[id];
}

/** How a model reaches this agent, or `undefined` when this daemon cannot apply one. */
export function harnessModelDelivery(id: HarnessId): ModelDelivery | undefined {
  return HARNESS_MODEL_DELIVERY[id];
}

/** Can the daemon put this agent on a chosen model? The flag the composer's control is enabled on. */
export function canApplyModel(id: HarnessId): boolean {
  return HARNESS_MODEL_DELIVERY[id] !== undefined;
}

/**
 * Whether this agent's session values are bare ACP model ids (no `provider/` prefix).
 *
 * The composer's free-text field and the observation decoder both key off this: Claude / Codex /
 * Cursor publish `haiku`, not `anthropic/haiku`, and demanding a slash there would refuse every
 * value the agent itself listed.
 */
export function modelAcceptsBareId(id: HarnessId): boolean {
  const delivery = harnessModelDelivery(id);
  return delivery?.kind === "session-config" && delivery.valueShape === "bare-id";
}

/* ────────────────────────────── resolution ───────────────────────────── */

/**
 * Turn the model on a task into the provider and model an agent's own protocol wants.
 *
 * ## Why a stored id is not simply split on `/`
 *
 * For an agent that publishes a list, the id is looked up **in that list**. That is not pedantry: the
 * list is the only place the pairing is stated, and the alternative — splitting — gets
 * `meta-llama/Llama-3-70b` wrong in the direction that matters, by handing the agent a provider named
 * `meta-llama`. A stored id that is no longer published is refused with a sentence naming the agent,
 * which is a better outcome than a run that starts on some other model than the one on screen.
 *
 * For `free-text` agents the shape depends on the delivery: DeepSeek needs `provider/model` (both
 * halves travel in its JSON pair); Claude / Codex / Cursor take a **bare** model id, so a non-empty
 * string is enough — a slash form is still accepted, and only the model half is encoded.
 *
 * Returning a discriminated union rather than throwing keeps this usable both by the daemon (which
 * turns `code` into a translated sentence) and by argv construction, without an exception crossing a
 * package boundary for an expected case.
 */
export function resolveModelChoice(harness: HarnessId, value: string): ModelResolution {
  const models = harnessModels(harness);

  if (models.kind === "none") {
    return {
      ok: false,
      code: "noModelSupport",
      reason: `${harness} does not take a model, so "${value}" cannot be applied to it.`,
    };
  }

  if (models.kind === "listed") {
    const found = models.options.find((option) => option.id === value);
    if (found !== undefined) {
      return { ok: true, id: found.id, provider: found.provider, model: found.model };
    }
    // Envoy Harness's `--model` is free-form. A published default is looked up above; a custom id is
    // accepted only when the provider half is one it documents, so `openai/gpt-4.1` launches and
    // `meta-llama/Llama-3-70b` is still refused rather than split into a provider we do not have.
    if (harness === "envoy-harness") {
      const trimmed = value.trim();
      const slash = trimmed.indexOf("/");
      if (slash > 0 && slash < trimmed.length - 1) {
        const provider = trimmed.slice(0, slash).toLowerCase();
        const model = trimmed.slice(slash + 1).trim();
        if (model.length > 0 && isEnvoyHarnessProvider(provider)) {
          return { ok: true, id: modelIdFor(provider, model), provider, model };
        }
      }
    }
    return {
      ok: false,
      code: "unknownModel",
      reason: `${harness} does not publish a model called "${value}", so we cannot tell which provider it belongs to.`,
    };
  }

  const trimmed = value.trim();
  if (modelAcceptsBareId(harness)) {
    if (trimmed === "") {
      return {
        ok: false,
        code: "notProviderQualified",
        reason: `${harness} needs a model id (for example haiku), and "${value}" is empty.`,
      };
    }
    const slash = trimmed.indexOf("/");
    if (slash > 0 && slash < trimmed.length - 1) {
      return {
        ok: true,
        id: trimmed,
        provider: trimmed.slice(0, slash),
        model: trimmed.slice(slash + 1),
      };
    }
    // Sentinel provider: encode() for bare-id agents uses only `model`, and the task stores the bare id.
    return { ok: true, id: trimmed, provider: "acp", model: trimmed };
  }

  const slash = trimmed.indexOf("/");
  const provider = slash > 0 ? trimmed.slice(0, slash) : "";
  const model = slash > 0 ? trimmed.slice(slash + 1) : "";
  if (provider === "" || model === "") {
    return {
      ok: false,
      code: "notProviderQualified",
      reason: `${harness} needs a model written as provider/model (for example deepseek/deepseek-chat), and "${value}" does not name both.`,
    };
  }
  return { ok: true, id: trimmed, provider, model };
}

/**
 * The flags that carry a model to an agent that reads one from argv, and `[]` when none was chosen.
 *
 * `envoy-harness` is the only agent this is used for, and both flags are emitted together on purpose:
 * its `--acp` dispatch checks `parsed.provider` before it reads `--model` at all
 * (`cli/run/acp.ts:100-106`), so a bare `--model` would be accepted by the argument parser, dropped by
 * the dispatch, and then reported to the user as a run on the model they chose. Throwing on an
 * unresolvable value keeps that from being possible from this side too — the daemon refuses earlier,
 * with a translated sentence, so this is the second of two loud failures rather than a silent drop.
 */
export function modelArgs(value: string | undefined, harness: HarnessId): string[] {
  if (value === undefined || value === "") return [];
  const resolved = resolveModelChoice(harness, value);
  if (!resolved.ok) throw new Error(resolved.reason);
  return ["--provider", resolved.provider, "--model", resolved.model];
}

/**
 * The bare model id inside a provider-qualified value, for an agent whose flag wants only that.
 *
 * No lookup and no validation: these are the third-party entries whose flag surface is `unverified`,
 * and the honest thing to do with a fact we have not checked is to pass the user's own value through
 * unchanged rather than to "fix" it into something else. A value with no slash is itself.
 */
export function modelIdOf(value: string): string {
  const slash = value.indexOf("/");
  return slash > 0 ? value.slice(slash + 1) : value;
}
