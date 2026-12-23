# Tasks: fix-sg-state-matrix-coverage

- [x] Fix `Command` specimen: the `empty` state seeds a controlled no-match
  query and renders the real empty text; default keeps the full list.
- [x] Fix `Alert` (`error`: destructive alert with failure copy) and `Empty`
  (`empty`: compact block with no action), adding en/zh-CN key pairs.
- [x] Fix `OtpInput` (`error`: destructive error line and readout); add
  en/zh-CN key pairs.
- [x] Fix `GlassField` `focus` with `glassFieldStyle({ focused: true })`; wire
  `autoFocus` for `Input`/`Textarea` `focus`; remove `hover`/`focus` where a
  faithful look is unreachable (Switch, Checkbox, Radio, Tabs, Popover,
  Dialog, Input hover, Textarea hover, Select).
- [x] Add `Link` `disabled` state + specimen wiring and `MorphSwitch` `disabled`
  declaration (specimen already honored it).
- [x] Add `PreviewStates.fixture.tsx` rendering every declared state of every
  multi-state entry (51 entries, 130 pairs) and assert every cell in
  `gallery.test.tsx`.
- [x] Add panel assertions for Command empty, Alert error, Empty empty,
  OtpInput error and MorphSwitch disabled.
- [x] Add overlay tests: dialog/alertdialog roles + labels, Escape close,
  dropdown keyboard choose, toast label and button role.
- [x] Add Select keyboard test (Down/Enter/Escape) in `base.test.tsx`.
- [x] Add `controls-keyboard.fixture.tsx` + keyboard and role tests in
  `controls-states.test.tsx`.
- [x] Add toolbar roving-focus and accessible-tree tests.
- [x] Add reduced-motion tests for `NumberFlow`, `BlurReveal` and Solid AI
  static frames.
- [x] Update README ×12 and AGENTS current-state counts (479 → 492 tests in 55
  files); leave frozen `sg-v2.2.0` migration notes untouched.
- [x] Validation: `nsh check`, `nsh test .` (492 tests / 55 files), `nsh build`,
  all repository gates with `--self-test`, `git diff --check`; explicit-path
  commit with identity marker; PR opened, not merged.
