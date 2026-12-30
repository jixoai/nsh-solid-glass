# NativeShell left-sidebar layout (Windows included) spec

## MODIFIED Requirements

### Requirement: NativeShell first-level navigation is a left sidebar on every desktop platform

`NativeShell` MUST render its first-level navigation in the left sidebar on
every desktop platform, Windows included. `mode()` MUST NOT branch on
`platform.os === "windows"`; it returns `"mobile"` for the phone layout, then
`"drawer"` below 760 pt or with a compact size class, then `"full"` (pinned)
or `"collapsed"`. `ShellMode` MUST NOT have a `"horizontal"` member and the
`native-nav-strip` horizontal strip component/testID MUST NOT exist. The
toolbar's sidebar toggle MUST show in collapsed and drawer modes on every
desktop (no `"horizontal"` exclusion). `nativeToolbarBrandShown` MUST take
`"full" | "collapsed" | "drawer" | "mobile"` and return true only for the phone
layout or an open-less drawer on a wide window.

#### Scenario: Windows wide window shows the left sidebar

- **WHEN** `platform.os === "windows"` and the window is 1280 × 900 and pinned
- **THEN** `id:native-sidebar` is mounted at x 0 with width 192, its rows select
  and navigate, `id:native-nav-strip` is absent, and the toolbar pane starts
  after the sidebar (x 192, width 1088) while the sidebar band owns the left
  edge

#### Scenario: Windows collapse/expand keeps the rail toggle

- **WHEN** the user presses `Collapse sidebar` on Windows
- **THEN** the sidebar and its band unmount, the single toolbar pane spans the
  window (x 0, width 1280), `Expand sidebar` is shown and the caption controls
  stay at the window's right edge; pressing `Expand sidebar` restores the
  sidebar with the active row selected

#### Scenario: narrow Windows window uses the drawer

- **WHEN** `platform.os === "windows"` and the window is 700 × 800
- **THEN** the sidebar is not docked, `Open menu` is shown, pressing it mounts
  `id:native-drawer` and a drawer row press navigates and closes the drawer

### Requirement: Windows chrome contracts stay intact

On Windows the shell MUST keep the split `TitleBar` (sidebar band +
toolbar band), the frameless app-drawn `WindowCaptionControls` at the toolbar's
right end with the 138 pt reserve, and the Mica path (`windowBackdrop="window"`):
`floatingWindowChrome()` wash on the sidebar, sidebar band, toolbar band and
floating chrome, with no per-view `windows={{ backdrop: { material: "blur" } }}`
(raw blur only via `chromeWindowsBlur(mica())`).

#### Scenario: Mica washes the sidebar and both bands

- **WHEN** `windowBackdrop="window"` on `platform.os === "windows"` at
  1280 × 900
- **THEN** the sidebar, sidebar band and toolbar band carry the 40% wash
  (alpha between 0.3 and 0.5), the inner toolbar paints no fill or shadow, the
  content column stays opaque, and `id:native-nav-strip` is absent

#### Scenario: narrow Mica drawer is opaque

- **WHEN** `windowBackdrop="window"` on `platform.os === "windows"` at
  700 × 800 and the drawer is open
- **THEN** `id:native-drawer-sidebar` paints an opaque fill (alpha > 0.95)
