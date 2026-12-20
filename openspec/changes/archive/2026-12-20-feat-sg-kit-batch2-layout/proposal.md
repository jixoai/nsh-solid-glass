# Change: Batch 2 layout and navigation wrappers

## Why

Batch 1 added the component families for date/time, color, emoji, carousel,
data collections, toolbars and small layout companions. Batch 2 (issue #90)
adds the layout and navigation wrappers consumers still had to hand-style over
`nsh/base`: the native split view, the dockable workspace, the navigation
stack and pages, a standalone window title bar, the styled accordion parts and
the native `Menu`. Each keeps the runtime's behaviour and adds the Solid Glass
materials, continuous corners and shared motion.

## What Changes

- Add `src/sg/kit/layout.tsx`: `SplitView` (native two/three-column split on
  the SG panel surface with continuous corners; forwards `columnVisibility`,
  `sidebarWidth`, `contentWidth`, `sidebar`/`content`/`detail` and
  `onColumnVisibilityChange`); `DockArea` (native dockable workspace with
  controlled `layout`, ref and part callbacks; SG part styles for the frame,
  tab bar/tab states, content, handles, drop indicator, docks and compact
  drawers/sheets, merged under caller `*Style` overrides); `NavStack` /
  `NavPage` plus the native `createNavStack` re-export and navigation types
  (SG page surface and token default header colours, all header props
  forwarded); `TitleBar` (standalone SG title bar over native `TitleBar` with
  the shell `barSurface` fill, bar height and native title-bar material on
  macOS/Windows/iOS, optional `nativeGlass` fallback override).
- Add public styled accordion parts in `src/sg/kit/navigation.tsx`:
  `AccordionHeader`, `AccordionItem`, `AccordionTrigger`, `AccordionPanel`,
  extracted from the existing `Accordion` recipe; `Accordion` keeps its
  behaviour and tests.
- Add a public `Menu` wrapper in `src/sg/kit/overlays.tsx` around `nsh/base`
  `Menu` (SG popover pane, `popupMotion()`, `POPUP_START`/`POPUP_EXIT` and the
  shared sheet backdrop tint); `DropdownMenu`, `ContextMenu`, `MenuItem` and
  `MenuSeparator` are unchanged.
- Export the new values and types from `src/sg/index.ts`; add `createNavStack`
  to the coverage-gate allowlist (a native helper, not a component).
- Add Preview catalog entries `SplitView`, `DockArea`, `NavStack`, `TitleBar`,
  `AccordionParts` and `Menu` with live specimens in
  `src/preview/specimens/batch2.tsx` and en/zh-CN copy; document the exports in
  `INTEGRATION.md`; add the fixture and headless tests in
  `src/sg/kit/batch2-layout.fixture.tsx` / `batch2-layout.test.tsx`.

## Impact

- Additive public kit surface (`src/sg/kit/layout.tsx`, `navigation.tsx`,
  `overlays.tsx`, `src/sg/index.ts`, `src/preview/**`, locales, `INTEGRATION.md`,
  tests, gate allowlist); no theme, motion, runtime pin or version bump in this
  branch. Existing `Accordion`/`DropdownMenu`/`MenuItem`/`MenuSeparator`
  behaviour is unchanged.
