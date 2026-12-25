# Segmented radio semantics spec (issue #33 recorded limitation)

## Requirement: Segmented is a radio group
- **WHEN** `Segmented` renders with `accessibilityLabel`
  **THEN** its root is `role="radiogroup"` named by that label, and each segment
  is `role="radio"` named by its label with `checked` true for the current value.
- **WHEN** `Segmented` has a disabled item
  **THEN** that segment reports `disabled` and refuses presses; the group still
  reports the other segments.
- **WHEN** the user presses a segment
  **THEN** `onChange(id)` reports the new id and the checked segment follows
  `value`.

## Requirement: keyboard follows the radio-group pattern
- **WHEN** Tab enters the group
  **THEN** focus lands on the checked segment (or the first enabled segment).
- **WHEN** the focused segment is one of the group and the user presses Left or
  Right
  **THEN** focus moves to the previous/next enabled segment (wrapping) and
  `onChange` reports its id; disabled segments are skipped.
- **WHEN** Space is pressed on a focused segment
  **THEN** that segment is checked (base `RadioGroup` contract, verified in
  review probes; a checked focused radio reports nothing on Space).

## Requirement: look and API unchanged, no tab semantics
- **WHEN** `Segmented` renders
  **THEN** it keeps the glass well and clear-glass selected pane styling
  (`well()`, `selected()`, concentric corners) and the look unchanged on
  desktop/web/mobile (TUI draws the base radio `[●]`/`[ ]` marker), the same
  `SegmentedProps` surface and no `tablist`/`tab` roles.

## Requirement: no public API or theme change
- **WHEN** this change lands
  **THEN** `SegmentedProps` stays unchanged (no new required prop), `theme`,
  motion, runtime pin and version are unchanged; only the navigation module,
  contract gate script (`scripts/check-kit-contracts.mjs`), tests and docs
  change.
