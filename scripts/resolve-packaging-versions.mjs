/**
 * Resolve packaging versions once for the release workflow.
 * Prints JSON, or appends job outputs when --github-output is passed.
 */
import { appendFileSync } from "node:fs";

import {
  latestHarnessCommitResilient,
  resolvePackagingHarness,
  resolvePackagingOasis,
} from "./lib/packaging-versions.mjs";

try {
  const harness = await resolvePackagingHarness(process.env, {
    latest: latestHarnessCommitResilient,
  });
  const oasis = await resolvePackagingOasis();
  const result = {
    harness: harness.commit,
    oasis_browser: oasis["@oasiswww/browser"],
    oasis_playwright: oasis["@oasiswww/playwright"],
  };
  if (process.argv.includes("--github-output")) {
    if (!process.env.GITHUB_OUTPUT) throw new Error("GITHUB_OUTPUT is not set");
    if (Object.values(result).some((value) => !value)) {
      throw new Error("The release workflow needs both Oasis versions.");
    }
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      Object.entries(result).map(([key, value]) => `${key}=${value}\n`).join(""),
    );
  }
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
