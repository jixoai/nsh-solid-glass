# Change: edgeFade — immersive list edges (mask-image melt into the background)

Owner 2026-12-31 (live request). On top of `sg-v2.13.2` (`ce11750`), after the
header change `feat-sg-shell-header-brand` (#206). Additive prop `edgeFade`
(Owner chose the name) + a reusable pure recipe/component; no theme/motion/
runtime change.

## Why

Owner 2026-12-31: "关于 渐进式渐变，我想加一个属性（暂时叫“沉浸”）" — today the
ProgressiveBlur edge is only a blur; a list inside a padded panel still hard-cuts
at its edges against the background. With the "immersive" mode enabled, the
edge additionally melts directly into the background (a mask-image fade over the
list), so a navigation list that sits directly on its panel edge blends with the
panel behind it.

Owner named the property `edgeFade`.

## What changes

- New shared recipe in `src/sg/progressive-blur.tsx` (or `src/sg/edge-fade.tsx`):
  - pure `edgeFadeMask(input)` returning the `maskImage` string for a vertical
    edge fade (top and/or bottom fade percentages), using only percentage stops
    (`linear-gradient(to bottom, transparent 0%, black <t>%, black <100-b>%,
    transparent 100%)`) so every nsh backend's gradient parser accepts it
    (no `calc()`, no mixed units);
  - `EdgeFade` wrapper component (or `edgeFade` option on the ramp host) that
    reads the same overflow/offset signals the sidebar blur uses and applies the
    mask to its children: at the top the top fade is 0, at the end the bottom
    fade is 0, mid-scroll both fade; `"off"` / a fitting list draws no mask.
- Additive `edgeFade?: boolean` (default `false`) on `AppShell`, `NativeShell`,
  `UnifiedShell` and the public `PreviewPanel`: when enabled, the scrolling
  nav/list viewport wears the edge mask (independent of `sidebarBlur`: with
  `sidebarBlur="off"` the mask still applies; on blur-less hosts the mask still
  draws — `maskImage` is supported on Linux GTK, Windows, macOS, iOS, web and
  Android's encoder; GPUI drops it (documented boundary)).
- Demo shells pass `edgeFade`, Preview shell specimens gain an `edge-fade`
  variant, the `ProgressiveBlur` page demonstrates the mask, and `PreviewPanel`'s
  rail can enable it (host opt-in prop).
- Docs/OpenSpec/gate/tests accordingly.

## Non-goals

- Not changing the existing ProgressiveBlur ramps' look or the header change
  (`feat-sg-shell-header-brand`).
- No theme token, motion timing, runtime pin or version bump in this change.
