## ADDED Requirements

### Requirement: Signal and HUD theme tokens with HUD motion constants

The theme SHALL carry `signal`, `signal-soft`, `signal-line`, `hud-fill` and `hud-edge` in light and dark,
reached only through `token()`; the lock SHALL record them as derived local tokens with reasons and token
counts. `MOTION` SHALL export `hud` 220, `hudMorph` 280, `hudPanel` 260 and `breath` 4800.

#### Scenario: Tokens resolve and clear contrast

- **GIVEN** the theme JSON and lock
- **WHEN** `scripts/check-contrast.mjs` measures the HUD recipes in light and dark
- **THEN** foreground, muted foreground, warning ink and destructive ink on `hud-fill` over background/card/
  panel and over the worst-case black and white desktop endpoints clear 4.5:1, `signal` clears 3:1 as a
  mark on those surfaces and on `hud-fill`, the waveform's warning/success/destructive tone marks clear 3:1
  on `hud-fill` (light 99% fill: raw warning 3.06:1 over black, 3.12:1 over theme surfaces; dark 92%:
  warning 6.43:1, success 6.38:1 and destructive 4.78:1 over white), and the
  gate fails if a token is removed, made unreadable, or the light fill drops below the 99% worst-case value
- **AND** `scripts/check-upstream-pin.mjs --local` / `--check` accept the five derived tokens without
  drift from the pinned upstream CSS

#### Scenario: HUD motion constants enter the shared vocabulary

- **GIVEN** `src/sg/motion.ts`
- **WHEN** the motion gate reads the `MOTION` block
- **THEN** `MOTION.hud`, `MOTION.hudMorph`, `MOTION.hudPanel` and `MOTION.breath` exist with the documented
  values, the Waveform idle envelope/cadence derives its rate from `MOTION.breath`, `MOTION.hudPanel` is
  documented as consumer vocabulary (no P0 primitive mounts a secondary panel), and `motion(MOTION.hud)` is
  a valid shared duration

### Requirement: HudSurface material and HudWindow anchor helper

`materials.ts` SHALL export `hudSurface(options?)` (a continuous-corner `hud-fill` style with `hud-edge` and
glass depth) and `hudBackdrop(options?)` (platform host props); macOS SHALL use `hudWindow` vibrancy,
Windows a per-view blur without Mica, and no-blur/opaque hosts an opaque fallback. `window.ts` SHALL export
the pure `hudWindow(input)` geometry helper.

#### Scenario: Platform material and fallback

- **GIVEN** a platform or an embedder option
- **WHEN** a consumer calls `hudSurface()` and spreads `hudBackdrop()`
- **THEN** macOS gets `macos.backdrop.material === "hudWindow"` with `behindWindow`, Windows gets
  `windows.backdrop.material === "blur"`, iOS gets `ios.backdropMaterial`, and Linux/terminal/Android below
  API 31 (or an unreadable Android version)/`nativeGlass: false`/`opaque: true` get no backdrop host props
  and a surface style with no `backdropFilter` and an opaque token fill; Android API 31+ keeps the surface
  `backdropFilter` blur and gets no host material band. The live host consults `backdropBlurAvailable()`
  for the Linux/terminal baseline; Android's API 31 version gate stays explicit because that helper has no
  version input
- **AND** no branch returns a window-level `"window"`/Mica backdrop

#### Scenario: Window bounds contain the surface and shadow margin

- **GIVEN** a surface size, a display visible bounds in nsh `Bounds` shape (`{ origin, size }`, as
  `Display.visibleBounds` reports it) or a flat rect, `anchor` (`bottom-center` or `bottom-right`), `inset`
  and `shadowMargin` (default 12)
- **WHEN** `hudWindow(input)` computes the layout
- **THEN** the outer window `bounds` equal the surface size plus `2 × shadowMargin` on both axes, the
  `surface` frame is inset by `shadowMargin` inside `bounds`, `surfaceFrame` starts at
  `(shadowMargin, shadowMargin)`, the window frame stays inside the display's visible bounds, and
  `clamped` reports any fit adjustment; the bottom-center/bottom-right anchors respect `inset`
- **AND** `hudSurface()`'s outer shadow layers have a conservative 3σ Gaussian reach
  (`1.5 * blur + spread + |offset|`, signed spread; `HUD_SHADOW_EXTENT` 12 pt) ≤ `HUD_SHADOW_MARGIN`
  (12 pt); ~99.7% of CSS blur mass lies within 3σ and the sub-0.3% residual tail beyond is clipped at the
  host window bounds

### Requirement: Waveform and AudioLevel

`Waveform` SHALL draw a token-coloured Canvas waveform with no external dependency: idle breathes,
listening/speaking/wake/transcribing/permission respond to the envelope or a real `level` 0..1 with
attack/release smoothing, `bands` overrides heights, rAF is released on unmount, and reduced motion draws a
deterministic static frame. `AudioLevel` SHALL export the pure normalisation helpers.

#### Scenario: Reduced motion is deterministic and idle is quiet

- **GIVEN** a mounted `Waveform`
- **WHEN** reduced motion is on
- **THEN** the component renders its static bars at `t = 0` and produces no frame loop work over time; the
  same state/level/bars always produces the same bar heights through `AudioLevel.bars`; every bar paints
  at `WAVEFORM_BAR_ALPHA` (1) and the contrast gate measures the effective composited bar alpha on
  `hud-fill` (≥3:1 in both schemes)
