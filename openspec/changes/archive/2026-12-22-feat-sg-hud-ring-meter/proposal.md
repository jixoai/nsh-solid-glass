# Change: SG HUD RingMeter — direction-B circular instrument (#109)

## Why

Issue #109 asks for a direction-B instrument primitive for a possible voice HUD
redesign: a 60-tick circular dial whose progress, level and waveform share one
source, with 96 and 196 pt design sizes and a static reduced-motion frame. The
`sg-v2.1.0` HUD layer has `Waveform`/`AudioLevel`, `LiveTranscript` and
`InlineConfirm`, and the HUD tokens `signal`, `signal-soft`, `signal-line`,
`hud-fill`, `hud-edge`; `RingMeter` was the only #104–#109 primitive deferred.
This change adds it as an additive public primitive without new tokens.

## What Changes

- **`RingMeter` primitive (`src/sg/kit/hud.tsx`):** a Canvas 2D dial with 60
  default ticks (`RING_METER_TICKS`), sizes 96 and 196 (`RING_METER_SIZES`) read
  through `frameSize()`, `state` from `WaveformState`, `progress` 0..1, real
  `level` 0..1 with the 0.24/0.10 follower, `ticks` override, `core`
  `"dot" | "icon" | "count"` (`icon` prop for the Lucide core, `valueLabel` for
  count/accessibility text), `tone`, `reducedMotion`/`paused`,
  `accessibilityLabel`/`style`/`testID`. The root is a `progressbar` with
  `accessibilityValue` `{ min: 0, max: 100, now, text }`.
- **One source:** exported pure `ringMeterTicks()` returns every tick's angle
  (12 o'clock clockwise), radial amplitude (`AudioLevel.bars(state, { count,
  level, t, still })`) and status/fill (`progress × count`: done ticks, one
  head tick, pending ticks). The Canvas draws exclusively from that list.
- **Visual and motion contract:** pending ticks draw `token("signal-line")`;
  completed/head ticks and dot/icon draw the readable tone ink
  (`toneInk("brand")` default, `toneInk("warning")` for `permission`,
  `toneInk("success")`/`toneInk("destructive")` tones) at `RING_METER_MARK_ALPHA` 1 over the
  `signal-soft` core well; the core well and
  active pulse ring use `token("signal-soft")`/`token("signal-line")`; no new
  theme tokens and no hex. Active states (`wake`, `listening`, `transcribing`,
  `speaking`, `permission`) animate at the `MOTION.breath` cadence with rAF
  cancelled on unmount; idle/done/error/offline and `reducedMotion` draw one
  static frame with no loop.
- **Public surface, catalog, docs, tests:** export `RingMeter`,
  `ringMeterTicks`, `RING_METER_TICKS`, `RING_METER_SIZES`,
  `RING_METER_MARK_ALPHA` and the prop/tick types from `src/sg/index.ts`; add a
  `hud` Preview entry (`RingMeter`, variants dot/icon/count, states
  default/error with loading/disabled refused) and specimen, en/zh-CN copy,
  kit-coverage allowlist entries, contract gate rules and self-tests, contrast
  source checks, INTEGRATION/AGENTS entries and README counts.

## Impact

- Additive public API on top of `sg-v2.1.0`; no existing export changes meaning
  and no theme or runtime pin change. `RingMeter` is direction B only and does
  not block direction A. Preview catalog 125 → 126 entries, public components
  260 → 261.
