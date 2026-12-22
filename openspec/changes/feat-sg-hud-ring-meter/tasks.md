# Tasks: feat-sg-hud-ring-meter

- [x] Implement `RingMeter` + pure `ringMeterTicks`/`RING_METER_TICKS`/`RING_METER_SIZES`/`RING_METER_MARK_ALPHA` in `src/sg/kit/hud.tsx` (60 ticks, progress/level/waveform from one tick list via `AudioLevel.bars`, 96/196 sizes via accessor, dot/icon/count cores, `progressbar` + `accessibilityValue`, `signal`/`signal-line`/`signal-soft` tokens, active rAF loop cancelled on unmount, static frame under reduced motion) and export from `src/sg/index.ts`.
- [x] Add RingMeter rows to `src/sg/kit/hud.fixture.tsx` and headless tests in `src/sg/kit/hud.test.tsx` (pure tick source, 96/196 layout, cores, progressbar value, signal-backed size/progress reactivity, reduced-motion static frame, live loop cleanup).
- [x] Add the `RingMeter` Preview manifest entry (`hud` category, covers all RingMeter exports, variants dot/icon/count, states default/error, loading/disabled refused), specimen in `src/preview/specimens/hud.tsx`, en/zh-CN catalog copy, and update the panel count tests 125 → 126.
- [x] Extend `scripts/check-kit-coverage.mjs` ALLOWLIST, `scripts/check-kit-contracts.mjs` RingMeter rules + self-tests (87 checks) and `scripts/check-contrast.mjs` RingMeter source/alpha checks + self-tests (74 checks).
- [x] Update `INTEGRATION.md` HUD module/catalog, `AGENTS.md` HUD bullet, `src/preview/README.md`, and README test counts across all 12 locales.
- [x] Run `nsh check`, targeted HUD tests, full `nsh test .` and `nsh build`; all `scripts/check-*.mjs` (+ self-tests), `lint-solid-glass --root .`, `gen-icon-data --check`, `check-upstream-pin --local`.
- [x] Commit with explicit paths and the `🤖jixoai/nsh-solid-glass@tube95⌨️` marker; no push, PR or merge.
