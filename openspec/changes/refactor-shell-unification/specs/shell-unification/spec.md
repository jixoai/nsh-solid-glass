# Shell unification spec

- **WHEN** reading INTEGRATION "Which layout"
- **THEN** the three shells are described by one decision matrix (AppShell =
  Glass Shell / Floating Canvas, NativeShell = Native Vibrancy, UnifiedShell =
  Unified Toolbar), with shared props vs skin-specific props listed and one
  minimal example each.
- **WHEN** the three shells implement shared behavior (sidebar measurement +
  ramp rows, selected pane, brand mark, appearance control, floating canvas
  frame + panels, content scroll + PageStack, status area)
- **THEN** that logic lives once in `src/sg/shell-core.tsx` (or equivalent
  shared module) and the three layout files delegate to it rather than
  duplicating it.
- **WHEN** a prop exists on more than one shell (contentMode, status, collapse
  callbacks, labels, sidebarBlur family, floatingCanvas/floatingPanels where
  supported)
- **THEN** it has the same name and semantics across those shells; any prop
  that is intentionally skin-specific is marked in the matrix with the reason.
- **WHEN** a consumer pins the new release
- **THEN** every removed/renamed prop is listed in INTEGRATION migration notes
  with the replacement.
- **WHEN** the demo and Preview run
- **THEN** all existing shell behavior tests pass (updated for renamed props),
  the Preview deep links keep working, and the full gate suite (nsh check/test/
  build, scripts/check-*.mjs, lint-solid-glass) is clean.
