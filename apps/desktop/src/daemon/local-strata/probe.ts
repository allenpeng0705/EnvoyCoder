/**
 * Loopback probes. A chat turn never calls these in order to start a server.
 */

import { FOREIGN_STRATA_PORTS, OLLAMA_MODELS_URL } from "./ports.js";

export interface ProbeHit {
  ok: boolean;
  modelIds: string[];
}

export async function probeModels(url: string, timeoutMs = 400): Promise<ProbeHit> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) return { ok: false, modelIds: [] };
    const body = (await response.json()) as { data?: unknown };
    return { ok: true, modelIds: modelIdsFromList(body) };
  } catch {
    return { ok: false, modelIds: [] };
  }
}

export function modelIdsFromList(body: { data?: unknown }): string[] {
  if (!Array.isArray(body.data)) return [];
  const ids: string[] = [];
  for (const row of body.data) {
    if (row === null || typeof row !== "object") continue;
    const id = (row as { id?: unknown }).id;
    if (typeof id === "string" && id !== "") ids.push(id);
  }
  return ids;
}

export async function probeOllama(): Promise<ProbeHit> {
  return probeModels(OLLAMA_MODELS_URL);
}

/** Another product's Strata. The first healthy port wins; we do not stop it. */
export async function probeForeignStrata(): Promise<number | undefined> {
  const hits = await Promise.all(
    FOREIGN_STRATA_PORTS.map(async (port) => {
      const hit = await probeModels(`http://127.0.0.1:${port}/v1/models`);
      return hit.ok ? port : undefined;
    }),
  );
  return hits.find((port) => port !== undefined);
}
