# Tasks: fix-glass-progress-clip

- [x] Clip `GlassProgress`'s indicator to the pill track (`overflow: "hidden"` in `trackStyle`); keep the full-width left-origin `scaleX` step.
- [x] Add the `overflow: "hidden"` rule and self-test probe to `scripts/check-kit-contracts.mjs`; update INTEGRATION/AGENTS notes.
- [x] Run `nsh check`, focused tests, build, contract gate and visual web check of the Progress preview at 18% (left cap follows the pill slot).
- [x] Shipped in PR #74 (rebase-merged `5eb9bea`, independent review MERGE at `eff724c`, P0=0/P1=0); tag `sg-v1.7.0` cut at this archive commit; release/Pages/consumer notification completed in the release cut.
