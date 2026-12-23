# Shell title bar UnifiedShell lazy bar-frame spec (issue #141 resize follow-up)

## Requirement: UnifiedShell bar-frame style stays lazy
- **WHEN** `UnifiedShell` renders its floating native control bar panes through
  `barFrame`
- **THEN** the style is passed as an accessor (`barFrame(testID, style: () =>
  object, content)`), read inside the native `TitleBar` element and the
  terminal `View` branch (`style={style()}`), and the two call sites pass
  accessors (`() => ({ width: sidebarWidth(), height: barHeight() })` and
  `() => ({ flex: 1, height: barHeight() })`), never an eagerly evaluated
  `{ width: ... }` / `{ flex: 1, ... }` object.
- **WHEN** the window is resized (a reactive `windowSize()` change read through
  `sidebarWidth()`/`narrow()`)
- **THEN** the bar surface and widths still follow the new size, but the
  `TitleBar` host node and its stable slot children stay mounted (the style is
  patched in place through the component props effect, as in `AppShell` and
  NativeShell). A 1280 → 1100 resize commits once, not twice with a new node.
- **WHEN** `scripts/check-kit-contracts.mjs` scans `src/sg/unified-shell.tsx`
- **THEN** an eager style argument or an eagerly passed style object fails the
  gate (rule (j); `--self-test` proves the base red / fix green cases).

## Requirement: header slot buttons and sidebar toggle survive resizes
- **WHEN** a `UnifiedShell` user resizes the window across the desktop width
  changes, across the 760 pt narrow breakpoint (drawer/overlay sidebar) and
  down to the sidebarWidth clamp
- **THEN** the `toolbarLeading`/`headerMeta`/`headerActions`/`sidebarHeader`
  buttons and the sidebar `Collapse sidebar`/`Expand sidebar` controls keep
  firing, headless and under `nsh test --target macos`, proven by
  `src/sg/unified-shell-header.fixture.tsx` + `src/sg/unified-shell-header.test.tsx`.
- **WHEN** the headless test runs on the unfixed tree
- **THEN** the bar-host test fails (`expected 2 to be 1` commits on the wide
  resize) with the trace showing the `TitleBar` sidebar pane removed and
  recreated, so it is a real regression guard.

## Requirement: issue #141 height snapshot is not regressed
- **WHEN** the change lands
- **THEN** all three shells and the kit `TitleBar` still snapshot
  `titleBar().height` once in `barHeightInitial` and expose
  `const barHeight = () => barHeightInitial` (rule (i) unchanged; exactly one
  `titleBar().height` read per file).

## Requirement: the recorded boundary is marked fixed
- **WHEN** a reader checks the #141 snapshot docs and migration notes
- **THEN** the residual-limitation sentence says the UnifiedShell resize/width
  boundary is fixed in the next release via the lazy `barFrame` style;
  frozen `sg-v2.2.0` notes are not edited.
