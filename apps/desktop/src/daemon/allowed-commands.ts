/**
 * Commands a person has already allowed, remembered per project.
 *
 * Allowing `npm test` in one folder does not allow it in another, and it does not allow `npm test
 * --watch`. The match is the command itself, or — when the step is not a command — the tool and the
 * file it names. A step we cannot name is not remembered: remembering "bash" would allow every
 * command.
 *
 * Pathless tools still need a *specific* fingerprint or the same defect returns:
 *   * `apply_patch` — sorted file paths from the patch text, or a content hash when headers are missing
 *   * `glob` / `grep` — pattern (+ optional path / file-glob), never the bare tool name
 */

import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";

const FILE = "allowed-commands.json";
const MAX_PER_PROJECT = 200;

interface StoreFile {
  projects: Record<string, string[]>;
}

export function permissionMemoryKey(input: { toolName?: string; args?: unknown }): string | undefined {
  const args = asRecord(input.args);
  if (args === undefined) return undefined;
  if (typeof args.command === "string") {
    const command = normalizeCommand(args.command);
    if (command !== "") return `command\t${command}`;
  }
  const tool = input.toolName?.trim();
  if (tool === undefined || tool === "") return undefined;

  // Tool-specific fingerprints first: glob/grep also carry an optional `path`, and that must not
  // collapse to `file\tglob\t…` (which would allow every pattern under the same directory).
  if (tool === "apply_patch") {
    const patchKey = applyPatchMemoryKey(args);
    return patchKey !== undefined ? `patch\t${patchKey}` : undefined;
  }
  if (tool === "glob") {
    const pattern = stringArg(args, "pattern");
    if (pattern === undefined) return undefined;
    return `glob\t${pattern}\t${stringArg(args, "path") ?? ""}`;
  }
  if (tool === "grep") {
    const pattern = stringArg(args, "pattern");
    if (pattern === undefined) return undefined;
    return `grep\t${pattern}\t${stringArg(args, "path") ?? ""}\t${stringArg(args, "glob") ?? ""}`;
  }

  const path = firstPath(args);
  if (path !== undefined) return `file\t${tool}\t${path}`;
  return undefined;
}

const APPROVAL_SUBJECT_MAX = 240;

/**
 * Concrete command or path for an approval card. Truncated so a huge write
 * payload never floods the takeover / sticky chrome.
 */
export function approvalSubject(args: unknown): string | undefined {
  const record = asRecord(args);
  if (record === undefined) return undefined;
  if (typeof record.command === "string") {
    const command = normalizeCommand(record.command);
    if (command !== "") return truncateSubject(command);
  }
  const path = firstPath(record);
  if (path !== undefined) return truncateSubject(path);
  const pattern = stringArg(record, "pattern");
  if (pattern !== undefined) return truncateSubject(pattern);
  const patchPaths = applyPatchPaths(record);
  if (patchPaths.length === 1) return truncateSubject(patchPaths[0]!);
  if (patchPaths.length > 1) {
    return truncateSubject(`${patchPaths[0]} (+${patchPaths.length - 1} more)`);
  }
  return undefined;
}

/** Paths named in an `apply_patch` body — same headers the harness safe-only classifier reads. */
export function applyPatchPaths(args: Record<string, unknown> | unknown): string[] {
  const record = asRecord(args);
  if (record === undefined) return [];
  const patch = record.patch;
  if (typeof patch !== "string" || patch.trim() === "") return [];
  const paths: string[] = [];
  const seen = new Set<string>();
  for (const line of patch.replace(/\r\n/g, "\n").split("\n")) {
    const update = /^\*\*\*\s+Update File:\s+(.+)$/.exec(line);
    const addFile = /^\*\*\*\s+Add File:\s+(.+)$/.exec(line);
    const unified = /^\+\+\+\s+(?:b\/)?(.+)$/.exec(line);
    const raw = (update?.[1] ?? addFile?.[1] ?? unified?.[1] ?? "").trim();
    if (!raw || raw === "/dev/null") continue;
    if (seen.has(raw)) continue;
    seen.add(raw);
    paths.push(raw);
  }
  return paths;
}

