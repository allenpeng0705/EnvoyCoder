/**
 * Vite alias to EnvoyMesh's pairing-token codec (browser-safe gzip decode).
 * See `apps/desktop/vite.config.ts` → `window-pairing-token`.
 *
 * The specifier is deliberately not `@envoydev/…`: that prefix is reserved for workspace
 * packages, and `wiring:check` would otherwise demand a manifest for a module that is only
 * an alias.
 *
 * This has to be a `.d.ts`: a `declare module` in a `.ts` file is an augmentation, and
 * TypeScript then requires the module to already exist.
 */
declare module "window-pairing-token" {
  export function decodePairingTokenAsync(token: string): Promise<{
    wsUrl: string;
    token: string;
    ownerId: string;
    lanWsUrl?: string;
    app?: string;
    homeNodePeerId?: string;
    bootstrapPeers?: string[];
    relayWsUrl?: string;
    relayWsUrls?: string[];
    relayPeerId?: string;
  }>;
}
