# BubbleReactions fix spec

## Requirement: reaction row does not overlap bubble or siblings
- **WHEN** a `BubbleReactions` row is rendered inside a `Bubble` followed by another sibling (e.g. `Sources`)
  **THEN** the row lays out in the bubble column (in flow), the bubble's measured height includes it, and the row's bounds do not intersect the following sibling's bounds.

## Requirement: reaction pill is readable
- **WHEN** a reaction with a label and count is rendered
  **THEN** the label is not clipped by the pill (pill height fits label line height plus padding), the row uses a single glass pane without nested double padding, and the active reaction shows the standard selected pane.

## Requirement: behaviour unchanged
- **WHEN** a reaction is pressed
  **THEN** `onToggle(id)` fires, accessibility name stays `"<label>, <count>"`, `selected` reflects `active`, and existing page/specimen interactions still pass.

## Requirement: alignment and wrapping follow the Bubble
- **WHEN** a `BubbleReactions` row has no `align` (including `side="top"`) inside a `Bubble align="end"`
  **THEN** the row aligns to the bubble's end, `side` only marks the upper-edge row and never changes alignment, and a `BubbleContent` without `align` follows the bubble's `align` when a wider reaction row widens the bubble column.
- **WHEN** a reaction row is wider than its clamped container
  **THEN** the pills wrap inside the row pane (buttons shrink, `flexWrap: "wrap"`) without running past the pane.
