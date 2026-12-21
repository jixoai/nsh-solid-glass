# Change: SG HUD primitives — signal tokens, HUD material/window, Waveform, LiveTranscript, InlineConfirm

## Why

A voice HUD redesign (design decisions and deviations: `openspec/changes/feat-sg-hud-primitives/design.md`)
needs a single shared layer for the P0 HUD surface,
voice waveform, live transcript and inline safety confirmation. The Solid Glass public layer on `sg-v2.0.0` has
the general `popover()`/`floatingSurface()` recipes, `window.ts` shell helpers and `ConfirmDialog`, but none of
the HUD primitives; consumers must not hand-roll glass, motion, countdown/default-deny safety or streaming
transcript layout (project red lines).

Upstream issues opened for this work: jixoai/nsh-solid-glass#104 (`Waveform`/`AudioLevel`), #105
(`HudSurface` + `HudWindow`), #106 (`LiveTranscript`), #107 (`InlineConfirm`), #108 (signal/hud tokens +
HUD motion constants). #109 (`RingMeter`, P1, direction B only) and #110 (`StepRail`, P2) are not part of
this P0 change.

## What Changes

- **Theme tokens + lock (#108):** add `signal`, `signal-soft`, `signal-line`, `hud-fill` and `hud-edge` to
  both schemes of `theme/solid-glass.json`, record them as derived local tokens with values and reasons in
  `theme/solid-glass.lock.json`, and update the lock token counts. The contrast gate measures HUD text and
  marks over `hud-fill` on background, card and panel surfaces plus black/white desktop endpoints and checks
  the token semantics (opaque `signal`, translucent layers, near-opaque `hud-fill`; light 99% / dark 92%
  so raw `status-interrupted` clears 3:1 even over a black desktop).
- **Motion constants (#108):** add `MOTION.hud = 220`, `MOTION.hudMorph = 280`, `MOTION.hudPanel = 260` and
  `MOTION.breath = 4800` to `src/sg/motion.ts`; the motion gate reads them into the shared vocabulary.
- **HUD material and geometry (#105):** `hudSurface(options?)` and `hudBackdrop(options?)` in
  `src/sg/materials.ts` — near-opaque `hud-fill` face, `hud-edge` 1px edge, solid-glass rim/inner/contact/
  shade/lift, continuous corners, and a platform material helper (macOS `hudWindow`/vibrancy, Windows
  transparent window + per-view blur, iOS material; never Mica + transparent). Linux/terminal/`nativeGlass:
  false`/`opaque: true` use the opaque `background` + `hud-fill` fallback with no backdrop blur.
  `hudWindow(input)` in `src/sg/window.ts` is a pure anchor helper (`bottom-center`/`bottom-right`) that
  reserves a `shadowMargin` (default 12 pt) around the surface inside the window bounds and clamps the
  whole frame to the display's visible bounds; the outer shadow layers fit that margin under a conservative
  3σ Gaussian bound (`1.5 * blur + spread + |offset|`; ~99.7% of blur mass; residual tail clipped at the
  window bounds).
- **Waveform / AudioLevel (#104):** `src/sg/kit/hud.tsx` adds a Canvas `Waveform` (idle breathing,
  listening/speaking/wake/transcribing/permission/done/error/offline envelopes, optional real `level` with
  attack/release smoothing, optional `bands` override, tone, rAF loop with cleanup, deterministic static
  frame under reduced motion) and the pure `AudioLevel` helper (`rms`, `level`, `normalize`, `smooth`,
  `envelope`, `staticLevel`, `bars`).
- **LiveTranscript (#106):** `LiveTranscript` renders a live region (`ariaLive` → nsh
  `accessibilityLiveRegion`, default polite) with a 2-line clamp (`numberOfLines` + ellipsis), a hidden
  zero-height measure copy to detect overflow, an expandable full transcript toggle (prop-driven labels),
  CJK/long-word wrapping through native text layout, a `partial` busy state and no footprint for empty text.
- **InlineConfirm (#107):** `InlineConfirm` is an inline `alertdialog` consent bar with default-deny
  semantics: initial focus on deny, 10 s countdown from one clock (`ceil(remaining/1000)` digits and a 2 px
  `scaleX` bar), timeout/Esc/deny button call `onDeny` once, Tab/Shift+Tab stay inside deny/confirm
  (keymap bindings, no focus escape), `confirmKey` defaults to `null`, Enter/Return/Space are refused as
  global approval bindings, and Enter only activates the focused native button (so explicit click or
  focus-confirm-then-activate is the only approval path). Reduced motion still shows the countdown.
- **Public surface, catalog, docs, tests:** export the new symbols from `src/sg/index.ts`, add the three
  component entries to `src/preview/manifest.ts` + live specimens (`src/preview/specimens/hud.tsx`) with a
  new `hud` category and en/zh-CN copy, update `INTEGRATION.md` inventory/catalog/theme/platform notes,
  add fixtures/tests (`src/sg/kit/hud.fixture.tsx`, `hud.test.tsx`, `window.test.ts`), extend the kit
  coverage allowlist and kit contract gate for the HUD safety contracts, and update the README counts.
  `Button` gains an optional forwarded `ref` so focusable HUD controls can be focused programmatically
  without a hand-rolled button.

## Impact

- Additive public API on top of `sg-v2.0.0`; no existing export changes meaning. Target tag: next minor
  `sg-v2.1.0` (recorded in the PR). Per repo flow this PR does not bump `SG_VERSION`/`nsh.json` or create
  the tag; the release flow does the bump/tag after review and merge. Runtime pin stays nsh `0.10.1`
  (`b799cb0`).
- Theme: five derived local tokens added to both schemes and the lock; upstream `deeplethe/solid-glass`
  pin remains unchanged (lock derived list + token counts updated together).
- Deferred: #109 `RingMeter` (P1, direction B only) is not implemented here; #110 `StepRail` is not
  added — the composition plan from `GlassProgress` + materials is documented on the issue and in the
  spec, because the step rail can be composed without a new primitive.
