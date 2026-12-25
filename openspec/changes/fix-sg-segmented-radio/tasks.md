# Tasks: fix-sg-segmented-radio

Fix the `sg-v2.3.0` recorded #33 limitation "Segmented exposes tablist/tab roles,
not radio" on top of `sg-v2.9.3`. No public API/theme/motion/runtime/version
change.

- [ ] `src/sg/kit/navigation.tsx`: implement `Segmented` on `nsh/base`
  `RadioGroup` + `Radio` (horizontal axis, checked/disabled state, label and
  count, selected pane `...selected()`, well track, concentric 9 pt panes,
  `MOTION.base` colour/opacity transitions) while keeping `SegmentedProps`
  and the look.
- [ ] Tests: update `src/sg/kit/overlay-a11y.test.tsx` Segmented assertions to
  radiogroup/radio roles, checked state, Left/Right wrap, disabled skip, Space
  check; check `panel.test.tsx` disabled Segmented still passes; full suite.
- [ ] Contract gate: pin `Segmented` uses RadioGroup/Radio, not Tabs, with a
  self-test negative.
- [ ] Docs: `AGENTS.md` current-tree wording, `INTEGRATION.md` next-release
  migration note (frozen `sg-v2.3.0` note verbatim).
- [ ] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .`, `nsh build`,
  every `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .`,
  `gen-icon-data --check`, `check-upstream-pin --local`, `git diff --check`.
- [ ] Commit explicit paths with the marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); push `fix/sg-segmented-radio`.
