# UnifiedShell spec

## Requirement: no top bar, sidebar + main content only
- **WHEN** `UnifiedShell` renders
- **THEN** the window contains a left sidebar (when expanded) and a right main content area filling the window height; there is no dedicated top-bar band, opaque header fill or divider under a header row. Window controls render in a transparent topmost overlay whose height is the native window bar height; sidebar and main content start below it via top padding.

## Requirement: floating native window controls migrate with the sidebar
- **WHEN** running on macOS (or any host with left-side window controls) and the sidebar is expanded
- **THEN** a native `TitleBar` pane spans the sidebar's width at the window's left edge and holds the sidebar toggle (after the traffic-light room); the main `TitleBar` pane starts after the sidebar and owns the right edge.
- **WHEN** the sidebar is collapsed
- **THEN** the sidebar pane is unmounted, the main `TitleBar` pane spans the full window width, reserves the macOS traffic-light room at the left edge, and shows the expand-sidebar toggle in the main region.
- **WHEN** running on Windows (or any host with right-side caption controls)
- **THEN** the right main `TitleBar` pane always ends at the window's right edge and reserves the caption-control room, whether the sidebar is expanded or collapsed.

## Requirement: binary sidebar states, never a compact rail
- **WHEN** the sidebar is expanded at any width
- **THEN** it renders its full grouped nav labels at its full width (240 pt on desktop); there is no icon-only/compact rail state.
- **WHEN** the sidebar is collapsed
- **THEN** it is fully unmounted and the main content fills the window width.
- **WHEN** the window is below 760 pt or the platform reports a compact size class
- **THEN** the shell starts collapsed and an expanded sidebar renders as a full-height overlay above the main content (never squeezing it and never collapsing to icons).

## Requirement: native material and fallbacks
- **WHEN** on macOS/Windows/iOS the sidebar uses the system material (macOS `sidebar` + `behindWindow`, Windows blur, iOS `backdropMaterial`); the root stays transparent on native glass and the main content surface is opaque.
- **WHEN** on web/Windows/Android where the backend paints backdrop blur the sidebar paints the translucent theme tint plus `BLUR.pane`; **WHEN** the backend cannot blur (Linux/GTK, terminal, GPUI, `nativeGlass={false}`) it paints an opaque composite tint (`color-mix` over `background`) with no `backdropFilter`, so the overlay sidebar stays readable.
- **WHEN** in a terminal or non-desktop host the control overlay is an inert `View`/`TitleBar` with `APP_BAR_HEIGHT` + safe-area top; no fake traffic lights or caption buttons are drawn.

## Requirement: public slots and naming
- `UnifiedShell` reuses `ShellItem`, `ShellBrand`, `ShellLabels` and `DEFAULT_SHELL_LABELS`; supports `items`/`activeId`/`onNavigate`, `brand`, `title`/`subtitle`, `headerMeta`, `headerActions`, `toolbarLeading`, `sidebarHeader`, `sidebarSearch`, `railFooter`, `languageControl`, `appearanceToggle`/`onAppearanceChange`, `renderPage`/`children`, `defaultCollapsed`/`onCollapsedChange`, `labels`, `ambientLight`, `contentMaxWidth`, `nativeGlass`.
- The shell is named `UnifiedShell` for the macOS unified titlebar/toolbar + navigation split-view pattern; `INTEGRATION.md` records the naming rationale and the three-shell family (`AppShell`, `NativeShell`, `UnifiedShell`).
