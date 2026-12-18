/**
 * Pinned strata-control archives. Copied from the EnvoyHome pin at Strata v0.2.29
 * (same digests as Mesh). We download and sha256-check them. We never run install.sh.
 */

import type { CpuArch } from "@envoydev/platform";
import type { PlatformId } from "@envoydev/platform";

export const STRATA_RELEASE_TAG = "v0.2.29";

export interface StrataControlPin {
  platformKey: string;
  archiveName: string;
  sha256: string;
  sizeBytes: number;
  archiveKind: "tar.gz" | "zip";
}

const PINS: readonly StrataControlPin[] = [
  {
    platformKey: "macos-arm64",
    archiveName: "strata-control-0.1.77-macos-arm64.tar.gz",
    sha256: "0bc5d71cad5a5a1ec324878bb16538413d9d5725e549c46a070baafdb90f7566",
    sizeBytes: 43_839_840,
    archiveKind: "tar.gz",
  },
  {
    platformKey: "linux-x86_64",
    archiveName: "strata-control-0.1.78-linux-x86_64.tar.gz",
    sha256: "5b240a63b304ef15f5d02eb7997ff4a3a58aaa01675b412de74243d9f169eaa8",
    sizeBytes: 96_682_154,
    archiveKind: "tar.gz",
  },
  {
    platformKey: "linux-aarch64",
    archiveName: "strata-control-0.1.77-linux-aarch64.tar.gz",
    sha256: "fb5e57d9274defe7e565dd8b5f84c2614844e1bee30a9429e7761795526859bb",
    sizeBytes: 80_234_932,
    archiveKind: "tar.gz",
  },
  {
    platformKey: "windows-x86_64",
    archiveName: "strata-control-0.1.78-windows-x86_64.zip",
    sha256: "012ab7bbba0b38a5f1fec7d7a5bf902e6d3828bca35d6c20148a8f5cfc59ec0d",
    sizeBytes: 63_667_055,
    archiveKind: "zip",
  },
];

export function strataPlatformKey(platform: PlatformId, arch: CpuArch): string | undefined {
  if (platform === "macos" && arch === "arm64") return "macos-arm64";
  if (platform === "linux" && arch === "x64") return "linux-x86_64";
  if (platform === "linux" && arch === "arm64") return "linux-aarch64";
  if (platform === "windows" && arch === "x64") return "windows-x86_64";
  return undefined;
}

export function strataControlPin(platform: PlatformId, arch: CpuArch): StrataControlPin | undefined {
  const key = strataPlatformKey(platform, arch);
  return PINS.find((pin) => pin.platformKey === key);
}

export function strataControlUrl(pin: StrataControlPin): string {
  return `https://github.com/Niko1221/Strata/releases/download/${STRATA_RELEASE_TAG}/${pin.archiveName}`;
}
