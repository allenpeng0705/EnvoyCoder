/**
 * Strata families and the quant EnvoyHome would pick for this machine.
 *
 * The tables are the CLI `--model` names and RAM tiers from EnvoyHome
 * `strata-catalog-pick.ts` (upstream setup.py). The largest tier that still
 * fits is the one we download. Qwen 3.6 has no Apple build, so it is hidden there.
 */

import type { PlatformId } from "@envoydev/platform";

const GB = 1024 * 1024 * 1024;

export type StrataFit = "fits" | "tight" | "does-not-fit";

interface QuantRow {
  model: string;
  downloadGb: number;
  ramGb: number;
}

export interface StrataFamily {
  id: string;
  /** CLI `--family`. */
  family: string;
  /** Hidden even when memory would fit. */
  excludedOn?: readonly PlatformId[];
  quants: readonly QuantRow[];
}

export interface StrataCatalogEntry {
  id: string;
  family: string;
  /** Quant chosen for this computer. */
  model: string;
  approxBytes: number;
  minBytes: number;
  fit: StrataFit;
  /** The coding pack when it fits, otherwise the smallest pack that fits. */
  recommended: boolean;
}

const FAMILIES: readonly StrataFamily[] = [
  {
    id: "inkling-2-mini",
    family: "inkling-2-mini",
    quants: [
      { model: "SQ-10", downloadGb: 10.47, ramGb: 12 },
      { model: "SQ-15", downloadGb: 14.35, ramGb: 16 },
      { model: "SQ-20", downloadGb: 19.37, ramGb: 20 },
    ],
  },
  {
    id: "qwen3.8-flash-next-coder",
    family: "coder",
    quants: [{ model: "IQ1_M", downloadGb: 58.4, ramGb: 32 }],
  },
  {
    id: "qwen3.8-flash-next",
    family: "qwen",
    quants: [
      { model: "Q2_0", downloadGb: 66.4, ramGb: 48 },
      { model: "IQ2_XS", downloadGb: 68.0, ramGb: 48 },
      { model: "IQ3_XXS", downloadGb: 75.8, ramGb: 60 },
      { model: "IQ3_S", downloadGb: 83.6, ramGb: 62 },
    ],
  },
  {
    id: "hy4-flash",
    family: "hy4-flash",
    quants: [
      { model: "SQ-64", downloadGb: 62.03, ramGb: 64 },
      { model: "SQ-96", downloadGb: 89.58, ramGb: 96 },
      { model: "SQ-128", downloadGb: 113.65, ramGb: 128 },
    ],
  },
  {
    id: "qwen3.6-35b-a3b",
    family: "qwen36",
    excludedOn: ["macos"],
    quants: [
      { model: "UD-Q4_K_XL", downloadGb: 22.85, ramGb: 32 },
      { model: "UD-Q6_K_XL", downloadGb: 32.61, ramGb: 40 },
      { model: "Q8_0", downloadGb: 37.8, ramGb: 48 },
    ],
  },
];

/** Largest quant whose RAM tier is within what this computer has. */
export function pickQuant(quants: readonly QuantRow[], memoryBytes: number): QuantRow {
  const ramGb = memoryBytes / GB;
  const sorted = [...quants].sort((a, b) => a.ramGb - b.ramGb);
  let pick = sorted[0]!;
  for (const row of sorted) {
    if (ramGb >= row.ramGb) pick = row;
  }
  return pick;
}

export function strataCatalog(input: {
  totalMemoryBytes: number;
  platform: PlatformId;
}): StrataCatalogEntry[] {
  const rows = FAMILIES.map((family) => {
    const quant = pickQuant(family.quants, input.totalMemoryBytes);
    const excluded = family.excludedOn?.includes(input.platform) === true;
    const minBytes = Math.round(quant.ramGb * GB);
    return {
      id: family.id,
      family: family.family,
      model: quant.model,
      approxBytes: Math.round(quant.downloadGb * GB),
      minBytes,
      fit: excluded ? ("does-not-fit" as const) : classifyFit(minBytes, input.totalMemoryBytes),
      recommended: false,
    };
  });
  const rank: Record<StrataFit, number> = { fits: 0, tight: 1, "does-not-fit": 2 };
  rows.sort((a, b) => {
    const byFit = rank[a.fit] - rank[b.fit];
    if (byFit !== 0) return byFit;
    if (a.id === "qwen3.8-flash-next-coder") return -1;
    if (b.id === "qwen3.8-flash-next-coder") return 1;
    return a.minBytes - b.minBytes;
  });
  const lead = rows.find((row) => row.fit !== "does-not-fit");
  if (lead !== undefined) lead.recommended = true;
  return rows;
}

export function strataFamily(id: string): StrataFamily | undefined {
  return FAMILIES.find((family) => family.id === id);
}

export function strataPick(
  id: string,
  memoryBytes: number,
  platform: PlatformId,
): StrataCatalogEntry | undefined {
  return strataCatalog({ totalMemoryBytes: memoryBytes, platform }).find((row) => row.id === id);
}

function classifyFit(minBytes: number, memory: number): StrataFit {
  if (!Number.isFinite(memory) || memory <= 0) return "does-not-fit";
  if (memory >= minBytes * 1.25) return "fits";
  if (memory >= minBytes) return "tight";
  return "does-not-fit";
}
