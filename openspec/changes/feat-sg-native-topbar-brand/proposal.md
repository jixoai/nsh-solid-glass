# Change: NativeShell top-bar brand (logo at the top, not the sidebar), Windows inset check, toolbar capsule selected radius

Owner 2027-01-01 via a consumer app report (issue #214, `🤖jixoai/nsh-solid-glass@sorghum213⌨️`). On top
of `sg-v2.14.0` (`b28e166` / docs-only `cbd66f5`). Additive/behaviour fix; no theme/motion/
runtime change.

## Why

Owner (Windows, native app) after `sg-v2.14.0`:

1. "图1，这个左上角完全不符合我的设计，我已经让 #NSH-Solid-Glass 每2小时定时巡检 去改了顶部这里
   放LOGO，而不是放左侧栏。" — the brand must be in the **top toolbar** (main header) on
   NativeShell, not the sidebar's TitleBar pane. In `sg-v2.14.0` the brand sits in the sidebar
   pane while the sidebar is expanded (`full`); the Owner wants the top bar to carry the logo.
2. "目前这个布局，明显没有自适应，而是被macOS的window-controls干扰了。我是window，左上角空出这么一大片
   干嘛？" — on Windows the sidebar top band must not reserve macOS traffic-light room; the
   top band should adapt to the platform (`titleBar().left` is 0 on Windows; no blank left area).
3. "右上角的这几个按钮，圆角都没搞对" — inside the `toolbarActions` capsule (pill radius 999,
   padding 3/2) a selected button wears `selected()` with `corners(R.control=11)`, so the
   selected pane's rounded rectangle does not follow the pill's inner radius.

## What changes

- **NativeShell brand in the top toolbar**: the brand block (`native-toolbar-brand`) lives in
  the main toolbar row (after the sidebar toggle / before the title region) on every desktop
  mode, including expanded `full`; the sidebar TitleBar pane keeps only the collapse toggle +
  `sidebarHeader` slot (no `native-sidebar-brand`; `nativeToolbarBrandShown` no longer depends
  on `mode === "full"`). `brandMode` (`none` / `logo` / `full`) still applies (default `full`;
  narrow bars shrink to the mark; the toolbar brand wrapper stays shrinkable with the mark
  non-shrinking). AppShell and UnifiedShell are unchanged (AppShell already carries the brand
  in the top bar; UnifiedShell's sidebar control row is its own layout and not in this ask).
  `shellSidebarBrandForm` stays for UnifiedShell; NativeShell no longer calls it.
- **Windows / adaptive top band**: the sidebar pane band in NativeShell must reserve
  `titleLeft()` only when the runtime reports a non-zero `titleBar().left` (macOS traffic
  lights / macOS full screen), never a hard-coded macOS room; on Windows (`left` 0) the band
  has no left inset and the toggle sits at the pane's left padding. Check `nativePanelPadding`,
  `sidebarHeaderOverlay`, `sidebarBarStyle` width and `insets().left` usage for any leftover
  macOS offset; add a Windows-platform test asserting the toggle/brand x is not shifted by a
  macOS inset (headless `platform: "windows"` + a stubbed `titleBar().left` 0; and a macOS
  left 77 case still offsets as before where applicable).
- **Capsule selected radius**: a selected action inside the `toolbarActions` / `toolbarLeading`
  capsule follows the pill's inner curve — radius `concentric(999, 3)` (= 996, effectively a
  pill) on the selected button (or an explicit `pillSelected` style), so the highlight tracks
  the capsule's outer pill instead of an 11 pt rounded rect. Applies to `Btn` inside the
  capsule (3+ buttons, selected first/middle/last), `IconButton` too if used there; pitch/
  inner padding unchanged; the capsule keeps its 3 pt horizontal / 2 pt vertical padding.
  Document the capsule-selected recipe (e.g. `capsuleSelected()` in materials or a style
  helper) and cover it in a fixture + test + Preview specimen (3 buttons, selected index 0/1/2).

## Scope notes

- Not in this change: `PreviewPanel` variant→state sync (issue #215 — separate OpenSpec
  `fix-sg-preview-variant-state`); consumer-side smoke tests and `brandMode` product decision
  (the consumer's own issue #770/#214 — that lane).
- No `src/sg/**` breaking API change; `nativeToolbarBrandShown` keeps its signature and stays
  exported (`mode !== "full"` → now always true for the toolbar brand on desktop modes? Keep
  the helper truthful: return true when the toolbar shows the brand — `mode !== "mobile"`? The
  change defines the new contract in the spec).
