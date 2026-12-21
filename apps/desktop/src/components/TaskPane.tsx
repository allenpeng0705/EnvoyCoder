/**
 * The pane: header, transcript, composer.
 *
 * Four deliberate choices, each inherited from something that works rather than invented here:
 *
 *   1. **The header states where the work is.** Host only appears when the task is not on this
 *      machine — saying "This machine" on every local task is noise. Cwd and branch stay visible.
 *   2. **Send while running always queues.** Shift-click Send / Alt+Enter steers for one press
 *      (polish §2). Stop stays cancel-only. Mobile keeps its own queue/steer preference.
 *   3. **Approvals take over the composer**, not a modal. Transcript keeps history; the pending
 *      decision owns the composer chrome so it cannot scroll away (`docs/envoydev-ui-polish.md` §1).
 *   4. **Event folding lives in `state/transcript.ts`.** This file turns rows into elements and, at
 *      render time, wraps process rows in Steps (`segmentTranscriptSteps`) so the final answer stays
 *      the focus.
 *
 * ## Where "Remove task" went, and why it is not here any more
 *
 * The header used to carry it, with its own inline confirmation. It now lives on the task's **row in the
 * rail** (`CoderSidebar`'s row menu), and this pane has no removal control at all. The reason is the one
 * the rail's own comment gives: the action changes the *row*, so the row is where the confirmation can
 * show the thing being decided — and one destructive action with one home is one sentence to keep true
 * instead of two that drift. The wording did not move anywhere: the row menu renders the same
 * `task.remove.*` keys this pane used, including the sentence that says the task leaves the rail and is
 * archived and that the folder and its files are not touched. Its two tests moved with it rather than
 * being dropped — "ask before removing, and Cancel removes nothing" is asserted in `sidebar.test.tsx`.
 */

import type { JSX } from "react";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type {
  AgentId,
  AgentProviderSummary,
  CatalogEntry,
  HarnessSummary,
  ProbeOutcome,
  Project,
  PromptImage,
  RunEvent,
  Task,
} from "@envoydev/protocol";
import { isHarnessId } from "@envoydev/protocol";

import { hasShellPicker, pickFolder } from "../client/folder-picker.js";
import { agentFor, agentForProvider } from "../composer/agent-for.js";
import {
    canSend,
    composeTurn,
    ingestFiles,
    MAX_ATTACHMENTS,
    pastedImages,
  type ComposerAttachment,
  type IngestNotice,
} from "../composer/attachments.js";
import {
  composerControls,
  displayModelId,
  modeOffReason,
  modelOffReason,
  taskLocationLabel,
  thinkingOffReason,
} from "../composer/controls.js";
import {
  isPlanReviewApproveChoice,
  isPlanReviewAsk,
  planReviewOptionLabel,
  shouldAutoPlanFirst,
  stripPlanFirstFraming,
  withPlanFirstFraming,
} from "../composer/plan-gate.js";
import { canResumeRun } from "../composer/resume.js";
import { harnessBadge, harnessLabel, modelAcceptsBareId } from "../composer/harness-label.js";
import {
  filterSlashCommands,
  latestSlashCommands,
  slashQuery,
} from "../composer/slash-commands.js";
import { probeAsk, publishesOnlyInSession, type ProbeState } from "../composer/probe.js";
import { composerFeatures } from "@envoydev/agent-catalog/features";
import { useT } from "../i18n/context.js";
import {
  EXPLORER_WIDTH_DEFAULT,
  EXPLORER_WIDTH_MAX,
  EXPLORER_WIDTH_MIN,
  EXPLORER_WIDTH_VAR,
  usePanelWidths,
} from "../layout/panel-widths.js";
import { ResizeHandle } from "./ResizeHandle.js";
import {
  localize,
  localizeText,
  noticeOf,
  type Refusal,
  type WriteFailure,
  statusKey,
} from "../i18n/notice.js";
import {
  buildTaskTranscript,
  buildTranscript,
  type TranscriptEntry,
} from "../state/transcript.js";
import {
  segmentTranscriptSteps,
  type StepsSegment,
} from "../state/transcript-steps.js";
import { toolGroupSummary } from "../state/tool-group-summary.js";
import {
  activeAutonomyPreset,
  modeLooksReadOnly,
  type AutonomyPresetId,
} from "../composer/autonomy-presets.js";
import { diffStatFromChanges, type DiffStat } from "../composer/diff-stat.js";
import { liveToolsHeadline } from "../composer/live-tool-headline.js";
import {
  followUpMustQueue,
  resolveFollowUpMode,
  resolveSendWhileRunning,
} from "../composer/send-while-running.js";
import { askingIsDeliverable } from "../composer/stop-asking.js";
import {
  dictationSupported,
  startDictation,
  type DictationSession,
} from "../composer/voice-dictation.js";
import { workingPeekParts, workingPeekTail } from "../composer/working-peek.js";
import { ApprovalChoices } from "./ApprovalChoices.js";
import { ComposerControls } from "./ComposerControls.js";
import { AttachButton, AttachmentTray } from "./ComposerAttach.js";
import { PlanCard } from "./PlanCard.js";
import { RunDiffNote } from "./RunDiffNote.js";
import { ToolCard, type ToolOpenView } from "./tools/ToolCard.js";
import {
  ExplorerSidebar,
  type ChangeListing,
  type DirectoryListing,
  type ExplorerChange,
} from "./ExplorerSidebar.js";
import type { OpenedFile } from "./FileView.js";
import { SlashCommandList } from "./SlashCommandList.js";
import type { StashActions } from "./StashPanel.js";
import { WorkArea, type FileOpenRequest, type OpenedDiff } from "./WorkArea.js";
import { FolderIcon } from "./icons.js";
import { MessageMarkdown } from "./markdown/MessageMarkdown.js";
import { AgentPicker } from "./ProjectAgentPicker.js";

export interface TaskPaneProps {
  task: Task;
  project: Project | undefined;
  /** The events of the run this pane is showing, oldest first. */
  events: readonly RunEvent[];
  /**
   * Every cached run of this task (oldest first). When set, the pane folds each run on its own
   * `seq` space then concatenates — so a new send does not hide earlier turns.
   */
  runSlices?: readonly { events: readonly RunEvent[] }[];
  /** The run's own status, which the header shows and the composer branches on. */
  runLive: boolean;
  /**
   * Say something to the running turn.
   *
   * **It answers**, and the answer is what decides whether the field is cleared: `undefined` means it landed, a
   * refusal means the message is still the user's — the words stay in the box, the refusal is rendered under the
   * composer, and the next press can try again (or, when the daemon said the run is finished, start a new one).
   * A composer that cleared the field on the way out lost the message to a refusal nobody had answered yet.
   */
  onSend: (
    text: string,
    mode: "queue" | "steer",
    images?: PromptImage[],
  ) => WriteFailure | Promise<WriteFailure>;
  onCancel: () => void | Promise<void>;
  onAnswer: (
    requestId: string,
    choice: string | readonly string[] | { text: string },
    options?: { stopAsking?: boolean; stopAskingScope?: "session" | "machine" },
  ) => void | Promise<void>;
  /**
   * Start this task's run with the first message.
   *
   * `agentModeId` and `model` arrive **only when there is one to send** — when the agent can be put
   * into a mode or onto a model and one is chosen. The daemon reads the task's stored values when an
   * argument is absent, so the two say the same thing; carrying them here as well is what keeps the
   * control's *displayed* value and the value the run is started with identical even if the
   * `updateTask` that saved the choice is still in flight.
   *
   * `resume` is true when the pane is rejoining a session the transcript already named as resumable
   * and the agent advertises resume — otherwise a fresh session.
   */
  onStart: (
    prompt: string,
    agentModeId?: string,
    model?: string,
    thinkingLevel?: string,
    images?: PromptImage[],
    resume?: boolean,
    displayPrompt?: string,
  ) => WriteFailure | Promise<WriteFailure>;
  /** Remember the agent's mode for this task, so the next run starts the way the user left it. */
  onChangeMode?: (agentModeId: string) => void | Promise<void>;
  /**
   * Remember this task's model. `""` clears it, which is a real choice — the agent's own default —
   * and the only way to undo a model without replacing it with another one.
   */
  onChangeModel?: (model: string) => void | Promise<void>;
  /**
   * Remember this task's thinking level, on exactly the model's terms.
   *
   * A level is the agent's own id, so `""` here also means "the agent's own default": the value is
   * cleared rather than stored, and the next run leaves the choice to the agent.
   */
  onChangeThinking?: (level: string) => void | Promise<void>;
  /** Remember Fast or Plan for this task. The next run applies whichever the agent accepts. */
  onToggleFeature?: (
    id: "fast_mode" | "plan_mode",
    value: boolean,
  ) => WriteFailure | Promise<WriteFailure>;
  /** Envoy Harness Mobile / Web tools. `""` is Off. */
  onChooseDomainPreset?: (
    preset: "" | "mobile" | "webdev",
  ) => WriteFailure | Promise<WriteFailure>;
  /** Move this task to another folder. Applies to the next run — the agent keeps the one it started in. */
  onChangeFolder?: (path: string) => void | Promise<void>;
  /**
   * The agents this daemon offers, from `coder.listHarnesses` — the mode picker's data.
   *
   * Optional because the list arrives asynchronously, and because a pane rendered on its own (a test,
   * a preview) has no daemon to ask. Absent means *unknown*, which the control says out loud rather
   * than rendering as an agent with no modes — two different facts that must not look alike.
   */
  harnesses?: readonly HarnessSummary[];
  providers?: readonly AgentProviderSummary[];
  catalog?: readonly CatalogEntry[];
  /**
   * Show "Allow and don't ask again" on permission cards — only when this
   * agent accepts an approval policy and Settings still asks.
   */
  canStopAskingApprovals?: boolean;
  /**
   * Settings → Ask before risky steps. Drives the composer autonomy chip
   * (Read only / Default / Full access) without inventing a second policy.
   */
  requireApproval?: boolean;
  /** Settings → Guardian reviews non-destructive permission cards. */
  approvalsReviewer?: "user" | "guardian";
  /** Apply a Codex-inspired autonomy preset (Settings Asking + optional mode). */
  onChooseAutonomyPreset?: (preset: AutonomyPresetId) => void;
  /**
   * Sibling tasks in this project that are running or need input — track pills above the composer.
   * Click selects that task. Absent or empty draws nothing.
   */
  trackPills?: readonly {
    taskId: string;
    title: string;
    kind: "running" | "needs-input";
  }[];
  /** Select another task (track pill). */
  onSelectTask?: (taskId: string) => void;
  /** Promote this task to a Work item (Work Engine lane). */
  onPromoteToWork?: () => void | Promise<unknown>;
  /**
   * Change this *task's* coding agent. Applies to the next run.
   *
   * Absent in a pane rendered without a write path (a test, a preview).
   */
  onChangeHarness?: (harness: AgentId) => Promise<{ ok: true } | Refusal>;
  /**
   * Ask this agent what it offers, before any run — the pre-flight probe.
   *
   * A callback rather than a flag, because the *decision* to ask belongs to this pane (it is the one that
   * knows a control is being rendered for an agent whose options exist only inside a session) and the
   * *call* belongs to the store. Absent in a pane rendered without a daemon, which is what a test does —
   * and then no probe is offered at all, rather than a button that goes nowhere.
   */
  onProbeAgent?: (
    harness: AgentId,
    options: { force: boolean },
  ) => Promise<{ ok: true; outcome: ProbeOutcome; detail: string } | Refusal>;
  /**
   * Does the connected daemon serve `coder.probeSessionOptions`?
   *
   * From `coder.hello`'s own `methods`, so a window attached to an **older daemon** (the shell attaches to
   * whichever build owns the port) shows the unaware state instead of a button that would come back
   * "Method not found". `undefined` is no.
   */
  probeSupported?: boolean;
  /**
   * Whether the title bar's explorer control is on.
   *
   * The button lives in the window chrome, not in this pane: that is the top-right control, and it
   * has to be there even before a daemon has advertised the listing methods. This pane only draws
   * the sidebar.
   */
  explorerOpen?: boolean;
  /** Open the explorer sidebar if it is closed (composer diff pill). */
  onEnsureExplorer?: () => void;
  /** List one folder. A refusal is shown in the sidebar, not the window banner. */
  onListDirectory?: (path: string) => Promise<DirectoryListing>;
  /** Git changes in the task folder. `repo: false` is an answer, not a failure. */
  onListChanges?: (path: string) => Promise<ChangeListing>;
  /**
   * The Changes tab's three git writes, passed straight through.
   *
   * The pane owns the layout, the sidebar owns the list: a copy of these here would be a second place that
   * decides what the tab can do, and the first thing to go stale is always the copy further from the data.
   */
  onStage?: (paths: readonly string[]) => Promise<{ ok: true; changes: readonly ExplorerChange[] } | Refusal>;
  onUnstage?: (paths: readonly string[]) => Promise<{ ok: true; changes: readonly ExplorerChange[] } | Refusal>;
  onCommit?: (message: string) => Promise<{ ok: true; sha: string; changes: readonly ExplorerChange[] } | Refusal>;
  /** The stash operations, handed straight to the sidebar: the pane decides nothing about them. */
  stash?: StashActions;
  /** Open one file from the explorer into a tab. */
  onReadFile?: (path: string) => Promise<{ ok: true; file: OpenedFile } | Refusal>;
  /** Open one change as a diff tab. `directory` is the task folder. */
  onReadDiff?: (
    directory: string,
    path: string,
    from?: string,
  ) => Promise<{ ok: true; diff: OpenedDiff } | Refusal>;
  /** Create an empty file or a folder in the task's directory. */
  onCreateEntry?: (
    directory: string,
    name: string,
    kind: "file" | "dir",
  ) => Promise<{ ok: true; path: string } | Refusal>;
  /** Start another conversation in this project. The tab row's Task item. */
  onNewTask?: () => void;
  /**
   * Envoy Harness worktree review (`session/review`). Absent when the window cannot call it —
   * other agents keep their own review tools, and the control stays hidden.
   */
  onReviewChanges?: (options?: {
    staged?: boolean;
  }) => Promise<WriteFailure>;
}

