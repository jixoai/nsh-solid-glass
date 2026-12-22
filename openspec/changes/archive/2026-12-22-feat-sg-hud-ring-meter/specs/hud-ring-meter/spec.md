# SG HUD RingMeter spec

## ADDED Requirements

### Requirement: RingMeter is a 60-tick one-source instrument

`RingMeter` SHALL draw a circular tick dial where progress, level and the
radial waveform come from one pure tick list.

#### Scenario: Ticks share one progress/level source

- **GIVEN** a `RingMeter` with default props
- **WHEN** it draws
- **THEN** it has 60 ticks (`RING_METER_TICKS`), the first at 12 o'clock and
  running clockwise, each tick's amplitude equals
  `AudioLevel.bars(state, { count, level, t, still })`, and `progress` fills
  ticks in order with at most one partially lit head tick
- **AND** a signal-backed `progress` or `size` update re-values/re-lays out
  after mount

### Requirement: RingMeter sizes and cores

`RingMeter` SHALL support the 96 and 196 pt design sizes and dot, icon and
count cores.

#### Scenario: Sizes and cores render clearly

- **GIVEN** `size={96}`, `size={196}` and arbitrary core variants
- **WHEN** the ring mounts
- **THEN** its box matches the requested square size (non-finite falls back to
  96), the icon core overlays a Lucide `Icon`, the count core renders tabular
  `valueLabel(percent)` text, and the dot core has no extra overlay view

### Requirement: RingMeter is accessible and bounded to HUD tokens

The root SHALL be an accessible `progressbar` and the drawing SHALL reuse
existing HUD tokens without literals.

#### Scenario: Assistive technology reads progress

- **GIVEN** a `RingMeter` with `accessibilityLabel` and `valueLabel`
- **WHEN** the accessibility tree is read
- **THEN** the node has `role="progressbar"`, the label, and
  `accessibilityValue` text `valueLabel(percent)` (0..100)
- **AND** the source contains no hex literal and uses `toneInk("brand")`
  (default), `toneInk("warning")`/`toneInk("success")`/`toneInk("destructive")`
  for the lit ticks and core dot/icon at `RING_METER_MARK_ALPHA` 1 over the
  `signal-soft` core well, with `token("signal-line")` pending ticks

### Requirement: Reduced motion and loop cleanup

Active voice states SHALL animate at the shared breath cadence and release
their rAF loop; reduced motion and inactive states SHALL hold one static frame.

#### Scenario: Reduced motion is static and unmount stops the loop

- **GIVEN** a mounted fixture with active and inactive rings
- **WHEN** it runs under `reducedMotion: true`
- **THEN** no operations or commits grow over time
- **AND** with motion on an active ring advances work counts and unmounting
  the rings stops the 60 Hz frame loop

### Requirement: Contract and coverage gates pin RingMeter

The repository gates SHALL reject regressions and require catalog, docs and
test coverage.

#### Scenario: Gate probes fire

- **GIVEN** `scripts/check-kit-contracts.mjs` and `check-contrast.mjs`
- **WHEN** `RingMeter` drops its 60-tick default, rAF cleanup, static freeze,
  progressbar role, `RING_METER_MARK_ALPHA`, `signal-line` pending ticks, its
  `toneInk` marks or one-source call, or `ringMeterTicks` stops using `AudioLevel.bars` or starts
  at the wrong angle
- **THEN** the gates exit non-zero and their `--self-test` probes prove each
  red path; kit coverage names `RingMeter` and the pure helpers in manifest
  `covers`, `INTEGRATION.md` and tests
