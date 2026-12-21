/**
 * Apply the Appearance chat-text size to the document root.
 *
 * `--font-size-content` is already the token chat and rendered markdown consume
 * (`design/tokens.css`). Writing it here is one clamped number on one variable — the interface
 * ramp (`uiBaseFontSize`) stays a later slice because that rebuilds every `--font-size-*` step.
 */

import { clampContentFontSize, DEFAULT_CONTENT_FONT_SIZE } from "@envoydev/protocol";

export function applyContentFontSize(size: number | undefined, root: HTMLElement = document.documentElement): void {
  const px = clampContentFontSize(size ?? DEFAULT_CONTENT_FONT_SIZE);
  root.style.setProperty("--font-size-content", `${px}px`);
}