/**
 * What a brand-new chat offers to start with.
 *
 * Design law 6 is "empty states teach" — this one teaches *and* removes the blank-page problem, which
 * is the other half of "hard to use": an empty composer with no idea what to type. A chip fills the
 * composer and puts the cursor at the end; it deliberately does **not** send, because sending a
 * sentence the user has not read is not help, it is a surprise.
 */
const SUGGESTIONS = [
  "task.empty.suggestion.one",
  "task.empty.suggestion.two",
  "task.empty.suggestion.three",
] as const;

export function TaskPane(props: TaskPaneProps): JSX.Element {
  const t = useT();
  const { setExplorerWidth } = usePanelWidths();
  const { task, project, events } = props;
  /** Session still attached (incl. Cursor idle keep-alive) — follow-ups use onSend, not startRun. */
  const sessionLive = props.runLive;
  // File tabs live in WorkArea; the composer stays mounted so approvals and send
  // remain reachable while a file is open (chat workflow UX).
  const [openRequest, setOpenRequest] = useState<FileOpenRequest | undefined>(undefined);

  /** Tool-card path → WorkArea file or diff tab (same request shape as the explorer). */
  const openToolPath = (path: string, view: ToolOpenView): void => {
    const name = path.split(/[/\\]/).pop() || path;
    setOpenRequest({
      path,
      name,
      nonce: Date.now(),
      ...(view === "diff" ? { view: "diff" as const } : {}),
    });
  };
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([]);
  const [attachNotice, setAttachNotice] = useState<string | undefined>(undefined);
  const [dropping, setDropping] = useState(false);
  const [diffStat, setDiffStat] = useState<DiffStat | undefined>(undefined);
  const [explorerFocus, setExplorerFocus] = useState<{ tab: "files" | "changes"; token: number }>({
    tab: "files",
    token: 0,
  });
  /** Staged-only maps to ACP `session/review` `{ staged: true }`. */
  const [reviewStagedOnly, setReviewStagedOnly] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [dictating, setDictating] = useState(false);
  const dictationRef = useRef<DictationSession | undefined>(undefined);
  /**
   * Words already sent, shown before the daemon's `run.message` lands (or forever, if an older
   * daemon never echoes the opening prompt). Dropped when a matching user row appears after the
   * point we recorded, or when the send is refused and the draft is restored.
   */
  const [localEchoes, setLocalEchoes] = useState<
    readonly {
      id: string;
      text: string;
      mode: "queue" | "steer";
      delivered: "queued" | "steered";
      afterCount: number;
    }[]
  >([]);
  /**
   * A model turn is in flight, or a follow-up was just queued while Cursor idle keep-alive still
   * reports `idle` (status flips to `running` a beat later). Idle alone must not show Working /
   * “Will send when the agent finishes” over a finished reply.
   */
  const turnBusy =
    sessionLive &&
    (task.status === "running" || (task.status === "idle" && localEchoes.length > 0));
  const running = sessionLive;
  /** A mode the user has just chosen, before the task's saved copy comes back. */
  const [pickedMode, setPickedMode] = useState<string | undefined>(undefined);
  /** A model the user has just chosen, for the same reason and with the same lifetime. */
  const [pickedModel, setPickedModel] = useState<string | undefined>(undefined);
  /** A thinking level the user has just chosen, for the same reason again. */
  const [pickedThinking, setPickedThinking] = useState<string | undefined>(undefined);
  /** Why the folder chooser would not open, after a click that tried. */
  const [pickerProblem, setPickerProblem] = useState<string | undefined>(undefined);
  /**
   * What this pane knows about asking each agent what it offers, **keyed by agent**.
   *
   * Keyed by agent rather than by task, and deliberately not cleared when the task changes: the answer is
   * a fact about an agent, so two tasks on `dsh` share it. A version keyed by task would ask again — and so
   * start the agent again — every time the user switched between two tasks that use the same one.
   */
  const [probes, setProbes] = useState<Record<string, ProbeState>>({});
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  /**
   * Follow the newest row until the reader scrolls up.
   *
   * A selected task's history often arrives a moment later (`openRun`). Marking the task "already
   * scrolled" on the empty pane left the real transcript at the top. Sticking until a scroll-up
   * means that late history, and a live reply while the reader is already at the end, still land
   * at the bottom — and reading earlier messages is not yanked.
   */
  const stickToEnd = useRef(true);
  const stickTask = useRef<string | undefined>(undefined);
  const approvalAnchorRef = useRef<HTMLLIElement | null>(null);

  const transcript =
    props.runSlices !== undefined && props.runSlices.length > 0
      ? buildTaskTranscript(props.runSlices)
      : buildTranscript(events);
  const approvalOpen = transcript.pendingApprovalId !== undefined;
  const pendingApprovalEntry = transcript.entries.find(
    (entry): entry is Extract<TranscriptEntry, { kind: "approval" }> =>
      entry.kind === "approval" &&
      entry.resolvedWith === undefined &&
      entry.requestId === transcript.pendingApprovalId,
  );
  const commandQuery = slashQuery(text);
  const commandMatches =
    commandQuery === undefined ? [] : filterSlashCommands(latestSlashCommands(events), commandQuery);
  const [commandIndex, setCommandIndex] = useState(0);
  const commandActive =
    commandMatches.length === 0 ? 0 : ((commandIndex % commandMatches.length) + commandMatches.length) % commandMatches.length;

  const pickCommand = (name: string): void => {
    setText(`/${name} `);
    setCommandIndex(0);
    inputRef.current?.focus();
  };

  // A different task in the same pane is a different agent with different modes, so a choice made for
  // the previous one must not appear to be in force here. The same when the *agent* changes: a model
  // or mode picked for the last agent is not a choice about this one, and leaving `pickedModel` set
  // would keep the header and the composer on yesterday's id after the list under the field refreshed.
  useEffect(() => {
    setPickedMode(undefined);
    setPickedModel(undefined);
    setPickedThinking(undefined);
    setPickerProblem(undefined);
    setAttachments([]);
    setAttachNotice(undefined);
    setLocalEchoes([]);
    setDropping(false);
    setDiffStat(undefined);
    // Stop dictation when the task (or agent) changes — otherwise finals append into another draft.
    dictationRef.current?.stop();
    dictationRef.current = undefined;
    setDictating(false);
  }, [task.id, task.harness]);

  // Composer diff pill — poll the same listing the Changes tab uses.
  useEffect(() => {
    if (props.onListChanges === undefined) return;
    let cancelled = false;
    const refresh = (): void => {
      void props.onListChanges?.(task.cwd).then((result) => {
        if (cancelled || !result.ok || !result.repo) {
          if (!cancelled) setDiffStat(undefined);
          return;
        }
        setDiffStat(diffStatFromChanges(result.changes));
      });
    };
    refresh();
    const timer = window.setInterval(refresh, 8_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [task.cwd, props.onListChanges, running]);

  /* ── the controls above the field: what they offer is decided in `composer/controls.ts` ── */
  const summary = isHarnessId(task.harness)
    ? props.harnesses?.find((harness) => harness.id === task.harness)
    : undefined;
  const provider = isHarnessId(task.harness)
    ? undefined
    : props.providers?.find((entry) => entry.id === task.harness);
  const agent = isHarnessId(task.harness)
    ? agentFor(task.harness, summary)
    : agentForProvider(task.harness, provider);
  /**
   * Honest gate: catalogue `sessionReview` plus the harness that delivers it. No summary → hide,
   * rather than a button whose press would invent a peer API other agents do not have.
   */
  const canReviewChanges =
    props.onReviewChanges !== undefined &&
    task.harness === "envoy-harness" &&
    summary?.capabilities.sessionReview === true;

  const runReviewChanges = (): void => {
    if (!canReviewChanges || reviewing || turnBusy || approvalOpen) return;
    props.onEnsureExplorer?.();
    setExplorerFocus({ tab: "changes", token: Date.now() });
    setReviewing(true);
    void Promise.resolve(
      props.onReviewChanges?.(reviewStagedOnly ? { staged: true } : undefined),
    ).finally(() => setReviewing(false));
  };

  /**
   * Takeover when there is a pending approval and the agent is known to support them — or when we
   * have no harness summary yet (the pending event itself is the evidence). An explicit
   * `approvals: false` keeps choices on the transcript card instead of inventing a surface.
   */
  const approvalsCatalogueKnown = summary !== undefined || provider !== undefined;
  const takeoverActive =
    pendingApprovalEntry !== undefined &&
    (!approvalsCatalogueKnown || agent.capabilities.approvals === true);
  const pendingApproval = takeoverActive ? pendingApprovalEntry : undefined;

  /**
   * Both controls, in one call: they branch on the same two facts (what the agent publishes, and
   * whether the daemon can deliver it), and computing them separately is how the two ends come to
   * disagree about the agent. The task's own model is passed in so `model.selected` is the value the
   * control would show with nothing clicked.
   */
  const controls = composerControls(agent, { running, approvalPending: approvalOpen }, {
    selectedModelId: task.model,
    // The task's stored level, so the picker opens on what the next run will use. Absent is "the
    // agent's own default", which is a state rather than a missing value — the same rule as the model.
    ...(task.thinkingLevel !== undefined ? { selectedThinkingLevel: task.thinkingLevel } : {}),
  });

  // What each picker shows: the user's just-made choice, else what the task remembers, else the agent's
  // own default. In that order, so a click is never overwritten by a request still in flight.
  const storedMode =
    task.agentModeId !== undefined && controls.mode.options.some((mode) => mode.id === task.agentModeId)
      ? task.agentModeId
      : undefined;
  const selectedModeId = pickedMode ?? storedMode ?? controls.mode.selected ?? undefined;
  const modeEnabled = controls.mode.enabled;
  const modeOff = modeOffReason(controls.mode, {
    known: summary !== undefined && agent.modes !== undefined,
    agent: agent.label,
  });
  // The model's half of the same rule, and it reads the *logic's* answer rather than the task again:
  // `task.model` is handed to `composerControls` above, so "what the control shows" is decided in one
  // place instead of being recomputed here where the two could drift. `undefined` — nothing stored and
  // nothing picked — is the agent's own default, which is a state rather than a missing value.
  const listed = controls.model.options;
  const stored =
    pickedModel ??
    (typeof controls.model.selected === "string" && controls.model.selected !== ""
      ? controls.model.selected
      : undefined);
  // Header and composer share `displayModelId`: a listed id that is not in this agent's options must
  // not stay on the title after the agent (and the list under the field) changed.
  const selectedModelId = displayModelId({
    harness: task.harness,
    kind: controls.model.kind,
    options: listed,
    stored,
  });
  // `models === undefined` is ignorance (Ask first), not `kind: "none"` — coalescing in
  // `composerControls` would otherwise make a provider look like it never takes a model.
  const modelOff = modelOffReason(controls.model, {
    known: summary !== undefined && agent.models !== undefined,
    agent: agent.label,
  });

  // The thinking level's half, and it is *two* off-states rather than one: "the agent publishes levels
  // we have not seen yet" and "this agent offers none" are different sentences, and `thinkingOffReason`
  // is what keeps the first from being read as the second.
  const selectedThinkingLevel = pickedThinking ?? controls.thinking.selected ?? undefined;
  const thinkingOff = thinkingOffReason(controls.thinking, {
    known: summary !== undefined && agent.thinking !== undefined,
    agent: agent.label,
  });
  // Idle + a resumable session in the transcript + the agent advertises resume → the next Start
  // rejoins rather than opening a blank session (`canResumeRun`).
  const canResume = canResumeRun({
    running,
    resumeCapability: agent.capabilities.resume,
    events,
  });

  /* ── asking the agent what it offers ──
     The three gates and the four states are decided in `composer/probe.ts`, so they are testable without a
     DOM; what is here is only the state machine and the call. */
  const probeState: ProbeState = probes[task.harness] ?? { state: "idle" };
  const probe = probeAsk({
    agent: agent.label,
    // `envoy-harness` publishes its models in its own source and has no thought-level surface, so there is
    // nothing a probe could learn: this is the gate that keeps the built-in harness from being spawned for
    // no reason.
    unlisted: publishesOnlyInSession(agent),
    supported: props.probeSupported === true,
    availability: agent.availability.state,
    state: probeState,
  });

  /**
   * Ask, and keep the answer against **this agent**.
   *
   * The three outcomes arrive as successes (`listed`, `none`, `unreachable`) and a failed *call* arrives as
   * a `Refusal`; both end up in the same place, because to a user they are the same statement — we could not
   * ask, and here is why — and the refusal already carries its own key, so it needs no rewording here.
   */
  const askAgent = async (force: boolean): Promise<void> => {
    const ask = props.onProbeAgent;
    if (!ask) return;
    const harness = task.harness;
    setProbes((previous) => ({ ...previous, [harness]: { state: "asking" } }));
    const answer = await ask(harness, { force });
    setProbes((previous) => ({
      ...previous,
      [harness]: {
        state: "answered",
        outcome: answer.ok ? answer.outcome : "unreachable",
        detail: answer.ok ? (noticeOf(answer.detail) ?? { message: answer.detail }) : answer,
      },
    }));
  };

  /**
   * The first ask: once per agent, when a control that needs the list is on screen.
   *
   * `probe.ask` is true only in the `idle` state of an agent the daemon can be asked about, so this cannot
   * loop — after the state becomes `asking` it is false, and it stays false once an answer arrives. A pane
   * that re-renders (a transcript event, a keystroke) does not ask again.
   */
  useEffect(() => {
    if (!probe.ask) return;
    void askAgent(false);
  }, [probe.ask, task.harness]);

  // Pending approval owns the composer — keep the related transcript row in view.
  // Guard the call: jsdom's elements have no `scrollIntoView` implementation.
  useLayoutEffect(() => {
    if (!takeoverActive) return;
    const node = approvalAnchorRef.current;
    if (node === null || typeof node.scrollIntoView !== "function") return;
    node.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [takeoverActive, pendingApproval?.requestId]);

  // `hasShellPicker()` is synchronous on purpose (see `folder-picker.ts`): a control that decides after
  // an `await` looks like a dead click, and a disabled one can say why in the same tick as the render.
  const canChooseFolder = props.onChangeFolder !== undefined && hasShellPicker();
  /** The permanent half of the folder control's off state — attached to the chip, never a paragraph. */
  const folderUnavailable = canChooseFolder ? undefined : t("task.composer.folder.noPicker");

  const chooseFolder = async (): Promise<void> => {
    if (!props.onChangeFolder) return;
    setPickerProblem(undefined);
    const result = await pickFolder(t("task.composer.folder.aria"));
    if (result.kind === "picked") {
      await props.onChangeFolder(result.path);
      return;
    }
    // A closed dialog is not an error and is not reported; a dialog that would not open is.
    if (result.kind === "unavailable") setPickerProblem(result.reason);
  };

  // Follow the newest row when a task is opened, and whenever its history arrives after that.
  // Instant, not the pane's smooth scroll: a smooth jump starts from the previous task's position
  // and finishes on whatever height the transcript had at that moment, which is often empty.
  const onTranscriptScroll = (): void => {
    const node = transcriptRef.current;
    if (!node) return;
    stickToEnd.current = node.scrollHeight - node.scrollTop - node.clientHeight < 120;
  };

  useLayoutEffect(() => {
    if (stickTask.current !== task.id) {
      stickTask.current = task.id;
      stickToEnd.current = true;
    }
    const jump = (): void => {
      const node = transcriptRef.current;
      if (!node || !stickToEnd.current) return;
      const previous = node.style.scrollBehavior;
      node.style.scrollBehavior = "auto";
      node.scrollTop = node.scrollHeight;
      node.style.scrollBehavior = previous;
    };
    jump();
    // Code fences and diagrams change the height after the first layout. One more frame
    // catches that without waiting for another event.
    const frame = requestAnimationFrame(jump);
    return () => cancelAnimationFrame(frame);
  }, [task.id, transcript.entries.length, localEchoes.length]);

  /**
   * Echo into the transcript as soon as Send is pressed, then clear the field. A refusal restores
   * the draft and drops the echo — same shape as mobile — so a cleared composer never means the
   * words vanished into a void while we wait for `run.message`.
   */
  const clearDraft = (): void => {
    setText("");
    setAttachments([]);
    setAttachNotice(undefined);
  };

  // Promote: once the wire's user row catches up, the local echo is redundant.
  useEffect(() => {
    setLocalEchoes((prev) => {
      if (prev.length === 0) return prev;
      const next = prev.filter((echo) => {
        const later = transcript.entries.slice(echo.afterCount);
        return !later.some(
          (entry) =>
            entry.kind === "user" &&
            (entry.text === echo.text || stripPlanFirstFraming(entry.text) === echo.text),
        );
      });
      return next.length === prev.length ? prev : next;
    });
  }, [transcript.entries]);

  const displayEntries: readonly TranscriptEntry[] =
    localEchoes.length === 0
      ? transcript.entries
      : [
          ...transcript.entries,
          ...localEchoes.map(
            (echo): TranscriptEntry => ({
              kind: "user",
              id: echo.id,
              text: echo.text,
              mode: echo.mode,
              delivered: echo.delivered,
            }),
          ),
        ];

  const noticeFor = (reason: IngestNotice): string =>
    reason === "limit"
      ? t("task.composer.attach.limit", { count: MAX_ATTACHMENTS })
      : reason === "too-big"
        ? t("task.composer.attach.tooBig")
        : reason === "empty"
          ? t("task.composer.attach.empty")
          : reason === "unreadable"
            ? t("task.composer.attach.unreadable")
            : t("task.composer.attach.binary");

  const addFiles = (files: readonly File[]): void => {
    if (approvalOpen || files.length === 0) return;
    void ingestFiles(attachments, files).then((result) => {
      setAttachments(result.attachments);
      setAttachNotice(result.reason === undefined ? undefined : noticeFor(result.reason));
    });
  };

  /** Blocks a second auto-plan Send while Plan persist + startRun are in flight. */
  const startBusyRef = useRef(false);

  const dispatchStart = (
    prompt: string,
    images: PromptImage[] | undefined,
    opts: {
      mode: string | undefined;
      model: string | undefined;
      thinking: string | undefined;
      resume: boolean;
      echoText?: string;
      onSettled?: () => void;
    },
  ): void => {
    const previousText = text;
    const previousAttachments = attachments;
    const echoId = `local:${Date.now()}`;
    const afterCount = transcript.entries.length;
    const echoLabel = opts.echoText ?? prompt;
    setLocalEchoes((prev) => [
      ...prev,
      {
        id: echoId,
        text: echoLabel,
        mode: "steer",
        delivered: "steered",
        afterCount,
      },
    ]);
    clearDraft();

    const track = (answer: WriteFailure | Promise<WriteFailure>): void => {
      const restore = (): void => {
        setLocalEchoes((prev) => prev.filter((echo) => echo.id !== echoId));
        setText(previousText);
        setAttachments(previousAttachments);
      };
      const settled = (): void => {
        opts.onSettled?.();
      };
      if (answer !== undefined && typeof (answer as Promise<WriteFailure>).then === "function") {
        void (answer as Promise<WriteFailure>).then((failure) => {
          if (failure !== undefined) restore();
          settled();
        });
        return;
      }
      if (answer !== undefined) restore();
      settled();
    };

    const displayPrompt = opts.echoText !== undefined && opts.echoText !== prompt ? opts.echoText : undefined;
    // Keep the short arity when nothing optional is set — many tests assert the four-arg form.
    track(
      images === undefined && !opts.resume && displayPrompt === undefined
        ? props.onStart(prompt, opts.mode, opts.model, opts.thinking)
        : props.onStart(
            prompt,
            opts.mode,
            opts.model,
            opts.thinking,
            images,
            opts.resume ? true : undefined,
            displayPrompt,
          ),
    );
  };

  const submit = (flip = false): void => {
    // Review has no drive loop (one-shot) / shares the ACP session (keep-alive) — do not queue.
    if (reviewing || approvalOpen) return;
    if (!canSend(text, attachments)) return;
    const turn = composeTurn(text, attachments, {
      imageOnly: t("task.composer.attach.imagesOnly"),
      imagesOnly: t("task.composer.attach.imagesOnlyMany"),
      named: t("task.composer.attach.named", {
        names: attachments.map((attachment) => attachment.name).join(", "),
      }),
    });
    if (turn.prompt === "") return;
    const images = turn.images.length > 0 ? turn.images : undefined;

    if (running) {
      // Follow-ups never re-open auto plan-first. Desktop queues; Shift/Alt steers once
      // when the agent can take cancel. Cursor always queues (cancel is unsafe mid-turn).
      const mode = resolveFollowUpMode(task.harness, resolveSendWhileRunning(flip));
      const delivered = mode === "steer" ? "steered" : "queued";
      const previousText = text;
      const previousAttachments = attachments;
      const echoId = `local:${Date.now()}`;
      const afterCount = transcript.entries.length;
      setLocalEchoes((prev) => [
        ...prev,
        {
          id: echoId,
          text: turn.prompt,
          mode,
          delivered,
          afterCount,
        },
      ]);
      clearDraft();
      const track = (answer: WriteFailure | Promise<WriteFailure>): void => {
        const restore = (): void => {
          setLocalEchoes((prev) => prev.filter((echo) => echo.id !== echoId));
          setText(previousText);
          setAttachments(previousAttachments);
        };
        if (answer !== undefined && typeof (answer as Promise<WriteFailure>).then === "function") {
          void (answer as Promise<WriteFailure>).then((failure) => {
            if (failure !== undefined) restore();
          });
          return;
        }
        if (answer !== undefined) restore();
      };
      track(images === undefined ? props.onSend(turn.prompt, mode) : props.onSend(turn.prompt, mode, images));
      return;
    }

    const chosenModel = selectedModelId !== undefined && selectedModelId !== "" ? selectedModelId : undefined;
    const chosenThinking =
      thinkingOff === undefined && selectedThinkingLevel !== undefined && selectedThinkingLevel !== ""
        ? selectedThinkingLevel
        : undefined;
    const mode = modeEnabled ? selectedModeId : undefined;
    const planCapable =
      isHarnessId(task.harness) &&
      composerFeatures(task.harness, chosenModel ?? task.model).some(
        (feature) => feature.id === "plan_mode",
      );
    const planModeOn = task.planMode === true || task.agentModeId === "plan";
    const startOpts = {
      mode,
      model: chosenModel,
      thinking: chosenThinking,
      resume: canResume,
    };
    if (
      shouldAutoPlanFirst({
        prompt: turn.prompt,
        attachmentCount: attachments.length,
        planMode: planModeOn,
        planCapable,
        running: false,
      })
    ) {
      const toggle = props.onToggleFeature;
      if (toggle === undefined) {
        // Cannot persist Plan — start normally rather than frame without plan mode.
        dispatchStart(turn.prompt, images, startOpts);
        return;
      }
      // Large change → plan first automatically; ask only when the plan is ready to implement.
      // Persist Plan first — do not start if that write fails (framing without plan mode is worse).
      // Busy flag blocks a second Send while updateTask + startRun are still in flight.
      if (startBusyRef.current) return;
      startBusyRef.current = true;
      void Promise.resolve(toggle("plan_mode", true))
        .then((failure) => {
          if (failure !== undefined) {
            startBusyRef.current = false;
            return;
          }
          dispatchStart(withPlanFirstFraming(turn.prompt), images, {
            ...startOpts,
            echoText: turn.prompt,
            onSettled: () => {
              startBusyRef.current = false;
            },
          });
        })
        .catch(() => {
          startBusyRef.current = false;
        });
      return;
    }

    dispatchStart(turn.prompt, images, startOpts);
  };

  const explorer =
    props.explorerOpen === true &&
    props.onListDirectory !== undefined &&
    props.onListChanges !== undefined;

  return (
    <section
      className={["pane", explorer ? "pane--explorer" : ""].filter(Boolean).join(" ")}
      aria-label={t("task.aria", { title: task.title || t("task.untitled") })}
    >
      <header className="pane__header">
        <div className="pane__title-group">
          <h1 className="pane__title">{task.title || t("task.untitled")}</h1>
          <div className="pane__meta">
            {/* Dot + short word (Working / Ready / Needs you) so state is scannable without Steps.
                Agent and model stay link-style text, not chips. */}
            <span
              className={`dot ${dotClassFor(task.status)}`}
              aria-hidden
            />
            <span
              className="pane__status-label"
              data-testid="pane-status-label"
              title={t(statusKey(task.status))}
            >
              {t(statusKey(task.status))}
            </span>
            {props.onChangeHarness !== undefined && props.harnesses !== undefined ? (
              <AgentPicker
                current={task.harness}
                harnesses={props.harnesses}
                {...(props.providers !== undefined ? { providers: props.providers } : {})}
                {...(props.catalog !== undefined ? { catalog: props.catalog } : {})}
                appearance="meta"
                ariaKey="task.agent.picker.aria"
                titleKey="task.agent.picker.title"
                menuKey="task.agent.picker.menu"
                onChoose={props.onChangeHarness}
              />
            ) : (
              <span className="pane__meta-link" title={isHarnessId(task.harness) ? harnessLabel(task.harness) : task.harness}>
                {isHarnessId(task.harness) ? harnessBadge(task.harness) : task.harness}
              </span>
            )}
            {selectedModelId ? (
              <>
                <span className="pane__meta-sep" aria-hidden>
                  ·
                </span>
                <span className="pane__meta-link" title={selectedModelId}>
                  {selectedModelId}
                </span>
              </>
            ) : null}
            {/* **Where the task runs, and the control that moves it.**
                Same link style as the facts beside it — a chip here would reintroduce the uneven pills.
                The press still opens the folder chooser; the whole path stays in the title. */}
            <span className="pane__meta-sep" aria-hidden>
              ·
            </span>
            <button
              type="button"
              className="pane__meta-link pane__cwd"
              title={
                folderUnavailable === undefined ? task.cwd : `${task.cwd} — ${folderUnavailable}`
              }
              aria-label={t("task.composer.folder.aria")}
              {...(folderUnavailable !== undefined ? { "aria-describedby": "pane-cwd-reason" } : {})}
              disabled={!canChooseFolder}
              onClick={() => void chooseFolder()}
            >
              <FolderIcon size={12} />
              {taskLocationLabel(task.cwd, project === undefined ? undefined : { label: project.label, path: project.path })}
            </button>
            {folderUnavailable === undefined ? null : (
              <p className="visually-hidden" id="pane-cwd-reason">
                {folderUnavailable}
              </p>
            )}
            {task.worktree ? (
              <>
                <span className="pane__meta-sep" aria-hidden>
                  ·
                </span>
                <span className="pane__meta-link" title={task.worktree.path}>
                  {task.worktree.branch}
                </span>
              </>
            ) : null}
            {task.hostId && task.hostId !== "local" ? (
              <>
                <span className="pane__meta-sep" aria-hidden>
                  ·
                </span>
                <span className="pane__meta-link" title={t("task.meta.host")}>
                  {task.hostId}
                </span>
              </>
            ) : null}
            {props.requireApproval !== undefined ? (
              <>
                <span className="pane__meta-sep" aria-hidden>
                  ·
                </span>
                <span
                  className="pane__posture"
                  data-testid="task-posture"
                  aria-label={t("task.posture.aria")}
                  title={t("task.posture.aria")}
                >
                  {(() => {
                    const posture = activeAutonomyPreset({
                      requireApproval: props.requireApproval === true,
                      modeUnattended:
                        controls.mode.options.find((mode) => mode.id === selectedModeId)
                          ?.unattended === true,
                      modeReadOnly: modeLooksReadOnly(selectedModeId),
                      askingDeliverable: askingIsDeliverable({ harnessId: task.harness }),
                    });
                    if (posture === "read-only") return t("task.composer.autonomy.readOnly");
                    if (posture === "full-access") return t("task.composer.autonomy.fullAccess");
                    return t("task.composer.autonomy.default");
                  })()}
                </span>
                {props.approvalsReviewer === "guardian" ? (
                  <>
                    <span className="pane__meta-sep" aria-hidden>
                      ·
                    </span>
                    <span
                      className="pane__posture"
                      data-testid="task-guardian"
                      title={t("settings.guardian.detail")}
                    >
                      {t("task.posture.guardian")}
                    </span>
                  </>
                ) : null}
              </>
            ) : null}
          </div>
          {/* **A press that failed, under the chip that was pressed.** §7.27's rule, and the reason this is
              not silence: the chooser refused, so the header says so where the click was made. */}
          {pickerProblem === undefined ? null : (
            <p className="pane__notice" role="status">
              {t("palette.pickerFailed", { detail: pickerProblem })}
            </p>
          )}
        </div>
        <div className="pane__actions">
          {props.onPromoteToWork ? (
            <button
              type="button"
              className="button button--ghost"
              title={t("work.promote")}
              onClick={() => void props.onPromoteToWork!()}
            >
              {t("work.promote")}
            </button>
          ) : null}
          {running ? (
            <button
              type="button"
              className="button button--secondary"
              title={t("task.cancel.title")}
              onClick={() => void props.onCancel()}
            >
              {t("task.cancel")}
            </button>
          ) : null}
        </div>
      </header>

      <WorkArea
        openRequest={openRequest}
        cwd={task.cwd}
        onNewTask={props.onNewTask}
        onReadFile={props.onReadFile}
        onReadDiff={props.onReadDiff ? (path, from) => props.onReadDiff!(task.cwd, path, from) : undefined}
      >
      <div className="transcript" data-testid="transcript" ref={transcriptRef} onScroll={onTranscriptScroll}>
        {transcript.hasGap ? (
          <p className="transcript__gap" role="status">
            {t("task.transcript.gap")}
          </p>
        ) : null}

        {displayEntries.length === 0 && task.runId === undefined ? (
          <div className="transcript__empty transcript__hero" data-testid="task-empty-hero">
            <p className="transcript__empty-title">{t("task.transcript.empty.title")}</p>
            <p className="transcript__empty-body">
              {t("task.transcript.empty.body", { cwd: basename(task.cwd) })}
            </p>
            <ul className="suggestions">
              {SUGGESTIONS.map((key) => (
                <li key={key}>
                  <button
                    type="button"
                    className="suggestion"
                    onClick={() => {
                      setText(t(key));
                      inputRef.current?.focus();
                    }}
                  >
                    {t(key)}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : displayEntries.length === 0 ? (
          // A run exists but its events have not arrived yet (startRun just flipped `runId`,
          // or openRun is still in flight). Showing "Start this task" here is a lie — the user
          // already sent — and it is what made every send look like the chat had been wiped.
          <p className="transcript__loading" data-testid="task-transcript-loading" role="status">
            {t("task.transcript.loading")}
          </p>
        ) : (
          <ol className="transcript__list">
            {segmentTranscriptSteps(displayEntries, { runLive: props.runLive }).map((item) => {
              if (item.kind === "steps") {
                return (
                  <StepsRow
                    key={item.id}
                    segment={item}
                    onAnswer={props.onAnswer}
                    takeoverRequestId={pendingApproval?.requestId}
                    onOpenPath={openToolPath}
                  />
                );
              }
              const index = displayEntries.indexOf(item);
              const streaming =
                item.kind === "assistant" &&
                props.runLive &&
                !displayEntries
                  .slice(index + 1)
                  .some((later) => later.kind === "assistant");
              return (
                <TranscriptRow
                  key={`${item.kind}-${item.id}`}
                  entry={item}
                  streaming={streaming}
                  onAnswer={props.onAnswer}
                  takeoverRequestId={pendingApproval?.requestId}
                  canStopAsking={props.canStopAskingApprovals === true}
                  onToggleFeature={props.onToggleFeature}
                  onOpenPath={openToolPath}
                  approvalAnchorRef={
                    item.kind === "approval" &&
                    pendingApproval !== undefined &&
                    item.requestId === pendingApproval.requestId
                      ? approvalAnchorRef
                      : undefined
                  }
                />
              );
            })}
          </ol>
        )}
      </div>
      </WorkArea>

      {explorer && props.onListDirectory && props.onListChanges ? (
        <>
          <ResizeHandle
            cssVar={EXPLORER_WIDTH_VAR}
            edge="end"
            min={EXPLORER_WIDTH_MIN}
            max={EXPLORER_WIDTH_MAX}
            defaultWidth={EXPLORER_WIDTH_DEFAULT}
            label={t("layout.resize.explorer")}
            onResize={setExplorerWidth}
          />
          <ExplorerSidebar
          {...(props.onStage !== undefined ? { onStage: props.onStage } : {})}
          {...(props.onUnstage !== undefined ? { onUnstage: props.onUnstage } : {})}
          {...(props.onCommit !== undefined ? { onCommit: props.onCommit } : {})}
          {...(props.stash !== undefined ? { stash: props.stash } : {})}
          {...(canReviewChanges
            ? {
                review: {
                  stagedOnly: reviewStagedOnly,
                  reviewing,
                  disabled: turnBusy || approvalOpen,
                  onStagedOnlyChange: setReviewStagedOnly,
                  onReview: runReviewChanges,
                },
              }
            : {})}
          cwd={task.cwd}
          focusTab={explorerFocus.tab}
          focusToken={explorerFocus.token}
          onListDirectory={props.onListDirectory}
          onListChanges={props.onListChanges}
          onOpenFile={(entry) => setOpenRequest({ path: entry.path, name: entry.name, nonce: Date.now() })}
          onOpenChange={(change) =>
            setOpenRequest({
              path: change.path,
              name: change.path.split(/[/\\]/).pop() || change.path,
              nonce: Date.now(),
              view: "diff",
              from: change.from,
            })
          }
          onCreateEntry={props.onCreateEntry}
        />
        </>
      ) : null}

      <footer className="composer">
        {props.trackPills !== undefined && props.trackPills.length > 0 ? (
          <div className="composer__tracks" role="list" aria-label={t("task.tracks.aria")}>
            {props.trackPills.map((pill) => (
              <button
                key={pill.taskId}
                type="button"
                role="listitem"
                className={
                  pill.kind === "needs-input"
                    ? "composer__track composer__track--needs"
                    : "composer__track"
                }
                onClick={() => props.onSelectTask?.(pill.taskId)}
                data-hint={
                  pill.kind === "needs-input"
                    ? t("task.tracks.needsInput")
                    : t("task.tracks.running")
                }
              >
                <span className="composer__track-dot" aria-hidden />
                <span className="composer__track-title">{pill.title || t("task.untitled")}</span>
              </button>
            ))}
          </div>
        ) : null}
        <div
          className={dropping ? "composer__card composer__card--drop" : "composer__card"}
          onDragOver={(event) => {
            if (takeoverActive || approvalOpen || !event.dataTransfer.types.includes("Files")) return;
            event.preventDefault();
            setDropping(true);
          }}
          onDragLeave={() => setDropping(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDropping(false);
            if (takeoverActive) return;
            addFiles([...event.dataTransfer.files]);
          }}
        >
          {takeoverActive && pendingApproval ? (
            <div
              className={`composer__takeover approval approval--takeover${
                isLongApprovalDetail(pendingApproval.detail) ? " approval--takeover-long" : ""
              }`}
              role="alertdialog"
              aria-label={t("task.approval.takeover.aria")}
              data-testid="approval-takeover"
            >
              <ApprovalCopy
                question={planReviewDisplay(pendingApproval, t).question}
                detail={pendingApproval.detail}
                askHint={askHintFor(pendingApproval.selection)}
              />
              <div className="approval__actions">
                <ApprovalChoices
                  entry={planReviewDisplay(pendingApproval, t).entry}
                  onAnswer={(requestId, choice, options) =>
                    answerApproval(props, pendingApproval, requestId, choice, options)
                  }
                  canStopAsking={props.canStopAskingApprovals === true}
                />
              </div>
            </div>
          ) : null}
          {/* Field stays mounted under takeover so a draft survives the pause (polish §1). */}
          {/* One session strip: Working (turn in flight) or Ready (Cursor keep-alive). Not a second dock. */}
          {turnBusy && !approvalOpen && !takeoverActive
            ? (() => {
                const liveSteps = segmentTranscriptSteps(displayEntries, {
                  runLive: true,
                }).filter(
                  (item): item is Extract<typeof item, { kind: "steps" }> =>
                    item.kind === "steps" && item.live,
                );
                const liveSegment = liveSteps[liveSteps.length - 1];
                const peekSource = liveSegment?.entries ?? [];
                const stream = stepsLiveStreamText(peekSource);
                const { summary } = workingPeekParts(stream);
                const toolHeadline = liveToolsHeadline(peekSource, t);
                const toolFallback =
                  liveSegment !== undefined && stepsHasTools(liveSegment)
                    ? toolGroupSummary(t, liveSegment.counts)
                    : undefined;
                const detail =
                  toolHeadline ?? summary ?? toolFallback ?? undefined;
                return (
                  <div
                    className="composer__session-status composer__session-status--working"
                    role="status"
                    data-testid="composer-session-status-working"
                    aria-label={t("task.composer.workingPeek.aria")}
                  >
                    <p
                      className="composer__session-status-lead"
                      data-testid="composer-working-peek-summary"
                    >
                      <span className="composer__session-status-phase">
                        {t("task.composer.session.working")}
                      </span>
                      {detail !== undefined ? (
                        <span className="composer__session-status-detail">{detail}</span>
                      ) : null}
                    </p>
                    {peekSource.some((entry) => {
                      const names =
                        entry.kind === "tool"
                          ? [entry.name]
                          : entry.kind === "tools"
                            ? entry.tools.map((tool) => tool.name)
                            : [];
                      return names.some((name) =>
                        /helper|spawn|child|subagent/i.test(name),
                      );
                    }) ? (
                      <span className="composer__helper-chip" data-testid="composer-helper-chip">
                        {t("task.composer.helper")}
                      </span>
                    ) : null}
                    <p
                      className="composer__queue-status"
                      data-testid="composer-queue-status"
                    >
                      {followUpMustQueue(task.harness)
                        ? t("task.composer.queueStatus")
                        : t("task.composer.send.queued")}
                    </p>
                  </div>
                );
              })()
            : null}
          {sessionLive &&
          task.status === "idle" &&
          !turnBusy &&
          !approvalOpen &&
          !takeoverActive ? (
            <div
              className="composer__session-status composer__session-status--ready"
              role="status"
              data-testid="composer-session-status-ready"
              aria-label={t("task.composer.session.ready.aria")}
            >
              <p className="composer__session-status-lead">
                <span className="composer__session-status-phase">
                  {t("task.composer.session.ready")}
                </span>
              </p>
            </div>
          ) : null}
          {!takeoverActive && commandMatches.length > 0 ? (
            <SlashCommandList
              commands={commandMatches}
              active={commandActive}
              label={t("task.composer.commands")}
              onPick={(command) => pickCommand(command.name)}
            />
          ) : null}
          {!takeoverActive ? (
            <AttachmentTray
              attachments={attachments}
              onRemove={(id) => {
                setAttachments((current) => current.filter((attachment) => attachment.id !== id));
                setAttachNotice(undefined);
              }}
            />
          ) : null}
          <textarea
            ref={inputRef}
            className={`composer__input${takeoverActive ? " composer__input--inert" : ""}`}
            rows={2}
            value={text}
            disabled={approvalOpen}
            aria-hidden={takeoverActive ? true : undefined}
            onChange={(event) => {
              setText(event.target.value);
              setCommandIndex(0);
            }}
            onPaste={(event) => {
              if (takeoverActive) {
                event.preventDefault();
                return;
              }
              const images = pastedImages(event.clipboardData);
              if (images.length === 0) return;
              event.preventDefault();
              addFiles(images);
            }}
            onKeyDown={(event) => {
              if (takeoverActive) {
                event.preventDefault();
                return;
              }
              if (commandMatches.length > 0) {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setCommandIndex((index) => index + 1);
                  return;
                }
                if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setCommandIndex((index) => index - 1);
                  return;
                }
                if (event.key === "Escape") {
                  event.preventDefault();
                  setText("");
                  return;
                }
                if ((event.key === "Enter" && !event.shiftKey) || event.key === "Tab") {
                  event.preventDefault();
                  const chosen = commandMatches[commandActive];
                  if (chosen) pickCommand(chosen.name);
                  return;
                }
              }
              // Enter sends, Shift+Enter is a newline. Alt+Enter flips queue/steer while live.
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit(event.altKey);
              }
            }}
            placeholder={
              approvalOpen
                ? t("task.composer.placeholder.approval")
                : sessionLive
                  ? t("task.composer.placeholder.running")
                  : t("task.composer.placeholder.idle")
            }
            aria-label={t("task.composer.aria")}
            // The keyboard contract, where a user looks for it: on the field they are typing into.
            title={t("task.composer.hint")}
          />
          {!takeoverActive && attachNotice ? <p className="composer__notice">{attachNotice}</p> : null}
          {/* **The row under the field: agent settings on the left, the action on the right.**
              Paseo's composer is a field with one button row beneath it — the attach button and the agent's
              controls at the left, send at the right (`composer/input/input.tsx`, the `buttonRow`) — and this is
              that shape now. It used to draw a second row *above* the field holding three labelled form controls,
              which is what the owner read as *"too ugly and nosing"*. */}
          {!takeoverActive ? (
          <div className="composer__toolbar">
            <AttachButton
              disabled={approvalOpen}
              onAdd={addFiles}
              onPasteFailed={() => setAttachNotice(t("task.composer.attach.pasteFailed"))}
            />
            {dictationSupported() ? (
              <button
                type="button"
                className={
                  dictating
                    ? "button button--ghost button--icon composer__voice composer__voice--live has-hint"
                    : "button button--ghost button--icon composer__voice has-hint"
                }
                data-testid="composer-voice"
                disabled={approvalOpen || takeoverActive}
                data-hint={
                  dictating ? t("task.composer.voice.stop") : t("task.composer.voice.start")
                }
                aria-label={
                  dictating ? t("task.composer.voice.stop") : t("task.composer.voice.start")
                }
                aria-pressed={dictating}
                onClick={() => {
                  if (dictating) {
                    dictationRef.current?.stop();
                    dictationRef.current = undefined;
                    setDictating(false);
                    return;
                  }
                  const session = startDictation({
                    onFinal: (piece) => {
                      setText((prev) => {
                        const gap = prev === "" || /\s$/.test(prev) ? "" : " ";
                        return `${prev}${gap}${piece.trim()}`;
                      });
                    },
                    onEnd: () => {
                      dictationRef.current = undefined;
                      setDictating(false);
                    },
                  });
                  if (session === undefined) {
                    setAttachNotice(t("task.composer.voice.unsupported"));
                    return;
                  }
                  dictationRef.current = session;
                  setDictating(true);
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="23" />
                  <line x1="8" y1="23" x2="16" y2="23" />
                </svg>
                <span className="visually-hidden">
                  {dictating ? t("task.composer.voice.stop") : t("task.composer.voice.start")}
                </span>
              </button>
            ) : null}
            {/* **The agent's settings, as a toolbar.** Each applies to the *next run* — the agent is
                launched with `task.cwd` and put into its mode right after `session/new` — so none of them
                pretends to move or re-mode a run that is already going. */}
            <ComposerControls
              modes={controls.mode.options}
              selectedModeId={selectedModeId}
              modeOff={modeOff}
              modesKind={agent.modes?.kind}
              catalogueModesHint={agent.catalogueModesHint === true}
              onChooseMode={(chosen) => {
                setPickedMode(chosen);
                void props.onChangeMode?.(chosen);
              }}
              modelKind={controls.model.kind}
              models={controls.model.options}
              selectedModelId={selectedModelId}
              modelOff={modelOff}
              modelBareId={isHarnessId(task.harness) && modelAcceptsBareId(task.harness)}
              agentLabel={agent.label}
              onChooseModel={(chosen) => {
                // `""` is the agent's own default, and it is kept as the empty string here rather than
                // collapsed to `undefined`: the pane must show the click immediately, and `undefined`
                // would fall through to the task's stored model — the very value the user just cleared.
                setPickedModel(chosen);
                void props.onChangeModel?.(chosen);
              }}
              thinkingOptions={controls.thinking.options}
              selectedThinkingLevel={selectedThinkingLevel}
              thinkingOff={thinkingOff}
              modelObservedAt={controls.model.observedAt}
              thinkingObservedAt={controls.thinking.observedAt}
              onChooseThinking={(chosen) => {
                // The model's rule, for the model's reason: `""` means "the agent's own default" and has
                // to be shown at once rather than falling through to the level the user just cleared.
                setPickedThinking(chosen);
                void props.onChangeThinking?.(chosen);
              }}
              taskId={task.id}
              harness={task.harness}
              fastMode={task.fastMode}
              planMode={task.planMode === true || task.agentModeId === "plan"}
              domainPreset={task.domainPreset}
              onChooseDomainPreset={
                props.onChooseDomainPreset === undefined
                  ? undefined
                  : (preset) => {
                      void props.onChooseDomainPreset?.(preset);
                    }
              }
              onToggleFeature={(id, value) => {
                void props.onToggleFeature?.(id, value);
              }}
              requireApproval={props.requireApproval}
              modeUnattended={
                controls.mode.options.find((mode) => mode.id === selectedModeId)?.unattended ===
                true
              }
              askingDeliverable={askingIsDeliverable({ harnessId: task.harness })}
              onChooseAutonomyPreset={props.onChooseAutonomyPreset}
              running={running}
              probeNote={probe.note}
              // Drawn only when there is a button to draw: `probe.buttonKey` is absent for an agent the
              // daemon cannot be asked about, and an enabled-looking control that goes nowhere is the bug
              // this row keeps refusing.
              probeAction={
                probe.buttonKey === undefined
                  ? undefined
                  : { key: probe.buttonKey, enabled: probe.enabled }
              }
              onProbeAgent={
                props.onProbeAgent === undefined ? undefined : () => void askAgent(probe.force)
              }
            />
            <div className="composer__toolbar-actions">
            {canReviewChanges ? (
              <div className="composer__review" data-testid="composer-review">
                <label className="composer__review-staged">
                  <input
                    type="checkbox"
                    checked={reviewStagedOnly}
                    disabled={reviewing || turnBusy || approvalOpen}
                    onChange={(event) => setReviewStagedOnly(event.target.checked)}
                    data-testid="composer-review-staged"
                  />
                  {t("task.review.stagedOnly")}
                </label>
                <button
                  type="button"
                  className="button button--ghost has-hint"
                  data-testid="composer-review-changes"
                  data-hint={t("task.review.hint")}
                  aria-label={t("task.review.aria")}
                  disabled={reviewing || turnBusy || approvalOpen}
                  onClick={runReviewChanges}
                >
                  {reviewing ? t("task.review.working") : t("task.review.cta")}
                </button>
              </div>
            ) : null}
            {diffStat !== undefined ? (
              <button
                type="button"
                className="composer__diff-pill has-hint"
                data-testid="composer-diff-pill"
                data-hint={t("task.composer.diffPill.hint")}
                aria-label={t("task.composer.diffPill.aria", {
                  additions: String(diffStat.additions),
                  deletions: String(diffStat.deletions),
                })}
                onClick={() => {
                  props.onEnsureExplorer?.();
                  setExplorerFocus({ tab: "changes", token: Date.now() });
                }}
              >
                <span className="composer__diff-pill-add">+{diffStat.additions}</span>
                <span className="composer__diff-pill-del">−{diffStat.deletions}</span>
              </button>
            ) : null}
            {/* Send while running queues; Shift/Alt steers only when cancel is safe for this agent. */}
            {canSend(text, attachments) ? (
              <button
                type="button"
                className="button button--primary button--icon composer__send has-hint"
                onClick={(event) => submit(event.shiftKey)}
                disabled={approvalOpen || reviewing}
                data-hint={
                  approvalOpen
                    ? t("task.composer.submit.blocked")
                    : reviewing
                      ? t("task.review.working")
                      : turnBusy
                        ? followUpMustQueue(task.harness)
                          ? t("task.composer.queueStatus")
                          : t("task.composer.send.queued")
                        : sessionLive && task.status === "idle"
                          ? t("task.composer.send")
                          : canResume
                            ? t("task.composer.resume")
                            : t("task.composer.start")
                }
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M5 12h13" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
                <span className="visually-hidden">
                  {running
                    ? t("task.composer.send")
                    : canResume
                      ? t("task.composer.resume")
                      : t("task.composer.start")}
                </span>
              </button>
            ) : null}
            </div>
          </div>
          ) : null}
        </div>
      </footer>
    </section>
  );
}

/* ────────────────────────────── rows ────────────────────────────── */

function stepsHasTools(segment: StepsSegment): boolean {
  return (
    segment.counts.edited +
      segment.counts.ran +
      segment.counts.searched +
      segment.counts.other >
    0
  );
}

function stepsSummaryLabel(
  t: ReturnType<typeof useT>,
  segment: StepsSegment,
): string {
  const hasTools = stepsHasTools(segment);
  // Collapsed live Steps still need a useful headline — generic "Working…" alone
  // hides whether the agent is editing, running a command, or only thinking.
  if (segment.live) {
    const toolHeadline = liveToolsHeadline(segment.entries, t);
    if (toolHeadline !== undefined) return toolHeadline;
    if (hasTools) {
      return `${t("status.running")} · ${toolGroupSummary(t, segment.counts)}`;
    }
    return t("task.steps.working");
  }
  if (hasTools) return toolGroupSummary(t, segment.counts);
  if (segment.thoughtCount > 0) return t("task.thought.summary");
  return t("task.steps.summary");
}

/**
 * Consecutive thought chunks are one reasoning stream — one disclosure, not N
 * "Thought" headers stacked inside Steps.
 */
function coalesceStepsEntries(entries: readonly TranscriptEntry[]): TranscriptEntry[] {
  const out: TranscriptEntry[] = [];
  for (const entry of entries) {
    const prev = out[out.length - 1];
    if (entry.kind === "thought" && prev?.kind === "thought") {
      const gap =
        prev.text.endsWith("\n") || entry.text.startsWith("\n") ? "" : "\n\n";
      out[out.length - 1] = { ...prev, text: `${prev.text}${gap}${entry.text}` };
      continue;
    }
    out.push(entry);
  }
  return out;
}

/** Thought + interim assistant text for the live Working… stream pane. */
function stepsLiveStreamText(entries: readonly TranscriptEntry[]): string {
  const parts: string[] = [];
  for (const entry of entries) {
    if (entry.kind === "thought" || entry.kind === "assistant") {
      const text = entry.text.trim();
      if (text) parts.push(text);
    }
  }
  return parts.join("\n\n");
}

/** Last lines of the live stream for the composer peek strip (Wave 3A / 4C). */
export function workingPeekText(entries: readonly TranscriptEntry[], maxChars = 280): string {
  return workingPeekTail(stepsLiveStreamText(entries), maxChars);
}

/**
 * Tool-group disclosure outside Steps — open on transition to running, fold when settled.
 * Imperative (same as ToolCard Details): controlled `open={anyRunning}` blocked user collapse.
 */
function ToolsGroupRow(props: {
  entry: Extract<TranscriptEntry, { kind: "tools" }>;
  nestedInSteps: boolean;
  summary: string;
  onOpenPath?: (path: string, view: ToolOpenView) => void;
}): JSX.Element {
  const { entry, nestedInSteps, summary } = props;
  const anyRunning = entry.tools.some((tool) => tool.status === "running");
  const anyFailed = entry.tools.some((tool) => tool.status === "failed");
  const tone = anyRunning ? "live" : anyFailed ? "danger" : "quiet";
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const wasRunning = useRef(false);

  useLayoutEffect(() => {
    if (nestedInSteps) return;
    const node = detailsRef.current;
    if (node === null) return;
    if (anyRunning && !wasRunning.current) node.open = true;
    if (!anyRunning && wasRunning.current) node.open = false;
    wasRunning.current = anyRunning;
  }, [anyRunning, nestedInSteps]);

  // Inside Steps the outer disclosure owns collapse; list tools without a second details.
  if (nestedInSteps) {
    return (
      <li className={`row row--tools row--tools-flat${anyRunning ? " row--tools-live" : ""}`}>
        <p className="row__tool-head">
          <span className={`dot dot--${tone}`} aria-hidden />
          {summary}
        </p>
        <ol className="row__tool-list">
          {entry.tools.map((tool) => (
            <ToolCard key={tool.id} entry={tool} nested onOpenPath={props.onOpenPath} />
          ))}
        </ol>
      </li>
    );
  }

  return (
    <li className={`row row--tools${anyRunning ? " row--tools-live" : ""}`}>
      <details ref={detailsRef}>
        <summary className="row__tool-head">
          <span className={`dot dot--${tone}`} aria-hidden />
          {summary}
        </summary>
        <ol className="row__tool-list">
          {entry.tools.map((tool) => (
            <ToolCard key={tool.id} entry={tool} nested onOpenPath={props.onOpenPath} />
          ))}
        </ol>
      </details>
    </li>
  );
}

function StepsRow(props: {
  segment: StepsSegment;
  onAnswer: (
    requestId: string,
    choice: string | readonly string[] | { text: string },
    options?: { stopAsking?: boolean; stopAskingScope?: "session" | "machine" },
  ) => void | Promise<void>;
  takeoverRequestId?: string;
  onOpenPath?: (path: string, view: ToolOpenView) => void;
}): JSX.Element {
  const t = useT();
  const { segment } = props;
  const entries = coalesceStepsEntries(segment.entries);
  const live = segment.live;
  // Uncontrolled <details>, closed by default (live or settled) so the transcript
  // stays short. Live still reads as working via the summary (tool activity when
  // known), accent border, running dot, chevron, and composer peek. Expanding is
  // opt-in; settling folds again so a stuck-open panel does not stay in the way.
  const detailsRef = useRef<HTMLDetailsElement | null>(null);
  const wasLiveRef = useRef(live);
  const streamRef = useRef<HTMLDivElement | null>(null);
  const streamText = live ? stepsLiveStreamText(entries) : "";

  useLayoutEffect(() => {
    if (wasLiveRef.current && !live) {
      const node = detailsRef.current;
      if (node) node.open = false;
    }
    wasLiveRef.current = live;
  }, [live]);

  useLayoutEffect(() => {
    if (!live || !streamText) return;
    const details = detailsRef.current;
    const el = streamRef.current;
    if (!details?.open || !el) return;
    el.scrollTop = el.scrollHeight;
  }, [live, streamText]);

  return (
    <li
      className={`row row--steps${live ? " row--steps-live" : ""}`}
      data-testid="transcript-steps"
    >
      <details ref={detailsRef}>
        <summary className="row__steps-summary">
          <span className={`dot dot--${live ? "running" : "quiet"}`} aria-hidden />
          <span className="row__steps-summary-label">{stepsSummaryLabel(t, segment)}</span>
          <span className="row__steps-chevron" aria-hidden>
            ▸
          </span>
        </summary>
        {live && streamText ? (
          <div
            ref={streamRef}
            className="row__steps-live-stream"
            data-testid="transcript-steps-live-stream"
            aria-live="polite"
          >
            <div className="row__steps-live-stream-md row__markdown">
              <MessageMarkdown text={streamText} phase="streaming" />
            </div>
          </div>
        ) : null}
        <ol className="row__steps-list">
          {entries.map((entry) => (
            <TranscriptRow
              key={`${entry.kind}-${entry.id}`}
              entry={entry}
              onAnswer={props.onAnswer}
              takeoverRequestId={props.takeoverRequestId}
              nestedInSteps
              stepsLive={live}
              onOpenPath={props.onOpenPath}
            />
          ))}
        </ol>
      </details>
    </li>
  );
}

function TranscriptRow(props: {
  entry: TranscriptEntry;
  streaming?: boolean;
  onAnswer: (
    requestId: string,
    choice: string | readonly string[] | { text: string },
    options?: { stopAsking?: boolean; stopAskingScope?: "session" | "machine" },
  ) => void | Promise<void>;
  takeoverRequestId?: string;
  approvalAnchorRef?: RefObject<HTMLLIElement | null>;
  /** Inside a Steps disclosure — tools group stays nested, not a second Steps. */
  nestedInSteps?: boolean;
  /** Steps segment is live — flatten thoughts (stream pane already shows them). */
  stepsLive?: boolean;
  canStopAsking?: boolean;
  onToggleFeature?: TaskPaneProps["onToggleFeature"];
  onOpenPath?: (path: string, view: ToolOpenView) => void;
}): JSX.Element | null {
  const t = useT();
  const { entry } = props;

  switch (entry.kind) {
    case "user":
      return (
        <li className="row row--user">
          <p className="row__text">{entry.text}</p>
          <p className="row__meta">
            {t("task.you")} ·{" "}
            {entry.delivered === "steered" ? t("task.delivered.steered") : t("task.delivered.queued")}
          </p>
        </li>
      );

    case "assistant":
      // Live Steps streams interim narration in `.row__steps-live-stream`.
      if (props.nestedInSteps && props.stepsLive) return null;
      // Interim narration inside finished Steps is muted; hero stays outside.
      return (
        <li
          className={`row row--assistant${props.nestedInSteps ? " row--assistant-interim" : ""}`}
        >
          <div className="row__markdown">
            <MessageMarkdown
              text={entry.text}
              phase={props.nestedInSteps ? "complete" : props.streaming ? "streaming" : "complete"}
            />
          </div>
        </li>
      );

    case "thought":
      // Live Steps already streams thought text in `.row__steps-live-stream` —
      // skip the nested copy so tools stay scannable underneath.
      if (props.nestedInSteps && props.stepsLive) return null;
      // Finished Steps: keep thoughts behind a closed summary.
      return (
        <li className="row row--thought">
          <details>
            <summary>{t("task.thought.summary")}</summary>
            <p className="row__text">{entry.text}</p>
          </details>
        </li>
      );

    case "tool":
      return (
        <ToolCard
          entry={entry}
          nested={props.nestedInSteps}
          onOpenPath={props.onOpenPath}
        />
      );

    case "tools":
      return (
        <ToolsGroupRow
          entry={entry}
          nestedInSteps={props.nestedInSteps === true}
          summary={toolGroupSummary(t, entry.counts)}
          onOpenPath={props.onOpenPath}
        />
      );

    case "approval": {
      const pendingHere =
        entry.resolvedWith === undefined &&
        props.takeoverRequestId !== undefined &&
        entry.requestId === props.takeoverRequestId;
      return (
        <li
          className="row row--approval"
          ref={pendingHere ? props.approvalAnchorRef : undefined}
        >
          <ApprovalCard
            entry={entry}
            onAnswer={props.onAnswer}
            actionsInComposer={pendingHere}
            canStopAsking={props.canStopAsking === true}
            onToggleFeature={props.onToggleFeature}
          />
        </li>
      );
    }

    case "plan":
      return (
        <li className="row row--plan">
          <PlanCard planId={entry.planId} entries={entry.entries} markdown={entry.markdown} />
        </li>
      );

    case "note":
      if (entry.files !== undefined && entry.files.length > 0) {
        return (
          <li className={`row row--note row--note-${entry.tone}`}>
            <RunDiffNote
              notice={entry.notice}
              files={entry.files}
              onOpenPath={
                props.onOpenPath !== undefined
                  ? (path) => props.onOpenPath?.(path, "diff")
                  : undefined
              }
            />
          </li>
        );
      }
      return (
        <li className={`row row--note row--note-${entry.tone}`}>
          <p className="row__meta">{localize(t, entry.notice)}</p>
        </li>
      );
  }
}

/** Pick / type hint for `ask_user` cards (`selection` is set). Permission cards leave it undefined. */
function askHintFor(
  selection: "one" | "many" | "text" | undefined,
): "approval.detail.pick" | "approval.detail.multiple" | "approval.detail.text" | undefined {
  switch (selection) {
    case "many":
      return "approval.detail.multiple";
    case "text":
      return "approval.detail.text";
    case "one":
      return "approval.detail.pick";
    default:
      return undefined;
  }
}

type ApprovalEntry = Extract<TranscriptEntry, { kind: "approval" }>;

/** Remap plan-doc approval copy — same words in takeover and on the transcript card. */
function planReviewDisplay(
  entry: ApprovalEntry,
  t: ReturnType<typeof useT>,
): { question: string; entry: ApprovalEntry } {
  if (!isPlanReviewAsk(entry.question, entry.detail)) {
    return { question: entry.question, entry };
  }
  return {
    question: t("approval.question.planReview"),
    entry: {
      ...entry,
      options: entry.options.map((option, index) => ({
        ...option,
        label: planReviewOptionLabel(option.label, index, {
          implement: t("task.planReview.implement"),
          revise: t("task.planReview.revise"),
        }),
      })),
    },
  };
}

type ApprovalAnswer = (
  requestId: string,
  choice: string | readonly string[] | { text: string },
  options?: { stopAsking?: boolean; stopAskingScope?: "session" | "machine" },
) => void | Promise<void>;

/** Clear Plan before Implement reaches the agent — takeover and inline card share this. */
function answerApproval(
  handlers: {
    onAnswer: ApprovalAnswer;
    onToggleFeature?: (
      id: "fast_mode" | "plan_mode",
      value: boolean,
    ) => WriteFailure | Promise<WriteFailure>;
  },
  entry: ApprovalEntry,
  requestId: string,
  choice: string | readonly string[] | { text: string },
  options?: { stopAsking?: boolean; stopAskingScope?: "session" | "machine" },
): void | Promise<void> {
  const answer = (): void | Promise<void> =>
    options === undefined
      ? handlers.onAnswer(requestId, choice)
      : handlers.onAnswer(requestId, choice, options);
  if (
    isPlanReviewAsk(entry.question, entry.detail) &&
    typeof choice === "string" &&
    isPlanReviewApproveChoice(choice, entry.options) &&
    handlers.onToggleFeature !== undefined
  ) {
    return Promise.resolve(handlers.onToggleFeature("plan_mode", false)).then(() => answer());
  }
  return answer();
}

/** Long ask/plan bodies get a taller takeover so the markdown is actually readable. */
function isLongApprovalDetail(detail: string | undefined): boolean {
  if (detail === undefined || detail.trim() === "") return false;
  return (
    detail.length > 280 ||
    detail.includes("\n") ||
    /^#{1,6}\s/m.test(detail) ||
    detail.includes("|")
  );
}

/**
 * Headline + scrollable markdown detail for an approval.
 *
 * Long ask_user plans land in `detail` (daemon `splitAskPrompt`); the body scrolls so choices stay
 * reachable. Question stays plain text — it is the short headline. The pick/type line is catalogue
 * copy from `selection`, not concatenated onto the plan (that would break keyed localization).
 */
function ApprovalCopy(props: {
  question: string;
  detail?: string;
  askHint?: ReturnType<typeof askHintFor>;
  /** Shown under the detail while choices live in the composer. */
  pendingHint?: string;
}): JSX.Element {
  const t = useT();
  const question = localizeText(t, props.question) ?? props.question;
  const detailRaw = props.detail;
  const detailLocalized = localizeText(t, detailRaw);
  // Ask plan bodies are plain markdown (no key). Permission details are keyed sentences.
  const detailText = detailLocalized ?? detailRaw;
  const looksLikeMarkdown =
    detailText !== undefined &&
    (detailText.includes("\n") || /^#{1,6}\s/m.test(detailText) || detailText.includes("|"));
  return (
    <div className="approval__body">
      <p className="approval__question">{question}</p>
      {detailText ? (
        looksLikeMarkdown ? (
          <div className="approval__detail row__markdown" data-testid="approval-detail">
            <MessageMarkdown text={detailText} phase="complete" />
          </div>
        ) : (
          <p className="approval__detail" data-testid="approval-detail">
            {detailText}
          </p>
        )
      ) : null}
      {props.askHint ? <p className="approval__hint">{t(props.askHint)}</p> : null}
      {props.pendingHint ? <p className="approval__hint">{props.pendingHint}</p> : null}
    </div>
  );
}

/**
 * An approval in the transcript.
 *
 * While pending with composer takeover, the transcript is a compact pointer (question + “answer
 * below”) — the plan body lives once in the takeover. Answered cards keep the full body.
 */
function ApprovalCard(props: {
  entry: Extract<TranscriptEntry, { kind: "approval" }>;
  onAnswer: (
    requestId: string,
    choice: string | readonly string[] | { text: string },
    options?: { stopAsking?: boolean; stopAskingScope?: "session" | "machine" },
  ) => void | Promise<void>;
  /** Pending — actions are in the composer; show a pointer, not a second set of buttons. */
  actionsInComposer?: boolean;
  canStopAsking?: boolean;
  onToggleFeature?: TaskPaneProps["onToggleFeature"];
}): JSX.Element {
  const t = useT();
  const { entry } = props;
  const answered = entry.resolvedWith !== undefined;
  // Short Allow/Deny can sit beside a one-line question. Long plans, multi-pick, and typed
  // answers need the actions under the body — otherwise buttons float beside a tall card.
  const stacked =
    entry.selection === "many" ||
    entry.selection === "text" ||
    isLongApprovalDetail(entry.detail);
  const inComposer = props.actionsInComposer === true && !answered;
  const display = planReviewDisplay(entry, t);

  return (
    <div
      className={`approval${answered ? " approval--answered" : ""}${stacked ? " approval--stack" : ""}${
        inComposer ? " approval--deferred" : ""
      }`}
      role={answered || inComposer ? "status" : "alertdialog"}
      aria-label={answered ? t("task.approval.answered") : t("task.approval.aria")}
    >
      <ApprovalCopy
        question={display.question}
        detail={inComposer ? undefined : entry.detail}
        askHint={inComposer ? undefined : askHintFor(entry.selection)}
        pendingHint={inComposer ? t("task.approval.pendingInComposer") : undefined}
      />
      {!inComposer ? (
        <div className="approval__actions">
          <ApprovalChoices
            entry={display.entry}
            onAnswer={(requestId, choice, options) =>
              answerApproval(
                { onAnswer: props.onAnswer, onToggleFeature: props.onToggleFeature },
                entry,
                requestId,
                choice,
                options,
              )
            }
            canStopAsking={props.canStopAsking === true}
          />
        </div>
      ) : null}
    </div>
  );
}

/* ────────────────────────────── formatting ────────────────────────────── */

function dotClassFor(status: Task["status"]): string {
  switch (status) {
    case "running":
      return "dot--running";
    case "needs-attention":
      return "dot--warn";
    case "failed":
      return "dot--danger";
    case "done":
      return "dot--ok";
    case "queued":
      return "dot--queued";
    case "idle":
    case "cancelled":
      return "dot--quiet";
  }
}

function basename(value: string): string {
  const parts = value.replace(/\\/g, "/").split("/").filter(Boolean);
  return parts[parts.length - 1] ?? value;
}
