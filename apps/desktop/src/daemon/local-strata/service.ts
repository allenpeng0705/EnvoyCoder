/**
 * Coder-owned Strata. A task never calls install or launch; only these methods do.
 * Stop uses `strata launch --stop`. A borrowed port is probe-only.
 */

import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

import type { CoderPaths } from "@envoydev/host-bridge";

import { setEnvoyLlm } from "../envoy-llm.js";
import type { CoderStore } from "../store.js";
import {
  packFailureCanFailover,
  parseStrataPlanBytes,
  strataLaunchArgs,
  withStrataCliFlags,
} from "./args.js";
import { strataCatalog, strataFamily, strataPick, type StrataFit } from "./catalog.js";
import {
  commitUnpack,
  ensureStrataKey,
  invokeStrata,
  pinFor,
  readJsonFile,
  sha256Hex,
  writeJsonFile,
  xdgEnv,
  type CliResult,
  type StrataIo,
} from "./io.js";
import { strataLayout } from "./layout.js";
import { CODER_STRATA_BASE_URL } from "./ports.js";
import { probeForeignStrata, probeModels, probeOllama, type ProbeHit } from "./probe.js";
import {
  controlDownloadUrls,
  isStrataCdnUrl,
  packSourceEnv,
  packSourceOrder,
  resolveStrataRegion,
  STRATA_MIN_ARCHIVE_BYTES,
  type StrataEffectiveRegion,
  type StrataRegionPreference,
} from "./region.js";

export type StrataPhase =
  | "not-installed"
  | "installing"
  | "installed"
  | "downloading"
  | "starting"
  | "serving"
  | "stopping"
  | "error";

export type StrataErrorKind =
  | "no-engine"
  | "install-failed"
  | "download-failed"
  | "disk-full"
  | "borrowed"
  | "pack-missing"
  | "busy"
  | "does-not-fit"
  | "unknown";

export interface LocalEngineStatus {
  ollama: { up: boolean; modelIds: readonly string[] };
  strata: {
    phase: StrataPhase;
    cliInstalled: boolean;
    /** True when the CLI is the copy shipped with the app, not one the user downloaded. */
    bundled: boolean;
    serving: boolean;
    borrowed: boolean;
    borrowedPort?: number;
    familyId?: string;
    modelId?: string;
    endpoint?: string;
    hasApiKey: boolean;
    selected: boolean;
    memoryNote: boolean;
    diskOk: boolean;
    downloadRegion: StrataRegionPreference;
    effectiveRegion: StrataEffectiveRegion;
    lastErrorKind?: StrataErrorKind;
    catalog: readonly {
      id: string;
      family: string;
      model: string;
      fit: StrataFit;
      recommended: boolean;
      diskOk: boolean;
    }[];
  };
}

interface StrataConfig {
  cliPath?: string;
  packReady: boolean;
  familyId?: string;
  modelId?: string;
  launchPreference: "local" | "cloud";
  enabled: boolean;
  /** Settings choice. `auto` follows locale and time zone, the same way EnvoyHome does. */
  region: StrataRegionPreference;
  /** Quant passed to `--model` at download. Start reuses it so a later launch does not fetch a larger tier. */
  launchModel?: string;
}

const EMPTY: StrataConfig = {
  packReady: false,
  launchPreference: "cloud",
  enabled: false,
  region: "auto",
};

export function cliLooksFailed(result: CliResult): boolean {
  const text = `${result.stdout}\n${result.stderr}`;
  if (/no engine/i.test(text)) return true;
  return result.code !== 0;
}

type Probes = {
  ollama: () => Promise<ProbeHit>;
  foreign: () => Promise<number | undefined>;
  ours: () => Promise<ProbeHit>;
};

export class StrataController {
  private phase: StrataPhase = "not-installed";
  private lastErrorKind: StrataErrorKind | undefined;
  private job: { cancel: () => void } | undefined;

  constructor(
    private readonly paths: CoderPaths,
    private readonly store: CoderStore | undefined,
    private readonly io: StrataIo,
    private readonly probes: Probes = {
      ollama: probeOllama,
      foreign: probeForeignStrata,
      ours: () => probeModels(`${CODER_STRATA_BASE_URL}/models`),
    },
  ) {}

