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
  `nativeGlass`/`opaque` overrides for pure tests and embedders. The live host shares
  `backdropBlurAvailable()` from `progressive-blur.tsx` for the Linux/terminal baseline (explicit
  `os`/`terminal` options stay pure for tests), while the Android API 31 gate is an explicit version check
  because `backdropBlurAvailable()` has no version input (API 31+, Android 12+; below or unreadable takes the
  opaque fallback). Windows 10/11 both report `"10.0"`, so Windows 10, a host with unavailable system blur,
  and GPUI pass `opaque: true` / `nativeGlass: false`. `hudBackdrop(options?)` returns the host
  props to spread beside it (`macos`, `windows`, `ios`) so the macOS `hudWindow` vibrancy and the Windows
  transparent-window per-view blur are explicit; it never returns a window-level Mica backdrop. `hudWindow`
  lives in `window.ts` next to the other pure geometry helpers.
- `hudWindow(input)` takes the surface `size`, the display `visibleBounds` (nsh `Display.visibleBounds`,
  `Bounds` = `{ origin, size }`, or a flat rect), `anchor`, `inset` (default 24) and `shadowMargin`
  (default 12). It returns the outer window `bounds` (surface + 2 × margin, clamped inside `visibleBounds`),
  the screen-space `surface` frame, the local `surfaceFrame` (x/y = `shadowMargin`) and a `clamped` flag.
  `hudSurface()` sizes its outer shadow layers (`HUD_SHADOW_LAYERS`) so their conservative 3σ Gaussian
  reach (`1.5 * blur + spread + |offset|`, signed spread; CSS blur's σ is blur / 2; `HUD_SHADOW_EXTENT` 12 pt)
  fits the 12 pt `HUD_SHADOW_MARGIN`. About 99.7% of a CSS blur's mass lies within 3σ; the sub-0.3% residual
  tail beyond is clipped at the host window bounds, so the containment claim is a 3σ tail bound, not an
  absolute pixel edge. `hudSurface()` does not set `overflow: "hidden"` (an element's own box-shadow is not
  clipped by its own overflow in any case; only InlineConfirm's outer card clips content).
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
- The HUD outer shadow layers (`HUD_SHADOW_LAYERS`: `0 1px 2px`, `0 2px 10px -5px`, `0 1px 6px -2px`) are
  tighter than the prototype's `0 20px 52px -20px` `glass-shade` + `0 5px 16px -9px` `glass-lift`: the
  prototype recipe has a nominal painted-core reach of 26 pt (`52/2 - 20 + 20`) and a 3σ Gaussian reach of
  78 pt (`1.5 * 52 - 20 + 20`), both far beyond the 12 pt transparent `HUD_SHADOW_MARGIN`. The kit's
  three-layer stack has 3σ reach `HUD_SHADOW_EXTENT` 12 pt ≤ 12 pt; `shadowLayerReach()` models the
  conservative 3σ bound (`1.5 * blur + spread + |offset|`) so the gate does not rely on the old half-blur
  heuristic, and the sub-0.3% Gaussian tail beyond 3σ is clipped at the host window bounds.
- The light `hud-fill` is 99% (prototype 94%): with a 94% fill over a black desktop the raw
  `status-interrupted` waveform mark measured 2.74:1 (< 3:1); at 99% it measures 3.06:1 over black and
  3.12–3.13:1 over theme surfaces/white, and dark 92% keeps every waveform mark ≥3:1 over black/white
  (raw warning 6.43:1, success 6.38:1 and destructive 4.78:1 over white; signal ≥4.79:1 across those
  endpoints, 7.16:1 on dark/white).
  The contrast gate probes background/card/panel plus black and white desktop endpoints; no translucent face
  can guarantee every arbitrary wallpaper image, so the "readable over any wallpaper" claim is narrowed to
  those endpoints, and opaque fallback covers no-blur/reduce-transparency hosts. LiveTranscript's partial
  caret (2 px `signal` at opacity 0.9) is measured as `HUD signal caret`: 4.05–4.13:1 in light and
  6.09–7.63:1 in dark across those surfaces (both pass 3:1; source-gated to stay signal at 0.9).
- The idle waveform envelope and idle bar cadence derive their angular rate from `MOTION.breath` (4800 ms,
  2π / 4.8 ≈ 1.309 rad/s) rather than a hard-coded `t * 1.25`. `MOTION.hudPanel` (260 ms) remains exported
  vocabulary for a consumer's HUD secondary panel; no P0 HUD primitive mounts such a panel yet.
- Non-finite numeric props fall back to defaults instead of producing a blank canvas: `AudioLevel.bars`
  count (NaN/∞ → 16, < 1 → 1), `t` (NaN/∞ → 0), `level`/`envelope` time; `Waveform` `bars`, `width`,
  `height`, `barWidth`, `gap`, `level`; `LiveTranscript` `maxLines`, `fontSize`, `lineHeight`;
  `hudSurface()`/`InlineConfirm` radius.
- `Waveform` `width`/`height` are accessors read inside the root style binding, so a signal-backed size
  (e.g. `width={size()}`) re-lays out after mount; the round-3 NaN guard stays in the accessors
  (`Number.isFinite` fallback to 94 × 28). Every other numeric/state prop is read inside `draw` (which
  Canvas re-runs when the signals it reads change) or the animation effect, so it follows the signal too.
  `check-kit-contracts` pins the accessor shape and `hud.test.tsx` drives a 100 × 40 → 200 × 80 → 100 × 40
  signal-backed box through a real parent press.
- Preview states are honest: `Waveform`'s `error` state renders the real `state="error"` waveform with the
  destructive tone and error label; `Waveform` and `LiveTranscript` refuse `loading` and `disabled` with
  en/zh-CN reasons (the `partial` variant shows the transcript's busy state, and Waveform's real states cover
  passive/offline/error), and `InlineConfirm` refuses `disabled`. Dead fixture controls were removed
  (`hud.fixture.tsx` state buttons/parent-rerender button; `hud-options.fixture.tsx` default-mode button).
- `confirmKey` safety is verified both behaviourally and structurally: `hud-options.fixture.tsx` has a
  `forbidden-enter` mode with an outside-focus control, and the test moves focus outside the card before
  pressing Enter with `confirmKey="enter"`, proving no global shortcut is bound (no outcome). The contract
  gate requires `const key = confirmKeystroke(props.confirmKey)`, exactly one `props.confirmKey` read,
  exactly one `keymap.bind(key, () => finish("confirm"))`, and only `key`/`esc`/`"tab"`/`"shift+tab"`
  bind arguments, rejecting ternary/nullish bypasses, literal approve keys and dynamic expressions. It also
  shape-checks the helpers themselves: `confirmKeystroke` may only run the `isForbiddenConfirmKey` guard,
  normalise, validate and `return raw` (three returns, no forbidden-key literal/regex branch), and
  `isForbiddenConfirmKey` may only special-case an absent key before checking `raw`/`plain` in
  `FORBIDDEN_CONFIRM_KEYS`; a `space` special case inside either helper fails the gate.
- `InlineConfirm` countdown and title use `toneInk("warning")` (AA on `hud-fill`), the countdown in
  `fontFamily: "monospace"` + `tabular-nums`, and the 6 pt warning dot carries a 3 pt 16% halo ring like the
  prototype. The dot and halo are decorative and `accessibilityElementsHidden`: dot-to-halo measures 2.63:1
  in light (2.58:1 over a black desktop) and 4.75–6.14:1 in dark, so the warning-ink title/countdown carry
  the state; the gate records the halo ratio without a 3:1 gate and measures the dot itself (3.12:1 light /
  8.15:1 dark on `hud-fill`). The 2 px countdown bar fill is `toneInk("warning")` at `CONFIRM_BAR_ALPHA` 1
  over a 15% warning-ink track (6.80–8.88:1 fill/track across light/dark and black/white desktop endpoints;
  the 6.80 floor is dark over white); the raw `status-interrupted` token over its own 15% track measured
  only 2.6–2.7:1 in light, below the 3:1 mark threshold.

## Safety notes

- Default deny is enforced in component state: no outcome is emitted until a click, Escape, timeout or
  explicit focused-button activation. A timeout emits `onDeny("timeout")` once. Global Enter/Return/
  Space/Escape/Tab bindings are never registered; `confirmKey` only accepts another plain keystroke and
  defaults to null.
- The HUD material never paints a Mica/window backdrop alongside transparency; macOS uses `hudWindow`
  vibrancy, Windows uses per-view `blur`, and no-blur backends fall back to an opaque token fill.
