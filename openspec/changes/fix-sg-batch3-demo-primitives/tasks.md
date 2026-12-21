# Tasks: fix-sg-batch3-demo-primitives

- [x] Audit all `role="button"` occurrences in `src/pages/**`, `src/preview/**`, `src/shell/**`, `App.tsx`; replace those with a kit equivalent (IconButton/ToggleGroup/Tabs/Button/etc.) and record intentional anatomy demos.
- [x] Add/update headless tests for the replaced controls.
- [x] Capture full Kit scroll set (all sections, 1440 light/dark, 420) in `.agents/reports/2026-12-21-batch3/`; reclaim server/browser processes.
- [x] Fix the stale `AGENTS.md` shell-version sentence.
- [x] Run `nsh check`, `nsh test .`, all gates, `nsh build`; commit.

## Replaced with kit primitives

- `src/pages/showcase/Store.tsx`: header `download` / `settings` icon-only `View role="button"` → `IconButton` (`variant="secondary"`, same labels, 30×30 box). Card `ellipsis` more-actions `View role="button"` → `IconButton size="sm" variant="ghost"`. Toast close `View role="button"` → `IconButton size="sm" variant="ghost"` (20×20 box, `shell.close` label kept).
- `src/pages/showcase/Downloads.tsx`: retry toast close `View role="button"` → `IconButton size="sm" variant="ghost"` (20×20 box, `shell.close` label kept).
- `src/pages/Overlays.tsx`: toast row dismiss `View role="button"` → `IconButton size="sm" shape="circle" variant="ghost"` (24×24 box, `Dismiss %{title}` label kept; same `removeToast` handler).

Tests: `src/pages/showcase-primitives.test.tsx` pins the replacements (role `button`, accessible names, 30 pt Store header geometry, install toast close, retry toast close, Overlays single-toast dismiss).

## Kept `role="button"` (intentional anatomy / page-specific composites)

- `src/pages/Controls.tsx:203` — segmented `viewMode` row inside the Controls "Bars and groups" slider specimen. The page is the raw `nsh/base` headless control reference (`ToggleGroup` + `Each` rows); the row is the deliberate demonstration of a custom `ToggleGroup` child styled through the selected glass, not a component replacement target.
- `src/pages/Forms.tsx:1062` — team avatar presence toggle (avatar + presence dot). A page-specific composite (44 px avatar with a status dot and a cycling `cyclePresence` action); no kit primitive matches the anatomy.
- `src/pages/Layout.tsx:143, 193, 371` — editor file-tree rows, editor file tabs and dock file-tree rows. Page-specific tree rows with depth indent, file/folder icons and selection dot; `Layout`'s job is showing the workspace anatomy, not a generic list primitive.
- `src/pages/Layout.tsx:459` — dock tab close `x` inside a `DockArea` `renderTab` (16 px tab-close target embedded in a drag handle region); `IconButton`'s 26 pt box would break the 23 pt dock tab row geometry.
- `src/pages/Navigation.tsx:246` — screen row list (icon, name, status `Chip`) driven by a `Tabs` selection. Custom list anatomy with status chips, not an option row; kept as the Navigation page's own list specimen.
- `src/pages/Navigation.tsx:342, 387` — `Collapsible` trigger rows with animated `DisclosureChevron` and open/closed trailing state. The page demonstrates `nsh/base` `Collapsible` anatomy (which has no trigger primitive); the kit's `Collapsible` is a different component shown on the Kit page.
- `src/pages/Navigation.tsx:525` — sidebar list rows (grouped, icon, count, selected glass). Page-specific rail anatomy with groups and counts; not a 1:1 kit primitive.
- `src/pages/Navigation.tsx:606` — breadcrumb crumbs (custom `Each` over a crumb list driving a depth signal, with the path readout and Back/Deeper buttons below). Kept as the page's own breadcrumb demonstration showing the raw `View` trigger per crumb; the kit `Breadcrumb` wrapper (which also wraps chevrons and the current step) is shown on the Kit page and Preview.
- `src/pages/Overlays.tsx:125` — `Anchor` popup anchor for `nsh/base` `Popover` (comment records why `Btn` cannot serve as the popover trigger on the current runtime, since it owns its own press); kept, it is the documented raw-anchor anatomy.
- `src/pages/Overlays.tsx:355` — notification scope rows with check-mark indicator and title/detail pair (radio-like list in a `Popover`); page-specific composite; no kit equivalent matches the three-line anatomy.
- `src/pages/Overlays.tsx:468` — `HoverCard` preview trigger row (icon, name, version + hover card target); the card's trigger has a custom press that also reports the selection, and it must attach to `HoverCard` as a raw `View`; kept.
- `src/pages/ProgressiveBlur.tsx:100` — `OptionRow` button group (in-page helper explicitly documented as a host `View` because the style is a binding that follows signals and a component's props capture once); kept for reactivity reason.
- `src/preview/ComponentsPreviewPanel.tsx:106` — `EntryRow`: preview rail entry row with category icon, active check and optional runtime note icon; the panel's own rail row anatomy (min 32 pt, active selected glass), not a generic list item; kept.
- `src/sg/**` occurrences are public-layer/kit internals (fixtures, kit primitives themselves, `language.tsx`) and outside this demo-only change scope.

## Evidence

- `.agents/reports/2026-12-21-batch3/notes.md` + `kit-1440-dark6-0..6.png`, `kit-1440-light-0..6.png` (1440×900, all five sections), `kit-420-dark-0..3.png` (420×850) and retained round-2 Kit captures; cleanup recorded in notes.md (port 13661 and CDP 9444 free, no `nsh run`/headless Chrome/`nsh-macos-host` processes).
- `AGENTS.md` shell-version sentence now reads `SG_RELEASE` from `src/sg/version.ts` (currently `sg-v1.11.0`).
