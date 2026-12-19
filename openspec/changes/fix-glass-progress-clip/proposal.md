# Change: Clip the GlassProgress indicator to its pill track

## Why

At partial values the determinate `GlassProgress` indicator is a full-width pill
scaled from the left (`scaleX`). Scaling the pill also compresses its rounded
corners, and the track did not clip its child (`overflow: visible`), so the fill's
left cap did not follow the track's pill slot and could spill outside the slot
(including while the indeterminate width animates).

## What Changes

- `GlassProgress` sets `overflow: "hidden"` on its `trackStyle` so the rounded
  star track clips the indicator at every value. The step animation stays the
  same full-width left-origin `scaleX` transform and the runtime accessible value
  is unchanged.
- `scripts/check-kit-contracts.mjs` adds a quantified rule + self-test probe that
  the `GlassProgress` track declares `overflow: "hidden"`.
- INTEGRATION/AGENTS note the clipping; patch ships with `sg-v1.7.0`.

## Impact

- Visual-only fix for the public `GlassProgress`/`Progress` components; no API,
  token, motion or runtime change.