  async status(): Promise<LocalEngineStatus> {
    const config = await this.config();
    const [ollama, ours, foreign, free] = await Promise.all([
      this.probes.ollama(),
      this.probes.ours(),
      this.probes.foreign(),
      this.io.freeBytes(this.layout().dataDir),
    ]);
    const serving = ours.ok && config.enabled;
    const borrowed = foreign !== undefined && !serving;
    // An error stays until the next explicit action. Polling must not clear it.
    if (this.job === undefined && this.phase !== "error") {
      const cli = this.resolvedCli(config);
      this.phase = serving ? "serving" : cli ? "installed" : "not-installed";
    }
    const pick = config.familyId
      ? strataPick(config.familyId, this.memoryBytes(), this.io.platform)
      : undefined;
    const llm = await this.provider();
    const region = this.regionOf(config);
    return {
      ollama: { up: ollama.ok, modelIds: ollama.modelIds },
      strata: {
        phase: this.phase,
        cliInstalled: this.resolvedCli(config) !== undefined,
        bundled: this.io.bundledCli !== undefined,
        serving,
        borrowed,
        ...(borrowed && foreign !== undefined ? { borrowedPort: foreign } : {}),
        ...(config.familyId !== undefined ? { familyId: config.familyId } : {}),
        ...(config.modelId !== undefined ? { modelId: config.modelId } : {}),
        ...(serving ? { endpoint: CODER_STRATA_BASE_URL } : {}),
        hasApiKey: await this.hasKey(),
        selected: llm === "strata",
        memoryNote: serving && llm !== "strata",
        diskOk: pick === undefined || free === undefined ? true : free >= Math.ceil(pick.approxBytes * 1.15),
        downloadRegion: region.preference,
        effectiveRegion: region.effective,
        ...(this.lastErrorKind !== undefined ? { lastErrorKind: this.lastErrorKind } : {}),
        catalog: strataCatalog({
          totalMemoryBytes: this.memoryBytes(),
          platform: this.io.platform,
        }).map((row) => ({
          id: row.id,
          family: row.family,
          model: row.model,
          fit: row.fit,
          recommended: row.recommended,
          diskOk: free === undefined ? true : free >= Math.ceil(row.approxBytes * 1.15),
        })),
      },
    };
  }

  async install(): Promise<LocalEngineStatus> {
    if (this.job !== undefined) return this.fail("busy");
    if (this.resolvedCli(await this.config()) !== undefined) {
      this.phase = "installed";
      this.lastErrorKind = undefined;
      return this.status();
    }
    const pin = pinFor(this.io);
    if (pin === undefined) return this.fail("no-engine");
    this.phase = "installing";
    try {
      const region = this.regionOf(await this.config()).effective;
      const urls = controlDownloadUrls(pin, region);
      const archive = join(this.layout().cliRoot, pin.archiveName);
      await mkdir(this.layout().cliRoot, { recursive: true });
      const bytes = await this.fetchTool(urls, pin.sha256, pin.sizeBytes);
      if (bytes === undefined) return this.fail("install-failed");
      await writeFile(archive, bytes);
      const incoming = join(this.layout().cliRoot, ".incoming");
      await this.io.unpack(archive, incoming);
      if ((await this.io.findCli(incoming)) === undefined) return this.fail("install-failed");
      const dest = join(this.layout().cliRoot, "control");
      await commitUnpack(incoming, dest);
      const cliPath = await this.io.findCli(dest);
      if (cliPath === undefined) return this.fail("install-failed");
      await this.save({ ...(await this.config()), cliPath });
      this.phase = "installed";
      this.lastErrorKind = undefined;
    } catch {
      return this.fail("install-failed");
    }
    return this.status();
  }

  async setDownloadRegion(region: StrataRegionPreference): Promise<LocalEngineStatus> {
    if (region !== "auto" && region !== "cn" && region !== "global") return this.fail("unknown");
    await this.save({ ...(await this.config()), region });
    return this.status();
  }

  async download(familyId: string): Promise<LocalEngineStatus> {
    if (this.job !== undefined) return this.fail("busy");
    const family = strataFamily(familyId);
    const pick = strataPick(familyId, this.memoryBytes(), this.io.platform);
    if (family === undefined || pick === undefined) return this.fail("unknown");
    if (pick.fit === "does-not-fit") return this.fail("does-not-fit");
    const config = await this.config();
    const cliPath = this.resolvedCli(config);
    if (cliPath === undefined) return this.fail("pack-missing");
    if (await this.blockedByForeign()) return this.fail("borrowed");
    const region = this.regionOf(config).effective;
    const planned = await this.planBytes(cliPath, family.family, pick.model, region);
    if (planned === "failed") return this.fail("download-failed");
    const need = planned ?? Math.ceil(pick.approxBytes * 1.15);
    const free = await this.io.freeBytes(this.layout().dataDir);
    if (free !== undefined && free < need) return this.fail("disk-full");
    this.phase = "downloading";
    const ok = await this.launch(cliPath, family.family, pick.model, region);
    if (!ok) return this.fail("download-failed");
    await this.save({ ...(await this.config()), launchModel: pick.model, familyId });
    return this.finishLaunch(familyId, pick.model);
  }