function applyPatchMemoryKey(args: Record<string, unknown>): string | undefined {
  const paths = applyPatchPaths(args);
  if (paths.length > 0) return [...paths].sort().join("|");
  const patch = args.patch;
  if (typeof patch !== "string" || patch.trim() === "") return undefined;
  // Exact same patch text only — never a bare "apply_patch" key.
  return createHash("sha256").update(patch.replace(/\r\n/g, "\n")).digest("hex").slice(0, 32);
}

function stringArg(args: Record<string, unknown>, name: string): string | undefined {
  const value = args[name];
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed !== "" ? trimmed : undefined;
}

function truncateSubject(value: string): string {
  if (value.length <= APPROVAL_SUBJECT_MAX) return value;
  return `${value.slice(0, APPROVAL_SUBJECT_MAX - 1)}…`;
}

/** The option id that means allow, or nothing when this request has no allow choice. */
export function allowChoiceId(
  options: readonly { optionId?: string; kind?: string }[] | undefined,
): string | undefined {
  if (options === undefined || options.length === 0) return "allow";
  // Prefer Always allow when auto-answering (session memory / Guardian) so Cursor
  // gets the durable option when both once and always are offered.
  const always = options.find((option) => option.kind === "allow_always");
  if (typeof always?.optionId === "string" && always.optionId !== "") return always.optionId;
  const once = options.find((option) => option.kind === "allow_once");
  return typeof once?.optionId === "string" && once.optionId !== "" ? once.optionId : undefined;
}

export function choiceAllows(
  options: readonly { optionId?: string; kind?: string }[] | undefined,
  optionId: string,
): boolean {
  if (options === undefined || options.length === 0) return optionId === "allow";
  const hit = options.find((option) => option.optionId === optionId);
  return hit?.kind === "allow_once" || hit?.kind === "allow_always";
}

/** ACP "Always allow" — host should stop asking for the rest of this run. */
export function choiceIsAllowAlways(
  options: readonly { optionId?: string; kind?: string }[] | undefined,
  optionId: string,
): boolean {
  if (options === undefined || options.length === 0) return false;
  const hit = options.find((option) => option.optionId === optionId);
  return hit?.kind === "allow_always";
}

export async function isCommandAllowed(stateDir: string, cwd: string, key: string): Promise<boolean> {
  const file = await readStore(stateDir);
  return file.projects[cwd]?.includes(key) === true;
}

let writeChain: Promise<void> = Promise.resolve();

export function rememberCommand(stateDir: string, cwd: string, key: string): Promise<void> {
  const run = writeChain.then(() => appendKey(stateDir, cwd, key));
  writeChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function normalizeCommand(command: string): string {
  return command
    .split("\n")
    .map((line) => line.trim().replace(/[ \t]+/g, " "))
    .filter((line) => line !== "")
    .join("\n");
}

function firstPath(args: Record<string, unknown>): string | undefined {
  for (const name of ["path", "file_path", "filePath", "filepath"]) {
    const value = args[name];
    if (typeof value === "string" && value.trim() !== "") return value.trim();
  }
  return undefined;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  return value as Record<string, unknown>;
}

async function readStore(stateDir: string): Promise<StoreFile> {
  try {
    const raw = await readFile(join(stateDir, FILE), "utf8");
    const parsed = JSON.parse(raw) as StoreFile;
    if (typeof parsed !== "object" || parsed === null || typeof parsed.projects !== "object") {
      return { projects: {} };
    }
    return parsed;
  } catch (error) {
    if (isMissing(error)) return { projects: {} };
    return { projects: {} };
  }
}

async function appendKey(stateDir: string, cwd: string, key: string): Promise<void> {
  const file = await readStore(stateDir);
  const current = file.projects[cwd] ?? [];
  if (current.includes(key)) return;
  const next = [...current, key];
  file.projects[cwd] = next.length > MAX_PER_PROJECT ? next.slice(next.length - MAX_PER_PROJECT) : next;
  await mkdir(stateDir, { recursive: true });
  const path = join(stateDir, FILE);
  const tmp = `${path}.tmp`;
  await writeFile(tmp, `${JSON.stringify(file)}\n`, { encoding: "utf8", mode: 0o600 });
  await rename(tmp, path);
}

function isMissing(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}
