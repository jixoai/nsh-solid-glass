# Design: SG HUD primitives

## API decisions

- `Waveform` keeps the issue's draft props (`level`, `bands`, `state`, `bars`, `reducedMotion`) and adds
  `width`, `height`, `barWidth`, `gap`, `tone`, `paused`, `accessibilityLabel`, `style`, `testID`. The
  state union is a superset of the draft (`idle | wake | listening | transcribing | speaking | permission |
  done | error | offline`) so the Dive HUD states share one renderer; `state="permission"` defaults to the
  warning tone. Omitting `level` animates the design's demonstration envelope; passing `level` uses the
  real microphone/RMS value with attack 0.24 / release 0.10 smoothing. `bands` are explicit per-bar heights
  resampled to `bars` and take precedence over the generated shape. Under reduced motion the frame is
  evaluated at `t = 0` with the state's static level (or the supplied `level`), with no rAF loop.
- `AudioLevel` is a pure helper object exported beside the component: `rms(samples, fullScale)`,
  `level(samples, { floorDb, ceilingDb, fullScale })` (Dive's dBFS -50...0 linear mapping), `normalize`,
  `smooth`, `envelope`, `staticLevel` and `bars`. It carries no state and is unit-testable without a
  renderer.
- `hudSurface(options?)` returns a `ViewStyle` like every other material recipe (`...hudSurface()`), with
  `radius` default 26 (the listening/transcribing/acting/speaking HUD radius), `os`/`terminal`/
  `nativeGlass`/`opaque` overrides for pure tests and embedders. `hudBackdrop(options?)` returns the host
  props to spread beside it (`macos`, `windows`, `ios`) so the macOS `hudWindow` vibrancy and the Windows
  transparent-window per-view blur are explicit; it never returns a window-level Mica backdrop. `hudWindow`
  lives in `window.ts` next to the other pure geometry helpers.
- `hudWindow(input)` takes the surface `size`, the display `visibleBounds` (nsh `Display.visibleBounds`),
  `anchor`, `inset` (default 24) and `shadowMargin` (default 12). It returns the outer window `bounds`
  (surface + 2 × margin, clamped inside `visibleBounds`), the screen-space `surface` frame, the local
  `surfaceFrame` (x/y = `shadowMargin`) and a `clamped` flag. Shadow is only drawn inside the transparent
  margin the window owns, so it never escapes the window bounds.
- `LiveTranscript` uses `ariaLive` (default `"polite"`) mapped to nsh `accessibilityLiveRegion`; the issue
  draft's `aria-live` spelling is not a native nsh prop. `maxLines` defaults to 2. Overflow is detected by a
  hidden, zero-height, accessibility-hidden clone with the same width/typography; when it exceeds
  `maxLines × lineHeight` and `expandable !== false`, a ghost `Button` with localized props toggles the full
  text. Empty/whitespace text returns no view. `partial` sets `accessibilityState.busy`.
- `InlineConfirm` keeps the draft props (`title`, `summary`, `countdown`, `confirmLabel`, `denyLabel`,
  `onConfirm`, `onDeny`, `confirmKey`, `escapeKey`, `initialFocus`) and adds `surface`, `surfaceOptions`,
  `radius`, `countdownLabel`, `denyKeyHint`, `showWaveform`, `style`, `testID`. It uses kit `Button`
  (primary for allow, ghost for deny) and forwarded refs for the initial focus. The countdown is one
  deadline (`Date.now()`), ticked every 100 ms; the digit and `scaleX` bar read the same remaining
  milliseconds. The internal `finish()` guard is idempotent and disables both buttons after the first
  outcome. Keymap bindings trap Tab/Shift+Tab and bind Escape to deny while unresolved (released once the
  card resolves); `confirmKey` defaults to `null` and `isForbiddenConfirmKey()` refuses Enter/Return/Space
  (bare or as a chord ending in one) and other non-plain keys, so approval only happens by pointer press or
  a focused native button's own Enter activation. The card is `role="alertdialog"` with
  `accessibilityLabel={title}` and `accessibilityDescription={summary}`.

## Deferred scope

- #109 `RingMeter` (P1, direction B only): not implemented; direction A V1 does not need it.
- #110 `StepRail` (P2): no new primitive. Composition plan: a row of `steps` equal `View`s (gap 3, pill
  corners via `corners(R.pill)`) over the `well()` track; completed segments fill with `token("signal")`,
  the current segment uses `ink()` with `token("signal-line")`/`motion(MOTION.hud)`, waiting segments stay
  `well()`; the row carries `accessibilityLabel` "Step n of total" and `accessibilityValue`. This is
  expressible with existing kit/materials and matches `GlassProgress`'s track/indicator grammar.

## Safety notes

- Default deny is enforced in component state: no outcome is emitted until a click, Escape, timeout or
  explicit focused-button activation. A timeout emits `onDeny("timeout")` once. Global Enter/Return bindings
  are never registered; `confirmKey` only accepts a non-Enter/Return/Space keystroke and defaults to null.
- The HUD material never paints a Mica/window backdrop alongside transparency; macOS uses `hudWindow`
  vibrancy, Windows uses per-view `blur`, and no-blur backends fall back to an opaque token fill.
