# Collapsible face spec (external issue #713 Q7)

## Requirement: framed default is one card face with a concentric row
- **WHEN** `Collapsible` renders without `variant`
  **THEN** it is `variant="framed"`: the root is one `panel()` face
  (14 pt continuous corners, panel finish) with `padding` 6, and the trigger
  row is inset inside it with `concentric(R.card, 6)` = 8 pt corners and no
  ring, border or background of its own.

## Requirement: bare adds no face for embedding
- **WHEN** `Collapsible` renders with `variant="bare"`
  **THEN** the root spreads no `panel()`, has no padding, no shadow, no
  background and no corner radius, and the trigger row takes the control radius
  `R.control` (11); a caller `Card` provides the only outer face.

## Requirement: API, a11y and motion are unchanged
- **WHEN** either variant renders
  **THEN** all stored props (`open`, `onOpenChange`, `title`, `description`,
  `icon`, `disabled`, `reveal`, `children`, `accessibilityLabel`, `testID`,
  `style`) behave as before, the trigger is `role="button"` with
  `accessibilityState={{ expanded, disabled }}`, the content region stays
  mounted and the motion vocabulary is unchanged; no theme, motion, runtime or
  version changes.
