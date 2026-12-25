# Recorded sg-v1.7.0 post-release P3 test gaps spec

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
- **WHEN** the effects have settled (BlurText's reveal timers finished) and an
  off-centre child inside `SpotlightCard` is hovered with motion allowed (web)
  **THEN** the pointer follow runs frames — `ops`, `commits` and `mountItems`
  grow over the settled baseline (measured +98/+45/+45) — and after leaving the
  card (hovering a sibling outside it, 600 ms) the light layer's opacity drops
  below 0.05 (the release fade). The card's centre is the rest target, so the
  assertion hovers an off-centre point.

## Requirement: SpotlightCard light-layer testID
- **WHEN** `src/sg/kit/effects.tsx` gives the light layer a derived testID
  **THEN** no public prop, look, motion or behaviour changes; the `testID` is
  only present when the caller passed one.

## Requirement: Combobox chevron contract
- **WHEN** `node scripts/check-kit-contracts.mjs` runs
- **THEN** the `Combobox` block in `src/sg/kit/base.tsx` must use the Lucide
  `chevron-down` caret and must not use `arrow-down`; 3 probes + 2 self-test
  negatives (490 → 492 self-checks) prove a reverted caret fails.
