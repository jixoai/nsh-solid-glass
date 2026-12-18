# Proposal: full-platform layout and native window chrome

Refs #4. Tracking #5.

## Why

Owner 2026-12-18 set the direction: **all platforms**, with **Layout as the focus** — native window fit and support.
The repo still documents macOS/Windows/web only, `AppShell.tsx` is a fixed desktop rail + header with no title-bar,
safe-area, narrow-window or window-material handling, `nsh.json` has no window options, and `Layout.tsx` is only a basic
ResizablePanel/DockArea sampler. nsh 0.10 now exposes everything a native shell needs: hidden title bars with
`titleBar()`/`windowDrag`, system window backdrops (`macos={{ backdrop }}`, `windows={{ backdrop }}`,
`ios={{ backdropMaterial }}`), `safeAreaInsets()`, `windowSize()`, scroll edge effects and responsive breakpoints.

## What changes

- Define platform scope as **all nsh platforms** (macOS, Windows, Linux, iOS, Android, web; GPUI/TUI documented as
  embed targets) in README/AGENTS/Platform page, with real per-platform material/blur/radius/safe-area/window-truth
  and fallbacks (Linux/GPUI opaque fallback).
- Make the shell a real native window: `nsh.json` `window` options (hidden title bar, default/min size, backdrop where
  configurable), `AppShell` using the native `<TitleBar>` from `nsh/base` (with `titleBar()` only for manual insets
  outside the bar), system window material / transparent window where supported, safe-area aware layout,
  narrow-window responsive behaviour (`windowSize()` / `horizontalSizeClass`), glass header/dock over scrolling
  content using native progressive blur.
- Rebuild `src/pages/Layout.tsx` around real window layouts: title bar & safe areas, resizable panels with mins,
  dock/split layouts, scroll regions with progressive blur, platform capability matrix and responsive breakpoints.
- Evidence: web (1440 + narrow) and macOS native screenshots; Windows/Linux/iOS/Android verification boundaries stated
  honestly (no fake "verified").

## Non-goals

- Packaging/signing/store distribution of the app.
- Implementing per-platform native code outside nsh's exposed API.

## Success criteria

- `nsh check`, `nsh test`, `nsh build` pass.
- Shell renders a custom hidden title bar with correct system-control room and drag region on macOS; window material
  and safe areas render per platform without layout breakage at narrow widths.
- Layout page demonstrates and asserts the layout primitives + platform truth; screenshots and command evidence saved.
