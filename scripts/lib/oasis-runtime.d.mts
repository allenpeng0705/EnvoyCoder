export const OASIS_SKILL_DIRS: string[]
export const OASIS_DIST_FILES: string[]
export const OASIS_EXTENDED_DIST_FILES: string[]
export function oasisNativePackageName(platform?: string, arch?: string): string | undefined
export function resolveOasisRuntime(packageJson: string): {
  browserManifest: string
  nativeName: string | undefined
  nativeManifest: string | undefined
}
export function oasisRuntimeProblem(packageJson: string): string | undefined
export function missingOasisSkills(skillsDir: string): string[]
export function missingOasisDistFiles(harnessRoot: string): string[]
export function skillDirNames(skillsDir: string): string[]
