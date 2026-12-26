export const repoRoot: string
export const HARNESS_PIN_FILE: string

export function readHarnessCommit(env?: NodeJS.ProcessEnv): {
  commit: string
  from: string
  source: "pin" | "override"
}

export function checkoutHarnessCommit(input: {
  dest: string
  url: string
  commit: string
  localSources?: string[]
  onLocalSource?: (source: string) => void
}): { commit: string }