  /** Serve a pack already on disk. Does not fetch a pack. */
  async start(familyId?: string): Promise<LocalEngineStatus> {
    if (this.job !== undefined) return this.fail("busy");
    const config = await this.config();
    const cliPath = this.resolvedCli(config);
    if (!config.packReady || cliPath === undefined) return this.fail("pack-missing");
    if (await this.blockedByForeign()) return this.fail("borrowed");
    const ours = await this.probes.ours();
    const id = familyId ?? config.familyId;
    // A different family than the one already downloaded would make `strata launch` fetch it.
    if (familyId !== undefined && config.familyId !== undefined && familyId !== config.familyId) {
      return this.fail("pack-missing");
    }
    const family = id !== undefined ? strataFamily(id) : undefined;
    const quant = config.launchModel;
    if (ours.ok) {
      return this.finishLaunch(id ?? "", ours.modelIds[0] ?? config.modelId ?? quant ?? "");
    }
    if (family === undefined || quant === undefined) return this.fail("pack-missing");
    this.phase = "starting";
    const ok = await this.launch(cliPath, family.family, quant, this.regionOf(config).effective);
    if (!ok) return this.fail("download-failed");
    return this.finishLaunch(family.id, quant);
  }

  async stop(): Promise<LocalEngineStatus> {
    const config = await this.config();
    const foreign = await this.probes.foreign();
    const ours = await this.probes.ours();
    const cliPath = this.resolvedCli(config);
    if ((foreign !== undefined && !ours.ok) || (ours.ok && cliPath === undefined)) return this.fail("borrowed");
    this.phase = "stopping";
    if (cliPath !== undefined) {
      await this.runCli(
        cliPath,
        withStrataCliFlags(strataLaunchArgs({ family: "", dataDir: this.layout().dataDir, apiKey: "", stop: true })),
        xdgEnv(this.layout().xdg),
      );
    }
    await this.save({ ...config, enabled: false, launchPreference: "cloud" });
    await writeJsonFile(this.layout().servingPath, { serving: false });
    this.phase = this.resolvedCli(config) ? "installed" : "not-installed";
    this.lastErrorKind = undefined;
    return this.status();
  }

  async cancel(): Promise<LocalEngineStatus> {
    this.job?.cancel();
    this.job = undefined;
    const config = await this.config();
    this.phase = this.resolvedCli(config) ? "installed" : "not-installed";
    return this.status();
  }

  async uninstall(deletePacks: boolean): Promise<LocalEngineStatus> {
    await this.stop();
    const previous = await this.config();
    // The app's copy stays. Removing the tool only deletes a CLI under the EnvoyDev home.
    if (this.io.bundledCli === undefined) await rm(this.layout().cliRoot, { recursive: true, force: true });
    if (deletePacks) await rm(this.layout().dataDir, { recursive: true, force: true });
    await this.save({
      ...previous,
      enabled: false,
      launchPreference: "cloud",
      region: previous.region,
      ...(this.io.bundledCli === undefined ? { cliPath: undefined } : {}),
      ...(deletePacks
        ? { packReady: false, familyId: undefined, modelId: undefined, launchModel: undefined }
        : {}),
    });
    this.phase = this.resolvedCli(await this.config()) ? "installed" : "not-installed";
    this.lastErrorKind = undefined;
    return this.status();
  }

  /** Restarts a server the user left on local. Never downloads. */
  async restoreOnBoot(): Promise<void> {
    const config = await this.config();
    if (!config.enabled || config.launchPreference !== "local" || !config.packReady) return;
    await this.start(config.familyId);
  }

