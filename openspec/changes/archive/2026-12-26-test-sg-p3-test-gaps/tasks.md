# Tasks: test-sg-p3-test-gaps

Merged via PR #162 and released in `sg-v2.9.5` (archived).

Test/contract/docs-only change on top of `sg-v2.9.4` closing four recorded
`sg-v1.7.0` post-release P3 test gaps. No theme/motion/runtime/version change.

- [x] `src/sg/kit/effects.tsx`: add the additive derived light-layer testID
  (`<testID>-light`, undefined without a testID); nothing else changes.
- [x] `src/sg/kit/overlays.test.tsx`: assert the open Dialog panel's center
  equals the viewport center within 0.5 pt.
- [x] `src/sg/kit/effects.test.tsx`: BlurText stable layout (hidden frame,
  mid-reveal, settled, replay); SpotlightCard `<testID>-light` opacity static
  + quiet `workCounts()` under reduced motion; with motion allowed and the
  effects settled, an off-centre hover drives pointer-follow frames
  (`ops`/`commits`/`mountItems` grow) and leaving fades the opacity to 0.
- [x] `scripts/check-kit-contracts.mjs`: Combobox `chevron-down` probe +
  `arrow-down` rejection + 2 self-test negatives; update self-check count and
  docs (490 → 492, 3 probes).
- [x] Docs: `AGENTS.md`/`INTEGRATION.md` current-tree counts + next-release
  migration note (frozen historical notes verbatim).
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .`, `nsh build`,
  every `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .`,
  `gen-icon-data --check`, `check-upstream-pin --local`, `git diff --check`.
- [x] Commit explicit paths with the marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); push `test/sg-p3-gaps`.
