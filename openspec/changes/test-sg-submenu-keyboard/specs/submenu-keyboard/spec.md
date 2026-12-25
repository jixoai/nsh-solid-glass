# Submenu keyboard routing spec (issue #33 recorded limitation re-verification)

## Requirement: the default Glass Submenu trigger is reachable by keyboard in a Menu
- **WHEN** `Menu` is open and the user presses Down through its rows
  **THEN** the roving focus reaches the kit `Submenu` trigger row
  (`role="menuitem"`, `expanded` false) after the other rows, and arrow keys
  wrap through the menu's rows.
- **WHEN** the Submenu trigger has focus and the user presses Right or Space
  **THEN** the submenu opens: the trigger reports `expanded` true and its child
  rows are shown; Right again keeps it open.
- **WHEN** the submenu is open and the user presses Down then Enter on a child
  row
  **THEN** the child's `onSelect` reports and the menu closes.
- **WHEN** the submenu is open and the user presses Left
  **THEN** only the submenu closes (`expanded` false, child rows hidden) and
  the parent menu stays open.
- **WHEN** the user presses Escape
  **THEN** the menu closes.

## Requirement: the verification is pinned in a live test
- **WHEN** `nsh test` runs `src/sg/kit/overlay-a11y.test.tsx`
  **THEN** the sibling test `Menu and Submenu keyboard: arrows reach the
  submenu trigger, Right/Space opens, Enter picks a child, Left closes the
  level, Escape closes the menu` (existing `Menu, Submenu and
  MenuSectionHeading` test unchanged) drives the keyboard path above through
  the existing fixture's accessibility tree and log readout (no style
  assertions).

## Requirement: no public or theme change
- **WHEN** this change lands
- **THEN** `src/sg/**` source (other than the test file) and
  `theme/solid-glass.json`, motion, runtime pin and version stay unchanged
  (test/docs-only).
