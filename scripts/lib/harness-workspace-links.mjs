import {
  existsSync,
  lstatSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  symlinkSync,
  unlinkSync,
} from "node:fs"
import path from "node:path"

function directories(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(dir, entry.name))
}

function manifest(dir) {
  const file = path.join(dir, "package.json")
  if (!existsSync(file)) return undefined
  return JSON.parse(readFileSync(file, "utf8"))
}

function linkDirectory(link, target) {
  const relative = path.relative(realpathSync(path.dirname(link)), target)
  try {
    symlinkSync(relative, link, "dir")
  } catch (error) {
    // Windows junctions do not require the privilege needed for directory symlinks.
    if (error?.code !== "EPERM" && error?.code !== "EACCES") throw error
    symlinkSync(target, link, "junction")
  }
}

/**
 * Re-resolving the lockfile can make pnpm copy `file:` workspace packages into its
 * virtual store. Those copies are taken before the build and never receive dist/.
 * Point consumers back at the workspace packages, which the build writes to.
 * Use only on the disposable packaging clone.
 */
export function restoreHarnessWorkspaceLinks(source) {
  const root = realpathSync(source)
  const storePath = path.join(root, "node_modules", ".pnpm")
  if (!existsSync(storePath)) return 0
  const store = realpathSync(storePath)

  const local = new Map()
  const modules = [path.join(root, "node_modules")]
  for (const dir of directories(path.join(root, "packages"))) {
    const pkg = manifest(dir)
    if (typeof pkg?.name !== "string") continue
    local.set(pkg.name, realpathSync(dir))
    modules.push(path.join(dir, "node_modules"))
  }
  for (const dir of directories(store)) {
    modules.push(path.join(dir, "node_modules"))
  }

  let restored = 0
  for (const dir of modules) {
    for (const [name, target] of local) {
      const link = path.join(dir, ...name.split("/"))
      let stat
      try {
        stat = lstatSync(link)
      } catch (error) {
        if (error?.code === "ENOENT" || error?.code === "ENOTDIR") continue
        throw error
      }
      // The stored copies themselves are real directories. Leave them in place so
      // pnpm's record of the installation remains intact.
      if (!stat.isSymbolicLink()) continue

      const previous = readlinkSync(link)
      if (!existsSync(link)) continue
      const resolved = realpathSync(link)
      if (resolved === target) continue

      const parts = path.relative(store, resolved).split(path.sep)
      const suffix = ["node_modules", ...name.split("/")]
      if (
        parts.length !== suffix.length + 1 ||
        !suffix.every((part, index) => parts[index + 1] === part)
      ) {
        continue
      }
      // Leave registry versions and external file dependencies alone.
      const copied = `${name.replace("/", "+")}@file+packages+`
      if (!parts[0].startsWith(copied)) continue
      if (manifest(resolved)?.name !== name) continue

      unlinkSync(link)
      try {
        linkDirectory(link, target)
      } catch (error) {
        try {
          linkDirectory(link, path.resolve(path.dirname(link), previous))
        } catch {
          // Preserve the original error; the staging run fails and recreates the clone.
        }
        throw error
      }
      restored++
    }
  }
  return restored
}
