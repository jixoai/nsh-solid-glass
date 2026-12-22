# Consumer components spec (issue #135)

## Requirement: Item row family
- **WHEN** a consumer renders `Item` with a title and optional description,
  leading node or icon tile, and trailing slot
- **THEN** the row is a `role="button"` press target on `corners(R.control)`
  that reports `accessibilityState={{ selected, disabled }}`, wears the shared
  hover pane, press and `selected()` pane, transitions with
  `motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity")`,
  dims once to 0.55 while disabled, refuses presses while disabled, and fires
  `onPress` otherwise.
- **WHEN** rows are placed in `ItemGroup` (optional muted heading) with
  `ItemSeparator` between them
- **THEN** the group stacks them with the shared heading recipe
  (`role="group"`, heading `role="header"` level 3) and the separator is a
  `token("border")` hairline.

## Requirement: Listbox single and multiple selection
- **WHEN** a consumer renders `Listbox` with `items`, `value`, `onChange` and
  `accessibilityLabel`
- **THEN** the root exposes `role="listbox"` with `accessibilityLabel` and
  `accessibilityState={{ disabled }}`, each option exposes `role="option"`
  with `accessibilityLabel` and `accessibilityState={{ selected, disabled }}`,
  and adjacent items sharing `group` show under one muted heading.
- **WHEN** an option has focus
- **THEN** ArrowDown/ArrowUp move focus between enabled options (clamped at
  the first/last, no wrapping; disabled options skipped), Home/End jump to the
  first/last enabled option, and Enter/Space select the focused option —
  single mode calls `onChange(id)`, multiple mode calls `onChange(nextArray)`
  toggling the id. Pressing an option selects it and keeps focus.
- **WHEN** the focused or chosen option is rendered
- **THEN** the focused option wears the shared `selected()` pane, a chosen
  option keeps it and shows a check mark, and a disabled list or option
  refuses presses (disabled list goldens an empty state via `empty`).

## Requirement: Status
- **WHEN** a consumer renders `Status` with a label, tone and optional detail
- **THEN** it exposes `role="status"` with `accessibilityLabel` defaulting to
  the label, draws the shared `Dot` (decorative) in the tone ink plus a 13/12.5
  pt label and 11.5 pt muted detail, and the `busy` tone reports
  `accessibilityState={{ busy: true }}` with a polite live region; there is no
  animation loop.

## Requirement: PasswordInput
- **WHEN** a consumer renders `PasswordInput`
- **THEN** it is the kit `Input` with `masked={!revealed()}` and an eye/eye-off
  `IconButton` in the trailing slot whose label switches between
  `labels.reveal ?? "Show password"` and `labels.hide ?? "Hide password"`,
  whose `accessibilityState.selected` follows the revealed state, and which
  keeps typing working after reveal; `error`/`invalid` pass through `Input` and
  the error line renders under the field.

## Requirement: PageHeader
- **WHEN** a consumer renders `PageHeader` with title, description, eyebrow,
  leading node and actions
- **THEN** it is a pure layout wrapper whose title is a 22 pt bold
  `role="header"` level-1 heading, and whose `containerQuery` measure keeps
  the actions on the title row when wide and stacks them below the title block
  under 520 pt.

## Requirement: InputGroup inline orientation
- **WHEN** `InputGroup` is rendered without `orientation` or with
  `orientation="stacked"`
- **THEN** it keeps the composer frame (padding 8, gap 7, column, block
  addons with a 26 pt strip) exactly as before.
- **WHEN** `InputGroup` is rendered with `orientation="inline"`
- **THEN** it is the single-line form frame — one 36 pt row (gap 8,
  paddingHorizontal 11) on the same field surface, rim, focus-within edge and
  0.55 disabled fade — with a borderless 34 pt / 14 pt inner input,
  `InputGroupAddon align="inline-start"` before the input and `inline-end`
  after it as non-shrinking attachments (no 26 pt strip, 6 pt gap), and block
  alignments unchanged.

## Requirement: MenuSectionHeading
- **WHEN** `MenuSectionHeading` is rendered (standalone or as a Menu /
  DropdownMenu / ContextMenu child)
- **THEN** it is a non-focusable muted small-caps `role="header"` level-3 row
  (10.5 pt, weight 600, letterSpacing 0.5, `token("muted-foreground")`, padding
  9/8/3) that renders between items without becoming a menu item.
