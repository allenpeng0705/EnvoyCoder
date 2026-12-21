/** @vitest-environment jsdom */
import { describe, expect, it } from "vitest";

import { applyContentFontSize } from "../src/design/applyContentFontSize.js";

describe("applyContentFontSize", () => {
  it("writes the default size when the setting is absent", () => {
    const root = document.createElement("html");
    applyContentFontSize(undefined, root);
    expect(root.style.getPropertyValue("--font-size-content")).toBe("15px");
  });

  it("writes a stored size onto the root custom property", () => {
    const root = document.createElement("html");
    applyContentFontSize(18, root);
    expect(root.style.getPropertyValue("--font-size-content")).toBe("18px");
  });

  it("clamps out-of-range values rather than writing them", () => {
    const root = document.createElement("html");
    applyContentFontSize(9, root);
    expect(root.style.getPropertyValue("--font-size-content")).toBe("10px");
    applyContentFontSize(22, root);
    expect(root.style.getPropertyValue("--font-size-content")).toBe("21px");
  });
});
