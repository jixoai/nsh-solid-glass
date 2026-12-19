# Change: UnifiedShell — the no-top-bar sidebar/detail AppShell

## Why

The public layer now has two shells: `AppShell` (the Glass Shell, with an optional Floating Canvas) and
`NativeShell` (a native vibrancy chrome with toolbar panes and phone bottom navigation). The Owner asked
for a second AppShell built around a different industry pattern:

1. **No top bar** — only the left navigation and the right main content.
2. **macOS native window controls** float on the topmost layer; with the sidebar expanded they sit in the
   sidebar region, and when the sidebar is collapsed they render over the main content region. The sidebar
   has only two states — expanded or fully collapsed — with no compact icon-rail state. The controls are a
   single floating native chrome layer that naturally lives over the sidebar or over the content.
3. **Windows native window controls** always sit at the top-right of the right main content region.
4. The AppShell family needs clear names. This shell is named **`UnifiedShell`** — the macOS *unified
   toolbar* (title bar and toolbar combined) plus *navigation split view* (sidebar/detail) pattern. The
   naming rationale and the three-shell comparison are recorded in `INTEGRATION.md`.

## What Changes

- Add `src/sg/unified-shell.tsx` exporting `UnifiedShell` and `UnifiedShellProps` (plus the barrel export).
  - Full-height two-pane layout: left sidebar (only when expanded) + right main content. No top-bar band.
  - A topmost absolute control overlay row of native `nsh/base` `TitleBar` panes: the sidebar pane starts at
    the window's left edge when the sidebar is expanded (so macOS traffic lights sit in the sidebar region),
    and the main pane owns the right edge (so Windows caption controls are always top-right of main). When
    the sidebar is collapsed the sidebar pane unmounts and the main pane spans the full width (so macOS
    traffic lights sit over main); the sidebar toggle renders in whichever pane is present. The bars are
    transparent — content is padded below them rather than wrapped in an opaque top bar.
  - Sidebar states are binary: expanded (240 pt) or fully unmounted. No icon/compact rail at any width.
    Below 760 pt or a compact size class the shell starts collapsed and an expanded sidebar overlays the
    main content instead of squeezing it.
  - macOS/Windows/iOS system sidebar material with the Solid Glass token fallback (`nativeGlass` override
    included); main content uses the opaque content surface; root is transparent on native glass.
  - Slots: `items`/`activeId`/`onNavigate`, `brand`, `title`/`subtitle`, `headerMeta`, `headerActions`,
    `toolbarLeading`, `sidebarHeader`, `sidebarSearch`, `railFooter`, `languageControl`,
    `appearanceToggle`/`onAppearanceChange`, `renderPage`/`children`, `defaultCollapsed`,
    `onCollapsedChange`, `labels`, `ambientLight`, `contentMaxWidth`, `nativeGlass`.
- Add `src/sg/unified-shell.fixture.tsx` + `src/sg/unified-shell.test.tsx` covering expanded/collapsed
  geometry, toggle migration between sidebar and main bars, Windows/right-edge main bar, narrow overlay
  behavior (never a compact rail), slot content and navigation.
- Add the `UnifiedShell` preview catalog entry + specimen + en/zh-CN copy; add `UnifiedShellDemo` and the
  `?shell=unified` / `NSH_SG_SHELL=unified` launch path beside `native`; docs in README/AGENTS/INTEGRATION
  (including the AppShell family naming section); bump version to `sg-v1.6.0`.
- No theme token, motion-vocabulary, runtime or existing-shell behavior changes.

## Impact

- Additive public component (`UnifiedShell`) and demo/preview entry. `AppShell` and `NativeShell` remain
  unchanged. Runtime stays nsh `0.10.1` (`b799cb0`); release tag `sg-v1.6.0` on top of `sg-v1.5.3`.
