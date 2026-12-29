# Collapsible face spec (external issue #713 Q7)

## ADDED Requirements

### Requirement: framed default is one card face with a concentric row

`Collapsible` without `variant` MUST render `variant="framed"`: the root is one
`panel()` face (14 pt continuous corners, panel finish) with `padding` 6, and the
trigger row is inset inside it with `concentric(R.card, 6)` = 8 pt corners and
no ring, border or background of its own.

#### Scenario: default framed face
- **WHEN** `Collapsible` renders without `variant`
- **THEN** the root spreads one `panel()` with `padding: COLLAPSIBLE_FRAME_INSET`
- **AND** the trigger row uses `concentric(R.card, COLLAPSIBLE_FRAME_INSET)` and paints no ring or background

### Requirement: bare adds no face for embedding

`Collapsible` with `variant="bare"` MUST add no outer face: the root spreads no
`panel()`, has no padding, shadow, background or corner radius, and the trigger
row uses the control radius `R.control` (11). A caller `Card` provides the only
outer face.

#### Scenario: embedded bare face
- **WHEN** `Collapsible` renders with `variant="bare"` inside a caller `Card`
- **THEN** the root has no `panel()`, padding, shadow, background or radius
- **AND** only the Card's outer face is drawn (one border layer)

### Requirement: API, a11y and motion are unchanged

Both variants MUST keep every existing prop (`open`, `onOpenChange`, `title`,
`description`, `icon`, `disabled`, `reveal`, `children`, `accessibilityLabel`,
`testID`, `style`), the `role="button"` trigger with
`accessibilityState={{ expanded, disabled }}`, the mounted content region and
the motion vocabulary; no theme, motion, runtime or version change.

#### Scenario: existing props and states behave as before
- **WHEN** either variant renders
- **THEN** the stored props, expanded/disabled state, mounted content and motion are unchanged
