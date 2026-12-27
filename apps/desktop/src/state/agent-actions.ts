/**
 * What a settings surface may **do** — the daemon methods that change something, named once.
 *
 * ## Why this is an interface rather than the store itself
 *
 * The settings pane is handed its actions rather than a reference to the whole store, for the same reason
 * every row in it is handed `onUpdate` rather than `updateSettings`: a section that can reach every method
 * on the store is a section that can quietly grow a second way to write the same thing. This names the calls
 * the settings surfaces may make, and `CoderStore` satisfies it structurally — there is no adapter, so the
 * interface cannot drift from the implementation into a second set of behaviours.
 *
 * **The name is historical, and the contents are the settings pane's calls.** It began with the agents
 * screen's five; pairing (`mintPairing`, `listPairedDevices`, `revoke`/`forgetPairedDevice`), the Envoy
 * Harness LLM panel (`getEnvoyLlm`/`setEnvoyLlm`) and now the daemon service
 * (`getServiceStatus`/`installService`/`uninstallService`/`restartService`) live here too, because they are
 * all rows of the same pane and all handed over the same way. Renaming it would be churn across every
 * settings test for a name no user sees; what matters is the rule above, and it is unchanged.
 *
 * ## The three shapes of answer, and why they are three
 *
 *   * **`ok: false` with a `Refusal`** — the call failed. `Refusal` carries the daemon's sentence *and* the
 *     catalogue key, so a German user reads German even though the daemon wrote English.
 *   * **`signInAgent`'s outcome** — five answers, of which four are not success, and **all five are
 *     `ok: true`**. The agent refused, or accepted without finishing, or named no method we may send; those
 *     are things this call found out, not failures of it. Collapsing them into `ok: false` would tell a user
 *     the request was broken when in fact the agent answered.
 *   * **`ServiceAnswer`'s status** — the same distinction for the operating system: a service press can be
 *     granted and still not be running yet, so `ok: true` carries what the supervisor said (`detail`, `pid`,
 *     `enabled`) rather than a bare acknowledgement.
 *   * **Nothing, any more.** There used to be a third shape — `probeCatalogAgent`'s measurement, one
 *     catalogued row at a time on the user's press — and it is gone with the method. The daemon resolves every
 *     row's cheap facts before it serves the list (`CatalogEntry.availability`), so no action on this page
 *     exists in order to *find out* a state; what a user can do here is what a user can **do**: declare an
 *     agent, forget one they declared, or run an agent's own sign-in.
 */

import type { AgentDelivery, DaemonServiceStatus, FixRunResult, FixTarget, HarnessId, SignInOutcome, DaemonLog } from "@envoydev/protocol";

import type { Refusal } from "../i18n/notice.js";
import type { AddProviderInput } from "./coderStore.js";

/** What `coder.getEnvoyLlm` / `coder.setEnvoyLlm` return — never the API key. */
export interface EnvoyLlmPublic {
  provider?: string;
  model?: string;
  baseUrl?: string;
  apiKeySet: boolean;
  options: readonly { id: string; provider: string; model: string; label: string }[];
}

export interface EnvoyLlmSetInput {
  provider: string;
  model: string;
  baseUrl?: string;
  apiKey?: string;
  clearApiKey?: boolean;
}

export type StrataFit = "fits" | "tight" | "does-not-fit";

export type StrataErrorKind =
  | "no-engine"
  | "install-failed"
  | "download-failed"
  | "disk-full"
  | "borrowed"
  | "pack-missing"
  | "busy"
  | "does-not-fit"
  | "unknown";

/** What `coder.getLocalEngine` and the Strata actions return. No secrets. */
export interface LocalEngineStatus {
  ollama: { up: boolean; modelIds: readonly string[] };
  strata: {
    phase: string;
    cliInstalled: boolean;
    bundled: boolean;
    serving: boolean;
    borrowed: boolean;
    borrowedPort?: number;
    familyId?: string;
    modelId?: string;
    endpoint?: string;
    hasApiKey: boolean;
    selected: boolean;
    memoryNote: boolean;
    diskOk: boolean;
    downloadRegion: "auto" | "cn" | "global";
    effectiveRegion: "cn" | "global";
    lastErrorKind?: StrataErrorKind;
    catalog: readonly {
      id: string;
      family: string;
      model: string;
      fit: StrataFit;
      recommended: boolean;
      diskOk: boolean;
    }[];
  };
}

