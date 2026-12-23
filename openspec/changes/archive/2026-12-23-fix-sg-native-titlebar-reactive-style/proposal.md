# Change: native TitleBar height snapshot (issue #141)

## Why

A consumer app on `sg-v2.2.0` + nsh `0.10.1` (`b799cb0`; also nightly
`58f2f64`) reported that every top-right button in `NativeShell`'s
`headerMeta` / `headerActions` / `toolbarLeading` / `toolbarActions` slots is
inert on native macOS (AppKit, `nsh test --target macos`), while presses work
headless and in the TUI and plain `View onPress` in the same slot still fires.

Root cause: the shells' bar height was computed inside a style function:

```ts
const barHeight = () =>
  platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, insets().top);
```

`titleBar()` is a reactive `nsh/desktop` memo that settles after mount. The
native `nsh/base` `TitleBar` host therefore received a reactive style patch
after mount, and in nsh `0.10.1` (and nightly `58f2f64`) that patch drops press
handling for every nested Rust-component button (`nsh/base` `Button`, the kit
`IconButton`, etc.) inside its slots. The consumer bisect showed `TitleBar`
style with literal height works, `44 + titleBar().height` fails, `44 +
insets().top` works, and a reactive signal (not `titleBar()`) in a standalone
shell works. `longbridge/nsh` `3adf71b3e` (#6877, in 0.11.0) is not
sufficient: nsh 0.11.0 (`02c8f4f`) still fails this repo's fixture on base.

The same reactive `titleBar()` read sat in all three public shells beside
`NativeShell` (`src/sg/layout.tsx` `AppShell` `barStyle()`,
`src/sg/unified-shell.tsx` `UnifiedShell` bar panes) and in the standalone kit
`TitleBar` (`src/sg/kit/layout.tsx` `titleBarStyle()`), so all of them passed a
reactive style to the native `TitleBar` host.

## What changes

- `src/sg/native-shell.tsx`, `src/sg/layout.tsx`, `src/sg/unified-shell.tsx`:
  snapshot the native title-bar height once in the component body, outside
  every style function:
  ```ts
  const barHeightInitial =
    platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, insets().top);
  const barHeight = () => barHeightInitial;
  ```
  Every `barHeight()` call site (bar host styles, `WindowCaptionControls`
  height, drawer/overlay offsets, pane heights) is unchanged and non-reactive.
  `sidebarBarStyle`, `toolbarBarStyle`, `barStyle` and `barFrame` keep their
  other (non-`titleBar()`) reactivity (collapse state, float/mica material).
- `src/sg/kit/layout.tsx` (`TitleBar`): the same snapshot; `titleBarStyle(height)`
  takes the snapshotted number instead of reading `titleBar().height`.
- `scripts/check-kit-contracts.mjs`: new rule (i) — every shell and the kit
  `TitleBar` must define `const barHeightInitial = ... windowBarHeight(...,
  titleBar().height, ...)` and `const barHeight = () => barHeightInitial`,
  and must not read `titleBar().height` anywhere else (exactly one read per
  file). 7 self-test probes (base red / fix green per shell, kit, missing
  snapshot, non-snapshot accessor, extra read); self-checks 174 → 181 (on the rebased main after PR #143).
- Regression coverage: `src/sg/native-shell-header.fixture.tsx` +
  `src/sg/native-shell-header.test.tsx` — real `Btn` controls in
  `toolbarLeading` / `toolbarActions` / `headerMeta` / `headerActions` that
  report their press into a content readout, opened without `modules`
  stand-ins so the same file runs headless and on `nsh test --target macos`.
  New test count 523 in 58 files.
- OpenSpec change `fix-sg-native-titlebar-reactive-style` (this directory).
- Docs: AGENTS.md shell bullets + current-state counts (523/58, 181 self-checks);
  README ×12 test/file counts. Frozen `sg-v2.2.0` migration notes in
  INTEGRATION.md are not edited.

## Trade-off / limitation (honest)

The bar height is snapshotted at mount, so a post-mount change in the system
title-bar area (macOS full screen when the traffic lights resize the title-bar
area) or in the top safe area (a rotation) is not followed by the shell's own
bar height. The native `nsh/base` `TitleBar` still reflows its own control
padding/insets (it computes them from the current window's controls, including
after entering/leaving full screen), so the bar's content stays clear of the
system controls; only the shell's fixed bar height stays at the mount-time
value. A consumer that needs a post-mount bar height change must remount the
shell (or wait for the upstream nsh fix to reactive host style patches).

During native verification on macOS (`nsh test --target macos`, nsh 0.10.1 and 0.11.0) a
second, pre-existing trigger was also observed on base and after the snapshot
fix: toggling the shell's own appearance control (light/dark) makes
`NativeShell`'s slot buttons inert (the toolbar `TitleBar` host style reads
design tokens that change with the scheme, and the toolbar's appearance control
swaps icon/label). `AppShell` survives the same toggle. It reproduces on the unfixed base too (both nsh versions), so it is pre-existing and
independent of this change. This is outside the
issue #141 report (no `titleBar()` read) and is left as a documented follow-up
for an upstream nsh fix or a separate change; native tests here do not toggle
appearance.

## Non-goals

- No public API, component, theme-token or runtime change.
- No change to `SmallWindow` (it does not host a `TitleBar`; its band is plain
  `View`s, and its `titleBar()` read is inside `band()` for controls, not a
  `TitleBar` host style).
- No version bump, release tag or PR (MainAgent opens the PR).
- No edit of frozen `sg-v2.2.0` migration notes in INTEGRATION.md.

## Evidence

- Native macOS (`nsh test --target macos`, AppKit): the unfixed base
  (`origin/main` shell sources) fails `native-shell-header.test.tsx` on both
  nsh 0.10.1 (`b799cb0`) and nsh 0.11.0 (`02c8f4f`) — slot buttons inert,
  `Log: none` after pressing `Back`/`Refresh`/`Meta`/`Action` — confirming the
  consumer report that 0.11.0's #6877 is not sufficient. The fixed tree passes
  on both 0.10.1 and 0.11.0 (all four presses log). `AppShell` and
  `UnifiedShell` header slots also pass on native macOS with the fix.
- Headless (`nsh test .`): 523 tests in 58 files pass (522 in 57 on the
  pre-PR-#143 base; re-run on the restored nsh 0.11.0 after rebase).
- `node scripts/check-kit-contracts.mjs` and `--self-test`: 181 checks pass.

## Success criteria

- All three shells and the kit `TitleBar` snapshot `titleBar().height` in
  `barHeightInitial` exactly once; no reactive `titleBar()` read in a
  `TitleBar` host style; the contract gate fails if it regresses.
- Native macOS header slot buttons fire (fixture test green on
  `nsh test --target macos`; base red).
- `nsh check`, `nsh test .` (523 tests / 58 files), `nsh build`, all repository
  gates + `--self-test`, `git diff --check` green on the restored nsh 0.11.0.
