# Progressive blur ramps spec

## Requirement: no white haze on ramp bands
- **WHEN** a ramp sits inside a host whose surface is translucent (`panel()`, `token("sidebar")`, `token("field")`, etc.) and that host draws an in-app `backdropFilter`
  **THEN** the band behind the ramp layers has an opaque base equal to the host surface composited over the page background (the "correct base"), so the masked blur samples a flat surface and the band reads the plain surface colour (dark: ~`rgb(29,29,29)`–`rgb(39,39,39)`, not 185–202); verified with the Chromium pixel probe before/after.
- **WHEN** the host is a native system material (macOS sidebar/titlebar material, Windows per-view blur, iOS material)
  **THEN** no solid underlay is painted (it would hide the system material); the existing native path is kept.

## Requirement: MagicUI band-mask gradient-blur algorithm
- **WHEN** `buildRows({ count: N, maxBlur, dir, mode: "blur" })` builds the native stack
  **THEN** layer k (0-based) has `backdropFilter: blur(maxBlur / 2**(N-1-k)px)` and the mask
  `linear-gradient(axis, transparent k/N·100%, black (k+1)/N·100%, black (k+2)/N·100%, transparent (k+3)/N·100%)`; the last layer (k = N-1) drops the final transparent stop (`transparent (N-1)/N·100%, black 100%`); masks are emitted in the direction's strong-edge reading (same axis semantics as today) so the strongest layer sits at the strong edge; fallback mode is unchanged.
- **WHEN** `count` is changed through the page
  **THEN** the ramps rebuild with the new N (ids `dir:blur:count:k` stay unique).

## Requirement: scroll-driven translate reveal
- **WHEN** a ramp host's content overflows (or `sidebarBlur: "always"`)
  **THEN** the ramp stays mounted and its `translate` follows a pure 0..1 progress derived from scroll offset (top ramp: 0 at the top edge → 1 after `height` pt of scroll; bottom ramp: 1 while more content remains → 0 within `height` pt of the end), sliding in/out along its edge with `motion(MOTION.base, MOTION.ease, "transform, opacity")`; reduced motion snaps (duration zero via `motion()`).
- **WHEN** the content fits or `sidebarBlur: "off"`
  **THEN** the ramps stay unmounted as before.
- **WHEN** a test reads the reveal state
  **THEN** `rampProgress` pure tests pin the values and a fixture readout shows the progress; the record states that `app.layout` frames are pre-transform and `app.viewStyle` cannot see `translate`.

## Requirement: gates, tests and docs
- **WHEN** the change lands
  **THEN** `scripts/check-kit-contracts.mjs` probes the band masks, progress helper, translate+motion wiring and the host base underlays (with `--self-test` negatives); `src/sg/progressive-blur.test.ts`, `sidebar-blur.test.tsx`, `preview/panel.test.tsx` (and any shell-blur fixtures) pass on the 0.11.1 CLI (`nsh check`, `nsh test .`, `nsh build`); `AGENTS.md`, `INTEGRATION.md`, the page copy/locales and the progressive-blur research notes describe the band-mask recipe and the reveal; no theme/motion/runtime/version change.
