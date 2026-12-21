# Tasks: refactor-shell-unification

## Decisions (2026-12-21)

- **Shared core** is `src/sg/shell-core.tsx`, internal (not exported from the barrel; its
  `groupItems`/`DEFAULT_SHELL_LABELS`/types are re-exported through `./layout`). It owns: nav/label
  types + defaults, `selectedPane`, `shellBrandMark`, `ShellAppearanceButton`/`ShellAppearanceCircle`,
  `shellToggleAppearance`, `useSidebarBlur` + `SidebarBlurRamps` (measurement, ramp rows, fallback
  tint, ramp mode), `useContentScroll` (offset + reset-on-route), `AmbientLight`,
  `PagedContent`/`FilledContent` (the one `PageStack` wiring), `useFloatingPanels`, floating inset/
  padding helpers, `floatingChromeStyle`/`FloatingChromeLayer`, `FloatingCard` (card + optional
  right/bottom panels + optional leading column), `StatusDock` and `SlimStatusBar`, and the
  native-style surface helpers (`nativeSidebarTint`, `contentFillFor`, `contentSurfaceFor`,
  `sidebarInkFor`, `resolveNativeGlass`). The three shell files keep only their skins.
- **`contentMode`** is `"padded" | "fill"` everywhere (`ShellContentMode` exported from the barrel
  via `./layout`). `AppShell."fullBleed"` → `"fill"`; `NativeShell."scroll"` → `"padded"`; the
  AppShell fill container testID is `sg-shell-fill`.
- **Status contract** is `statusLeft?` + `statusRight?` + `showStatusBar?` (default true) on all
  three (`AppShell.showStatusDock` → `showStatusBar`; `NativeShell.statusBar` → `statusLeft` +
  `statusRight`). AppShell keeps its 34 pt glass dock + ramp and default dot/title left slot;
  NativeShell keeps its slim row (desktop only, hidden on phones); UnifiedShell gains the same
  slim row inside main (inside the floating card when `floatingCanvas` is on).
- **Parity added:** `NativeShell.onCollapsedChange`; AppShell renders `ShellItem.count` in its
  rail; `AppShell.sidebarSearch` (under the brand in the rail/drawer, `sg-shell-sidebar-search` /
  `sg-shell-drawer-search`), `AppShell.toolbarLeading` (before the title in the bar),
  `AppShell.windowBackdrop`; `UnifiedShell.contentMode`, `sidebarBlur`/`sidebarBlurHeight`/
  `sidebarBlurMode` (measures its own scroll; no overlaid header, so the top ramp is
  `sidebarBlurHeight` deep), `floatingCanvas`/`floatingPanels`/`windowBackdrop` (sidebar stays on
  the window chrome, main becomes the inset card, the floating control row clears it by
  `barHeight() + inset`), `statusLeft`/`statusRight`/`showStatusBar`.
- **Skin-specific slots (documented in INTEGRATION):** `topBar`/`topBarPlacement` (AppShell only:
  it renders inside a full-width `TitleBar`; NativeShell splits its bar into two panes and
  UnifiedShell has no top-bar band), `toolbarActions`/`toolbarSearch` (NativeShell only: its
  pill/capsule toolbar cluster; the other shells use `headerActions`/`headerMeta`), `secondaryNav`
  + `mobileNav`/`mobileNavMax`/`forceMobile` (NativeShell only: its second column and phone bar;
  the other shells use `floatingPanels.right` / drawer / overlay), `sidebarHeader` (NativeShell +
  UnifiedShell only: AppShell's top rail band is its brand row). `ShellLabels` stays one set.
- **Release/version:** version files unchanged (`sg-v1.11.1`). Migration notes are written for
  the next breaking release (`sg-v2.0.0`) in `INTEGRATION.md` §6; tags are created by the release
  step after independent review.
- **Preview clarity:** `shell` category is first in `PREVIEW_CATEGORY_ORDER`; entry labels name
  the skins (`AppShell · Glass Shell`, `NativeShell · Native Vibrancy`, `UnifiedShell · Unified
  Toolbar`); `default` variants are labelled `Classic`; `UnifiedShell` gains `floating` and
  `floating-panels` variants; entry notes explain when to pick each shell. Variant ids
  (`default`, `floating`, `floating-panels`, `immersive`, `collapsed`) are unchanged so deep links
  keep working.

## Checklist

- [x] Inventory duplication across `src/sg/layout.tsx`, `src/sg/native-shell.tsx`, `src/sg/unified-shell.tsx` and extract `src/sg/shell-core.tsx` shared helpers (sidebar scroll measurement/ramp rows, selected pane, brand mark, appearance button, floating canvas wrapper/panels, content scroll + PageStack + ambient light, status area).
- [x] Unify prop contracts across the shells (contentMode union, status slots, onCollapsedChange, labels, sidebarBlur/floating where supported); mark intentional skin-specific slots; update types and components.
- [x] Update demo wrappers/pages/preview specimens/tests for renamed props; add parity tests (shared core behavior, status slot, onCollapsedChange, floating canvas).
- [x] Rewrite INTEGRATION "Which layout" as a decision matrix + prop table + migration notes; update AGENTS.md/README shell descriptions; clarify Preview shell labels/order without breaking `?entry`/`?variant` links.
- [x] Rebase onto edge-ramps (#32) and scrollbar-gutter PRs once merged; resolve conflicts keeping both sets of behavior. (Base `0ba0124` already contains both; no conflicts.)
- [x] Run `nsh check`, `nsh test .`, all `scripts/check-*.mjs`, `lint-solid-glass --root .`, `nsh build`; commit (explicit git add, marker `🤖jixoai/nsh-solid-glass@tube95⌨️`).