export interface BrowserLoginView {
  id: string;
  name: string;
  sites: string[];
  workspace?: string;
  scope: "session" | "workspace";
  savedAt: number;
  expiresAt: number;
}

/** What `coder.getEnvoyDecision` / `coder.setEnvoyDecision` return. */
export interface EnvoyDecisionPublic {
  mode: "off" | "shadow" | "enforce";
  backend: "null" | "laya-http" | "jev" | "onnx";
  endpoint?: string;
}

export interface EnvoyDecisionSetInput {
  mode?: "off" | "shadow" | "enforce";
  backend?: "null" | "laya-http" | "jev" | "onnx";
  endpoint?: string;
}

/**
 * What every service call answers: the status the supervisor returned, or a refusal.
 *
 * The success arm **carries the status** rather than a bare `ok`, because a service press is a request to the
 * operating system that can be accepted and still not be running yet. Callers store this answer instead of
 * assuming the press worked (`coderStore.adoptService`).
 */
export type ServiceAnswer = { ok: true; service: DaemonServiceStatus } | Refusal;

/**
 * What `coder.shutdown` answers.
 *
 * `stopping: true` is an acknowledgement and not an outcome: the daemon puts the result on the wire *before* it
 * starts draining and exits (the handler defers the stop by a tick for exactly that reason), so no caller may
 * treat this as "the process is gone".
 */
export type ShutdownAnswer = { ok: true; stopping: true } | Refusal;

/**
 * The daemon's log tail, as `coder.getDaemonLog` serves it.
 *
 * The wire's own type, imported rather than mirrored: `DaemonLogSchema` names the shape and every other
 * service answer does the same (`DaemonServiceStatusSchema`), so a second definition here could only drift
 * from the one the daemon sends. `truncated` is the field the UI owes the user: a tail that reads like a
 * complete log is a lie somebody debugs from.
 */
export type DaemonLogRead = DaemonLog;

/** What a log read answers: the bounded tail, or a refusal (a daemon log is owner-window-only). */
export type DaemonLogAnswer = { ok: true; log: DaemonLogRead } | Refusal;

/** `coder.getBrowserRuntimeStatus` / `coder.checkBrowserRuntimeUpdate` — harness + Oasis OTA overlay. */
export interface BrowserRuntimeStatusWire {
  bundledCommit: string | null;
  active: {
    harnessCommit: string;
    harnessVersion?: string;
    runtimeApiVersion: number;
    appliedAt: string;
    packRoot: string;
    previousCommit?: string;
  } | null;
  updateAvailable: boolean;
  latestCommit: string | null;
  latestHarnessVersion: string | null;
  checkError: string | null;
  minEnvoyDevOk: boolean;
  appVersion: string;
}

export type BrowserRuntimeStatusAnswer = { ok: true; runtime: BrowserRuntimeStatusWire } | Refusal;

export type BrowserRuntimeApplyAnswer =
  | { ok: true; harnessCommit: string; restartRequired: true }
  | Refusal;

export type BrowserRuntimeRevertAnswer =
  | { ok: true; harnessCommit: string | null; restartRequired: true }
  | Refusal;

export interface AgentActions {
  /**
   * Declare an agent — a catalogue entry, or one nobody catalogued.
   *
   * The parameters are sent verbatim, `transport` included: the screen passes the entry's own statement of
   * its dialect through untouched, so no layer of this call can decide one.
   */
  addProvider(input: AddProviderInput): Promise<{ ok: true } | Refusal>;

  /** Forget a provider. The daemon answers the id it removed, or refuses because there is nothing there. */
  removeProvider(id: string): Promise<{ ok: true; removed: string } | Refusal>;

  /**
   * **Choose how this agent's connector is delivered.**
   *
   * `"installed"` for the ordinary route, `"npx"` to fetch the connector from npm on first run. A refusal is a
   * real answer here — an agent with no npm-published connector cannot be fetched — and the caller shows it where
   * the press was.
   */
  setAgentDelivery(
    harness: HarnessId,
    delivery: "installed" | "npx",
  ): Promise<{ ok: true; delivery: AgentDelivery } | Refusal>;

  /**
   * **Run the fix a row is showing** — the only action here that changes the user's machine.
   *
   * The target travels as an id and never as a command: the daemon resolves the commands through the same
   * probes that drew the row, at the moment of the press. The answer is one of four outcomes, all of which are
   * things the call found out rather than failures of it — a refusal is the one exception, and it means the
   * call could not be made at all.
   */
  runFix(target: FixTarget): Promise<{ ok: true; result: FixRunResult } | Refusal>;

