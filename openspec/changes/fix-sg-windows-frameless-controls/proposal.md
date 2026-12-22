# Change: Windows frameless window caption controls in the three shells

## Why

Owner report (2026-12-22): the Windows app has no close button at all. The
demo's `nsh.json` sets `"window": { "transparent": true }` because the glass
material needs a transparent window (macOS `behindWindow` sidebar material and
the Windows per-view system blur `windows={{ backdrop: { material: "blur" } }}`).
In nsh 0.10.1 `crates/nsh-platform-windows/src/shell.rs`:
`Attrs::frameless()` is true when `frame == "none" || transparent == true`, and
`Attrs::hidden_title_bar()` requires `!frameless()`. A frameless window therefore
gets no nsh-drawn caption buttons and `titleBar()` reports all zeros — the
shell's `TitleBar` reserves `titleBar().right` (0) and the window loses
minimize/maximize/close, a fatal usability bug.

The nsh mechanism for this case (the same one the official Nex example uses):
views marked `desktop={{ windowControl: "minimize" | "maximize" | "close" }}`
are hit-tested by the platform as the window's own buttons and carry out the
real window action (`chrome.rs` `nc_hit_test` → `view_code` →
`WindowPart::Control` → `WM_NCLBUTTONUP` → `ShowWindow` / `toggle_maximize` /
`WM_CLOSE`). The app draws them at the top-right of the bar, 3 × 46 pt = 138 pt
reserved, exactly as Windows 11's caption strip.

## What changes

- `src/sg/window.ts`: `WINDOW_CAPTION_BUTTON = 46`, `WINDOW_CAPTION_WIDTH = 138`,
  and the pure `appWindowControls({ os, desktop, idiom, nativeRight, fullScreen })`
  decision (Windows desktop, not terminal, `nativeRight <= 0`, not full screen).
- `src/sg/shell-core.tsx`: shared `WindowCaptionControls` — three 46 pt wide,
  bar-height `View`s with `role="button"`, accessible labels from `ShellLabels`,
  `desktop={{ windowControl: ... }}` (no app `onPress`: the system performs the
  action), hover fill (`token("hover")`, close takes `token("destructive")` with the
  glyph switching to `token("primary-foreground")` only while hovered; at rest
  every glyph is `token("foreground")`), maximize shows the restore glyph when
  `windowState()?.mode === "maximized"`. Lucide `minus`/`square`/`copy`/`x`.
- All three shells (AppShell, NativeShell, UnifiedShell) render the shared
  controls at the right end of their bar when `appWindowControls` says the
  runtime reports no native captions, and reserve `WINDOW_CAPTION_WIDTH` at the
  right of the bar so header content never overlaps them. When the native
  hidden-title-bar captions exist (`titleBar().right > 0`, e.g. the Mica path)
  nothing is drawn and the runtime's inset is kept.
- `ShellLabels` gains `minimizeWindow`, `maximizeWindow`, `restoreWindow`,
  `closeWindow` (English defaults; demo passes `t()` copy; en/zh-CN locales).
- INTEGRATION/AGENTS note the Windows frameless caption contract; tests for the
  pure decision, the three shells on Windows/macOS/web, and a contract gate rule.
