# Tasks
- [x] Inspect BorderBeam banding (dashed multiple-stroke tails); redesigned as a single rotating conic-gradient stroke with soft falloff (no external reference fetched; translated the orbiting-edge AI shimmer/orbiting-edge flow brief directly with nsh's Canvas 2D conic gradient).
- [x] Rewrite beam rendering as one continuous conic-gradient halo + core pass; keep reduced-motion static frame and opaque fallback.
- [x] Add kit-contract rule + self-test (createConicGradient, no setLineDash); visual check dark/light; no stepped tails remain.
- [ ] Ship with `sg-v1.7.0` (PR #74 review/merge/tag/Release/Pages).