  /**
   * **Look at this machine again** — re-ask the login shell where the user's programs are, then re-read.
   *
   * The fourth call, and the only one on this page whose subject is the measurement rather than an agent. It
   * exists because the daemon cannot know that its answer is out of date: a user who installs a bridge in their
   * own terminal tells nobody, and two of the daemon's inputs (the login shell's `PATH`, and its `command -v`
   * answer per name) are captured once per process on purpose. A press is the signal, and the page offers it
   * next to the count it invalidates.
   *
   * Returns nothing: the daemon emits the same `harnesses` change the boot primes emit, and the store re-reads
   * through its ordinary loaders. An answer carrying a list would be a second source of truth for the list.
   */
  recheckAgents(): Promise<void>;

  /** Trigger the agent's own sign-in flow. See the module doc for why all five outcomes are `ok: true`. */
  signInAgent(
    harness: string,
    options?: { methodId?: string },
  ): Promise<{ ok: true; outcome: SignInOutcome; detail: string } | Refusal>;

  /** Mint an `envoy://pair` URI for a phone. The URI carries the secret. */
  mintPairing(input?: {
    deviceLabel?: string;
    /** Hostname or `host:port` for the typed route (port is stripped; daemon port is used). */
    host?: string;
    /** User-chosen 8–10 character token for host:port; omit for QR (long random). */
    token?: string;
    /** QR path: force a new secret instead of reusing an unused one. */
    fresh?: boolean;
  }): Promise<
    | { ok: true; uri: string; device: { id: string; deviceLabel: string; createdAt: string; expiresAt: string } }
    | Refusal
  >;

  listPairedDevices(): Promise<
    | {
        ok: true;
        devices: readonly {
          id: string;
          deviceLabel: string;
          createdAt: string;
          expiresAt: string;
          revokedAt?: string;
          lastSeenAt?: string;
        }[];
      }
    | Refusal
  >;

  revokePairedDevice(
    id: string,
  ): Promise<
    | { ok: true; device: { id: string; deviceLabel: string; createdAt: string; expiresAt: string; revokedAt?: string } }
    | Refusal
  >;

  /**
   * Remove a **revoked** record from the list. The daemon refuses an active one ("revoke it first"),
   * so this is never a shortcut around revocation.
   */
  forgetPairedDevice(
    id: string,
  ): Promise<
    | { ok: true; device: { id: string; deviceLabel: string; createdAt: string; expiresAt: string; revokedAt?: string } }
    | Refusal
  >;

  /** Envoy Harness LLM panel — non-secret fields plus whether a key is stored. */
  getEnvoyLlm(): Promise<{ ok: true } & EnvoyLlmPublic | Refusal>;

  /** Save Envoy Harness LLM settings; optional key replace / clear. Syncs `defaults.model`. */
  setEnvoyLlm(input: EnvoyLlmSetInput): Promise<{ ok: true } & EnvoyLlmPublic | Refusal>;

  /** Ollama health and the local coding-model card. Does not start anything. */
  getLocalEngine(): Promise<{ ok: true; engine: LocalEngineStatus } | Refusal>;

  installStrata(): Promise<{ ok: true; engine: LocalEngineStatus } | Refusal>;

  downloadStrata(familyId: string): Promise<{ ok: true; engine: LocalEngineStatus } | Refusal>;

  cancelStrata(): Promise<{ ok: true; engine: LocalEngineStatus } | Refusal>;

  startStrata(familyId?: string): Promise<{ ok: true; engine: LocalEngineStatus } | Refusal>;

  stopStrata(): Promise<{ ok: true; engine: LocalEngineStatus } | Refusal>;

  uninstallStrata(deletePacks: boolean): Promise<{ ok: true; engine: LocalEngineStatus } | Refusal>;
  setStrataDownloadRegion(region: "auto" | "cn" | "global"): Promise<{ ok: true; engine: LocalEngineStatus } | Refusal>;

  listBrowserLogins?(): Promise<{ ok: true; logins: BrowserLoginView[] } | Refusal>;
  deleteBrowserLogin?(id: string): Promise<{ ok: true; logins: BrowserLoginView[] } | Refusal>;

