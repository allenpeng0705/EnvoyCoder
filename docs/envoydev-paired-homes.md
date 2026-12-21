# Paired EnvoyDev homes (desktop thin client)

**Status:** design + phased delivery · **Owner:** product · **Created:** 2026-09-28

> **Product sentence.** EnvoyDev runs where the code is. Any other EnvoyDev (phone *or*
> desktop) is a thin window onto that home. A laptop keeps **This machine** for local work and
> adds **Paired EnvoyDev** for one or more remote homes — same protocol and trust model as Mobile
> Pairing, not Team collaboration.

This closes the open item in [`envoydev-design.md`](envoydev-design.md) §7 (“whether windows may
attach to a remote daemon”) as decision **D9**. Networking context:
[`envoydev-networking.md`](envoydev-networking.md) §4–5.

---

## 1. Why this exists

The phone already is a thin client of a daemon (`envoydev-networking.md` §5). The same owner often
sits at a laptop while the repository and agents live on a Linux server or office workstation.
That laptop should keep its own local projects **and** reach those homes without inventing a
second trust model or a remote-desktop stack.

Teams (M5) remain a different product: multi-machine jobs with roles. Homes are *your* second
window onto *your* daemon.

## 2. Locked decisions

| Decision | Choice | Why / source |
|---|---|---|
| Trust | Reuse **owner pairing** (`PairedSession.isOwnerScope: true`) | [`paired-devices.ts`](../apps/desktop/src/daemon/paired-devices.ts); phone and laptop are the owner’s devices |
| Transport | Window opens a **direct** WebSocket to the remote daemon (`?token=`), and keeps the local daemon connection | Matches mobile `HostClient`; no RPC proxy through the laptop daemon |
| Focus | **One active work home** in the main pane (`local` or one paired id); rail may list many | Approvals, cwd, and agent lists must not mix silently |
| Mint | Still **owner-window / loopback only** on the home | Physical-presence rule in [`pairing.ts`](../apps/desktop/src/daemon/pairing.ts) |
| Credentials on laptop | Persist host metadata + token under the laptop’s EnvoyDev state (shell-owned file; OS-protected app data). Tokens never live only in the webview. | Token is the credential; same duty as phone secure storage |
| Durability | Pairing lasts until **revoke** on the home or **forget** on the thin client — not a calendar TTL. Reconnect after restart/reboot without pairing again. | `paired-devices.ts` `isActive`; `paired-homes.json` load on window start |
| Dial ladder | LAN → public → P2P → bootstrap → relay (family `CandidateResolver`); SSH local-forward when configured | Same story as the phone |
| Phone share | A paired phone may **Share connection** — only the method it used (link / host:port+token / SSH) — so a laptop away from the home can join without minting on the home | Clipboard → laptop **Paste from a paired phone** |
| Join methods on laptop | Pairing link, host:port + token, SSH — same three doors as mobile Add host | `PairedHomesPanel` |
| `hostId` | Projects keep the daemon’s own `hostId` (usually `"local"` *on that machine*); the **client** scopes UI by **home id** | Avoid colliding two machines’ `local::/path` in one tree |
| Settings | Home side: pairing lists **devices** (phone or EnvoyDev). Thin side: **Paired homes** manage joins | Two lists, two jobs |

## 3. Shape

```
Laptop window
  ├─ HomeSession "local"  ──WS──► laptop daemon (projects, agents, keys)
  └─ HomeSession "home-N" ──WS+token──► remote daemon (that machine’s projects/agents)
         ▲
         └── PairedHomeStore (label, endpoints, token, clientId)
```

```mermaid
sequenceDiagram
  participant Home as Home_desktop
  participant Thin as Laptop
  Home->>Home: coder.mintPairing loopback
  Home-->>Thin: envoy://pair URI
  Thin->>Thin: persist home plus token
  Thin->>Home: WS with token then coder.hello client.id
  Home->>Home: bind clientId to paired-devices row
  Thin->>Home: listProjects createTask startRun
```

**Revoke:** home runs `coder.revokePairedDevice` → laptop’s next RPC is unauthorized → session
disconnects and UI shows the home offline. **Forget** on the laptop deletes local credentials only.
Neither side times out a healthy pairing: tokens on the home and credentials in `paired-homes.json`
survive daemon and OS restarts until one of those two actions.

## 4. Information architecture

```
This machine
  Project A …
Paired EnvoyDev
  office-linux (online|offline)
    Project B …
```

