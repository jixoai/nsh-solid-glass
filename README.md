# nsh-solid-glass

A live research demo: **Solid Glass** (a shadcn/ui theme) ported to **NSH** (`longbridge/nsh`), a native UI framework rendered by AppKit / Win32 / GTK / UIKit / Android views — no webview.

The question: can the material survive outside a browser engine, and what does it cost to rebuild a desktop app on NSH?

## Open it

There is no hosted demo; run it locally (see [Run](#run)).

17 pages, 88 component entries, 85 `nsh/base` component exports, one theme.

## Verdict

**Yes, the material ports.** The load-bearing ingredients all exist in NSH's native style model:

| Solid Glass needs | NSH has |
| --- | --- |
| shadcn `cssVars` tokens, `oklch()`, alpha, `color-mix()` | Read directly from a shadcn theme JSON; parsed natively |
| `backdrop-filter: blur(26px) saturate(180%)` | `backdropFilter`, real CSS on web/Windows; on iOS/macOS a *masked* stack draws the blur alone at its exact radius (no system-material tint); Android 12+ uses a system material and approximates the radius |
| Five-layer `box-shadow` with inset rims | Multi-layer `boxShadow`, including `inset` and negative spread |
| Gradients, masks, filters, transforms, transitions | All present (`backgroundImage`, `maskImage`, `filter`, `transform`, `transition*`) |
| iOS-style continuous corners | `borderCurve: "continuous"` on iOS, Android, macOS, Linux and Chromium web; Windows and GPUI draw circular corners of the same radius |
| Component-specific selectors | **Must be rewritten** as a component layer: `nsh/base` is headless |

The cost is not the theme. A 4,600-line demo page tree needs roughly 120 lines of material helpers; the rest is headless part styling and real product UI. It is:

1. **A headless component layer.** Every control's track, thumb, indicator, cell and menu surface is app-owned. The demo's `src/sg/` is that layer.
2. **Platform fallbacks.** Linux/GTK and GPUI draw no backdrop blur; the progressive ramp has an explicit opaque tint there. Android's system material approximates the blur radius.
3. **Electron shell APIs** (tray, auto-launch, updater, deep links, IPC) are a separate feasibility track, not covered by this style demo.

## What is in here

- `theme/solid-glass.json` — the upstream theme's light/dark `cssVars`, including the custom `glass-*` tokens.
- `src/sg/materials.ts` — the material recipe as native style functions: panel, card, popover, control, field, primary, ink, well, knob, selected, hover, badge.
- `src/sg/ui.tsx` — primitives built from those materials (Pane, Panel, Btn, Chip, Field, Demo, Row, …).
- `src/shell/` — the app shell: glass rail, glass header, one scroll surface, live appearance toggle.
- `src/pages/` — a gallery of live specimens for every `nsh/base` component the installed runtime exports, four Showcase screens, and a **Progressive Blur** page (stacked masked backdrop ramps at their native radius).
- `research/archive/` — the obsolete fork patches and corner-shape probe, kept for reference; `research/README.md` maps each to the nsh 0.10 feature that supersedes it. No fork patch is required.
- `openspec/` — proposal, design, tasks and spec for this demo.

## Run

Requires the NSH CLI (`nsh` 0.10.0 or newer) and, for native macOS, Xcode.

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web        # static site in .nsh/out/
```

Every page is live: hover, press, select, open a popover, install a component. Nothing is a screenshot.

## Neutrality gate

`node scripts/check-neutrality.mjs` scans every tracked path and text file for prior-product and private-kit identifiers (names, private hosts, app id, legacy page ids) and exits non-zero on a hit; CI runs it. Keep copy, sample data and docs neutral: fictional names, reserved `.test` hosts, no private links.

## Runtime pin

This demo is pinned to **nsh 0.10.0 (`138a434`)** — the published release is the baseline; no source build is required. `nsh check`, `nsh test` and `nsh build` run against it. `scripts/check-nsh-release.mjs` reports the latest GitHub release so the pin can be re-tested when a newer release lands; before moving the pin, re-run the three commands and update the runtime copy in README, AGENTS and the shell/page chips.

## Platform scope

Target platforms are **macOS, Windows and web** only. iOS, Android, Linux/GTK and GPUI are out of scope for this port; the platform matrix below keeps their notes for completeness. The progressive blur carries one explicit fallback for backends without a backdrop (Linux/GTK and GPUI); no other fallback material is designed.

## Platform matrix

| Target | Backdrop blur | Verdict |
| --- | --- | --- |
| macOS 14+ | a masked `backdropFilter` draws the blur alone, at its exact radius; continuous corners are native | ship, no fork patch |
| Web | CSS `backdrop-filter` (closest to source); continuous corners where CSS `corner-shape` exists (Chromium) | ship |
| Windows 10 1809+ | every filter including backdrop; circular corners of the same radius | ship |
| iOS 15+ | masked blur at its exact radius; Liquid Glass on 26; continuous corners | ship (not tested on this host) |
| Android 12+ | system material from API 31, radius approximated; continuous corners | ship from 31 |
| Linux GTK 4.14+ | none; `maskImage` and continuous corners are drawn | opaque fallback |
| GPUI | none; `maskImage` and continuous corners are dropped | not suitable |

## Runtime note

The 0.10.0 release ships the full `nsh/base` set this gallery uses: the generated type file declares 85 component exports — 80 const JSX components, 4 function JSX components and the `AlertDialog` module — including Accordion, Slider, NumberInput, Toggle, Toolbar, Select, Tree and RichEditor. `nsh build` compiles against the release runtime; where a component is genuinely absent, the page says so instead of falling back to a source build.

## Upstream theme pin

`theme/solid-glass.json` is transcribed from [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) at the commit recorded in `theme/solid-glass.lock.json` — commit and date, `src/solid-glass.css` blob SHA and SHA-256, bytes, lines, MIT license and the `NOTICE.md` reference.

```sh
node scripts/check-upstream-pin.mjs --check   # network: pinned CSS hash + token parity
node scripts/check-upstream-pin.mjs --local   # offline: lock shape + token counts
```

Updating the pin:

1. `--check` reports that upstream moved and/or lists token drift (missing, extra, changed).
2. Inspect the diff; decide whether the theme should follow.
3. `node scripts/check-upstream-pin.mjs --update <commit-or-branch>` rewrites the lock (commit, date, blob SHA, SHA-256, counts) and prints the token drift hints. It does not edit the theme.
4. Reconcile `theme/solid-glass.json` by hand: keep `var()` values resolved, follow the lock's `rounding` note, and record any deliberate omission in the lock's `omitted` field.
5. Run `nsh check`, `nsh test`, `nsh build`, then `--check` again; commit the lock and theme together.

`primary-solid`/`mark-solid` (percentages) and `glass-blur`/`glass-blur-control` (filter lists) are carried for parity but not exposed by nsh's `token()`, which returns colours, numbers and font families; the lock lists them under `unmapped`. The upstream `font-sans`/`font-mono`/`font-heading` stack is intentionally not transcribed — nsh keeps the platform UI font — and the lock's `omitted` entries give the reasons.

## Upstream

- Solid Glass: [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass), MIT. Tokens transcribed; no CSS is shipped or imported.
- NSH: [longbridge/nsh](https://github.com/longbridge/nsh), Apache-2.0. The icon table is generated from Lucide (ISC) by NSH's own tooling.
