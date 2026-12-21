/**
 * Team job Git sync helpers — policy defaults and branch refusal path.
 */

import { mkdtemp, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import type { GitRunDeps } from "../src/daemon/git-runner.js";
import type { spawn as nodeSpawn } from "node:child_process";
import {
  prepareStepWorkingTree,
  shouldPullOnAccept,
  shouldPushOnSuccess,
} from "../src/daemon/job-git-sync.js";

describe("job git sync policy", () => {
  it("defaults pull on accept to true and push on success to false", () => {
    expect(shouldPullOnAccept(undefined)).toBe(true);
    expect(shouldPullOnAccept({})).toBe(true);
    expect(shouldPullOnAccept({ pullOnAccept: false })).toBe(false);

    expect(shouldPushOnSuccess(undefined)).toBe(false);
    expect(shouldPushOnSuccess({})).toBe(false);
    expect(shouldPushOnSuccess({ pushOnSuccess: true })).toBe(true);
  });
});

describe("prepareStepWorkingTree", () => {
  it("refuses an invalid branch name before touching git", async () => {
    const dir = await mkdtemp(join(tmpdir(), "envoydev-jgsync-"));
    const cwd = join(dir, "repo");
    await mkdir(cwd, { recursive: true });

    const deps: GitRunDeps = {
      spawn: (() => {
        throw new Error("git should not be spawned for invalid branch names");
      }) as typeof nodeSpawn,
    };

    const result = await prepareStepWorkingTree({
      cwd,
      branch: "bad..name",
      pullOnAccept: false,
      deps,
    });
    expect(result).toEqual({
      ok: false,
      policy: "branch-invalid",
      message: expect.stringContaining("not valid"),
    });
  });
});
