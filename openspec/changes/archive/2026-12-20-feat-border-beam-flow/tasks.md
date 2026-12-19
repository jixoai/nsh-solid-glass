# Tasks
- [x] Inspect BorderBeam banding (dashed multiple-stroke tails); redesigned as a single rotating conic-gradient stroke with soft falloff (no external reference fetched; translated the orbiting-edge AI shimmer/orbiting-edge flow brief directly with nsh's Canvas 2D conic gradient).
- [x] Rewrite beam rendering as one continuous conic-gradient halo + core pass; keep reduced-motion static frame and opaque fallback.
- [x] Add kit-contract rule + self-test (createConicGradient, no setLineDash); visual check dark/light; no stepped tails remain.
- [x] Shipped in PR #74 (rebase-merged `5eb9bea`, independent review MERGE at `eff724c`, P0=0/P1=0); tag `sg-v1.7.0` cut at this archive commit; release/Pages/consumer notification completed in the release cut.
