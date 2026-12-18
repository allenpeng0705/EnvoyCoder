/**
 * Memory the Strata quant tables see. Same split EnvoyHome uses for a local engine:
 * Apple unified memory counts in full, an NVIDIA card counts its VRAM, and a CPU
 * box counts three quarters of RAM.
 */

const GB = 1024 * 1024 * 1024;

export type LocalAccel = "metal" | "cuda" | "cpu";

export function localAccel(platform: "macos" | "windows" | "linux" | "other", hasNvidia: boolean): LocalAccel {
  if (platform === "macos") return "metal";
  if (hasNvidia && (platform === "windows" || platform === "linux")) return "cuda";
  return "cpu";
}

export function effectiveMemoryBytes(input: {
  accel: LocalAccel;
  systemRamBytes: number;
  gpuVramBytes?: number;
}): number {
  if (input.accel === "metal") return input.systemRamBytes;
  if (input.accel === "cuda") {
    if (input.gpuVramBytes !== undefined && input.gpuVramBytes > 0) return input.gpuVramBytes;
    return Math.min(input.systemRamBytes, 8 * GB);
  }
  return Math.floor(input.systemRamBytes * 0.75);
}
