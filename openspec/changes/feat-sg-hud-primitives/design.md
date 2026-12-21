# Design: SG HUD primitives

## API decisions

- `Waveform` keeps the issue's draft props (`level`, `bands`, `state`, `bars`, `reducedMotion`) and adds
  `width`, `height`, `barWidth`, `gap`, `tone`, `paused`, `accessibilityLabel`, `style`, `testID`. The
  state union is a superset of the draft (`idle | wake | listening | transcribing | speaking | permission |
  done | error | offline`) so the voice HUD states share one renderer; `state="permission"` defaults to the
  warning tone. Omitting `level` animates the design's demonstration envelope; passing `level` uses the
  real microphone/RMS value with attack 0.24 / release 0.10 smoothing. `bands` are explicit per-bar heights
  resampled to `bars` and take precedence over the generated shape. Under reduced motion the frame is
  evaluated at `t = 0` with the state's static level (or the supplied `level`), with no rAF loop.
- `AudioLevel` is a pure helper object exported beside the component: `rms(samples, fullScale)`,
  `level(samples, { floorDb, ceilingDb, fullScale })` (the voice HUD's dBFS -50...0 linear mapping), `normalize`,
  `smooth`, `envelope`, `staticLevel` and `bars`. It carries no state and is unit-testable without a
  renderer.
- `hudSurface(options?)` returns a `ViewStyle` like every other material recipe (`...hudSurface()`), with
  `radius` default 26 (the listening/transcribing/acting/speaking HUD radius), `os`/`version`/`terminal`/
  `nativeGlass`/`opaque` overrides for pure tests and embedders. Android takes the opaque fallback below
  API 31 (its `platform.version` is the API level); Windows 10/11 both report `"10.0"`, so Windows 10,
  a host with unavailable system blur, and GPUI pass `opaque: true` / `nativeGlass: false`. `hudBackdrop(options?)` returns the host
  props to spread beside it (`macos`, `windows`, `ios`) so the macOS `hudWindow` vibrancy and the Windows
  transparent-window per-view blur are explicit; it never returns a window-level Mica backdrop. `hudWindow`
  lives in `window.ts` next to the other pure geometry helpers.
- `hudWindow(input)` takes the surface `size`, the display `visibleBounds` (nsh `Display.visibleBounds`,
  `Bounds` = `{ origin, size }`, or a flat rect), `anchor`, `inset` (default 24) and `shadowMargin`
  (default 12). It returns the outer window `bounds` (surface + 2 × margin, clamped inside `visibleBounds`),
  the screen-space `surface` frame, the local `surfaceFrame` (x/y = `shadowMargin`) and a `clamped` flag.
  `hudSurface()` sizes its outer shadow layers (`HUD_SHADOW_LAYERS`) so their nominal painted-core reach
  (`blur/2 + spread + |offset|`, signed spread; `HUD_SHADOW_EXTENT` ≤ 8 pt) fits the 12 pt
  `HUD_SHADOW_MARGIN`. CSS blur fades as a Gaussian tail beyond that nominal box extent, so the bound is
  approximate — not absolute — and the host clips at the window bounds. `hudSurface()` does not set
  `overflow: "hidden"` (an element's own box-shadow is not clipped by its own overflow in any case; only
  InlineConfirm's outer card clips content).
- `LiveTranscript` uses `ariaLive` (default `"polite"`) mapped to nsh `accessibilityLiveRegion`; the issue
  draft's `aria-live` spelling is not a native nsh prop. `maxLines` defaults to 2. Overflow is detected by a
  hidden, zero-height, accessibility-hidden clone with the same width/typography; when it exceeds
  `maxLines × lineHeight` and `expandable !== false`, a ghost `Button` with localized props toggles the full
  text. Empty/whitespace text returns no view. `partial` sets `accessibilityState.busy`.
- `InlineConfirm` keeps the draft props (`title`, `summary`, `countdown`, `confirmLabel`, `denyLabel`,
  `onConfirm`, `onDeny`, `confirmKey`, `escapeKey`, `initialFocus`) and adds `surface`, `surfaceOptions`,
  `radius`, `countdownLabel`, `denyKeyHint`, `showWaveform`, `style`, `testID`. It uses kit `Button`
  (primary for allow, ghost for deny) and forwarded refs for the initial focus, applied once per mount so
  a parent re-render cannot steal focus. The countdown is one deadline (`Date.now()`), ticked every
  100 ms; the digit (monospace tabular) and `scaleX` bar read the same remaining milliseconds. The internal
  `finish()` guard is idempotent and disables both buttons after the first outcome. The card tracks whether
  keyboard focus is inside it (`onFocusIn`/`onFocusOut`); Tab/Shift+Tab are trapped between deny and
  confirm while unresolved, and when focus was outside the card Tab returns to the default-deny button
  instead of toggling. `confirmKey` defaults to `null` and `isForbiddenConfirmKey()` refuses Enter/Return/
  Space/Escape/Tab (bare or as the key of a chord) and other non-plain keys, so a confirm shortcut can
  never override Escape-deny or the focus trap; approval only happens by pointer press or a focused
  native button's own Enter activation. The card is `role="alertdialog"` with `accessibilityLabel={title}`
  and `accessibilityDescription={summary}`.

## Deferred scope

- #109 `RingMeter` (P1, direction B only): not implemented; direction A V1 does not need it.
- #110 `StepRail` (P2): no new primitive. Composition plan: a row of `steps` equal `View`s (gap 3, pill
  corners via `corners(R.pill)`) over the `well()` track; completed segments fill with `token("signal")`,
  the current segment uses `ink()` with `token("signal-line")`/`motion(MOTION.hud)`, waiting segments stay
  `well()`; the row carries `accessibilityLabel` "Step n of total" and `accessibilityValue`. This is
  expressible with existing kit/materials and matches `GlassProgress`'s track/indicator grammar.

## Design deviations (recorded)

- Static waveform uses `AudioLevel.bars(state, { still: true, count })` (centred static level at `t = 0`)
  instead of the prototype's per-state fixed `staticBars` tables; this keeps the shape in one pure function
  and resamples cleanly to any `bars` count.
- Every bar draws at `WAVEFORM_BAR_ALPHA` 1 instead of the prototype's `0.5 + value × 0.46`; the latter
  composites to ~1.9–2.2:1 in light, below the 3:1 mark threshold.
- `HUD_BLUR` is one 30 pt/saturate 168% recipe (`blur(30px) saturate(168%)`) for all schemes; the prototype
  also listed a light 145% and Windows 28px/128% variant and a 95% Windows `hud-fill`, which would need
  per-platform theme tokens.
- The HUD edge is a 1 px `box-shadow` ring (`0 0 0 1px hud-edge`) so the continuous corner shape is kept
  without layout-affecting borders.
- The HUD outer shadow layers (`HUD_SHADOW_LAYERS`: `0 1px 2px`, `0 4px 16px -4px`, `0 2px 6px -2px`) are
  tighter than the prototype's `0 20px 52px -20px` `glass-shade` + `0 5px 16px -9px` `glass-lift`: the
  prototype recipe has a nominal reach of 26 pt (`52/2 - 20 + 20`), which would exceed the 12 pt transparent
  `HUD_SHADOW_MARGIN` and be clipped by the HUD window. The kit's three-layer stack has nominal reach
  `HUD_SHADOW_EXTENT` 8 pt ≤ 12 pt; its reach helper models an approximate painted core (`blur/2 + spread +
  |offset|`), while CSS's real Gaussian tail beyond is faint and clipped at the window bounds.
- `InlineConfirm` countdown and title use `toneInk("warning")` (AA on `hud-fill`), the countdown in
  `fontFamily: "monospace"` + `tabular-nums`, and the 6 pt warning dot carries a 3 pt 16% halo ring like the
  prototype. The 2 px countdown bar fill is `toneInk("warning")` at `CONFIRM_BAR_ALPHA` 1 over a 15%
  warning-ink track (8.1–8.8:1 fill/track in light/dark); the raw `status-interrupted` token over its own
  15% track measured only 2.6–2.7:1 in light, below the 3:1 mark threshold.

## Safety notes

- Default deny is enforced in component state: no outcome is emitted until a click, Escape, timeout or
  explicit focused-button activation. A timeout emits `onDeny("timeout")` once. Global Enter/Return/
  Space/Escape/Tab bindings are never registered; `confirmKey` only accepts another plain keystroke and
  defaults to null.
- The HUD material never paints a Mica/window backdrop alongside transparency; macOS uses `hudWindow`
  vibrancy, Windows uses per-view `blur`, and no-blur backends fall back to an opaque token fill.
