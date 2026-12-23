# Shell title bar NativeShell appearance-toggle spec (issue #141 follow-up)

## Requirement: NativeShell split-bar style stays lazy
- **WHEN** `NativeShell` renders its native `TitleBar` bar panes through
  `barFrame`
- **THEN** the style is passed as an accessor (`barFrame(testID, style: () =>
  object, content, sidebar)`), read inside the native `TitleBar` element
  (`style={style()}`), and the two call sites pass `sidebarBarStyle` /
  `toolbarBarStyle` themselves rather than calling them eagerly.
- **WHEN** the appearance scheme flips (the built-in toggle calls
  `setColorScheme`)
- **THEN** the bar surface still updates to the new light/dark fill, blur,
  hairline and Mica wash, but the `TitleBar` host node and its stable slot
  children stay mounted (the style is patched in place through the component
  props effect, as in `AppShell`).
- **WHEN** `scripts/check-kit-contracts.mjs` scans `src/sg/native-shell.tsx`
- **THEN** an eager style argument or an eagerly called bar style fails the
  gate (rule (j); `--self-test` proves the base red / fix green cases).

## Requirement: header slot buttons and sidebar controls survive the toggle
- **WHEN** a `NativeShell` user presses its appearance toggle (sun/moon)
- **THEN** the header slot buttons (`toolbarLeading`, `toolbarActions`,
  `headerMeta`, `headerActions`) and the sidebar `Collapse sidebar` /
  `Expand sidebar` controls keep firing their handlers, headless and on native
  macOS (`nsh test --target macos`), proven by
  `src/sg/native-shell-header.fixture.tsx` +
  `src/sg/native-shell-header.test.tsx` (toggle step added).
- **WHEN** the native macOS test runs on the unfixed tree
- **THEN** it fails after the toggle (`Log: none`) on nsh 0.10.1 and 0.11.0,
  so it is a real regression guard, like the #141 test.

## Requirement: issue #141 height snapshot is not regressed
- **WHEN** the change lands
- **THEN** all three shells and the kit `TitleBar` still snapshot
  `titleBar().height` once in `barHeightInitial` and expose
  `const barHeight = () => barHeightInitial` (rule (i) unchanged; exactly one
  `titleBar().height` read per file).

## Requirement: the recorded quirk is marked fixed
- **WHEN** a reader checks the #141 snapshot docs and migration notes
- **THEN** the previous "toggling `NativeShell`'s appearance control makes its
  slot buttons inert (pre-existing, scheme-reactive host style)" sentence
  says the quirk is fixed in the next release via the lazy `barFrame` style;
  frozen `sg-v2.2.0` notes are not edited.
