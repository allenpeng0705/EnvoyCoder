export const DEFAULT_HARNESS_URL: string
export const BUILD_INFO_FILE: string
export const OASIS_OVERRIDES: Record<string, string>

type HarnessSelection = {
  commit: string
  from: string
  source: "pin" | "override" | "latest"
}

export function latestHarnessCommit(url?: string, spawn?: (...args: any[]) => any): string
export function latestOasisVersion(name: string, fetchImpl?: typeof fetch): Promise<string>
export function latestHarnessCommitResilient(
  url?: string,
  options?: {
    fetchImpl?: typeof fetch
    gitLookup?: (
      url: string,
      options: { signal: AbortSignal; timeout: number; http11?: boolean },
    ) => Promise<string>
    hedgeAfter?: number
    timeout?: number
    log?: (message: string) => void
  },
): Promise<string>
export function resolvePackagingHarness(
  env: NodeJS.ProcessEnv | undefined,
  options: { url?: string; latest: (url: string) => Promise<string> },
): Promise<HarnessSelection>
export function resolvePackagingHarness(
  env?: NodeJS.ProcessEnv,
  options?: { url?: string; latest?: (url: string) => string },
): HarnessSelection
export function resolvePackagingOasis(
  env?: NodeJS.ProcessEnv,
  options?: { latest?: (name: string) => Promise<string> },
): Promise<Record<string, string>>
export function applyOasisVersions(pkg: Record<string, any>, versions: Record<string, string>): boolean
export function updateHarnessOasisManifest(source: string, versions: Record<string, string>): boolean
export function installedOasisVersions(packageJson: string): Record<string, string>
export function writeBuildInfo(
  dest: string,
  input: { commit?: string; source: string; dirty?: boolean },
): {
  harness: { commit: string | null; version: string | null; source: string; dirty: boolean }
  oasis: Record<string, string>
}
export function buildInfoProblem(dest: string, env?: NodeJS.ProcessEnv): string | undefined
