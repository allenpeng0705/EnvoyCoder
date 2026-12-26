import { lstat, readdir, readFile, unlink } from "node:fs/promises"
import path from "node:path"

import type { CoderPaths } from "@envoydev/host-bridge"
import { ENVOYDEV_ERRORS, coderError } from "@envoydev/protocol"

export interface BrowserLogin {
  id: string
  name: string
  sites: string[]
  workspace?: string
  scope: "session" | "workspace"
  savedAt: number
  expiresAt: number
}

const ID = /^([a-f0-9]{32})\/([A-Za-z0-9._-]{1,64})\.json$/u

function rootDir(paths: CoderPaths): string {
  return path.join(paths.stateDir, "agents", "envoy-harness", "oasis-auth")
}

function missing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException)?.code === "ENOENT"
}

async function isDirectory(dir: string): Promise<boolean> {
  try {
    const info = await lstat(dir)
    return info.isDirectory() && !info.isSymbolicLink()
  } catch (error) {
    if (missing(error)) return false
    throw error
  }
}

/** Return metadata only. Cookies and local storage never leave the daemon. */
export async function listBrowserLogins(paths: CoderPaths): Promise<{ logins: BrowserLogin[] }> {
  const root = rootDir(paths)
  if (!(await isDirectory(root))) return { logins: [] }
  const logins: BrowserLogin[] = []
  for (const dir of await readdir(root, { withFileTypes: true })) {
    if (!dir.isDirectory() || !/^[a-f0-9]{32}$/u.test(dir.name)) continue
    const directory = path.join(root, dir.name)
    if (!(await isDirectory(directory))) continue
    for (const file of await readdir(directory, { withFileTypes: true })) {
      const id = `${dir.name}/${file.name}`
      const match = ID.exec(id)
      if (!file.isFile() || !match) continue
      const full = path.join(directory, file.name)
      try {
        const info = await lstat(full)
        if (!info.isFile() || info.isSymbolicLink()) continue
        let record: Record<string, unknown> = {}
        try {
          const parsed: unknown = JSON.parse(await readFile(full, "utf8"))
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            record = parsed as Record<string, unknown>
          }
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error
        }
        const state = (record.state ?? {}) as {
          cookies?: unknown
          origins?: unknown
        }
        const sites = new Set<string>()
        if (Array.isArray(state.cookies)) {
          for (const cookie of state.cookies as Array<Record<string, unknown> | null>) {
            if (cookie && typeof cookie.domain === "string") {
              sites.add(cookie.domain.replace(/^\./u, ""))
            } else if (cookie && typeof cookie.url === "string") {
              try {
                sites.add(new URL(cookie.url).hostname)
              } catch {
                // Ignore malformed site metadata.
              }
            }
          }
        }
        if (Array.isArray(state.origins)) {
          for (const origin of state.origins as Array<Record<string, unknown> | null>) {
            if (origin && typeof origin.origin === "string") {
              try {
                sites.add(new URL(origin.origin).hostname)
              } catch {
                // Ignore malformed site metadata.
              }
            }
          }
        }
        logins.push({
          id,
          name: match[2]!,
          sites: [...sites].sort(),
          ...(typeof record.workspace === "string" ? { workspace: record.workspace } : {}),
          scope: record.scope === "workspace" ? "workspace" : "session",
          savedAt: typeof record.savedAt === "number" ? record.savedAt : info.mtimeMs,
          expiresAt: typeof record.expiresAt === "number" ? record.expiresAt : 0,
        })
      } catch (error) {
        if (!missing(error)) throw error
      }
    }
  }
  logins.sort((a, b) => b.savedAt - a.savedAt || a.name.localeCompare(b.name))
  return { logins }
}

export async function deleteBrowserLogin(
  paths: CoderPaths,
  id: string,
): Promise<{ logins: BrowserLogin[] }> {
  const match = ID.exec(id)
  if (!match) {
    throw coderError(ENVOYDEV_ERRORS.badRequest, "This saved browser login could not be found.")
  }
  const root = rootDir(paths)
  const directory = path.join(root, match[1]!)
  const file = path.join(root, id)
  if ((await isDirectory(root)) && (await isDirectory(directory))) {
    try {
      const info = await lstat(file)
      if (!info.isFile() || info.isSymbolicLink()) {
        throw coderError(ENVOYDEV_ERRORS.badRequest, "This saved browser login could not be deleted.")
      }
      await unlink(file)
    } catch (error) {
      if (!missing(error)) throw error
    }
  }
  return listBrowserLogins(paths)
}
