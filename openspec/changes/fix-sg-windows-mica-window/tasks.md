# Tasks: fix-sg-windows-mica-window

- [x] Investigate nsh 0.10.1 Windows window facts: transparent windows are frameless
  (`Attrs::frameless()`), opaque framed hidden-title-bar windows keep native captions
  (`titleBar().right` 138), `backdrop: "window"` → Mica, `<Window>` inherits nsh.json
  launch defaults with explicit props winning, `capabilities.windows: true` grants
  the app's own window; per-view `windows={{ backdrop: { material: "blur" } }}` is the
  host-backdrop blur seen as Acrylic.
- [x] `App.tsx`: wrap the selected shell in `<Window id="main">` — Windows desktop
  `transparent={false}` + `backdrop="window"`, all other platforms `undefined`
  (nsh.json transparent launch defaults); keep `NSH_SG_SHELL` / `?shell=` selection.
- [x] `nsh.json`: add `"windows": true` and `"application": true` to `capabilities`, plus `"application": { "quitMode": "lastWindowClosed" }` (an explicit `<Window>` otherwise defaults to the platform quit mode; without `application` nsh denies the quit command, leaving a windowless process on macOS and no quit on Windows).
- [x] Demo wrappers (`src/shell/AppShell.tsx`, `NativeShellDemo.tsx`,
  `UnifiedShellDemo.tsx`): pass `windowBackdrop={platform.os === "windows" ? "window"
  : undefined}`.
- [x] `src/sg/shell-core.tsx`: export internal `micaWindow()` and `chromeWindowsBlur()`
  and route `micaChrome()` through `micaWindow()`; JSDoc for `windowBackdrop`.
- [x] `AppShell` (`layout.tsx`): Mica wash on classic bar/rail, no per-view blur on
  rail/TitleBar; opaque drawer; floating chrome unchanged via `micaChrome`.
- [x] `NativeShell`: Mica wash on sidebar/top band/toolbar/toolbar band/nav strip,
  no per-view blur on sidebar/barFrame; opaque drawer.
- [x] `UnifiedShell`: Mica wash on docked/floating classic sidebar, no per-view blur;
  opaque overlay sidebar; classic and floating main stay opaque.
- [x] Docs: OpenSpec change, `INTEGRATION.md` window block + matrix, `AGENTS.md`
  window bullets, `research/platform-matrix-0.10.md`, all 12 READMEs, Platform page
  locale copy (en + zh-CN).
- [x] Tests: `micaWindow`/`chromeWindowsBlur`, classic/floating AppShell Mica fixtures,
  NativeShell Mica fixture, UnifiedShell Mica fixture + overlay, `App.tsx` Windows
  framed Mica window and inline rendering off desktops.
- [x] Ran `nsh check`, `nsh test .` (438 tests in 53 files), `nsh build`, every gate and
  `--self-test`; README test counts updated to 438; `git diff --check` clean.
- [x] Review follow-ups: App/nsh.json lifecycle (`application` grant + `lastWindowClosed` quit mode, close-quits test on Windows/macOS), contract gate probes for App `<Window>` + nsh.json (6 new, 101 self-checks), stale Mica wording fixed in INTEGRATION.
- [x] Committed with explicit paths and identity marker; no push/PR.
