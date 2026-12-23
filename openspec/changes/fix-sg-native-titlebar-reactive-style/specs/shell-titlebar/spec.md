# Shell TitleBar height snapshot spec (issue #141)

## Requirement: native `TitleBar` host style is non-reactive in the bar height
- **WHEN** `AppShell`, `NativeShell` or `UnifiedShell` renders its native
  `nsh/base` `TitleBar` panes
- **THEN** the bar height passed to the `TitleBar` host style comes from a
  body-level snapshot (`const barHeightInitial = platform.idiom === "terminal"
  ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height,
  insets().top); const barHeight = () => barHeightInitial`) and never from a
  reactive `titleBar().height` read inside a style function.
- **WHEN** the kit `TitleBar` (`src/sg/kit/layout.tsx`) renders
- **THEN** it snapshots `titleBar().height` once (`barHeightInitial`) and passes
  the number into `titleBarStyle(height)`, not a reactive read inside the style
  binding.
- **WHEN** `scripts/check-kit-contracts.mjs` scans the three shell sources and
  the kit `TitleBar`
- **THEN** each must contain the `barHeightInitial` snapshot and the
  `barHeight = () => barHeightInitial` accessor and must read
  `titleBar().height` exactly once; a reactive read inside a style function
  fails the gate (`--self-test` proves the base red / fix green cases).

## Requirement: header slot buttons keep their presses
- **WHEN** a consumer puts real Rust-component buttons (`Btn`/`IconButton` etc.)
  in `NativeShell`'s `toolbarLeading`, `toolbarActions`, `headerMeta` or
  `headerActions` slots
- **THEN** each press fires its handler headless and on native macOS
  (`nsh test --target macos`), proven by
  `src/sg/native-shell-header.fixture.tsx` + `src/sg/native-shell-header.test.tsx`.
- **WHEN** the native macOS test runs on the unfixed tree
- **THEN** it fails (slot buttons inert, `Log: none`), so the test is a real
  regression guard for issue #141.

## Requirement: honest trade-off
- **WHEN** the window's system title-bar area changes after mount (macOS full
  screen) or the top safe area changes (a rotation)
- **THEN** the shell's own bar height stays at its mount-time snapshot; the
  native `nsh/base` `TitleBar` still reflows its own control insets/padding
  from the current window's controls. This limitation is documented in the
  shell comments, AGENTS.md and INTEGRATION.md's shell section.

## Requirement: pre-existing appearance-toggle quirk is recorded, not hidden
- **WHEN** a `NativeShell` user presses its appearance toggle on native macOS
  (nsh 0.10.1)
- **THEN** its slot buttons become inert after the scheme flip; this also
  happens on the unfixed base and is independent of the `titleBar()` height
  read. It is recorded in the change proposal as a follow-up (upstream nsh
  reactive host style patch or a separate change); `AppShell` survives the same
  toggle, and the new native regression test does not toggle appearance.
