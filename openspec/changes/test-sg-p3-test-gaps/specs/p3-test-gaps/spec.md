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
- **WHEN** `SpotlightCard` is hovered with `reducedMotion: true`
  **THEN** its light layer (`<testID>-light`) uses the centered static radial
  gradient (50% 50%) at the static amount and does not move.
- **WHEN** `SpotlightCard` is hovered with motion allowed (web)
  **THEN** the light layer's radial gradient position moves off-center after
  the pointer settles and the layer is present.

## Requirement: Combobox chevron contract
- **WHEN** `node scripts/check-kit-contracts.mjs` runs
- **THEN** the `Combobox` block in `src/sg/kit/base.tsx` must use the Lucide
  `chevron-down` caret and must not use `arrow-down`; a self-test negative
  proves a reverted caret fails.
- **WHEN** `src/sg/kit/effects.tsx` gives the light layer a derived testID
  **THEN** no public prop, look, motion or behaviour changes; the `testID` is
  only present when the caller passed one.
