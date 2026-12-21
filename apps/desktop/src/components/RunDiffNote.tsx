/**
 * Transcript note for `run.diff` — the file-count headline, expandable to paths the run named.
 *
 * Opening a path uses the same WorkArea DiffView as explorer Changes. The patch is **the folder as
 * it is now** vs HEAD — the protocol only carries paths, not a frozen patch — so the caveat stays
 * on screen.
 */

import type { JSX } from "react";
import { useState } from "react";

import { useT } from "../i18n/context.js";
import { localize, type Notice } from "../i18n/notice.js";
import { shortToolPath } from "../state/tool-buckets.js";

export interface RunDiffFile {
  path: string;
  added: number;
  removed: number;
}

export interface RunDiffNoteProps {
  notice: Notice;
  files: readonly RunDiffFile[];
  onOpenPath?: (path: string) => void;
}

export function RunDiffNote(props: RunDiffNoteProps): JSX.Element {
  const t = useT();
  const [open, setOpen] = useState(false);
  const headline = localize(t, props.notice) ?? "";
  const canOpen = typeof props.onOpenPath === "function";

  return (
    <div className="run-diff-note" data-testid="run-diff-note">
      <button
        type="button"
        className="run-diff-note__toggle"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="row__meta">{headline}</span>
        <span className="run-diff-note__chevron" aria-hidden>
          {open ? "▾" : "▸"}
        </span>
      </button>
      {open ? (
        <div className="run-diff-note__body">
          <p className="run-diff-note__caveat">{t("run.diff.caveat")}</p>
          <ul className="run-diff-note__files">
            {props.files.map((file) => (
              <li key={file.path}>
                {canOpen ? (
                  <button
                    type="button"
                    className="button button--ghost run-diff-note__file"
                    title={file.path}
                    onClick={() => props.onOpenPath?.(file.path)}
                  >
                    {shortToolPath(file.path)}
                  </button>
                ) : (
                  <span className="run-diff-note__file run-diff-note__file--inert" title={file.path}>
                    {shortToolPath(file.path)}
                  </span>
                )}
              </li>
            ))}
          </ul>
          {!canOpen ? (
            <p className="run-diff-note__failed" role="status">
              {t("explorer.diff.failed")}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
