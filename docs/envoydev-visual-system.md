# EnvoyDev visual system

Normative rules for product-visible chrome in `apps/desktop`. Interaction and layout laws stay in
[`envoydev-ui.md`](envoydev-ui.md); polish surfaces (toast, takeover, tools) in
[`envoydev-ui-polish.md`](envoydev-ui-polish.md); token *values* in
[`design-tokens.md`](design-tokens.md) / `apps/desktop/src/design/tokens.css`.

**Brand decision:** keep the Paseo-derived green accent and surface ladder. Unify *usage* and region
planes — do not invent a second palette.

## 1. One token vocabulary

New and touched CSS uses the token sheet names:

| Concern | Tokens |
|---|---|
| Surfaces | `--surface-0` … `--surface-4`, `--surface-sidebar*` |
| Ink | `--foreground`, `--foreground-muted`, `--foreground-extra-muted` |
| Borders | `--border`, `--border-accent` |
| Brand / danger | `--accent*`, `--destructive*` |
| Status (icons, badges) | `--status-*` |
| Status (6px dots) | `--status-dot-*` |
| Type / control / radius | `--font-size-*`, `--font-weight-*`, `--control-*`, `--radius-*` |
| Focus | `--focus-ring-*` |

Legacy aliases in `styles.css` (`--bg*`, `--text*`, `--ok`, `--warn`, `--danger`, `--live`) exist only
so older rules keep compiling. They **must** resolve to the token sheet (or chip-safe measured
variants documented there). Feature CSS must not introduce new hex colours.

### Alias map (canonical)

| Legacy | Resolves to |
|---|---|
| `--bg` | `--surface-0` |
| `--bg-raised` | `--surface-1` |
| `--bg-hover` | `--surface-2` |
| `--bg-active` | `--surface-3` |
| `--text` | `--foreground` |
| `--text-muted` / `--text-dim` | `--foreground-muted` |
| `--text-faint` | `--foreground-extra-muted` |
| `--accent-text` | `--accent-foreground` |
| `--ok` / `--warn` / `--danger` / `--live` | chip-safe status inks (see `styles.css` light block — measured on 16% tints) |

## 2. Three control heights

| Role | Token | px |
|---|---|---|
| Toolbar, chips, icon buttons | `--control-tight` | 28 |
| Default buttons | `--control-compact` | 32 |
| Text fields | `--control-field` | 44 |

`.button--small` is density for crowded rows: same family, height `--control-tight`, type
`--font-size-sm`. Titlebar (38px) and status bar (24px) are **chrome exceptions** — do not copy those
heights into content controls.

## 3. One button family

Variants: `primary` | `secondary` | `ghost` | `danger`.

- Exactly one `primary` accent action per view.
- `danger` only inside confirmation / approval takeover — never as a standing row action.
- Quiet squares: `.button.button--ghost.button--icon` only. No parallel `.icon-button` class.

## 4. Two closed select skins

| Context | Class |
|---|---|
| Settings, sheets, Job pane, Envoy panels | `.select` |
| Composer / toolbar chips | `.composer__chip-field` |

Floating menus: `row-menu__list` (or the command palette). Ban unclassed `<select>`.

## 5. One focus ring

Only `--focus-ring-*` from the token sheet (`:focus-visible` in `tokens.css`). Do not add
per-control `outline: 2px solid var(--accent)`.

## 6. One selection grammar

“Current” = **background tint** (`--surface-2` / `--surface-3` / `--surface-sidebar-selected`) +
weight. Work tabs, explorer tabs, and settings nav share that rule; padding and density may differ.
Do not invent a unique underline-only selected state per region.

## 7. Typography bands

| Band | Token | Use |
|---|---|---|
| Chrome / UI body | `--font-size-base` (14) | App chrome, forms, lists |
| Chat / markdown | `--font-size-content` (15) | Transcript, rendered markdown |
| Meta / secondary | `--font-size-sm` (12) | Hints, chips, status detail |

Weights: 400 / 500 / 600 only (`--font-weight-normal|medium|semibold`). No new literal `px` sizes in
feature CSS.

## 8. Region planes

| Region | Surface |
|---|---|
| Rail (sidebar) | `--surface-sidebar` + hairline `--border` |
| Main work / transcript | `--surface-0` |
| Pane header / raised strips | `--surface-1` |
| Composer card / inputs | `--surface-1`–`--surface-2` with a clear top edge |
| Status bar | raised plane (`--surface-1`), not page fill |

Separation is surface step + hairline border. No second accent colour to “mark regions.”

## 9. Status colour honesty

Dot band vs icon/badge band stay split ([`design-tokens.md`](design-tokens.md)). Chip classes:

| Meaning | Class |
|---|---|
| Working / live | `chip--live` |
| Ready / success | `chip--ok` (maps to success ink) |
| Needs attention | `chip--warn` |
| Failed / not ready | `chip--danger` |

Do not overload `chip--live` (blue) for “ready.”

## 10. Modern = disciplined

No glow stacks, decorative gradients, or full-pill clusters for structure. Elevation: one soft shadow
on floating menus only; in-canvas panels use border + surface step.

## Before / after (unify pass)

| Was | Now |
|---|---|
| Dual `--bg`/`--surface` palettes drifting apart | Legacy names alias the token sheet |
| `.icon-button` + `.button--icon` | One ghost icon button |
| Bare Job/Envoy `<select>` + form `.select` + chip select | Form `.select` or toolbar chip only |
| Explorer underline vs work bordered tabs | Surface tint + weight for both |
| Body `13px` hardcoded | `--font-size-base` |
| Ready verdict → `chip--live` | Ready → `chip--ok` |
