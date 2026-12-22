# Change: Windows demo window is framed Mica, not frameless Acrylic

Owner feedback (2026-12-22, after `sg-v2.1.0` shipped the caption-button fix): the
Windows demo showed window control buttons but stayed frameless, and the navigation
looked Acrylic instead of Mica ("有窗口控制按钮，但是仍然是 frameless 的状态。然后导航部分仍然是亚克力材质而不是云母材质"). Earlier Owner feedback ("为了一个亚克力模糊，核心都异常了")
confirmed the expectation: the Windows main window should use **Mica** — an opaque
framed window with nsh's own caption strip and a window-level `"backdrop": "window"`
— not a frameless transparent window with per-view host-backdrop Acrylic blur.

## Why

- `nsh.json` `"window"` is the launch defaults for every platform: the demo sets
  `transparent: true` (needed for the macOS `behindWindow` sidebar material). On
  Windows in nsh 0.10.1 a transparent window is frameless (`Attrs::frameless()` =
  `frame == None || transparent`), so nsh draws no caption strip and
  `titleBar().right` reports 0. The `sg-v2.1.0` fix made the shells draw their own
  `desktop={{ windowControl }}` caption buttons, but the window stayed frameless.
- Every chrome/navigation surface painted with `windows={{ backdrop: { material:
  "blur" } }}` and the floating chrome layer mounted its blur — host-backdrop
  blur (Acrylic-like) over the transparent window — instead of the window's own
  Mica material.
- The runtime supports the desired window already: an opaque framed window with
  `titleBar: { style: "hidden", height: 44 }` and `backdrop: "window"` maps to
  Windows 11 Mica (`DWMWA_SYSTEMBACKDROP_TYPE` 2) behind the whole client area,
  keeps `titleBar().right` = 138 and lets nsh draw the native caption buttons
  (`crates/nsh-platform-windows/src/chrome.rs`). A first app window of the app's
  own (`<Window id="main">` from `nsh/desktop`) inherits the `nsh.json` launch
  defaults and explicit props win (`transparent: false` overrides `true`); it
  needs `capabilities.windows` in `nsh.json`.

## What changes

- **`App.tsx`** mounts the selected shell inside `<Window id="main">`. On a
  Windows desktop (`platform.desktop && platform.os === "windows" && platform.idiom
  !== "terminal"`) it passes `transparent={false}` and `backdrop="window"`; on all
  other platforms `transparent`/`backdrop` stay `undefined`, so nsh.json's
  transparent window launch default applies unchanged (macOS `behindWindow`
  sidebar material keeps working). Off the desktops `<Window>` renders its children
  inline as the app's one surface. `nsh.json` gains `capabilities.windows: true`.
- **Demo wrappers** (`src/shell/AppShell.tsx`, `NativeShellDemo.tsx`,
  `UnifiedShellDemo.tsx`) pass `windowBackdrop={platform.os === "windows" ? "window"
  : undefined}` to all three shells (floating and classic).
- **Shells honor `windowBackdrop="window"` on every navigation surface.** New
  internal helpers in `src/sg/shell-core.tsx`: `micaWindow(nativeGlass,
  windowBackdrop, os?)` (Windows native glass + `"window"`), `micaChrome(floating,
  …)` = `floating && micaWindow(…)`, and `chromeWindowsBlur(mica)` returning
  `undefined` on the Mica path so no per-view `windows={{ backdrop: { material:
  "blur" } }}` mounts:
  - `AppShell` (`layout.tsx`): the `TitleBar`, the docked rail and its Windows
    backdrop are suppressed on the Mica path; the classic bar, docked rail wear
    the 40% `floatingWindowChrome()` wash; a drawer over the page gets an opaque
    `nativeSidebarTint(true)` fill; the content column and floating card stay opaque.
  - `NativeShell`: `sidebarPanel`, the sidebar top band (`sidebarBarStyle`), the
    toolbar and its band (`toolbarBarStyle`), and the Windows `navStrip` wear the
    wash with no per-view blur; a drawer gets an opaque fill.
  - `UnifiedShell`: `sidebarPanel` (docked classic, floating, and the narrow
    overlay) suppresses the per-view blur; docked/floating classic sidebar wears
    the wash, the overlay over main keeps an opaque readable fill; main content
    stays opaque.
  - `FloatingChromeLayer` keeps its existing wash path via `micaChrome`.
  - Default `"blur"`, macOS, Linux, iOS, web, terminal and `nativeGlass={false}`
    branches are unchanged.
- **Docs:** `INTEGRATION.md` window block and matrix row, `AGENTS.md` window
  bullets, `research/platform-matrix-0.10.md`, all 12 READMEs, and the Platform
  page locale copy (`locales/platform.en.yml` / `.zh-CN.yml`) now describe the
  demo's Windows window as opaque framed Mica with native captions, and
  `windowBackdrop="window"` applying to classic and floating navigation surfaces.

## Impact

- Demo window (Windows): framed, native caption buttons, Mica behind the client
  area, 40% wash on navigation/chrome surfaces, opaque readable content.
- Demo window (macOS/Linux/iOS/Android/web): unchanged (transparent launch defaults).
- Public API: no new exports, no prop signature change; the meant-well
  `windowBackdrop="window"` now applies to the classic branches of all three shells
  and to every navigation surface on Windows, not only the floating chrome layer.
- Tests: `micaWindow`/`chromeWindowsBlur` pure decisions; Windows Mica fixtures for
  classic/floating AppShell, NativeShell and UnifiedShell (wash alphas, opaque
  drawers/overlay sidebar, unchanged default-blur and macOS branches); `App.tsx`
  framed Mica window on Windows and inline rendering elsewhere.
- Runtime/theme pins unchanged (nsh 0.10.1, `theme/solid-glass.json`).

## Review follow-ups

- An explicit `<Window>` defaults to the platform quit mode; without `capabilities.application` nsh denies `DesktopCommand::Quit`, so after PR #130's `<Window>` closing the last window on macOS left a windowless process. `nsh.json` now grants `capabilities.application: true` and sets `application.quitMode: "lastWindowClosed"`, with a headless close-quits test on Windows and macOS.
- Contract gate probes pin `App.tsx` (`<Window id="main">`, `transparent={windowsMica ? false : undefined}`, `backdrop={windowsMica ? "window" : undefined}`, the Windows desktop gate) and `nsh.json` (`capabilities.windows`, `capabilities.application`, `application.quitMode`).
