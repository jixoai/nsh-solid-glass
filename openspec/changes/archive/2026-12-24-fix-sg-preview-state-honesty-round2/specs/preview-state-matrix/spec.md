# Preview state matrix honesty spec (issue #33 Batch 3, round 2)

## Requirement: every declared non-default state measurably changes its specimen
- **WHEN** `gallery.test.tsx` mounts `PreviewStates.fixture.tsx` with `state=<s>`
  for any declared non-default state of a multi-state entry
- **THEN** the cell's specimen differs from the same entry's `state=default`
  cell in at least one of: accessibility names (text), accessibility semantics
  (role, label, disabled, selected, busy, checked, pressed, expanded, value,
  current, level, description), keyed views, layout node types, frame
  geometry, or resolved view styles (`app.viewStyle`: backgroundColor, opacity,
  cornerRadii, borders, boxShadow).
- **WHEN** a specimen ignores `props.state`
- **THEN** the audit fails and names the pair (`<entry>.<state>: identical to
  default …`), not only that the cell mounts.

## Requirement: the declared matrix is pinned
- **WHEN** the audit runs
- **THEN** it checks 87 non-default pairs over 55 multi-state entries (142
  state cells including `default`) by exact equality — a pinned matrix whose
  numbers are updated whenever the manifest's declared states change, so both
  an inventory shrink and growth fail until updated. No state is added or
  removed by this change.

## Requirement: `Textarea` empty is empty, default is filled
- **WHEN** the `Textarea` entry renders its default variant and state
- **THEN** the field holds the filled sample text; `state=empty` clears it
  (the `filled` variant is the entry's first variant).

## Requirement: `InlineConfirm` focus is honest
- **WHEN** the `InlineConfirm` entry renders `state=focus`
- **THEN** `initialFocus="confirm"` is passed and the live readout says
  "initial focus on Allow …" (en) / "初始焦点在允许 …" (zh-CN), distinct from the
  default-deny copy. Enter on the default deny button still denies, Enter on
  the focus cell allows: covered at kit level by `src/sg/kit/hud.test.tsx`
  (`hud-options.fixture.tsx`, around line 371) and at Preview level by the
  real Preview panel probe in `gallery.test.tsx`.

## Requirement: style-only states are verified by style
- **WHEN** a state's difference is visual-only or semantics-only (`Button`
  focus ring, `Input`/`Textarea`/`PasswordInput` error edge, disabled
  semantics on `Toggle`/`Accordion`/`Pagination`/`Tree`/`AccordionParts`,
  `Calendar`/`DatePicker`/`TimeField`/`ColorPicker`/`Toolbar` disabled)
- **THEN** the difference is asserted through the resolved style or
  accessibility semantics signal, not forced into fake visible text.
  The dedicated probe pins the `Button` focus ring
  (`preview-button-ring` differs on `focus`, equal on `hover`) and the
  destructive error edge.

## Requirement: the guard fails on regressions
- **WHEN** `InlineConfirm`'s focus copy or `Textarea`'s filled-first variant
  order is reverted
- **THEN** the honesty audit fails with the exact pair name (negative-tested
  before commit).
