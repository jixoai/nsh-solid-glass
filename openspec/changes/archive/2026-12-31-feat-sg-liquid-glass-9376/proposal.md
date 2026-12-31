# Change: adopt nsh#9376 — Liquid Glass surfaces tuned the way the design guide now teaches

Owner 2026-12-31: "我们的 AppShell 可能要大升级，这是官方提供的最佳实践，我希望你彻底践行。"
Source: https://github.com/longbridge/nsh/pull/9376 (merged 2026-12-31) — docs only
(`skills/nsh-design-guides`, `website/docs/design-guides.md`, `website/docs/styling.md`,
`tsx.md`), no runtime API change.

## Why

The guide now records what makes Liquid Glass look right (measured in a shipping
app): a `backgroundColor` over the glass flattens it; the colour is
`glassTintColor`; calibrated tints for menus/composers/quiet buttons/coloured
pills/main actions; `"regular"` under text; a glass surface carries its own
hairline + one soft shadow (inset light line in dark); `"regular interactive"`
on the pressable view, plain `"regular"` while disabled; no glass as large as
the window or a pane (≈55 vs ≈115 fps scrolling on a 120 Hz M3 MacBook);
"where glass belongs"; "look at the glass, then hold it with a test".

Today `src/sg/kit/liquid.tsx` sets `glassEffect` + `glassTintColor` on the
native tiers **and keeps the token fill** (`surfaceStyle(tint, BLUR.pane)`),
which the guide says turns glass into a flat grey slab; its tints are opaque
`token("glass-control")` / `color-mix(...82%...)` rather than the calibrated
table; its native surfaces lack the guide's own hairline + soft shadow.

## What changes

- `liquid.tsx` native tiers (`interactive`/`material`):
  - surface `backgroundColor: "transparent"`, `borderWidth: 0`; the colour lives in
    `glassTintColor` from the guide's calibration table (light/dark); **Owner
    decision 2026-12-31:** SG is one neutral black-and-white light/dark theme
    with no custom accent themes, so the guide's literal white / black /
    dark-surface rgba tints are allowed in `src/sg/kit/liquid.tsx` (the dark
    surface tint uses `token("background")`, the coloured tones
    `token("destructive")`; ink, fallbacks and rings stay token-driven and no
    literal hex remains);
  - own edge: 0.5 px hairline + one soft shadow (`0 6px 20px` at ~0.10 light /
    0.42 dark; the light line an inset in dark);
  - `"regular"` under text (default material stays `regular`; `clear` remains an
    explicit opt-in for controlled backdrops only);
  - interactive glass (`"regular interactive"`) only while enabled, plain
    `"regular"` when disabled; the glass sits on the pressable view itself;
  - the single main action exception (`LiquidButton tone="primary"`): strongly
    tinted (0.88) glass;
  - fallback tiers (non-native, web css) keep the Solid Glass look unchanged.
- Audit the other glass surfaces (popovers/dialogs/sheets/toasts/HUD: the sheet
  add wash below full height / opaque full height; no glass as large as window
  or pane unless the desktop must show; floating pills bare).
- **Recorded conflict/exception** (Owner decision; docs record it): the AppShell floating canvas
  / NativeShell / SmallWindow keep the macOS `backdrop: "sidebar"` behindWindow
  native material (the Owner's 2026-12-28 reference for a window that shows the
  desktop); the docs record this as nsh#9376's documented exception and note
  the frame-rate cost is unmeasured here.
- Tests: export the glass styles per material and assert the guide's own checks
  (liquid: transparent backgroundColor, tint ≤ 0.8 (main action 0.9), blur:
  `backdropFilter` + fill ≤ 0.8, menu keeps its hairline and shadow, light and
  dark); live tests keep working.
- Docs: AGENTS.md, INTEGRATION.md Liquid Glass section + migration note,
  `research/liquid-glass.md` (nsh#9376 summary + deviations).

## Non-goals

- No runtime pin bump (0.12 still lacks #9263/#9208); no theme JSON change
  (no new theme token; the calibrated tint literals live only in
  `src/sg/kit/liquid.tsx` — Owner decision; no theme JSON change).
