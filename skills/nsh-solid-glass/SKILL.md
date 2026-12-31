---
name: nsh-solid-glass
description: 'Build native apps with the Solid Glass component library for Native Shell (NSH). Use when a project pins jixoai/nsh-solid-glass as a git submodule (or a local barrel re-exports src/sg/index.ts) and imports from Solid Glass: AppShell, NativeShell, UnifiedShell, SmallWindow, PreviewPanel, the kit primitives, AIChatView, DecisionCard, ChartStatCard, LiquidButton/LiquidMenu. Covers installation, the shared shell contract, theme tokens and materials, continuous corners, the motion vocabulary, bilingual copy, the nsh#9376 Liquid Glass rules, the Vitro icon standard, testing practice (one app per test) and the consumer gates.'
---

# Solid Glass for Native Shell

Solid Glass is a native TSX component library for [Native Shell (NSH)](https://nsh.dev):
`280` public components in `39` modules, three window shells on one contract, the compact
`SmallWindow`, and the `theme/solid-glass.json` material source — compiled and rendered by `nsh`
on macOS, Windows, Linux/GTK, iOS, Android and web. It is **NSH-only** (no npm package, no React or
DOM adapter).

This skill is for **consumers** of the library (apps that pin it). Main contributors edit this repo
with `AGENTS.md`; consumers never lift code from `src/pages/**`, `src/shell/**`, `src/preview/**`,
`App.tsx` or the tests — those are the demo gallery, not the public layer.

## Read the right page first

| Task | Read |
| --- | --- |
| Install the library, wire the theme, mount a shell | [references/getting-started.md](references/getting-started.md) |
| Pick and compose kit components; AI chat, decisions, stats, small windows | [references/components.md](references/components.md) |
| Shells' shared contract, tokens, materials, corners, motion, i18n | [references/layout-and-theming.md](references/layout-and-theming.md) |
| Native Liquid Glass and the nsh#9376 best practices | [references/liquid-glass.md](references/liquid-glass.md) |
| App icon: Vitro, LOGO-only, macOS squircle across platforms | [references/icons.md](references/icons.md) |
| Testing (`one app per test`, nsh#9240) and the consumer gates | [references/testing.md](references/testing.md) · [references/gates.md](references/gates.md) |
| Pin another `sg-v*` tag, upgrade | [references/upgrading.md](references/upgrading.md) |

Canonical contract in the repo: `INTEGRATION.md` (every export, prop, platform rule and migration
note), `README.md` (overview), `research/testing-practice.md` (the upstream #9240 rule),
`research/liquid-glass.md` (Liquid Glass study), `docs/ICONS.md` (the Vitro icon standard — planned
in parallel; the self-contained rules are in [references/icons.md](references/icons.md)).
Plain-text index for models: `llms.txt` and `llms-full.txt` at the repo root and on the docs site
(`https://nsh-solid-glass.jixoai.com/llms.txt`).

## Install (the supported route)

There is **no verified `nsh add` recipe** on pinned nsh 0.11.1; the supported route is a git
submodule at a tag plus one local barrel (the audit and exact blockers are in
[references/getting-started.md](references/getting-started.md#nsh-add-audit)).

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v2.13.2
```

```ts
// src/ui/solid-glass.ts — the one barrel the app imports from
export * from "../../vendor/nsh-solid-glass/src/sg/index";
```

`nsh.json`: point `"theme"` at `"./vendor/nsh-solid-glass/theme/solid-glass.json"` and keep the
hidden-title-bar transparent window the shells draw into. Every file that styles UI imports from the
barrel, never `nsh/base` controls directly (`Select`/`Combobox` come from the barrel; the consumer
lint enforces it). The public layer imports no file assets, so a submodule outside the app root works.

## The entry points

- **Three shells, one contract:** `AppShell` (Glass Shell / Floating Canvas), `NativeShell` (Native
  Vibrancy, grouped sidebar, phone bottom bar, Windows left sidebar) and `UnifiedShell` (Unified
  Toolbar, floating native window controls). Same nav/brand/label/status/blur/floating props —
  pick by product shape, not by mixing. Decision matrix: `INTEGRATION.md` §1 "Which layout".
- **`SmallWindow`:** the compact native-material window for login, dialogs and AI Live
  (`top`/`bottom`/`whole` variants, slots only). `Dialog`/`ConfirmDialog`/`AlertDialog` stay
  in-window modals.
- **`PreviewPanel`:** the Components Preview panel as a public component over a host-owned catalog,
  for a private showcase of the app's own composites.
- **Kit:** `Button`/`IconButton`/`Badge`/`Card`/`Input`/`Select`/`Combobox`/`Table`/`Dialog`/
  `Sheet`/`Popover`/`Menu`/`Command`/`Toast`, plus `AIChatView` (headless controller + virtualized
  transcript), `DecisionCard`, `ChartStatCard`, `LiquidButton`/`LiquidMenu`, the HUD primitives
  (`Waveform`, `LiveTranscript`, `InlineConfirm`, `RingMeter`), effects and motion pieces.
- **`Icon` + `IconName`:** Lucide icons only, through `src/sg/Icon.tsx` — no emoji, no text glyphs.

## Non-negotiables

1. **One material source.** Colours come from `theme/solid-glass.json` through `token()`; surfaces
   from `src/sg/materials.ts` (`pane()`, `panel()`, `popover()`, `selected()`, `control()`,
   `field()`, `floatingSurface()`, `hudSurface()`, …). Never hard-code hex values in pages.
   The four Solid Glass rules: the finish is at the edge (rim + inner hairline + outer edge +
   contact + shade; never a gradient across a face); heavy, not airy; depth is thickness (panel <
   card < popover); one state (hovered/selected/held-open share the same small clear pane).
2. **Continuous corners everywhere.** A style object setting `borderRadius` (or a per-corner radius)
   spreads `...corners(r)`; every class-ish string with a `rounded` utility carries
   `corner-squircle`. Nested radii are concentric: `concentric(outer, inset)`. Do not repeat
   `borderCurve` beside `...corners()`. Pills stay pills.
3. **One motion vocabulary.** Durations and curves come from `MOTION` (`fast` 120, `base` 150,
   `medium` 200, `slow` 240, `flow` 300, `page` 240 ms); transitions use `motion()`,
   `popupMotion()` or `blurReveal()`. No raw `transitionDuration`/`transitionTimingFunction`/
   `transitionProperty` literals. Page switches go through the shell's `PageStack`.
4. **Bilingual by default (en + zh-CN).** Every visible string, accessibility label, placeholder
   and sample-data label goes through `t()` from `nsh/i18n`; copy lives in `locales/*.en.yml` and
   `*.zh-CN.yml` with identical key trees. Kit components are prop-driven (English defaults,
   `labels` overrides); the app passes `t(...)` for every `labels` field and `ShellLabels` entry.
5. **`nsh/base` is headless.** Parts (track, thumb, indicator, cells) are styled through part props;
   a bare `Switch`/`Checkbox` with no part styles is invisible by design. Use the Solid Glass kit
   wrappers instead.
6. **Platform honesty.** Opaque fallback is mandatory where no blur exists: Linux/GTK, Android at
   every API level in nsh 0.11.1 (`longbridge/nsh#8715`), GPUI, TUI. Never pretend a transparent
   window or system material exists there. macOS, Windows 11 and web are measured hosts; Linux, iOS
   and Android remain documented-only unless you measured them yourself.

## Liquid Glass (nsh#9376) in one paragraph

Native Liquid Glass (`glassEffect` / `glassTintColor`) is for floating, pressable surfaces. The
colour **is the tint** (`glassTintColor`, never a `backgroundColor` over the glass — transparent
background, `borderWidth: 0`); use calibrated tint alphas per light/dark (a menu ~0.34/0.42, a
composer 0.32/0.58, a quiet button 0.56/0.08, a main action 0.88 — never above ~0.8 except a
deliberate main action); use `"regular"` under text, `"clear"` only over controlled backdrops;
give every glass surface its own 0.5 px hairline and one soft shadow (`0 6px 20px`, light line
inset in dark); `"regular interactive"` goes on the pressable view while enabled, plain `"regular"`
while disabled; nothing glass as large as a window or a pane except the documented desktop-showing
window-material exception (AppShell floating canvas / NativeShell / SmallWindow keep macOS
`backdrop: "sidebar"` behindWindow). The kit's `LiquidButton`/`LiquidMenu` fall back to Solid
Glass everywhere else. Full rules and the exact table: [references/liquid-glass.md](references/liquid-glass.md).

## Icon standard (Vitro, recommended not enforced)

Compose the app icon with [Vitro](https://github.com/jhao941/Vitro) from a **LOGO artwork only** so
macOS, iOS, Windows, Linux, Android and web ship the same macOS squircle (continuous-corner) glass
icon. It is a SHOULD, not a gate. `vitro new`, `vitro render`, `vitro export iconset` commands and
the `nsh.json` `icon` mapping are in [references/icons.md](references/icons.md); the canonical
document is `docs/ICONS.md` and the template `assets/icon.icon`.

## Testing practice (nsh#9240)

**One app per test.** Under `nsh test` every `open()` starts an app the runner closes only when its
test ends; under `--target` each `open()` also starts a host + dev server (139 opens peaked at
~8.3 GB; four concurrent runs panicked macOS). So:

```ts
for (const page of pages) {
  test(`page ${page}`, async () => {
    const app = await open("./App.tsx", { width: 1440, height: 900 });
    expect(app.shows("id:sg-page")).toBe(true);
  });
}
```

Never a loop of `open()` inside one test, never `open(` in `beforeAll`/`afterAll`, one `open` per
`beforeEach` at most; matrices declare `for (...) test(...)` cases. The app inherits the gate from
its Solid Glass copy:

```sh
node third_party/nsh-solid-glass/scripts/check-test-practice.mjs --root .
node third_party/nsh-solid-glass/scripts/check-test-practice.mjs --self-test
```

## Consumer gates

```sh
nsh check · nsh test · nsh build
node <sg>/scripts/lint-solid-glass.mjs --root .          # no raw nsh/base Select/Combobox
node <sg>/scripts/check-test-practice.mjs --root .       # one app per test
node <sg>/scripts/lint-solid-glass.mjs --self-test       # prove the gates fire
node <sg>/scripts/check-test-practice.mjs --self-test
```

(`lint-solid-glass.mjs` and `check-test-practice.mjs` are the two `--root` consumer gates; the
repo-internal corner/motion/i18n gates scan this repository's own `src`/`locales` — keep those
rules in review.) The full list, what each rule rejects and the minimum consumer CI:
[references/gates.md](references/gates.md).

## Pins and upgrades

Consumers pin the current tag (`sg-v2.13.2`) — a submodule checkout, never a floating branch.
`sg-v1.4.0` is the minimum compliant pin (MIT `LICENSE`); `sg-v1.6.0` also ships `NOTICE`.
Upgrade procedure, tag policy and the migration notes to read: [references/upgrading.md](references/upgrading.md).
