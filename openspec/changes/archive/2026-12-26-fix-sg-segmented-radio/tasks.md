# Tasks: fix-sg-segmented-radio

Merged via PR #161 and released in `sg-v2.9.4` (archived).

Fix the `sg-v2.3.0` recorded #33 limitation "Segmented exposes tablist/tab roles,
not radio" on top of `sg-v2.9.3`. No public API/theme/motion/runtime/version
change.

- [x] `src/sg/kit/navigation.tsx`: implement `Segmented` on `nsh/base`
  `RadioGroup` + `Radio` (horizontal axis, checked/disabled state, label and
  count, selected pane `...selected()`, well track, concentric 9 pt panes,
  `MOTION.base` colour/opacity transitions) while keeping `SegmentedProps`
  and the look.
- [x] Tests: update `src/sg/kit/overlay-a11y.test.tsx` Segmented assertions to
  radiogroup/radio roles, checked state, Left/Right wrap, disabled skip, press
  and disabled refusal; Space check is the base `RadioGroup` contract (verified
  in review probes; a checked focused radio reports nothing on Space, so the
  headless live test pins roles/checked/disabled/Left/Right wrap + disabled
  skip/press); check `panel.test.tsx` disabled Segmented still passes; full
  suite.
- [x] Contract gate: rule (q) pins `Segmented` uses RadioGroup/Radio, not Tabs,
  with 16 self-test negatives (18 probes + 8 look needles, comment-safe Tabs
  scan).
- [x] Docs: `AGENTS.md` current-tree wording, `INTEGRATION.md` next-release
  migration note (frozen `sg-v2.3.0` note verbatim); limits name the Home/End
  roving change and the TUI base radio marker.
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .`, `nsh build`,
  every `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .`,
  `gen-icon-data --check`, `check-upstream-pin --local`, `git diff --check`.
- [x] Commit explicit paths with the marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); push `fix/sg-segmented-radio`.
