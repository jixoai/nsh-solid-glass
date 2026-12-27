# Change: fix the progressive-blur ramp white haze, adopt the band-mask gradient-blur algorithm and scroll-driven translate reveal

On top of `sg-v2.9.11` (Owner report + direction, 2026-12-27). Public
`ProgressiveBlur`/`buildRows`/`sidebarRampFor` keep their names; the ramp
look, mask algorithm and reveal motion change inside the kit and in the
demo/Preview ramp hosts.

## Why

1. **Dark-mode white haze.** The Owner saw a pale glow at the rail's top and
   bottom edges in dark mode (`docs/screenshots/preview-dark.webp`, the real
   app and the live site). Root cause measured in Chromium: the masked
   `backdrop-filter` layers sit inside the panel that itself has
   `background-color: rgba(255,255,255,0.043)` (dark `panel` token) **and**
   `backdrop-filter: blur(26px) saturate(1.8)`. A child `backdrop-filter`
   inside a translucent, backdrop-filtering parent composites over the parent
   group: the 4.3 % white fill is pulled into every ramp layer's backdrop,
   and the layers compound it. Minimal repro (Chromium 1259, 300×260 panel on
   a `#1d1d1d` page, 6 masked layers `blur 0.75..24`):
   - parent `rgba(255,255,255,0.043)` + `blur(26px) saturate(1.8)` → band
     reads 39→57→183 instead of 29 (haze);
   - parent `rgba(255,255,255,0.043)` without parent `backdrop-filter` → 38
     flat (still lifted by the fill);
   - parent transparent + backdrop-filter → 29 (clean);
   - parent opaque `rgb(29,29,29)` + backdrop-filter → 29 (clean).
   In the real app the rail top band read 185–202 vs 29–39 plain
   (`preview-rail-panel` at 4.3 % white; removing only the panel fill dropped
   the band to 29–50 and mid-rail from 39 to 29, removing only the parent
   `backdrop-filter` changed nothing — the fill + nested group is the
   interaction). On macOS the native capture also shows the band lifted
   (66→71 vs 28–39 body).
2. **Mask algorithm.** Our current stack (nsh official five-layer recipe) puts
   each layer's mask as one ramp `transparent start%, black end%` opaque to
   the strong edge. The Owner asked to use MagicUI's gradient-blur instead:
   `N` layers, radius doubling (`maxBlur / 2**(N-1-k)`), each layer masked
   with a **four-stop band** that fades in over its band, stays black over the
   next band and fades out over the band after — the last layer clipped at
   the strong edge (`transparent (N-1)/N, black 100%`). MagicUI's example:
   8 layers `blur 0.5..64px`, layer k mask
   `linear-gradient(to bottom, transparent k/8·100%, black (k+1)/8·100%, black (k+2)/8·100%, transparent (k+3)/8·100%)`.
3. **Abrupt reveal.** Ramps mount/unmount on a boolean (`top: offset > 1`,
   `bottom: not at end`), so they pop in/out. The Owner asked for a
   scroll-driven translate: the ramp slides in/out with the scroll amount
   instead of toggling.

## What changes

- **`src/sg/progressive-blur.tsx`**
  - `buildRows` native stack: MagicUI-style band masks (4-stop plateau, last
    layer `transparent (N-1)/N%, black 100%`); blur radius stays
    `maxBlur / 2**(N-1-k)`; `count`/`maxBlur` options unchanged; ids keep the
    shape `dir:blur:count:k`. Fallback row unchanged.
  - New pure helper `rampProgress({ offsetY, contentHeight, viewportHeight, height, dir })`
    (or equivalent name) returning a 0..1 reveal progress: top ramp `0` at the
    top (offset 0) → `1` once `offsetY >= height`; bottom ramp `1` while
    content continues past the viewport → `0` once within `height` of the
    end; clamped. `sidebarRampFor` keeps its boolean `{top, bottom}` return
    (used to know whether the nav overflows / is at an edge), documented as
    the mount/visibility predicate.
  - `ProgressiveBlur` gains an optional reveal prop (additive optional, e.g.
    `reveal?: () => { top?: number; bottom?: number }` or per-instance
    `progress?: () => number` with a `dir`) that applies `translate` and
    `motion(MOTION.base, MOTION.ease, "translate, opacity")` (check what CSS
    property nsh emits for `translate` so the transition property matches;
    `motion()` zeroes the duration under reduced motion). No new public export
    required beyond the helper (add it to the coverage allowlist if exported
    from the barrel via the existing `export * from "./progressive-blur"`).
