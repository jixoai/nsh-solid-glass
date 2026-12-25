# Tasks: test-sg-p3-test-gaps

Test/contract/docs-only change on top of `sg-v2.9.4` closing four recorded
`sg-v1.7.0` P3 test gaps. No theme/motion/runtime/version change.

- [ ] `src/sg/kit/effects.tsx`: add the additive derived light-layer testID
  (`<testID>-light`, undefined without a testID); nothing else changes.
- [ ] `src/sg/kit/overlays.test.tsx`: assert the open Dialog panel's center
  equals the viewport center within 0.5 pt.
- [ ] `src/sg/kit/effects.test.tsx`: BlurText stable layout (hidden frame,
  mid-reveal, settled, replay); SpotlightCard `<testID>-light` opacity static
  + quiet `workCounts()` under reduced motion, and with motion allowed frames
  run on hover and the opacity fades on leave.
- [ ] `scripts/check-kit-contracts.mjs`: Combobox `chevron-down` probe +
  `arrow-down` rejection + self-test negative; update self-check count and
  docs.
- [ ] Docs: `AGENTS.md`/`INTEGRATION.md` current-tree counts + next-release
  migration note (frozen historical notes verbatim).
- [ ] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .`, `nsh build`,
  every `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .`,
  `gen-icon-data --check`, `check-upstream-pin --local`, `git diff --check`.
- [ ] Commit explicit paths with the marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); push `test/sg-p3-gaps`.
