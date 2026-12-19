# Change: Rework BlurText effect on web and macOS

## Why
The owner says the BlurText effect currently looks poor on both web and macOS native; the
implementation approach is wrong.

## What Changes
- Inspect the current BlurText implementation (segmentation, stagger, filter/translate
  transitions, reduced motion, layout measurement) and rebuild it so words/chars reveal with a
  clean progressive blur-to-sharp effect that works identically on web and macOS native: stable
  text metrics (no layout jump/wrap changes), per-unit opacity/blur/translate with shared motion
  timing, and a static reduced-motion state.
- Add headless layout/motion assertions (no reflow shift, units present, reduced motion static),
  update the preview/effects copy if needed, and capture web + macOS visual frames.

## Impact
- Effects demo + public `BlurText` visual behavior; no API/theme change. Ships with `sg-v1.7.0`.
