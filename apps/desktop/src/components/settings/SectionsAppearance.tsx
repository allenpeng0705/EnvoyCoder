/**
 * **Appearance** — how this window looks.
 *
 * Theme (light / dark / system) and chat text size. The interface ramp (`uiBaseFontSize`) stays
 * out until the token scale can rebuild from one root (`docs/settings-parity.md` §4.2 / §8.2).
 */

import type { JSX } from "react";

import {
  clampContentFontSize,
  CONTENT_FONT_SIZE_MAX,
  CONTENT_FONT_SIZE_MIN,
  DEFAULT_CONTENT_FONT_SIZE,
  type CoderSettings,
} from "@envoydev/protocol";

import { useI18n } from "../../i18n/context.js";
import { SettingRow } from "../SettingsRows.js";
import type { SettingsSectionProps } from "./SectionProps.js";

const THEMES: readonly NonNullable<CoderSettings["theme"]>[] = ["dark", "light", "system"];

const CONTENT_SIZES: readonly number[] = Array.from(
  { length: CONTENT_FONT_SIZE_MAX - CONTENT_FONT_SIZE_MIN + 1 },
  (_, index) => CONTENT_FONT_SIZE_MIN + index,
);

export function AppearanceSection(props: SettingsSectionProps): JSX.Element {
  const { t } = useI18n();
  const theme = props.state.settings.theme ?? "dark";
  const contentFontSize = clampContentFontSize(
    props.state.settings.contentFontSize ?? DEFAULT_CONTENT_FONT_SIZE,
  );

  return (
    <>
      <SettingRow
        title={t("settings.theme.title")}
        detail={t("settings.theme.detail")}
        developerNote="settings.theme"
      >
        {(write) => (
          <select
            className="select"
            value={theme}
            aria-label={t("settings.theme.aria")}
            onChange={(event) =>
              write(props.onUpdate({ theme: event.target.value as CoderSettings["theme"] }))
            }
          >
            {THEMES.map((option) => (
              <option key={option} value={option}>
                {t(`settings.theme.${option}`)}
              </option>
            ))}
          </select>
        )}
      </SettingRow>
      <SettingRow
        title={t("settings.contentSize.title")}
        detail={t("settings.contentSize.detail")}
        developerNote="settings.contentFontSize"
      >
        {(write) => (
          <select
            className="select"
            value={String(contentFontSize)}
            aria-label={t("settings.contentSize.aria")}
            onChange={(event) =>
              write(props.onUpdate({ contentFontSize: Number(event.target.value) }))
            }
          >
            {CONTENT_SIZES.map((size) => (
              <option key={size} value={String(size)}>
                {t("settings.contentSize.option", { size })}
              </option>
            ))}
          </select>
        )}
      </SettingRow>
    </>
  );
}
