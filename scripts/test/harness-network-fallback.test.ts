import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { afterEach, describe, expect, it, vi } from "vitest"

import { checkoutHarnessCommit } from "../lib/harness-pin.mjs"
import {
  DEFAULT_HARNESS_URL,
  latestHarnessCommitResilient,
  resolvePackagingHarness,
} from "../lib/packaging-versions.mjs"

const commit = "a".repeat(40)
const dirs: string[] = []

function temp(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "envoydev-harness-network-"))
  dirs.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function apiResponse(sha = commit) {
  return new Response(
    JSON.stringify({ ref: "refs/heads/main", object: { type: "commit", sha } }),
    { status: 200 },
  )
}

const silent = () => {}

describe("resolving the latest harness during network failures", () => {
  it("uses Git without calling the API when Git succeeds", async () => {
    const fetchImpl = vi.fn()
    const gitLookup = vi.fn(async () => commit)
    await expect(
      latestHarnessCommitResilient(DEFAULT_HARNESS_URL, {
        fetchImpl: fetchImpl as typeof fetch,
        gitLookup,
        log: silent,
      }),
    ).resolves.toBe(commit)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it("queries the same GitHub repository when Git fails", async () => {
    const fetchImpl = vi.fn(async () => apiResponse())
    const gitLookup = vi.fn(async () => {
      throw new Error("ETIMEDOUT")
    })
    const selected = await resolvePackagingHarness(
      {},
      {
        url: DEFAULT_HARNESS_URL,
        latest: (url) =>
          latestHarnessCommitResilient(url, {
            fetchImpl: fetchImpl as typeof fetch,
            gitLookup,
            log: silent,
          }),
      },
    )
    expect(selected).toMatchObject({ commit, source: "latest" })
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://api.github.com/repos/allenpeng0705/envoy-harness/git/ref/heads/main",
      expect.anything(),
    )
    expect(gitLookup).toHaveBeenCalledTimes(1)
  })

  it("cancels a stalled Git lookup when the API returns first", async () => {
    let cancelled = false
    const gitLookup = vi.fn(
      (_url: string, { signal }: { signal: AbortSignal }) =>
        new Promise<string>((_resolve, reject) => {
          signal.addEventListener("abort", () => {
            cancelled = true
            reject(new Error("cancelled"))
          })
        }),
    )
    await expect(
      latestHarnessCommitResilient(DEFAULT_HARNESS_URL, {
        fetchImpl: (async () => apiResponse()) as typeof fetch,
        gitLookup,
        hedgeAfter: 10,
        log: silent,
      }),
    ).resolves.toBe(commit)
    expect(cancelled).toBe(true)
  })

  it("retries Git over HTTP/1.1 when the API is unavailable", async () => {
    const gitLookup = vi.fn(async (_url: string, options: { http11?: boolean }) => {
      if (options.http11) return commit
      throw new Error("connection failed")
    })
    await expect(
      latestHarnessCommitResilient(DEFAULT_HARNESS_URL, {
        fetchImpl: (async () => new Response("", { status: 403 })) as typeof fetch,
        gitLookup,
        log: silent,
      }),
    ).resolves.toBe(commit)
    expect(gitLookup).toHaveBeenCalledTimes(2)
  })

  it("fails when no source returns a valid latest commit", async () => {
    await expect(
      latestHarnessCommitResilient(DEFAULT_HARNESS_URL, {
        fetchImpl: (async () => apiResponse("main")) as typeof fetch,
        gitLookup: async () => {
          throw new Error("offline")
        },
        log: silent,
      }),
    ).rejects.toThrow(/Packaging will not substitute an older commit/)
  })

  it("does not query GitHub for a custom repository", async () => {
    const fetchImpl = vi.fn()
    const gitLookup = vi.fn(async () => {
      throw new Error("offline")
    })
    await expect(
      latestHarnessCommitResilient("https://example.invalid/harness.git", {
        fetchImpl: fetchImpl as typeof fetch,
        gitLookup,
        log: silent,
      }),
    ).rejects.toThrow(/offline/)
    expect(fetchImpl).not.toHaveBeenCalled()
    expect(gitLookup).toHaveBeenCalledTimes(2)
  })

  it("reads the main branch of a real local repository", async () => {
    const root = temp()
    const repo = path.join(root, "repo")
    const head = createRepo(repo)
    await expect(
      latestHarnessCommitResilient(pathToFileURL(repo).href, { log: silent }),
    ).resolves.toBe(head)
  })
})

function git(cwd: string, ...args: string[]): string {
  return execFileSync(
    "git",
    ["-C", cwd, "-c", "user.name=Test", "-c", "user.email=test@example.invalid", ...args],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  ).trim()
}

function createRepo(repo: string): string {
  mkdirSync(repo, { recursive: true })
  git(repo, "init", "--quiet")
  git(repo, "symbolic-ref", "HEAD", "refs/heads/main")
  writeFileSync(path.join(repo, "source.txt"), "first\n")
  git(repo, "add", "source.txt")
  git(repo, "commit", "--quiet", "-m", "first")
  return git(repo, "rev-parse", "HEAD")
}

describe("checking out the selected harness commit", () => {
  it("creates a fresh checkout from local objects without changing the source", () => {
    const root = temp()
    const repo = path.join(root, "repo")
    const first = createRepo(repo)
    writeFileSync(path.join(repo, "source.txt"), "second\n")
    git(repo, "commit", "--quiet", "-am", "second")
    writeFileSync(path.join(repo, "source.txt"), "uncommitted\n")

    const dest = path.join(root, "cache", "harness")
    const unavailable = pathToFileURL(path.join(root, "unavailable")).href
    const local = vi.fn()
    expect(
      checkoutHarnessCommit({
        dest,
        url: unavailable,
        commit: first,
        localSources: [repo],
        onLocalSource: local,
      }),
    ).toEqual({ commit: first })
    expect(local).toHaveBeenCalledWith(repo)
    expect(readFileSync(path.join(dest, "source.txt"), "utf8")).toBe("first\n")
    expect(readFileSync(path.join(repo, "source.txt"), "utf8")).toBe("uncommitted\n")
    expect(git(dest, "remote", "get-url", "origin")).toBe(unavailable)

    writeFileSync(path.join(dest, "stale.txt"), "stale")
    expect(
      checkoutHarnessCommit({ dest, url: unavailable, commit: first, localSources: [] }),
    ).toEqual({ commit: first })
    expect(existsSync(path.join(dest, "stale.txt"))).toBe(false)
    expect(readdirSync(path.dirname(dest))).toEqual(["harness"])
  })

  it("fetches the selected commit remotely when local copies are older", () => {
    const root = temp()
    const repo = path.join(root, "repo")
    const first = createRepo(repo)
    const dest = path.join(root, "cache", "harness")
    const url = pathToFileURL(repo).href
    checkoutHarnessCommit({ dest, url, commit: first })

    const old = path.join(root, "old")
    checkoutHarnessCommit({ dest: old, url, commit: first })
    writeFileSync(path.join(repo, "source.txt"), "second\n")
    git(repo, "commit", "--quiet", "-am", "second")
    const second = git(repo, "rev-parse", "HEAD")

    const local = vi.fn()
    expect(
      checkoutHarnessCommit({
        dest,
        url,
        commit: second,
        localSources: [old],
        onLocalSource: local,
      }),
    ).toEqual({ commit: second })
    expect(local).not.toHaveBeenCalled()
    expect(readFileSync(path.join(dest, "source.txt"), "utf8")).toBe("second\n")
  })

  it("fails instead of using an older local commit", () => {
    const root = temp()
    const repo = path.join(root, "repo")
    createRepo(repo)
    const dest = path.join(root, "cache", "harness")
    expect(() =>
      checkoutHarnessCommit({
        dest,
        url: pathToFileURL(path.join(root, "unavailable")).href,
        commit,
        localSources: [repo],
      }),
    ).toThrow(/could not fetch Envoy Harness/)
    expect(readdirSync(path.dirname(dest))).toEqual(["harness"])
  })
})