  /** `--no-tui` returns as soon as it prints the address. The port can open a moment later. */
  private async waitReady(): Promise<ProbeHit> {
    const delay = this.io.readyDelayMs ?? 0;
    const attempts = delay > 0 ? 20 : 1;
    let hit = await this.probes.ours();
    for (let attempt = 1; attempt < attempts && !hit.ok; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, delay));
      hit = await this.probes.ours();
    }
    return hit;
  }

  private async finishLaunch(familyId: string, fallbackModel: string): Promise<LocalEngineStatus> {
    const ours = await this.waitReady();
    const modelId = ours.modelIds[0] ?? fallbackModel;
    if (!ours.ok || modelId === "") return this.fail("download-failed");
    const config = await this.config();
    await this.save({
      ...config,
      packReady: true,
      familyId,
      modelId,
      enabled: true,
      launchPreference: "local",
    });
    await writeJsonFile(this.layout().servingPath, { serving: true, modelId });
    if (this.store !== undefined) {
      const apiKey = await ensureStrataKey(this.layout().keyPath);
      await setEnvoyLlm(this.paths, this.store, {
        provider: "strata",
        model: `strata/${modelId}`,
        baseUrl: CODER_STRATA_BASE_URL,
        apiKey,
      });
    }
    this.phase = "serving";
    this.lastErrorKind = undefined;
    return this.status();
  }

  private memoryBytes(): number {
    return this.io.effectiveMemoryBytes ?? this.io.totalMemoryBytes;
  }

  /** The CLI in the app, or one previously downloaded into the EnvoyDev home. */
  private resolvedCli(config: StrataConfig): string | undefined {
    return this.io.bundledCli ?? config.cliPath;
  }

  private regionOf(config: StrataConfig): { preference: StrataRegionPreference; effective: StrataEffectiveRegion } {
    const preference = config.region === "cn" || config.region === "global" ? config.region : "auto";
    return {
      preference,
      effective: resolveStrataRegion({ preference, env: process.env }),
    };
  }

  /**
   * GitHub and its proxies must match the pinned digest. The EnvoyMesh CDN is
   * trusted by HTTPS and size, because that site is updated without an app pin bump.
   */
  private async fetchTool(urls: readonly string[], sha256: string, sizeBytes: number): Promise<Uint8Array | undefined> {
    for (const url of urls) {
      try {
        const bytes = await this.io.fetchBytes(url);
        if (bytes.byteLength < STRATA_MIN_ARCHIVE_BYTES) continue;
        if (isStrataCdnUrl(url)) return bytes;
        if (sha256Hex(bytes) === sha256 && bytes.byteLength === sizeBytes) return bytes;
      } catch {
        // try the next mirror
      }
    }
    return undefined;
  }

  /** `strata launch --plan` on the first mirror that answers. Disk is checked against that size. */
  private async planBytes(
    cliPath: string,
    family: string,
    model: string,
    region: StrataEffectiveRegion,
  ): Promise<number | undefined | "failed"> {
    const args = withStrataCliFlags(strataLaunchArgs({ family, model, dataDir: this.layout().dataDir, apiKey: "", plan: true }));
    for (const source of packSourceOrder(region)) {
      const result = await this.runCli(cliPath, args, { ...xdgEnv(this.layout().xdg), ...packSourceEnv(source) });
      if (!cliLooksFailed(result)) return parseStrataPlanBytes(result.stdout);
      if (!packFailureCanFailover(`${result.stdout}\n${result.stderr}`)) return "failed";
    }
    return "failed";
  }

  private async launch(cliPath: string, family: string, model: string, region: StrataEffectiveRegion): Promise<boolean> {
    const apiKey = await ensureStrataKey(this.layout().keyPath);
    const args = withStrataCliFlags(strataLaunchArgs({ family, model, dataDir: this.layout().dataDir, apiKey }));
    for (const source of packSourceOrder(region)) {
      const result = await this.runCli(cliPath, args, { ...xdgEnv(this.layout().xdg), ...packSourceEnv(source) });
      if (!cliLooksFailed(result)) return true;
      const text = `${result.stdout}\n${result.stderr}`;
      if (!packFailureCanFailover(text)) return false;
    }
    return false;
  }

  private async runCli(cliPath: string, args: readonly string[], env: Record<string, string>): Promise<CliResult> {
    const invoked = invokeStrata(this.io.platform, cliPath, args);
    const handle = this.io.run(invoked.command, invoked.args, env);
    this.job = handle;
    try {
      return await handle.done;
    } finally {
      this.job = undefined;
    }
  }

  private async blockedByForeign(): Promise<boolean> {
    return (await this.probes.foreign()) !== undefined;
  }

  private async fail(kind: StrataErrorKind): Promise<LocalEngineStatus> {
    this.lastErrorKind = kind;
    this.phase = "error";
    return this.status();
  }

  private layout() {
    return strataLayout(this.paths);
  }

  private async config(): Promise<StrataConfig> {
    return { ...EMPTY, ...(await readJsonFile<Partial<StrataConfig>>(this.layout().configPath)) };
  }

  private async save(config: StrataConfig): Promise<void> {
    await writeJsonFile(this.layout().configPath, config);
  }

  private async provider(): Promise<string | undefined> {
    const raw = await readJsonFile<{ provider?: string }>(join(this.paths.stateDir, "envoy-llm.json"));
    return raw?.provider;
  }

  private async hasKey(): Promise<boolean> {
    const raw = await readJsonFile<{ apiKey?: string }>(this.layout().keyPath);
    return typeof raw?.apiKey === "string" && raw.apiKey.length > 0;
  }
}