  /** Envoy Harness decision gate — off by default; no secrets on the wire. */
  getEnvoyDecision(): Promise<{ ok: true } & EnvoyDecisionPublic | Refusal>;

  /** Save Envoy Harness decision-gate settings (mode / backend / endpoint). */
  setEnvoyDecision(
    input: EnvoyDecisionSetInput,
  ): Promise<{ ok: true } & EnvoyDecisionPublic | Refusal>;

  /** Browser runtime (envoy-harness + Oasis) — bundled vs GitHub overlay. */
  getBrowserRuntimeStatus(): Promise<BrowserRuntimeStatusAnswer>;

  checkBrowserRuntimeUpdate(): Promise<BrowserRuntimeStatusAnswer>;

  applyBrowserRuntimeUpdate(): Promise<BrowserRuntimeApplyAnswer>;

  revertBrowserRuntime(): Promise<BrowserRuntimeRevertAnswer>;

  /**
   * **The daemon service, which the operating system owns.**
   *
   * Five calls about one state, and they are here rather than in an interface of their own for the reason the
   * pairing calls are: this is the bundle a settings surface is handed, and the *Background service* row is a
   * settings surface. What is different from every other call in this file is where the value lives — not in
   * a settings document but in launchd / systemd / the Task Scheduler — which is why the read is a status and
   * the answer to a change is *the supervisor's answer*, never our assumption (`ServiceAnswer`).
   *
   * `shutdown` is the odd one: its answer is an acknowledgement rather than a status, because the daemon is
   * about to exit (`ShutdownAnswer`). It is the row's **Stop** — the press that ends the daemon without
   * removing the service, which is what makes it different from `uninstallService`.
   *
   * The status is asked when the service page opens rather than at connect: it costs a supervisor process,
   * and nothing can act on the answer until the control is on screen.
   */
  getServiceStatus(): Promise<ServiceAnswer>;

  /** Turn it on. Idempotent on every platform; still a request the OS can refuse. */
  installService(): Promise<ServiceAnswer>;

  /** Turn it off, unit and all — the machine's daemon state is not touched. */
  uninstallService(): Promise<ServiceAnswer>;

  /** Start it again through the supervisor, for one that is installed but not running. */
  restartService(): Promise<ServiceAnswer>;

  /**
   * **End the daemon now, without removing the service.**
   *
   * This is the difference the row's copy exists to make: `shutdown` answers `{stopping: true}` and the process
   * drains and exits, so the installed service brings it back at the next login — while `uninstallService`
   * takes the service away entirely. The answer says the *request was accepted*, not that the process is gone
   * (the drain can take ten seconds), so the row renders the stopped state from **that accepted answer** and
   * does not depend on a re-read — a re-read here can legitimately succeed and report the daemon still
   * running while it is on its way out. A later visit to the page is what corrects it.
   */
  shutdown(): Promise<ShutdownAnswer>;

  /**
   * **Read the end of the live daemon log** — the bounded end of whichever of the supervisor's log or the
   * shell's is live. The daemon owns both bounds (`log-tail.ts`) and a caller reads nothing itself.
   *
   * Owner-window-only, like the mutations: a log carries absolute paths, prompts and command lines. It is also
   * the one service call fetched **on demand** — the row's disclosure asks when it is opened, and its Refresh
   * asks again — because most visits to the row do not want a file read, and an empty `lines` with a non-empty
   * `path` is the ordinary "nothing has written one yet" rather than a failure.
   */
  getDaemonLog(): Promise<DaemonLogAnswer>;