- Selecting a remote task sets **active home** to that home; the work surface (composer, approvals,
  transcript) binds to that session only.
- Chrome when not local: short “Working on {label}”.
- Capability honesty: no local folder picker for a remote cwd; Agents/LLM settings without an
  active remote home edit **this machine** only. When a paired home is active, agent lists come
  from that home’s RPCs, with chrome that names the home.

## 5. Client architecture

| Piece | Role |
|---|---|
| `PairedHomeStore` | Persist/list/add/forget homes + tokens (shell file / injectable storage in tests) |
| `CoderConnection` | Optional `token` on the WS URL; `client.{id,name,platform,version}` on hello |
| `HomeRegistry` | Local singleton store + one `CoderStore` per paired home; `activeHomeId`; subscribe |
| Rail / `CoderApp` | Merge trees; route actions to the active (or home-scoped) store |

Daemon changes stay small: mint/list/revoke already admit any paired client; hello already accepts
`client.id` / `platform` ([`rpc.ts` `coder.hello`](../packages/protocol/src/rpc.ts)).

## 6. Non-goals

- Full remote desktop / VNC of the other UI.
- Replacing Teams or member-dial.
- Running agents on the laptop against the server’s files (D2).
- Letting a thin client `coder.mintPairing` on the home.
- Multi-home split panes in v1.

## 7. Phases (checklist)

| Phase | Done when |
|---|---|
| 0 Spec | ✅ This doc + links from design.md / networking.md |
| 1 Sessions | ✅ Connection token + client identity; `PairedHomeStore`; `HomeRegistry`; `paired-homes.test.ts` |
| 2 Pair UI | ✅ Add-home flow; Settings device/homes copy; i18n |
| 3 Rail | ✅ **Paired EnvoyDev** section; active-home work surface |
| 4 Harden | ✅ Retry on focus when offline; dial notes + smoke checklist below |

## 8. Smoke checklist (Phase 4)

1. Mint a pairing code on a home (Settings → Pair devices).
2. On a second machine’s EnvoyDev: Settings → **Paired homes** → paste URI → home appears under **Paired EnvoyDev**.
3. Open a remote project task; start a run; answer an approval; confirm agents/keys stayed on the home.
4. On the home: revoke the device → laptop shows the home unreachable (offline); focusing the home retries the session.
5. On the laptop: forget the home → credentials gone; local projects unaffected.
6. Restart both apps (or reboot): the paired home reconnects without minting again; a phone with the same token does too.
7. Away from the home: on the phone, Connections → ⋯ → Share (pairing link / host:port / SSH — whichever that phone used). On the laptop: Settings → Paired homes → Paste from a paired phone → Apply → Join.
8. Confirm Teams UI and flows still behave as before.

### Dial ladder (v1)

Same walk as the phone: family `CandidateResolver` order — LAN → public → P2P → bootstrap → **relay**
last — from the pairing URI's `lanWsUrl` / `wsUrl`, `homeNodePeerId`, `bootstrapPeers`, and relay WS
bases. Optional **SSH hop** opens a local-forward when the stored daemon address is loopback
(`paired_home_ssh_forward` in the shell). Pure libp2p multiaddrs are listed in order but skipped until
the window has a libp2p transport; WebSocket and client-proxy relay rungs are dialled. Revoke on the
home invalidates the token; the thin client's next hello fails and the rail shows offline until the
user re-pairs or forgets.

## 9. i18n inventory (chrome)

Keys introduced with the UI (English source in `apps/desktop/src/i18n/messages/en.ts`):

- `sidebar.section.thisMachine` / `sidebar.section.pairedHomes`
- `homes.add` / `homes.add.title` / `homes.empty` / `homes.workingOn`
- `homes.online` / `homes.offline` / `homes.forget` / `homes.rename`
- `homes.pasteUri` / `homes.pasteUri.detail` / `homes.join`
- Settings: **Pairing** (devices → this machine) and **Paired homes** (this laptop → other machines) are separate sections

## 10. Citations

- Owner pairing model: `apps/desktop/src/daemon/paired-devices.ts` (`PairedSession`)
- Mint presence rule: `apps/desktop/src/daemon/pairing.ts` (`requireOwnerWindow`)
- Phone thin-client rules: `docs/envoydev-networking.md` §5
- Hello client id: `packages/protocol/src/rpc.ts` (`coder.hello` params)
- Window single-socket store (baseline before multi-home): `apps/desktop/src/state/coderStore.ts`
