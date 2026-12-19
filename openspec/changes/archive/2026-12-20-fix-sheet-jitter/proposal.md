# Change: Remove side Sheet opening jitter

## Why
The owner reports the side Sheet/Drawer panel lands at the right edge but visibly jitters as it
opens; the position is correct, the motion is not.

## What Changes
- Reproduce the Sheet opening on web (and check native behavior) and fix the jitter source:
  keep the edge placement fixed and animate only the intended transform/opacity, with no
  remeasure/layout shift during the entrance; avoid a starting frame at a different size/position.
- Add a motion-style/contract check if the starting/ending style recipe regressed; visual
  capture frames through the open transition showing a stable edge path.

## Impact
- Visual/motion fix for Sheet; no API/theme change. Ships with `sg-v1.7.0`.
