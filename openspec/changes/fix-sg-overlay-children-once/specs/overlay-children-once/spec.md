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

## Requirement: A closed disclosure constructs no children and disposes them on close

- **WHEN** `Reasoning` or `TurnStatus` is closed with lazy `children`
- **THEN** it constructs none of them and runs none of their effects (mounts
  0, cleanups 0); a signal those children read, written while closed, constructs
  nothing.
- **WHEN** it opens
- **THEN** the children are constructed once for that open (mounts 1, cleanups
  0) and stay reactive to signals while open without being rebuilt.
- **WHEN** it closes
- **THEN** the children are disposed (cleanups 1) and a reopen constructs them
  once again (mounts 2).

## Requirement: Dialog and Sheet footers build once per open and dispose on close

- **WHEN** a `Dialog` or `Sheet` with a lazy `footer` is closed
- **THEN** the footer child is not constructed (mounts 0, cleanups 0).
- **WHEN** it opens
- **THEN** the footer child is constructed once for that open (mounts 1,
  cleanups 0), not twice from a guard plus render.
- **WHEN** it closes and opens again
- **THEN** the first footer is disposed (cleanups 1) and the second opening
  constructs one footer (mounts 2), never an eager closed mount.

## Requirement: Always-mounted Marker, code/marker/tag/choice/table children keep the same rule

- **WHEN** those components render children, string or element
- **THEN** the guard and the render share one reactive `computed` read of the
  lazy children prop, so a stateful child is constructed once per render/open
  and signal-dependent children stay reactive.
- **WHEN** a gated slot is absent or a wrapper leaves the tree
- **THEN** the slot's lazy child is constructed no times while absent and its
  cleanup runs when the wrapper is disposed; the legacy `Marker` variant never
  constructs children it does not render.
