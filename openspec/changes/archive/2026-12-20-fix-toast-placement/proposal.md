# Change: Make toast placement controls actually move the toast

## Why

The owner reports that the notification/toast demo lists many placements but
pressing them has no effect. Placement controls must visibly move the toast
with every placement (top/bottom/center/left/right corners and edges), both in
the Kit demo and Components Preview if present.

## What Changes

- Reproduce the reported click failure in the real browser/headless test (Kit
  overlays + Preview Toast / ToastViewport demo), identify whether the cause is
  the placement picker wiring, `ToastViewport` alignment/stack placement, or an
  overlay intercepting presses, and fix the component/demo at the source.
- Keep the eight placements mapped correctly (`topLeft`, `topCenter`,
  `topRight`, `leftCenter`, `rightCenter`, `bottomLeft`, `bottomCenter`,
  `bottomRight`); a press on a placement button changes the selected state and
  the toast viewport alignment/position immediately (when shown and after
  showing).
- Add a headless regression test that presses multiple placement controls and
  asserts the viewport/toast frame moves to the matching edge/alignment, plus a
  contract rule if there is a mapping/regression pattern worth pinning.
- Visual web acceptance screenshots of at least corner vs edge placements.

## Impact

- Bugfix in kit/demo wiring; no public API or theme change. Ships with
  `sg-v1.7.0`.