  /* — Team / Job (M5) — */
  createTeam(input: {
    label: string;
    memberLabel?: string;
    rolesOffered?: readonly import("@envoydev/protocol").JobRole[];
    roleCatalog?: readonly import("@envoydev/protocol").RoleDef[];
    ttlHours?: number;
  }): Promise<
    | {
        ok: true;
        team: {
          id: string;
          label: string;
          tokenExpiresAt: string;
          tokenGeneration: number;
          roleCatalog: readonly import("@envoydev/protocol").RoleDef[];
          members: readonly unknown[];
          createdAt: string;
          updatedAt: string;
        };
        token: string;
        invite: string;
      }
    | Refusal
  >;
  listTeams(): Promise<
    | {
        ok: true;
        teams: ReadonlyArray<{
          id: string;
          label: string;
          tokenExpiresAt: string;
          tokenGeneration: number;
          roleCatalog: readonly import("@envoydev/protocol").RoleDef[];
          members: ReadonlyArray<{
            id: string;
            label: string;
            rolesOffered: readonly string[];
            rolesAssigned?: readonly string[];
            connection: { status: string; transport: string };
          }>;
          membersMayStartJobs?: boolean;
          createdAt: string;
          updatedAt: string;
        }>;
      }
    | Refusal
  >;
  teamStatus(teamId: string): Promise<
    | { ok: true; team: unknown; board: readonly import("@envoydev/protocol").MemberStatus[] }
    | Refusal
  >;
  rotateTeamToken(teamId: string, ttlHours?: number): Promise<
    | { ok: true; team: unknown; token: string; invite?: string }
    | Refusal
  >;
  dissolveTeam(teamId: string): Promise<{ ok: true; dissolved: true } | Refusal>;
  joinTeam(input: {
    token: string;
    label: string;
    rolesOffered?: readonly import("@envoydev/protocol").JobRole[];
    hostHints?: string;
  }): Promise<
    | { ok: true; teamId: string; memberId: string; team: { id: string; label: string } }
    | Refusal
  >;
  createJob(input: {
    teamId: string;
    title: string;
    goal: string;
    projectId?: string;
    steps?: readonly {
      role: import("@envoydev/protocol").JobRole;
      brief: string;
      worktreeKey: string;
      cwdHint: string;
      dependsOn?: readonly string[];
    }[];
  }): Promise<{ ok: true; job: import("@envoydev/protocol").Job } | Refusal>;
  /** Idempotent Team draft from Work / GitHub `externalRef`. */
  createJobFromSource(input: {
    teamId: string;
    sourceRef: string;
    title: string;
    goal: string;
    projectId?: string;
    steps?: readonly {
      role: import("@envoydev/protocol").JobRole;
      brief: string;
      worktreeKey: string;
      cwdHint: string;
      dependsOn?: readonly string[];
    }[];
    policy?: Partial<import("@envoydev/protocol").FailurePolicy>;
  }): Promise<
    { ok: true; job: import("@envoydev/protocol").Job; created: boolean } | Refusal
  >;
  listJobs(filter: { teamId?: string; projectId?: string }): Promise<
    | { ok: true; jobs: readonly import("@envoydev/protocol").Job[] }
    | Refusal
  >;
  getJob(jobId: string): Promise<{ ok: true; job: import("@envoydev/protocol").Job } | Refusal>;
  startJob(jobId: string): Promise<{ ok: true; job: import("@envoydev/protocol").Job } | Refusal>;
  pauseJob(jobId: string): Promise<{ ok: true; job: import("@envoydev/protocol").Job } | Refusal>;
  stopJob(jobId: string): Promise<{ ok: true; job: import("@envoydev/protocol").Job } | Refusal>;
  stopJobStep(jobId: string, stepId: string, reason?: string): Promise<{ ok: true; job: import("@envoydev/protocol").Job } | Refusal>;
  reassignJobStep(jobId: string, stepId: string, memberId?: string): Promise<{ ok: true; job: import("@envoydev/protocol").Job } | Refusal>;
  suggestJobSteps(
    jobId: string,
    options?: {
      templateId?: string;
      parallelCount?: number;
      hint?: string;
    },
  ): Promise<
    | { ok: true; templateId: string; steps: readonly unknown[]; note: string }
    | Refusal
  >;
  listJobStepTemplates(): Promise<
    | {
        ok: true;
        templates: ReadonlyArray<{ id: string; title: string; detail: string }>;
      }
    | Refusal
  >;
  assessGitContentBus(path: string): Promise<
    | { ok: true; path: string }
    | { ok: false; policy: "path-missing" | "not-a-git-repo" | "no-git-remote" | "git-missing" }
    | Refusal
  >;
  /** Combined crew + Git Start gate — same answer desktop Job pane and Mobile use. */
  assessTeamJobReadiness(jobId: string): Promise<
    | {
        ok: true;
        canStart: boolean;
        jobStatus: string;
        message: string;
        messageKey?: string;
        messageValues?: Record<string, string>;
        blockKind?: string;
        missingRoles: readonly import("@envoydev/protocol").JobRole[];
        offlineLabels: readonly string[];
        git: { ok: true } | { ok: false; policy: "path-missing" | "not-a-git-repo" | "no-git-remote" | "git-missing" };
        board: readonly import("@envoydev/protocol").MemberStatus[];
      }
    | Refusal
  >;
  updateJobSteps(
    jobId: string,
    steps: readonly {
      role: import("@envoydev/protocol").JobRole;
      brief: string;
      worktreeKey: string;
      cwdHint: string;
      dependsOn?: readonly string[];
      id?: string;
    }[],
  ): Promise<{ ok: true; job: import("@envoydev/protocol").Job } | Refusal>;
  updateJobPolicy(
    jobId: string,
    policy: Partial<import("@envoydev/protocol").FailurePolicy>,
  ): Promise<{ ok: true; job: import("@envoydev/protocol").Job } | Refusal>;
  updateTeamSettings(
    teamId: string,
    patch: { membersMayStartJobs?: boolean },
  ): Promise<
    | {
        ok: true;
        team: {
          id: string;
          label: string;
          tokenExpiresAt: string;
          tokenGeneration: number;
          roleCatalog: readonly import("@envoydev/protocol").RoleDef[];
          members: readonly unknown[];
          membersMayStartJobs?: boolean;
          createdAt: string;
          updatedAt: string;
        };
      }
    | Refusal
  >;
  /** Push current branch (default origin / HEAD) for a project work tree. */
  gitPush(input: {
    projectId: string;
    remote?: string;
    refspec?: string;
  }): Promise<{ ok: true; summary: string } | Refusal>;
  kickMember(teamId: string, memberId: string): Promise<{ ok: true; kicked: true } | Refusal>;
  setJobStallAutomation(
    jobId: string,
    enabled: boolean,
  ): Promise<{ ok: true; job: import("@envoydev/protocol").Job } | Refusal>;
  listInboundJobOffers(): Promise<
    | {
        ok: true;
        offers: ReadonlyArray<
          import("@envoydev/protocol").StepOffer & { originWs: string; receivedAt: string }
        >;
      }
    | Refusal
  >;
  acceptInboundJobStepOffer(
    offerId: string,
    resolvedCwd: string,
  ): Promise<{ ok: true; offerId: string; status: "accepted"; runId?: string; taskId?: string } | Refusal>;
  refuseInboundJobStepOffer(
    offerId: string,
    policy: string,
  ): Promise<{ ok: true; offerId: string; status: "refused"; policy: string } | Refusal>;
  listTeamMemberships(): Promise<
    | {
        ok: true;
        memberships: ReadonlyArray<{
          teamId: string;
          memberId: string;
          label: string;
          teamLabel: string;
          rolesOffered: readonly string[];
          rolesAssigned?: readonly string[];
          roleCatalog?: readonly import("@envoydev/protocol").RoleDef[];
          acceptPolicy: import("@envoydev/protocol").AcceptPolicy;
          joinedAt: string;
          originWs: string;
        }>;
      }
    | Refusal
  >;
  setMemberAcceptPolicy(
    teamId: string,
    memberId: string,
    acceptPolicy: import("@envoydev/protocol").AcceptPolicy,
  ): Promise<{ ok: true; member: unknown } | Refusal>;
  setTeamRoleCatalog(
    teamId: string,
    roleCatalog: readonly import("@envoydev/protocol").RoleDef[],
  ): Promise<{ ok: true; team: unknown } | Refusal>;
  setMemberRolesAssigned(
    teamId: string,
    memberId: string,
    roles: readonly import("@envoydev/protocol").JobRole[],
  ): Promise<{ ok: true; member: unknown } | Refusal>;
  setMemberRolesOffered(
    teamId: string,
    memberId: string,
    rolesOffered: readonly import("@envoydev/protocol").JobRole[],
  ): Promise<{ ok: true; member: unknown } | Refusal>;
  suggestMemberRoles(
    teamId: string,
    memberId: string,
    hint?: string,
  ): Promise<{ ok: true; roles: readonly string[]; note: string } | Refusal>;
  /** Origin: pending/accepted offers for a job (Accept UI when local AcceptPolicy is manual). */
  listJobOffers(
    jobId: string,
  ): Promise<{ ok: true; offers: readonly import("@envoydev/protocol").StepOffer[] } | Refusal>;
  /** Owner window only — plaintext team token for pre-auth mutators. */
  getTeamToken(teamId: string): Promise<{ ok: true; teamId: string; token: string } | Refusal>;
  /** Origin Accept for a persisted local offer (not pre-auth). */
  acceptLocalJobStepOffer(
    offerId: string,
    resolvedCwd: string,
  ): Promise<{ ok: true; offerId: string; status: "accepted"; runId?: string } | Refusal>;
  refuseLocalJobStepOffer(
    offerId: string,
    policy: string,
  ): Promise<{ ok: true; offerId: string; status: "refused"; policy: string } | Refusal>;
  /** @deprecated Prefer acceptLocalJobStepOffer for origin-local work. */
  acceptJobStepOffer(
    offerId: string,
    resolvedCwd: string,
    teamToken: string,
  ): Promise<{ ok: true; offerId: string; status: "accepted"; runId?: string } | Refusal>;
  refuseJobStepOffer(
    offerId: string,
    policy: string,
    teamToken: string,
  ): Promise<{ ok: true; offerId: string; status: "refused"; policy: string } | Refusal>;
  /** Critical action: force-fail a step (§4.6 / §7.8). */
  failJobStep(
    jobId: string,
    stepId: string,
    reason?: string,
  ): Promise<{ ok: true; job: import("@envoydev/protocol").Job } | Refusal>;
  /** Origin: answer a job-step approval (local or remote; first wins). */
  answerJobStepApproval(
    jobId: string,
    stepId: string,
    requestId: string,
    optionId: string,
  ): Promise<{ ok: true; answered: boolean; alreadyResolved: boolean } | Refusal>;
  getWorkPolicy(): Promise<
    | { ok: true; policy: import("@envoydev/work-model").WorkPolicy }
    | Refusal
  >;
  setWorkPolicy(
    patch: Partial<
      Pick<
        import("@envoydev/work-model").WorkPolicy,
        | "acceptMode"
        | "allowList"
        | "requireApprovalsForUnattended"
        | "enabled"
        | "githubPollIntervalMs"
        | "githubPollRepo"
      >
    >,
  ): Promise<{ ok: true; policy: import("@envoydev/work-model").WorkPolicy } | Refusal>;
  listWorkAttention(projectId?: string): Promise<
    | { ok: true; tickets: readonly import("@envoydev/work-model").WorkTicket[] }
    | Refusal
  >;
  listWorkTickets(filter?: {
    projectId?: string;
    includeEnded?: boolean;
  }): Promise<
    | { ok: true; tickets: readonly import("@envoydev/work-model").WorkTicket[] }
    | Refusal
  >;
  promoteTaskToWork(
    taskId: string,
    title?: string,
  ): Promise<{ ok: true; ticket: import("@envoydev/work-model").WorkTicket } | Refusal>;
  createWorkTicket(input: {
    title: string;
    projectId?: string;
    taskId?: string;
  }): Promise<{ ok: true; ticket: import("@envoydev/work-model").WorkTicket } | Refusal>;
  stopWorkTicket(id: string, reason?: string): Promise<
    | { ok: true; ticket: import("@envoydev/work-model").WorkTicket }
    | Refusal
  >;
  retryWorkTicket(id: string): Promise<
    | { ok: true; ticket: import("@envoydev/work-model").WorkTicket }
    | Refusal
  >;
  answerWorkAttention(id: string, text: string): Promise<
    | { ok: true; ticket: import("@envoydev/work-model").WorkTicket }
    | Refusal
  >;
  enqueueWorkCandidate(
    text: string,
    strength?: import("@envoydev/work-model").MandateStrength,
  ): Promise<{ ok: true; candidate: import("@envoydev/work-model").WorkCandidate } | Refusal>;
  listWorkCandidates(): Promise<
    | { ok: true; candidates: readonly import("@envoydev/work-model").WorkCandidate[] }
    | Refusal
  >;
  triageWorkCandidate(
    id: string,
    assessmentAccepts?: boolean,
  ): Promise<
    | {
        ok: true;
        candidate: import("@envoydev/work-model").WorkCandidate;
        ticket?: import("@envoydev/work-model").WorkTicket;
      }
    | Refusal
  >;
  githubPoll(repo?: string): Promise<
    | {
        ok: true;
        triggers: number;
        candidates: number;
        wouldAccept?: number;
        accepted?: number;
        ackFailed?: number;
      }
    | ({ ok: false; triggers: number; candidates: number; error: string; ackFailed?: number } &
        Partial<Refusal>)
    | Refusal
  >;
  githubReply(threadKey: string, body: string): Promise<{ ok: true } | Refusal>;
}
