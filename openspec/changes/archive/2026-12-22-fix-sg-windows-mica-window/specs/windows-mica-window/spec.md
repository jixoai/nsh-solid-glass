# Windows Mica window spec

## Requirement: the demo's Windows main window is opaque framed Mica
- **WHEN** the demo launches on a Windows desktop (`platform.desktop && platform.os
  === "windows" && platform.idiom !== "terminal"`)
- **THEN** `App.tsx` mounts the selected shell inside `<Window id="main">` with
  `transparent={false}` and `backdrop="window"` (nsh.json's hidden title bar
  `titleBar: { style: "hidden", height: 44 }`, `defaultSize`, `minSize` merge as
  launch defaults; `frame` stays the default framed style), so Windows 11 paints
  Mica behind the client area and nsh draws its native caption buttons
  (`titleBar().right` 138); the shell draws no `WindowCaptionControls`.
- **WHEN** the demo launches on macOS, Linux, iOS, Android, the web or a terminal
- **THEN** `<Window>` passes no `transparent`/`backdrop` override, so the nsh.json
  transparent window with hidden title bar applies unchanged; off the desktops
  `<Window>` renders its children inline as the app's one surface.
- **WHEN** `nsh.json` is validated or built
- **THEN** `capabilities.windows` is `true` (the grant required for an app's own
  `<Window>`); all other capabilities are unchanged.

## Requirement: shell Mica decisions
- **WHEN** `micaWindow(nativeGlass, windowBackdrop, os)` is called
- **THEN** it is true only when `nativeGlass` is true, the OS is `windows` and
  `windowBackdrop === "window"`; `"blur"`/undefined, any other OS and
  `nativeGlass={false}` are false.
- **WHEN** `chromeWindowsBlur(mica)` is called
- **THEN** it returns `undefined` on the Mica path (no per-view
  `windows={{ backdrop: { material: "blur" } }}`) and `{ backdrop: { material:
  "blur" } }` otherwise.
- **WHEN** `windowBackdrop="window"` is passed to any shell on Windows native glass
- **THEN** every navigation/chrome surface — the floating chrome layer, the classic
  title bar, the docked rail/sidebar and its top band, the toolbar and its band, the
  Windows nav strip — paints `floatingWindowChrome()` (the 40% `background` wash,
  no `backdropFilter`) and mounts no per-view blur; a drawer or overlay sidebar
  floating over the page gets an opaque readable fill; the content column/card
  stays opaque.
- **WHEN** `windowBackdrop` is absent or `"blur"`, the platform is not Windows, or
  `nativeGlass={false}`
- **THEN** every classic/floating branch, fill, blur and caption decision is
  identical to the previous behavior (bar `barSurface` fill + `BLUR.pane`, sidebar
  token fill/blur on fallbacks, native sidebar material on macOS/iOS, fallbacks on
  Linux/web/terminals).

## Requirement: demo wrappers pass the Mica path on Windows
- **WHEN** the demo's `AppShell`, `NativeShellDemo` or `UnifiedShellDemo` renders
- **THEN** it passes `windowBackdrop={platform.os === "windows" ? "window" :
  undefined}` to its shell (classic UnifiedShell included), so the demo's Windows
  window uses the Mica wash on all navigation surfaces and other platforms are
  unchanged.

## Requirement: closing the explicit main window quits the app
- **WHEN** the user closes the demo's main `<Window id="main">` (Windows, macOS, Linux)
- **THEN** the app quits on every platform (`nsh.json` grants `capabilities.application: true` and sets `application.quitMode: "lastWindowClosed"`), instead of staying alive with no window on macOS or being denied the quit command without the application grant; `App.test.tsx` proves `app.quit()` is true after `pressClose()` on Windows and macOS.
