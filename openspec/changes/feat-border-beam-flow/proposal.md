# Change: BorderBeam smooth flowing light (Gemini/iOS-inspired)

## Why
The owner reports visible banding/"steps" in the BorderBeam effect and wants a flowing light
closer to Gemini's border shimmer / iOS AI glow, if feasible cross-platform.

## What Changes
- Remove the banding by drawing the beam as a continuous masked gradient/arc with smooth alpha
  falloff and blur (Canvas 2D with additive/soft blending), avoiding discrete opaque segments
  and hard seams; keep the native fallback and reduced-motion static frame.
- Research Gemini-style and iOS AI glow reference implementations (vision/browser research if
  available; if no faithful reference is findable, iterate on a smooth flowing conic-like beam
  in the same Canvas/native constraints) and land the best feasible nsh cross-platform version.
- Add contract checks for no stepped segment count/seam settings, reduced movement/frame, and
  visual acceptance frames across light/dark and from a moving time sample.

## Impact
- Effects demo + public `BorderBeam` visual behavior; no API/theme change. Ships with `sg-v1.7.0`.
