/**
 * Every action a settings surface may call, as a spy that refuses.
 *
 * ## Why this is shared, and why it is typed as the interface
 *
 * Both settings tests used to build their own three-method object and cast it `as never`. That cast is
 * what let the stubs drift: `listPairedDevices` was added to `AgentActions` for the paired-devices
 * row, the real store implemented it, and the two stubs kept compiling — so the row called
 * `undefined` at render time and the failure surfaced as an unhandled `TypeError` beside a passing
 * test rather than as a compile error at the place the method was added.
 *
 * Returning `AgentActions` rather than a cast means the **compiler** holds the list: a new method on
 * the interface is a missing property here until somebody writes it, which is the moment to decide
 * what the test should answer with.
 *
 * ## Why every default is a refusal
 *
 * A refusal is the answer that cannot be mistaken for success. A stub that resolved `{ ok: true }`
 * would let a test prove a flow completed when nothing was wired — and the settings rows *render*
 * their refusals, so the default also gives every test a visible, harmless state to assert against.
 * Tests that care about a particular call override that one method:
 *
 * ```ts
 * const actions = stubAgentActions({
 *   listPairedDevices: vi.fn(async () => ({ ok: true, devices: [] })),
 * });
 * ```
 */

import { vi } from "vitest";

import type { AgentActions } from "../../src/state/agent-actions.js";

/** What an unwired call answers: the shape of a refusal, with no catalogue key to localise. */
const REFUSAL = {
  ok: false as const,
  message: "This test does not wire that action.",
};

