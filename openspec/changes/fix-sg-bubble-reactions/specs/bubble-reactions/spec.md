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
