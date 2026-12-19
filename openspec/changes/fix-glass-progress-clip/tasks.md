# Tasks: fix-glass-progress-clip

- [x] Clip `GlassProgress`'s indicator to the pill track (`overflow: "hidden"` in `trackStyle`); keep the full-width left-origin `scaleX` step.
- [x] Add the `overflow: "hidden"` rule and self-test probe to `scripts/check-kit-contracts.mjs`; update INTEGRATION/AGENTS notes.
- [x] Run `nsh check`, focused tests, build, contract gate and visual web check of the Progress preview at 18% (left cap follows the pill slot).
- [ ] Ship with `sg-v1.7.0` (PR #74 review/merge/tag/Release/Pages).
