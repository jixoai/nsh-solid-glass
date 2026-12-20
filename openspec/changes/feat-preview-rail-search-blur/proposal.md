# Change: preview rail search overlay and progressive edge blur

## Why

The Components Preview search sat in a separate toolbar row above both columns,
detached from the component list it filters, and the left component list was a
plain `Scroll` with no progressive edge treatment. Owner asked to integrate the
search directly into the preview's own left component list as an overlay on its
scroll list, and to enable progressive blur scrolling support for that list.

## What Changes

- Move the search field (with the live result count and clear control) into a
  top overlay anchored inside the wide left rail; the rail's `Scroll` spans the
  rail from its top edge with content top padding clearing the overlay, and
  bottom padding clearing the bottom ramp.
- Measure the rail scroll's viewport/content heights and offset; mount top and
  bottom `ProgressiveBlur` ramps via `sidebarRampFor` + `buildRows` (auto mode,
  native/fallback paint), matching the sidebar scroll-edge behavior.
- Remove the separate global search row; in the narrow layout keep the search
  field above the component `Select` picker.
- Keep the result count visible in the search field trailing content and keep
  the clear action accessible while a query is present; add short search
  placeholder copy in en/zh-CN.
- Add panel tests for overlay geometry, ramp visibility at top/middle/end of
  scroll, and the narrow layout; document the panel behavior in
  `src/preview/README.md`.

## Impact

Demo-only change in `src/preview/**` and preview locales; public `src/sg/**`
surface, theme, motion and runtime pins are unchanged.