- **AND** with motion on, listening and speaking bars move while idle stays at the resting envelope; the
  idle envelope and bar cadence repeat with period `MOTION.breath` (4800 ms)

#### Scenario: AudioLevel normalisation

- **GIVEN** PCM samples and numeric values
- **WHEN** `AudioLevel.rms`, `AudioLevel.level`, `AudioLevel.normalize`, `AudioLevel.smooth` and
  `AudioLevel.bars` run
- **THEN** silence maps to 0, a loud sample maps near 1, normalisation clamps values to 0..1, smoothing
  rises faster (0.24) than it falls (0.10), `bands` resampling preserves the requested bar count, and
  non-finite `count`/`t`/`level` (or `Waveform` `width`/`height`/`bars`/`barWidth`/`gap`) fall back to
  documented defaults instead of collapsing to an empty/blank frame

### Requirement: LiveTranscript streaming line

`LiveTranscript` SHALL render at most `maxLines` (default 2) of transcript with native CJK/long-word
wrapping, stable block top (≤1 px) across updates, `accessibilityLiveRegion` from `ariaLive` (default
polite), a `partial` busy state, no footprint for empty text, and an expand toggle on overflow.

#### Scenario: Streaming updates keep the top stable

- **GIVEN** a mounted `LiveTranscript` with a 2-line cap
- **WHEN** text is appended incrementally or replaced by longer CJK/Latin copy
- **THEN** the rendered block's top stays within 1 px, the clamped height stays at two line heights with an
  ellipsis, an expand control appears once overflow is measured, and expanding shows the full text
- **AND** an empty or whitespace-only text renders no view

#### Scenario: Screen reader contract

- **GIVEN** a live transcript label
- **WHEN** `partial` is true or false
- **THEN** the live region node carries the label and `accessibilityLiveRegion` (source contract) and its
  `busy` state follows `partial`

### Requirement: InlineConfirm consent bar

`InlineConfirm` SHALL be an inline `alertdialog` with default-deny semantics: initial focus on deny, a
countdown whose digit and bar share one remaining-time source, timeout/Esc/deny calling `onDeny` once, Tab
trapped between the two buttons, and no global Return/Enter approval (`confirmKey` defaults to null).

#### Scenario: Default deny, timeout and Escape

- **GIVEN** a mounted `InlineConfirm` with the default props
- **WHEN** the countdown elapses, Escape is pressed, or the deny button is activated
- **THEN** `onDeny` is called once with the matching reason (`timeout`, `escape` or `deny`), `onConfirm` is
  never called, and both buttons are disabled; the countdown digit and bar track the same remaining value,
  and the 2 px bar fill is `toneInk("warning")` at `CONFIRM_BAR_ALPHA` 1 over a 15% warning-ink track
  (effective fill/track contrast ≥3:1 in both schemes)
- **AND** reduced motion still advances the countdown and timeout
- **AND** `confirmKey` refuses Enter/Return/Space/Escape/Tab (bare or as the key of a chord) so a shortcut
  cannot override Escape-deny or the focus trap; with a refused `confirmKey="enter"` and focus outside the
  card, pressing Enter emits no outcome, and the contract gate requires the confirm binding to use only the
  key returned by `confirmKeystroke(props.confirmKey)` (rejecting ternary/nullish/literal/dynamic bypasses)

#### Scenario: Explicit allow and focus trap

- **GIVEN** initial focus is on deny and the card is the only consent surface
- **WHEN** the user presses Enter immediately
- **THEN** the focused deny button activates (deny), not allow
- **WHEN** the user presses Tab to focus confirm and then activates it (Enter or press)
- **THEN** `onConfirm` is called once and `onDeny` is not; Tab/Shift+Tab never move focus outside the card
  and no plain Return/Enter global binding approves
- **WHEN** focus is outside the card and the user presses Tab
- **THEN** focus returns to the default-deny button (never toggles from stale tracked focus) and the
  initial-focus effect runs once per mount so a parent re-render cannot steal focus

### Requirement: Public surface, preview and gates

The barrel SHALL export `Waveform`, `AudioLevel`, `LiveTranscript`, `InlineConfirm`, `hudSurface`,
`hudBackdrop`, `hudWindow` and their types; the preview SHALL add `hud` entries for the three components;
`INTEGRATION.md`, tests, fixtures and all gates SHALL pass with no runtime-pin change.

#### Scenario: Coverage and documentation

- **GIVEN** the public exports
- **WHEN** `check-kit-coverage.mjs`, `check-motion.mjs` and `check-i18n.mjs` run
- **THEN** every new component appears in the preview covers, `INTEGRATION.md` and at least one test file;
  the HUD helpers are explicitly allowlisted; preview/locale keys are balanced and the motion gate accepts
  the new constants; the HUD safety contracts are pinned in `check-kit-contracts.mjs`; the preview renders
  Waveform `error` through the real `state="error"` and refuses `loading`/`disabled` states (and
  LiveTranscript `loading`/`disabled`) with en/zh-CN reasons rather than look-alikes

### Requirement: Deferred optional primitives

`RingMeter` (#109, P1, direction B) SHALL NOT be added; `StepRail` (#110, P2) SHALL be a documented
composition from `GlassProgress`/materials, not a new primitive.

#### Scenario: Deferred scope is explicit

- **GIVEN** a consumer reading the PR and issues #109/#110
- **WHEN** they look for `RingMeter` or `StepRail`
- **THEN** the PR states #109 is deferred P1 and #110 uses the documented `GlassProgress` + `View`/
  `well()`/`ink()`/`signal` composition, with no new exports for either