export function stubAgentActions(overrides: Partial<AgentActions> = {}): AgentActions {
  // Declared `AgentActions`, so each property is contextually typed by the interface it stands in
  // for: `async () => REFUSAL` then has to be a legal answer *for that method*, which is what makes
  // a wrong or missing method a compile error rather than a runtime `undefined`.
  const base: AgentActions = {
    addProvider: vi.fn(async () => REFUSAL),
    removeProvider: vi.fn(async () => REFUSAL),
    setAgentDelivery: vi.fn(async () => REFUSAL),
    runFix: vi.fn(async () => REFUSAL),
    // The one action that answers nothing: a void return rather than a refusal, because the daemon
    // re-emits the harness list and the store re-reads through its ordinary loaders.
    recheckAgents: vi.fn(async () => undefined),
    signInAgent: vi.fn(async () => REFUSAL),
    mintPairing: vi.fn(async () => REFUSAL),
    listPairedDevices: vi.fn(async () => REFUSAL),
    revokePairedDevice: vi.fn(async () => REFUSAL),
    forgetPairedDevice: vi.fn(async () => REFUSAL),
    getEnvoyLlm: vi.fn(async () => REFUSAL),
    setEnvoyLlm: vi.fn(async () => REFUSAL),
    getLocalEngine: vi.fn(async () => REFUSAL),
    installStrata: vi.fn(async () => REFUSAL),
    downloadStrata: vi.fn(async () => REFUSAL),
    cancelStrata: vi.fn(async () => REFUSAL),
    startStrata: vi.fn(async () => REFUSAL),
    stopStrata: vi.fn(async () => REFUSAL),
    uninstallStrata: vi.fn(async () => REFUSAL),
    setStrataDownloadRegion: vi.fn(async () => REFUSAL),
    listBrowserLogins: vi.fn(async () => ({ ok: true as const, logins: [] })),
    deleteBrowserLogin: vi.fn(async () => REFUSAL),
    getBrowserRuntimeStatus: vi.fn(async () => REFUSAL),
    checkBrowserRuntimeUpdate: vi.fn(async () => REFUSAL),
    applyBrowserRuntimeUpdate: vi.fn(async () => REFUSAL),
    revertBrowserRuntime: vi.fn(async () => REFUSAL),
    getEnvoyDecision: vi.fn(async () => REFUSAL),
    setEnvoyDecision: vi.fn(async () => REFUSAL),
    // The service surface's calls. A refusal, like every other default, is the answer that cannot be
    // mistaken for success — and it is also what makes the *Background service* row render its "could not
    // tell" copy, so a section-rendering test has a visible, harmless state to assert against.
    getServiceStatus: vi.fn(async () => REFUSAL),
    installService: vi.fn(async () => REFUSAL),
    uninstallService: vi.fn(async () => REFUSAL),
    restartService: vi.fn(async () => REFUSAL),
    shutdown: vi.fn(async () => REFUSAL),
    // The log tail: refused by default like the rest. A test that opens the disclosure stages its own answer,
    // so an unwired read is a refusal rendered on the panel rather than an undefined call at open time.
    getDaemonLog: vi.fn(async () => REFUSAL),
    createTeam: vi.fn(async () => REFUSAL),
    listTeams: vi.fn(async () => REFUSAL),
    teamStatus: vi.fn(async () => REFUSAL),
    rotateTeamToken: vi.fn(async () => REFUSAL),
    dissolveTeam: vi.fn(async () => REFUSAL),
    joinTeam: vi.fn(async () => REFUSAL),
    createJob: vi.fn(async () => REFUSAL),
    createJobFromSource: vi.fn(async () => REFUSAL),
    listJobs: vi.fn(async () => REFUSAL),
    getJob: vi.fn(async () => REFUSAL),
    startJob: vi.fn(async () => REFUSAL),
    pauseJob: vi.fn(async () => REFUSAL),
    stopJob: vi.fn(async () => REFUSAL),
    stopJobStep: vi.fn(async () => REFUSAL),
    reassignJobStep: vi.fn(async () => REFUSAL),
    suggestJobSteps: vi.fn(async () => REFUSAL),
    listJobStepTemplates: vi.fn(async () => REFUSAL),
    assessGitContentBus: vi.fn(async () => REFUSAL),
    assessTeamJobReadiness: vi.fn(async () => REFUSAL),
    updateJobSteps: vi.fn(async () => REFUSAL),
    updateJobPolicy: vi.fn(async () => REFUSAL),
    updateTeamSettings: vi.fn(async () => REFUSAL),
    gitPush: vi.fn(async () => REFUSAL),
    kickMember: vi.fn(async () => REFUSAL),
    setJobStallAutomation: vi.fn(async () => REFUSAL),
    listInboundJobOffers: vi.fn(async () => REFUSAL),
    acceptInboundJobStepOffer: vi.fn(async () => REFUSAL),
    refuseInboundJobStepOffer: vi.fn(async () => REFUSAL),
    listTeamMemberships: vi.fn(async () => REFUSAL),
    setMemberAcceptPolicy: vi.fn(async () => REFUSAL),
    setTeamRoleCatalog: vi.fn(async () => REFUSAL),
    setMemberRolesAssigned: vi.fn(async () => REFUSAL),
    setMemberRolesOffered: vi.fn(async () => REFUSAL),
    suggestMemberRoles: vi.fn(async () => REFUSAL),
    listJobOffers: vi.fn(async () => REFUSAL),
    getTeamToken: vi.fn(async () => REFUSAL),
    acceptLocalJobStepOffer: vi.fn(async () => REFUSAL),
    refuseLocalJobStepOffer: vi.fn(async () => REFUSAL),
    acceptJobStepOffer: vi.fn(async () => REFUSAL),
    refuseJobStepOffer: vi.fn(async () => REFUSAL),
    failJobStep: vi.fn(async () => REFUSAL),
    answerJobStepApproval: vi.fn(async () => REFUSAL),
    getWorkPolicy: vi.fn(async () => REFUSAL),
    setWorkPolicy: vi.fn(async () => REFUSAL),
    listWorkAttention: vi.fn(async () => REFUSAL),
    listWorkTickets: vi.fn(async () => REFUSAL),
    promoteTaskToWork: vi.fn(async () => REFUSAL),
    createWorkTicket: vi.fn(async () => REFUSAL),
    stopWorkTicket: vi.fn(async () => REFUSAL),
    retryWorkTicket: vi.fn(async () => REFUSAL),
    answerWorkAttention: vi.fn(async () => REFUSAL),
    enqueueWorkCandidate: vi.fn(async () => REFUSAL),
    listWorkCandidates: vi.fn(async () => REFUSAL),
    triageWorkCandidate: vi.fn(async () => REFUSAL),
    githubPoll: vi.fn(async () => REFUSAL),
    githubReply: vi.fn(async () => REFUSAL),
  };
  return { ...base, ...overrides };
}
