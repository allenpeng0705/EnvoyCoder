/**
 * Where the Strata tool and its packs are fetched from.
 *
 * Copied from EnvoyHome's strata manifest (same CDN, same GitHub proxies, same
 * locale/timezone check). China tries the EnvoyMesh CDN, then proxies, then GitHub.
 * Everywhere else tries GitHub first. Pack weights still come from `strata launch`;
 * this only orders the mirrors that launch is pointed at.
 */

import type { StrataControlPin } from "./manifest.js";
import { strataControlUrl } from "./manifest.js";

export type StrataRegionPreference = "auto" | "cn" | "global";
export type StrataEffectiveRegion = "cn" | "global";

export const STRATA_CDN_BASE = "https://download.envoymesh.cn/EnvoyMesh";

/** Public GitHub-release proxies that answer from China. Same list as EnvoyHome. */
export const STRATA_GITHUB_PROXIES = [
  "https://ghfast.top",
  "https://ghproxy.net",
  "https://mirror.ghproxy.com",
] as const;

export const STRATA_MIN_ARCHIVE_BYTES = 10_000_000;

const CN_TIMEZONES = new Set([
  "Asia/Shanghai",
  "Asia/Chongqing",
  "Asia/Harbin",
  "Asia/Urumqi",
  "Asia/Kashgar",
  "Asia/Beijing",
]);

export function cdnArchiveName(platformKey: string): string | undefined {
  switch (platformKey) {
    case "macos-arm64":
      return "strata-control-macos-arm64.tar.gz";
    case "linux-x86_64":
      return "strata-control-linux-x86_64.tar.gz";
    case "linux-aarch64":
      return "strata-control-linux-aarch64.tar.gz";
    case "windows-x86_64":
      return "strata-control-windows-x86_64.zip";
    default:
      return undefined;
  }
}

export function isStrataCdnUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    if (parsed.hostname !== "download.envoymesh.cn") return false;
    return /^\/EnvoyMesh\/strata-control-[^/]+$/.test(parsed.pathname);
  } catch {
    return false;
  }
}

/**
 * Force env, then an explicit Settings choice, then Chinese locale or a China time zone.
 * `env` is passed in so a test does not depend on the machine running the suite.
 */
export function resolveStrataRegion(opts: {
  preference?: string;
  env?: NodeJS.ProcessEnv;
  timeZone?: string;
}): StrataEffectiveRegion {
  const env = opts.env ?? {};
  const forced = (env.ENVOYDEV_STRATA_REGION ?? "").trim().toLowerCase();
  if (forced === "cn" || forced === "china") return "cn";
  if (forced === "global" || forced === "intl") return "global";

  const pref = (opts.preference ?? "auto").trim().toLowerCase();
  if (pref === "cn" || pref === "china") return "cn";
  if (pref === "global" || pref === "intl") return "global";

  const locales = [env.LC_ALL, env.LC_MESSAGES, env.LANG, env.LANGUAGE]
    .filter((value): value is string => typeof value === "string" && value.trim() !== "")
    .map((value) => value.trim().toLowerCase().replace(/-/g, "_"));
  if (locales.some((value) => value.startsWith("zh_cn") || value === "zh" || value.startsWith("zh_hans"))) {
    return "cn";
  }

  const tz = (opts.timeZone ?? env.TZ ?? "").trim();
  if (tz !== "" && CN_TIMEZONES.has(tz)) return "cn";
  return "global";
}

export function controlDownloadUrls(
  pin: StrataControlPin,
  region: StrataEffectiveRegion,
  env: NodeJS.ProcessEnv = {},
): string[] {
  const override = (env.ENVOYDEV_STRATA_CONTROL_URL ?? "").trim();
  if (override !== "") return [override];

  const github = strataControlUrl(pin);
  const cdnName = cdnArchiveName(pin.platformKey);
  const cdnBase = (env.ENVOYDEV_STRATA_CDN_BASE ?? STRATA_CDN_BASE).replace(/\/+$/, "");
  const cdn = cdnName !== undefined ? `${cdnBase}/${cdnName}` : undefined;
  const proxies = STRATA_GITHUB_PROXIES.map((proxy) => `${proxy.replace(/\/+$/, "")}/${github}`);
  const urls = region === "cn" ? [cdn, ...proxies, github] : [github, ...proxies, cdn];
  return [...new Set(urls.filter((url): url is string => url !== undefined))];
}

export type PackSourceId = "huggingface" | "hf-mirror" | "modelscope";

export function packSourceOrder(region: StrataEffectiveRegion): PackSourceId[] {
  if (region === "cn") return ["modelscope", "hf-mirror", "huggingface"];
  return ["huggingface", "hf-mirror", "modelscope"];
}

export function packSourceEnv(id: PackSourceId): Record<string, string> {
  if (id === "modelscope") return { STRATA_SOURCE: "modelscope" };
  if (id === "hf-mirror") return { STRATA_SOURCE: "huggingface", HF_ENDPOINT: "https://hf-mirror.com" };
  return { STRATA_SOURCE: "huggingface", HF_ENDPOINT: "https://huggingface.co" };
}
