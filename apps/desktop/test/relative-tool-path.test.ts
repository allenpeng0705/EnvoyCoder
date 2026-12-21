import { describe, expect, it } from "vitest";

import { relativeToTaskCwd } from "../src/state/tool-buckets.js";

describe("relativeToTaskCwd", () => {
  it("keeps paths that are already relative", () => {
    expect(relativeToTaskCwd("/Users/me/proj", "src/a.ts")).toBe("src/a.ts");
    expect(relativeToTaskCwd("/Users/me/proj", "./src/a.ts")).toBe("src/a.ts");
  });

  it("strips an absolute path inside the task folder", () => {
    expect(relativeToTaskCwd("/Users/me/proj", "/Users/me/proj/src/a.ts")).toBe("src/a.ts");
  });

  it("refuses paths outside the task folder", () => {
    expect(relativeToTaskCwd("/Users/me/proj", "/Users/me/other/a.ts")).toBeUndefined();
  });

  it("refuses parent-directory walks and home-relative paths", () => {
    expect(relativeToTaskCwd("/Users/me/proj", "../secret.ts")).toBeUndefined();
    expect(relativeToTaskCwd("/Users/me/proj", "src/../../secret.ts")).toBeUndefined();
    expect(relativeToTaskCwd("/Users/me/proj", "~/secret.ts")).toBeUndefined();
  });

  it("matches a Windows drive path without caring about case", () => {
    expect(relativeToTaskCwd("C:\\Users\\me\\proj", "c:\\Users\\me\\proj\\src\\a.ts")).toBe("src/a.ts");
  });
});