- **White-haze fix (the "correct base").** Give the ramp band a correct opaque
  base before the blur layers: the band's underlay must be the Solid Glass
  surface composited to opaque (panel tint over the page background, e.g.
  `color-mix(in oklab, token("panel") 100%, token("background"))` or the
  surface recipe the host already uses) instead of letting the nested
  `backdrop-filter` sample the translucent parent group. Apply it in every
  ramp host where the parent is translucent + blurred:
  - `src/sg/preview/panel.tsx` rail (`panel()` panel, 250×540): the rail band
    behind the top ramp (52 pt) and bottom ramp (18 pt) gets the opaque
    composited panel colour; keep the panel's translucent look outside the
    bands (or if a single underlay inside the ramp is enough, use that — the
    subagent must verify with the pixel probe that the band reads the plain
    surface colour, not a lifted one, in dark and light).
  - `src/sg/shell-core.tsx` `SidebarBlurRamps` (AppShell layout / UnifiedShell
    / NativeShell sidebars: token `sidebar` 44 %/50 % + `BLUR.pane` on
    non-native, system material on native) and `src/sg/layout.tsx`
    `StatusDock` ramp and `src/sg/native-shell.tsx` `native-mobile-ramp`
    wherever a translucent blurred parent sits under the ramp.
  - `src/pages/ProgressiveBlur.tsx` `stage()` uses `token("field")` (6 % white
    dark) under both the specimen ramp and the header/dock ramps.
  - Do not break the native-material paths (macOS sidebar material, Windows
    per-view blur, iOS material): the base applies only where the app draws a
    token surface + in-app `backdropFilter`; on native materials a solid
    underlay would hide the system material.
- **Scroll-driven reveal.** In `src/sg/preview/panel.tsx` (rail), the shell
  sidebars (`shell-core.tsx` `SidebarBlurRamps` via `useSidebarBlur`), and the
  NativeShell mobile ramp: keep the ramp mounted while the content overflows
  (or `mode: "always"`), drive its translate from `rampProgress` on every
  scroll event, slide the top ramp down from above the panel and the bottom
  ramp down out of the panel as the scroll reaches the end; reduced motion
  snaps (no transition). Existing tests that assert `shows(...) === false` at
  offset 0 / end must be updated to the new contract (mounted with progress 0
  and translated out, or unmounted as before if the top ramp stays unmounted
  until it has any progress — choose one contract and state it; the Owner
  wants translate-driven in/out, not a boolean toggle, so prefer always
  mounted while overflow, with progress-driving translate).
- **Tests, gates, docs.**
  - `src/sg/progressive-blur.test.ts`: MagicUI band-mask stops for N=3/5/8
    (exact percentages; last layer clipped), blur doubling, `rampProgress`
    clamping/end cases (top 0→1 over height, bottom 1→0 near end, fits/empty,
    negative offset), fallback unchanged.
  - `src/sg/sidebar-blur.test.tsx`, `src/preview/panel.test.tsx` (and any
    native/unified-sidebar-blur fixtures): mount/unmount at fits/off versus
    always, plus a fixture readout for the reveal progress (frames in
    `app.layout` are pre-transform, so assert progress via a readout text and
    pure helper tests; verify `app.viewStyle` cannot see `translate` and record
    that limit).
  - `scripts/check-kit-contracts.mjs`: update/probe the ramp contract (band
    masks, progress helper, translate + `motion()` wiring, reduced-motion
    zero duration, base underlay in the hosts) with probes and `--self-test`
    negatives; run all gates + `--self-test` on the `/tmp`-extracted 0.11.1
    CLI (`nsh check`, `nsh test .` 701/76, `nsh build`).
  - Docs/copy: `AGENTS.md`, `INTEGRATION.md`, `research/platform-matrix-0.10.md`
    (if it documents the five-layer recipe), `locales/progressive-blur.*` copy
    if it states "five-layer"/"层数", the ProgressiveBlur page defaults
    (count/maxBlur options; MagicUI's 8-layer 0.5→64 example is the reference
    — keep the page's 3/5/8/12 choices, default 8), and `README` counts stay
    (no new test-file unless added).

## Non-goals

- No change to the Solid Glass theme tokens, panel/popover surfaces'
  look away from the ramp bands, motion vocabulary, public shell APIs,
  `SG_VERSION` or runtime pin.
- No change to the fallback (Linux/GTK/TUI/GPUI) tint recipe beyond keeping
  it consistent with the new reveal.
- No new component or Preview entry; the ProgressiveBlur page and its
  `Preview` copy stay the demo surface.

## Limits

- Verification is headless + Chromium pixel probes (Playwright at
  `/Users/admin/Development/tmp/genspicy-ai/node_modules/playwright`, Chromium
  installed under `~/Library/Caches/ms-playwright/chromium-1259`); macOS
  AppKit re-capture is the reviewer's/owner's visual check after merge
  (`scripts/capture-macos.sh` with the 0.11.1 CLI).
- `app.layout` frames are pre-transform, so the translate amount is pinned by
  pure-helper tests + a fixture readout, not by layout assertions.
- The nsh macOS `linear-gradient` angle/extent difference found while
  refreshing the README screenshots (PR #171 P2) is tracked separately; this
  change does not touch gradients.
