/**
 * How a feature starts a program, with the OS difference passed in.
 *
 * Feature code calls `detectPlatform()` / `detectArch()` and hands the ids here. It does not
 * read `process.platform` itself, so the Windows `.cmd` branch is tested on macOS.
 */

export type CpuArch = "arm64" | "x64" | "other";

/** Normalise Node's `process.arch` to the ids a pin table can name. */
export function detectArch(raw: string = process.arch): CpuArch {
  if (raw === "arm64") return "arm64";
  if (raw === "x64") return "x64";
  return "other";
}

export interface CommandInvocation {
  command: string;
  args: string[];
}

/**
 * Windows control archives ship `strata.cmd`, which Node cannot `spawn` directly.
 * `cmd.exe /d /s /c` is the invocation; every other executable is spawned as itself.
 */
export function commandInvocation(
  platform: "macos" | "windows" | "linux" | "other",
  executable: string,
  args: readonly string[],
): CommandInvocation {
  if (platform === "windows" && /\.(cmd|bat)$/i.test(executable)) {
    return { command: "cmd.exe", args: ["/d", "/s", "/c", executable, ...args] };
  }
  return { command: executable, args: [...args] };
}
