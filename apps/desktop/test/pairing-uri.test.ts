/**
 * The window's pairing reader must decode the same codes the phone scans.
 *
 * `homeFromPairingUri` is the join path. This file is the reader underneath it: compressed QR
 * tokens, the legacy query form, mesh/relay fields the walk needs, and another app's code.
 * The decoder is a Vite alias (`window-pairing-token`), so a broken alias fails here rather
 * than as a blank window at runtime.
 */
import { describe, expect, it } from "vitest"

import { ENVOYDEV_ERRORS } from "@envoydev/protocol"
import { coderSessionIdentity, createCoderDaemonHost } from "@envoydev/host-bridge"

import { readPairingUri } from "../src/state/pairing-uri.js"

function legacyUri(opts: {
  wsUrl: string
  token: string
  ownerId?: string
  app?: string
  lanWsUrl?: string
}): string {
  const params = new URLSearchParams({
    wsUrl: opts.wsUrl,
    token: opts.token,
    ownerPublicKey: "KEY",
    ownerId: opts.ownerId ?? "envoy:owner:abc",
    app: opts.app ?? "EnvoyDev",
  })
  if (opts.lanWsUrl) params.set("lanWsUrl", opts.lanWsUrl)
  return `envoy://pair?${params.toString()}`
}

describe("readPairingUri", () => {
  it("reads the legacy query form, including the LAN address the phone prefers", async () => {
    const check = await readPairingUri(
      legacyUri({
        wsUrl: "ws://203.0.113.7:4770/ws",
        lanWsUrl: "ws://192.168.1.20:4770/ws",
        token: "secret-token",
      }),
    )
    expect(check).toMatchObject({
      ok: true,
      wsUrl: "ws://203.0.113.7:4770/ws",
      lanWsUrl: "ws://192.168.1.20:4770/ws",
      token: "secret-token",
      ownerId: "envoy:owner:abc",
      app: "EnvoyDev",
    })
  })

  it("decodes the compressed pairing= token the QR carries", async () => {
    const host = createCoderDaemonHost({
      port: 0,
      sessionIdentity: coderSessionIdentity(),
      dispatch: async () => undefined,
    })
    try {
      const uri = await host.pairingUri({
        token: "compressed1",
        ownerPublicKey: "KEY",
        ownerId: "envoy:owner:abc",
        host: "10.0.0.5",
        lanHost: "10.0.0.5",
      })
      expect(uri.startsWith("envoy://pair?pairing=")).toBe(true)
      const check = await readPairingUri(uri)
      expect(check.ok).toBe(true)
      if (!check.ok) return
      expect(check.token).toBe("compressed1")
      expect(check.ownerId).toBe("envoy:owner:abc")
      expect(check.wsUrl).toContain("10.0.0.5")
    } finally {
      host.stop()
    }
  })

  it("keeps mesh and relay fields through the compressed token", async () => {
    const home = "12D3KooWHomeNodeForRelayTest00000000000000000000000"
    const cn = "/ip4/47.93.11.212/tcp/4001/p2p/12D3KooWLNR4WYWHBswe8ux5zWsy6cuGywnYPJbdbaAbbpmJMjbo"
    const host = createCoderDaemonHost({
      port: 0,
      sessionIdentity: coderSessionIdentity(),
      dispatch: async () => undefined,
    })
    try {
      const uri = await host.pairingUri({
        token: "relaytok1",
        ownerPublicKey: "KEY",
        ownerId: "envoy:owner:abc",
        host: "192.168.1.20",
        lanHost: "192.168.1.20",
        meshPeerId: home,
        meshMultiaddrs: [`/ip4/192.168.1.20/tcp/4001/p2p/${home}`],
        meshRelayHints: [cn],
        relayPeerId: "12D3KooWLNR4WYWHBswe8ux5zWsy6cuGywnYPJbdbaAbbpmJMjbo",
        relayWsUrls: ["ws://47.93.11.212:15432/ws"],
      })
      const check = await readPairingUri(uri)
      expect(check.ok).toBe(true)
      if (!check.ok) return
      expect(check.homeNodePeerId).toBe(home)
      expect(check.bootstrapPeers?.some((peer) => peer.includes("47.93.11.212"))).toBe(true)
      expect(check.relayPeerId).toBe("12D3KooWLNR4WYWHBswe8ux5zWsy6cuGywnYPJbdbaAbbpmJMjbo")
      expect(check.relayWsUrls).toEqual(["ws://47.93.11.212:15432/ws"])
    } finally {
      host.stop()
    }
  })

  it("refuses another app's code with the family mismatch sentence", async () => {
    const check = await readPairingUri(
      legacyUri({
        wsUrl: "ws://10.0.0.1:4770/ws",
        token: "secret99",
        app: "EnvoyMesh",
      }),
    )
    expect(check.ok).toBe(false)
    if (check.ok) return
    expect(check.code).toBe(ENVOYDEV_ERRORS.appMismatch)
    expect(check.message).toMatch(/EnvoyMesh/)
    expect(check.message).toMatch(/EnvoyDev/)
  })

  it("refuses a string that is not a pairing code", async () => {
    const check = await readPairingUri("https://example.test/not-a-pair")
    expect(check.ok).toBe(false)
    if (check.ok) return
    expect(check.message.length).toBeGreaterThan(0)
  })
})
