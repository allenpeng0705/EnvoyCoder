/**
 * Argv for `strata launch`. The CLI owns the GPU matrix; we only name the port,
 * the pack, and the flags that must never change (loopback, no vision, our key).
 */

import { CODER_STRATA_PORT } from "./ports.js";

export function strataLaunchArgs(opts: {
  family: string;
  model?: string;
  dataDir: string;
  apiKey: string;
  plan?: boolean;
  stop?: boolean;
}): string[] {
  if (opts.stop) return ["launch", "--stop", "--data-dir", opts.dataDir];
  const args = ["launch", "--family", opts.family];
  if (opts.model !== undefined && opts.model !== "") args.push("--model", opts.model);
  args.push("--data-dir", opts.dataDir);
  if (opts.plan) {
    args.push("--plan");
    return args;
  }
  args.push(
    "--port",
    String(CODER_STRATA_PORT),
    "--access",
    "local",
    "--vision",
    "off",
    "--api-key",
    opts.apiKey,
    "--yes",
  );
  return args;
}

/** Every invocation is headless. A TUI on a daemon pipe is a hung install. */
export function withStrataCliFlags(args: readonly string[]): string[] {
  return [...args, "--no-tui", "--output", "json"];
}

/** Network failures try the next mirror. Disk, fit, and "no engine" do not. */
export function packFailureCanFailover(text: string): boolean {
  const lower = text.toLowerCase();
  if (/no engine|disk|sha256|borrowed|cancel/.test(lower)) return false;
  return /timeout|timed out|econn|enotfound|network|unreachable|huggingface|modelscope|hf-mirror|http|fetch|reset|refused|429|502|503|504/.test(
    lower,
  );
}

/** Last JSON object in CLI output. Strata prints logs before the envelope. */
export function lastCliJson(stdout: string): unknown {
  const lines = stdout
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    try {
      return JSON.parse(lines[index] ?? "");
    } catch {
      // keep looking
    }
  }
  return undefined;
}

/** Planned download size from `strata launch --plan`. Values under 512 are gigabytes. */
export function parseStrataPlanBytes(stdout: string): number | undefined {
  const data = lastCliJson(stdout);
  if (data === null || typeof data !== "object") return undefined;
  const records = [data as Record<string, unknown>];
  const plan = (data as { plan?: unknown }).plan;
  if (plan !== null && typeof plan === "object") records.push(plan as Record<string, unknown>);
  for (const record of records) {
    for (const key of ["downloadBytes", "download_bytes", "sizeBytes", "bytes", "totalBytes"]) {
      const value = record[key];
      if (typeof value === "number" && Number.isFinite(value) && value > 0) return value;
    }
    for (const key of ["downloadGb", "download_gb", "sizeGb", "gb"]) {
      const value = record[key];
      if (typeof value === "number" && Number.isFinite(value) && value > 0 && value < 512) {
        return Math.round(value * 1024 * 1024 * 1024);
      }
    }
  }
  return undefined;
}
