# Change: NativeShell appearance-toggle press quirk (issue #141 follow-up)

## Why

The issue #141 change (`fix-sg-native-titlebar-reactive-style`) snapshotted the
native title-bar height so a reactive `titleBar().height` read stopped
re-patching the `nsh/base` `TitleBar` host after mount, and recorded one
pre-existing trigger as a follow-up: toggling `NativeShell`'s built-in
appearance control (the 31 pt sun/moon circle / the sidebar's sun/moon button)
made its header slot buttons (`headerMeta`, `headerActions`, `toolbarLeading`,
`toolbarActions`) inert on native macOS, while `AppShell` survived the same
toggle. This change closes that follow-up.

Root cause (verified by instrumenting the render: `barFrame` ran twice after a
single toggle on base, once with the fix):

- `NativeShell`'s split title bar is built by `barFrame(testID, style, content,
  sidebar)`, called from the top-row JSX as
  `barFrame("native-toolbar-bar", toolbarBarStyle(), toolbar)` and
  `barFrame("native-sidebar-bar", sidebarBarStyle(), sidebarHeaderBar, true)`.
- `toolbarBarStyle()`/`sidebarBarStyle()` read scheme-reactive values
  (`toolbarFill()` → `colorScheme()` + `token()`; `sidebarFill()` →
  `nativeSidebarTint()` → `colorScheme()` + `token()`; `boxShadow` → `token()`).
  Evaluating them **eagerly at the call site** made the enclosing child effect
  of the top-row `insert(...)` track the appearance scheme.
- `nsh`'s `nsh:rt insert` (`insert_run` → `show`) is a render effect: when the
  scheme flips, it re-runs, calls `barFrame` again, and produces a **new**
  native `TitleBar` element (`component(TitleBar, {...})`) with the same
  `children` props object. `reconcile` matches by node identity, so it removes
  the old `TitleBar` node and inserts the new one. The `TitleBar` component's
  slots are re-bound to the new host, and the nested Rust-component buttons
  (the kit `Btn` wrapping `nsh/base` `Button`) lose press handling on native
  macOS (the same reactive-host-patch press-drop family as #141, but triggered
  by node replacement rather than a host style patch). Plain `View onPress`
  still works, as #141 found. The `sidebarBarStyle` for the sidebar pane is
  also eager (`railShown()`/`mica()`/`nativeGlass`/`token()`), so the sidebar's
  own `Collapse sidebar` button went inert on the same toggle.
- `AppShell` survived because its `barStyle()` style is passed inline to its
  `TitleBar` (`style={barStyle()}` in JSX) — the compiler emits
  `component(TitleBar, { get style() { return barStyle(); } })`, so the style
  is read by the component's own props effect and patched onto the mutable host
  (`Op::SetStyle`) without replacing the node. `UnifiedShell` survived because
  its bar style reads only layout values (`width`/`height`/`flex` from
  `sidebarWidth()`/`barHeight()`); its toggle/caption presses stayed live in
  headless probes at every breakpoint and width.
- The bug reproduced **headless** as well as on native macOS: a headless
  `nsh test` run fails the same way (`Log: none` after the toggle) on both nsh
  0.10.1 (`b799cb0`) and 0.11.0 (`02c8f4f`); the native reproduction was
  recorded on both versions as well. That means the press-drop is not
  macOS-AppKit-specific; it is the reactive node replacement of the native
  `TitleBar` host, and a headless regression test is therefore a real guard.

## What changes

- `src/sg/native-shell.tsx`: make `barFrame`'s style argument lazy —
  `style: () => object` — and read it inside the native `TitleBar` element
  (`style={style()}`). The two call sites pass the accessors themselves
  (`barFrame("native-sidebar-bar", sidebarBarStyle, sidebarHeaderBar, true)` /
  `barFrame("native-toolbar-bar", toolbarBarStyle, toolbar)`), not eager calls.
  The compiler then emits `component(TitleBar, { get style() { return
  toolbarBarStyle(); } })` (like `AppShell`), so a scheme flip patches the
  host style in place and the `TitleBar` node and its stable slot children
  stay mounted. The rendered light/dark fills, blur, hairline and Mica wash are
  unchanged (asserted by the existing `native-shell.test.tsx` style tests, plus
  a native/headless assertion that the bar fill still changes across the
  toggle). The terminal branch of `barFrame` keeps the same lazy style on its
  plain `View`.
- `src/sg/native-shell-header.test.tsx`: the existing slot-press regression
  now also presses the appearance toggle first and then asserts all four slot
  buttons still log, plus the sidebar `Collapse sidebar` / `Expand sidebar`
  controls (sidebar `TitleBar` pane) across the toggle, and toggles back from
  the collapsed toolbar controls. It runs headless and under
  `nsh test --target macos`; the fixture is unchanged
  (`src/sg/native-shell-header.fixture.tsx`).
- `scripts/check-kit-contracts.mjs`: new rule (j) — the NativeShell split-bar
  style stays lazy: `barFrame` takes a `style: () => object` accessor, reads it
  inside the native `TitleBar` (`style={style()}`), and both split-bar call
  sites pass the `sidebarBarStyle`/`toolbarBarStyle` accessors, never eager
  `sidebarBarStyle()`/`toolbarBarStyle()` calls. 5 new self-test probes; 181 →
  186 self-checks (202 after rebasing on the AI a11y follow-up).
- OpenSpec change `fix-sg-native-shell-appearance-quirk` (this directory,
  unarchived).
- Docs: AGENTS.md (the #141 bullet: the appearance-toggle quirk is fixed, with
  the lazy `barFrame` contract and rule (j) counts); INTEGRATION.md (the
  "Bar height is snapshotted at mount" section gains the lazy bar-frame
  paragraph; the migration note's recorded-limitation sentence says the quirk
  is fixed in the next release; frozen `sg-v2.2.0` notes untouched); README ×12
  test counts (525 tests in 58 files).

## Non-goals

- No public API, component, theme-token or runtime change.
- No change to `AppShell`, `UnifiedShell` or the kit `TitleBar` — their bar
  styles already pass through a component props getter (AppShell, kit) or read
  only layout values (UnifiedShell); widening rule (j) to them is not needed
  and the #141 rule (i) snapshot stays untouched (no regression on
  `barHeightInitial` / the single `titleBar().height` read).
- No change to the appearance toggle's behaviour or labels, no new
  `ShellLabels` keys, no i18n change.
- No version bump, release tag or PR (MainAgent opens the PR).

## Evidence

- Headless (`nsh test`, 0.11.0 `02c8f4f`): base fails
  `native-shell-header.test.tsx` on the toggle step (`expected false to be
  true`, on screen `Log: none`); fixed passes (2 tests).
- Native macOS (`nsh test --target macos`): base fails on nsh 0.11.0
  (`02c8f4f`) and on nsh 0.10.1 (`b799cb0`, full dist
  `/tmp/nsh0101-dist/nsh/bin/nsh`); fixed passes both (2 tests each; the
  earlier #141 test also stays green).
- `nsh check` clean; `nsh test .` 525 tests in 58 files pass; `nsh build`
  green; all repository gates + `--self-test` green (contract self-checks 202 on the rebased branch, 186 before the AI a11y follow-up merge).

## Success criteria

- Toggling the appearance control in `NativeShell` leaves all header slot
  buttons and the sidebar collapse/expand controls responsive, headless and on
  native macOS (nsh 0.10.1 and 0.11.0).
- The bar fill/blur/hairline/Mica wash in light and dark is unchanged
  (existing style assertions pass without edits).
- `check-kit-contracts.mjs` fails if the `barFrame` style is eager again
  (`--self-test` proves each probe; 202 checks on the rebased branch).
- #141 contract rule (i) still passes unchanged (bar-height snapshot in all
  three shells and the kit `TitleBar`, exactly one `titleBar().height` read).
