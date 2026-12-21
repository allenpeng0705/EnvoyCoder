/**
 * Classify a tool call for the transcript's grouped summary.
 *
 * Names and ACP `kind` values vary by agent; the buckets are what a user reads
 * ("edited 3 files, ran 2 commands") rather than the agent's vocabulary.
 */

export type ToolBucket = "edited" | "ran" | "searched" | "other";

export interface ToolCounts {
  edited: number;
  ran: number;
  searched: number;
  other: number;
}

export function emptyToolCounts(): ToolCounts {
  return { edited: 0, ran: 0, searched: 0, other: 0 };
}

/** Which summary bucket a tool name (and optional ACP kind) falls into. */
export function toolBucket(name: string, kind?: string): ToolBucket {
  const k = (kind ?? "").toLowerCase();
  if (k === "edit" || k === "write" || k === "delete") return "edited";
  if (k === "execute" || k === "terminal") return "ran";
  if (k === "search" || k === "read" || k === "fetch") return "searched";

  const n = name.toLowerCase();
  if (
    /write|edit|create|patch|apply_patch|str_replace|delete_file|notebook|multi_edit|file_edit/.test(n)
  ) {
    return "edited";
  }
  if (/shell|bash|exec|terminal|command|run_terminal|powershell/.test(n)) return "ran";
  if (/search|grep|glob|find|read|list_dir|ls |web_search|semantic/.test(n)) return "searched";
  return "other";
}

export function countToolBuckets(
  tools: readonly { name: string; kind?: string }[],
): ToolCounts {
  const counts = emptyToolCounts();
  for (const tool of tools) {
    counts[toolBucket(tool.name, tool.kind)] += 1;
  }
  return counts;
}

/**
 * A path a write/edit tool named in its arguments, when we can read one.
 *
 * Agents disagree on the field name; these are the ones we have seen on the wire.
 */
export function pathFromToolInput(input: unknown): string | undefined {
  if (input === null || typeof input !== "object") return undefined;
  const record = input as Record<string, unknown>;
  for (const key of ["path", "file_path", "filePath", "file", "target_file", "filename", "target"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim() !== "") return value.trim();
  }
  return undefined;
}

/** A shell/command string from tool arguments, when one is present. */
export function commandFromToolInput(input: unknown): string | undefined {
  if (input === null || typeof input !== "object") {
    return typeof input === "string" && input.trim() !== "" ? input.trim() : undefined;
  }
  const record = input as Record<string, unknown>;
  for (const key of ["command", "cmd", "script", "code"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim() !== "") return value.trim();
  }
  return undefined;
}

/** A search/read query string from tool arguments, when one is present. */
export function queryFromToolInput(input: unknown): string | undefined {
  if (input === null || typeof input !== "object") return undefined;
  const record = input as Record<string, unknown>;
  for (const key of ["query", "pattern", "grep", "regex", "search", "needle", "term"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim() !== "") return value.trim();
  }
  return undefined;
}

/**
 * Make a tool path relative to the task folder when it is absolute and inside that folder.
 *
 * `coder.readWorktreeDiff` only accepts relative paths. Agents often name files absolutely; dropping
 * those from `run.diff` would hide real edits, and storing them absolute would make every open fail.
 * Paths outside `cwd` return `undefined` — they are not openable as a worktree diff.
 */
export function relativeToTaskCwd(cwd: string, filePath: string): string | undefined {
  const raw = filePath.trim();
  if (raw === "") return undefined;
  if (raw.startsWith("~")) return undefined;
  const normCwd = cwd.replace(/\\/g, "/").replace(/\/+$/, "");
  const normPath = raw.replace(/\\/g, "/");
  const windows = /^[A-Za-z]:\//.test(normPath) || /^[A-Za-z]:\//.test(normCwd);
  const fold = (value: string): string => (windows ? value.toLowerCase() : value);
  if (!normPath.startsWith("/") && !/^[A-Za-z]:\//.test(normPath)) {
    return cleanRelative(normPath);
  }
  const foldedCwd = fold(normCwd);
  const foldedPath = fold(normPath);
  if (foldedPath === foldedCwd) return undefined;
  const prefix = `${foldedCwd}/`;
  if (!foldedPath.startsWith(prefix)) return undefined;
  return cleanRelative(normPath.slice(normCwd.length + 1));
}

/** Drop `.` segments; refuse `..` so a tool path cannot walk out of the task folder. */
function cleanRelative(path: string): string | undefined {
  const parts = path.split("/").filter((part) => part !== "" && part !== ".");
  if (parts.length === 0 || parts.some((part) => part === "..")) return undefined;
  return parts.join("/");
}

/** Last one or two path segments for a short UI label. */
export function shortToolPath(path: string): string {
  const parts = path.replace(/\\/g, "/").split("/").filter((part) => part !== "");
  if (parts.length === 0) return path;
  if (parts.length === 1) return parts[0]!;
  return parts.slice(-2).join("/");
}

/** One-line command clipped for a status headline. */
export function shortToolCommand(command: string, limit = 64): string {
  const oneLine = command.replace(/\s+/g, " ").trim();
  if (oneLine.length <= limit) return oneLine;
  return `${oneLine.slice(0, Math.max(1, limit - 1))}…`;
}

/** True when this tool is likely to have changed a file — the seed for `run.diff`. */
export function isFileMutatingTool(name: string, kind?: string): boolean {
  return toolBucket(name, kind) === "edited";
}
