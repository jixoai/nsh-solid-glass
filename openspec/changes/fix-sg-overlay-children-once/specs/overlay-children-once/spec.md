# Overlay children-once spec

## Requirement: Dialog and Sheet build children once and stay reactive

- **WHEN** a `Dialog` (including `ConfirmDialog`/`AlertDialog`) or `Sheet` opens
  with lazy `children`
- **THEN** the child subtree is constructed once and its mount effects run once
  for that open, not twice.
- **WHEN** the overlay is closed and opened again
- **THEN** the child subtree is constructed once for the new open; a mount
  counter reads 2 after the second open, never 4.
- **WHEN** the overlay stays open and a signal read inside its `children`
  changes (for example a ternary in the children getter or a signal read by a
  child)
- **THEN** the rendered child updates (child A to child B), not frozen on the
  first read.
- **WHEN** `Dialog`'s `maxHeight` switches between capped and uncapped while open
- **THEN** the body moves between the scroll and plain branches and keeps its
  reactive update.

## Requirement: Marker, TurnStatus, code/marker/reasoning/tag/choice/table children keep the same rule

- **WHEN** those components render children, string or element
- **THEN** the guard and the render share one reactive `computed` read of the
  lazy children prop, so a stateful child is constructed once per render/open
  and signal-dependent children stay reactive.
