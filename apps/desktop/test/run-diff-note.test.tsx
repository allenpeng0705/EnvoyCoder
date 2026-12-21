/**
 * run.diff note — expand paths and open DiffView via onOpenPath.
 *
 * @vitest-environment jsdom
 */

import type { JSX } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RunDiffNote } from "../src/components/RunDiffNote.js";
import { I18nProvider } from "../src/i18n/context.js";
import { localNotice } from "../src/i18n/notice.js";

afterEach(() => cleanup());

function wrap(ui: JSX.Element) {
  return render(<I18nProvider preference="en">{ui}</I18nProvider>);
}

describe("RunDiffNote", () => {
  it("expands to the named paths and opens a path as a diff", () => {
    const onOpenPath = vi.fn();
    wrap(
      <RunDiffNote
        notice={localNotice("run.diff.many", { count: 2 })}
        files={[
          { path: "src/a.ts", added: 0, removed: 0 },
          { path: "src/b.ts", added: 0, removed: 0 },
        ]}
        onOpenPath={onOpenPath}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /2 files changed/i }));
    expect(
      screen.getByText("Shows each file as it is in the folder now, not a snapshot of that run."),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "src/a.ts" }));
    expect(onOpenPath).toHaveBeenCalledWith("src/a.ts");
  });

  it("shows the failed line when nothing can open a path", () => {
    wrap(
      <RunDiffNote
        notice={localNotice("run.diff.one")}
        files={[{ path: "src/a.ts", added: 0, removed: 0 }]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /1 file changed/i }));
    expect(screen.getByText("Could not open this change.")).toBeTruthy();
  });
});
