# Recorded sg-v1.7.0 P3 test gaps spec

## Requirement: Dialog centers in the viewport
- **WHEN** the overlays fixture opens its Dialog at 1280×900 with `platform: "macos"`
  **THEN** the dialog panel's layout center equals the viewport center
  (640, 450) within 0.5 pt on both axes.

## Requirement: BlurText keeps its layout across reveal and replay
- **WHEN** `BlurText` mounts, resolves its words and replays
  **THEN** its root layout (x, y, width, height) is identical at the hidden
  starting frame, mid-reveal and after settle, and after a replay.

## Requirement: SpotlightCard reduced motion and pointer trace
- **WHEN** `SpotlightCard` renders with a `testID`
  **THEN** its light layer carries `testID="<testID>-light"` and, with
  `reducedMotion: true`, hovering and leaving it keeps the light opacity at
  the static amount (base × strength) and leaves `workCounts()` quiet (no
  follow frames).
- **WHEN** `SpotlightCard` is hovered then left with motion allowed (web)
  **THEN** the pointer follow runs frames (work counts grow during hover) and
  after leaving the light layer's opacity drops toward 0 (the release fade).

## Requirement: Combobox chevron contract
- **WHEN** `node scripts/check-kit-contracts.mjs` runs
- **THEN** the `Combobox` block in `src/sg/kit/base.tsx` must use the Lucide
  `chevron-down` caret and must not use `arrow-down`; a self-test negative
  proves a reverted caret fails.
- **WHEN** `src/sg/kit/effects.tsx` gives the light layer a derived testID
  **THEN** no public prop, look, motion or behaviour changes; the `testID` is
  only present when the caller passed one.
