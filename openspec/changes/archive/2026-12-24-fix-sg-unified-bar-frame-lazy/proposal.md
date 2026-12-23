# Change: UnifiedShell lazy bar-frame style (issue #141 resize follow-up)

## Why

The issue #141 change (`fix-sg-native-titlebar-reactive-style`) snapshotted the
native title-bar height so a reactive `titleBar().height` read stopped
re-patching the `nsh/base` `TitleBar` host after mount. The NativeShell
appearance-toggle follow-up (`fix-sg-native-shell-appearance-quirk`) made the
split-bar style lazy so a scheme flip patches the host style in place instead of
replacing the native `TitleBar` node. That change recorded one remaining
boundary: **UnifiedShell's** bar frame evaluated its style eagerly at the
`barFrame` call site.

Root cause (verified by tracing the headless commits during a width change):

- `UnifiedShell` built its two floating bar panes through
  `barFrame(testID, style: object, content)` with
  `barFrame("unified-sidebar-bar", { width: sidebarWidth(), height: barHeight() }, sidebarBar())`
  and `barFrame("unified-main-bar", { flex: 1, height: barHeight() }, mainBar())`.
- `sidebarWidth()` reads the reactive `windowSize().width` (and `insets().left`),
  and `narrow()`/`overlay()` read `windowSize().width` too. Evaluating the
  style object **eagerly at the call site** made the enclosing `<View
  testID="unified-controls">` child effect of the bar panes track `windowSize()`.
- On `setViewport` (a resized window), that effect re-ran and produced a **new**
  native `TitleBar` element with the same slot children. `reconcile` matches by
  node identity, so it removed the old `TitleBar` node and inserted a new one
  (`Remove { id: 126 }` — the `unified-sidebar-bar` host — then `Create`/`Insert`
  for the replacement, +2 commits and +71 mount items for a 1280 → 1100 resize
  that should only re-layout). On the base tree the sidebar pane node was
  recreated and its slot children re-parented.
- `AppShell`'s `style={barStyle()}` and the kit `TitleBar`'s
  `style={[titleBarStyle(barHeight()), props.style ?? {}]}` are passed inline in
  JSX, so the compiler emits a props getter and the component patches the host
  style in place; they were not changed.
- The narrow-breakpoint resize (1280 → 700) and the sidebar-width clamp resize
  (300 → 250) also recreate the sidebar pane under the base tree; with the lazy
  accessor the bar hosts stay mounted and the host style is patched in place
  (`Op::SetStyle`), the same mechanism as the NativeShell fix.
- Headless regression: the `unified-shell-header.test.tsx` bar-host test
  fails on the base tree (2 commits where 1 is expected for a 1280 → 1100
  resize) and passes with the fix. The press checks remain green on the base
  headless build for the tested widths (nsh 0.11.0 renders the plain
  `TitleBar` host as a `View` headless, so the nested Rust-component press drop
  that #141/#146 saw on native macOS was not reproduced headless here); the
  node-replacement guard is the headless proof, and the same tests pass under
  `nsh test --target macos` as well.

## What changes

- `src/sg/unified-shell.tsx`: make `barFrame`'s style argument lazy —
  `style: () => object` — and read it inside the native `TitleBar` element and
  its terminal `View` branch (`style={style()}`). Both call sites pass accessors:
  `() => ({ width: sidebarWidth(), height: barHeight() })` and
  `() => ({ flex: 1, height: barHeight() })`. `sidebarPanel`'s own style keeps
  reading `sidebarWidth()` as before (the `.style` prop is already a getter on
  the `View`), and `barHeightInitial` / rule (i) are untouched.
- `src/sg/unified-shell-header.fixture.tsx` + `src/sg/unified-shell-header.test.tsx`:
  a minimal fixture with real `Btn` slots (`toolbarLeading`, `headerMeta`,
  `headerActions`, `sidebarHeader`) and four headless regression tests — the
  wide layout presses, a 1280 → 1100 resize asserts one commit (no `TitleBar`
  node rebuild) and presses all slots + the sidebar toggle, resizes across the
  760 pt narrow breakpoint (1280 → 700 → 1280, plus collapsed/expanded toggle),
  and the sidebarWidth clamp (300 → 250). The commit-count probe skips itself
  on `--target` (headless-only `workCounts`), while the press checks run
  headless and under `nsh test --target macos`. No `modules` stand-ins.
- `scripts/check-kit-contracts.mjs`: rule (j) now also enforces UnifiedShell —
  lazy `barFrame` signature `(testID: string, style: () => object, content:
  JSX.Element)`, `style={style()}` in both the `TitleBar` and terminal `View`
  branches, no eager `{` style object at either call site, and both call sites
  pass lazy accessors (`() => ({ width: sidebarWidth(), height: barHeight() })`
  and `() => ({ flex: 1, height: barHeight() })`). 6 new self-test probes;
  202 → 208 self-checks.
- OpenSpec change `fix-sg-unified-bar-frame-lazy` (this directory, unarchived).
- Docs: AGENTS.md (#141 bullet + rule (j) and self-check counts, counts
  568 tests / 61 files); INTEGRATION.md (bar-style section gains the
  UnifiedShell lazy bar-frame paragraph, the residual-limitation sentence says
  the UnifiedShell resize boundary is fixed in the next release, migration note
  wording updated without a tag, frozen `sg-v2.2.0` notes untouched); README ×12
  counts (568 tests / 61 files).

## Non-goals

- No public API, component, theme-token or runtime change.
- No change to `AppShell` or the kit `TitleBar` (their bar styles already pass
  through a component props getter; verified compiling to `get style()`, so a
  `windowSize`-driven change patches in place). No change to NativeShell.
- No change to the appearance toggle, `ShellLabels` or i18n.
- No version bump, release tag or PR (MainAgent opens the PR).

## Evidence

- Headless (`nsh test`, nsh 0.11.0 `02c8f4f`): base fails the bar-host test
  (`expected 2 to be 1` commits on a 1280 → 1100 resize; trace shows
  `Remove { id: 126 }` and a new `Create`/`Insert` of the sidebar bar pane);
  fixed passes all 4 tests (`568 tests: 568 passed` full suite).
- Native macOS (`nsh test --target macos`): the 4 tests pass on the fixed tree
  (the press checks also passed on the base tree on native macOS in this
  environment; the headless commit-count guard is the reproduction).
- `nsh check` clean; `nsh build` green; all repository gates + `--self-test`
  green (contract self-checks 208).
- Contract gate red on the base `unified-shell.tsx` (4 problems reported) and
  green with the fix.

## Success criteria

- Resizing UnifiedShell patches the native `TitleBar` host style in place; the
  bar nodes stay mounted and slot presses / sidebar toggle keep working across
  the desktop, narrow-breakpoint and sidebarWidth-clamp widths, headless and
  under `nsh test --target macos`.
- `check-kit-contracts.mjs` fails if UnifiedShell's `barFrame` style is eager
  again (`--self-test` proves each probe; 208 checks).
- Issue #141 rule (i) still passes unchanged (bar-height snapshot in all three
  shells and the kit `TitleBar`, exactly one `titleBar().height` read).
