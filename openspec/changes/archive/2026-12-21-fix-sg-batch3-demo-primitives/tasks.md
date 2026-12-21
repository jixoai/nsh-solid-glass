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
- `src/pages/Layout.tsx:459` — dock tab close `x` inside a `DockArea` `renderTab` (16 px tab-close target embedded in a drag handle region); `IconButton`'s 26 pt box would exceed the 16 pt close target inside the dock tab row (paddingVertical 5 + 16 pt target, ~26 pt row); the 23 pt figure applies to the DockFiles rows above.
- `src/pages/Navigation.tsx:246` — screen row list (icon, name, status `Chip`) driven by a `Tabs` selection. Custom list anatomy with status chips, not an option row; kept as the Navigation page's own list specimen.
- `src/pages/Navigation.tsx:342, 387` — `Collapsible` trigger rows with animated `DisclosureChevron` and open/closed trailing state. The page demonstrates `nsh/base` `Collapsible` anatomy (which has no trigger primitive); the kit's `Collapsible` is a different component shown on the Kit page.
- `src/pages/Navigation.tsx:525` — sidebar list rows (grouped, icon, count, selected glass). Page-specific rail anatomy with groups and counts; not a 1:1 kit primitive.
- `src/pages/Navigation.tsx:606` — breadcrumb crumbs (custom `Each` over a crumb list driving a depth signal, with the path readout and Back/Deeper buttons below). Kept as the page's own breadcrumb demonstration showing the raw `View` trigger per crumb; the kit `Breadcrumb` wrapper (which also wraps chevrons and the current step) is shown on the Kit page and Preview.
- `src/pages/Overlays.tsx:125` — `Anchor` popup anchor for `nsh/base` `Popover`: kept as the raw-anchor anatomy because the page needs a controlled `expanded` accessibility state and the open/selected glass styling on the same view (kit `Btn` can serve as a popover trigger, so the earlier “owns its press” comment is corrected in the release docs note).
- `src/pages/Overlays.tsx:355` — notification scope rows with check-mark indicator and title/detail pair (radio-like list in a `Popover`); page-specific composite; no kit equivalent matches the three-line anatomy.
- `src/pages/Overlays.tsx:468` — `HoverCard` preview trigger row (icon, name, version + hover card target); the card's trigger has a custom press that also reports the selection, and it must attach to `HoverCard` as a raw `View`; kept.
- `src/pages/ProgressiveBlur.tsx:100` — `OptionRow` segmented option row (the page's own anatomy helper with per-option primary/control fills, icon+text and motion); kit `ToggleGroup`/`Tabs` exist and are reactive, so this remains a page-specific option-row specimen rather than a 1:1 kit replacement (the stale “props captured once” comment is superseded by the reactive kit props added in sg-v1.7.1).
- `src/preview/ComponentsPreviewPanel.tsx:106` — `EntryRow`: preview rail entry row with category icon, active check and optional runtime note icon; the panel's own rail row anatomy (min 32 pt, active selected glass), not a generic list item; kept.
- `src/pages/showcase/Store.tsx:144` — category filter pills (`Each` over `categoryIds`, pill radius 999, active selected glass + count suffix); kept: list-driven pills with a count suffix and selected glass are the Store's own filter anatomy, not a 1:1 kit primitive.
- `src/preview/specimens/shared.tsx:55` — `Trigger`: preview specimens' clear-glass press target that `Popover`/`Tooltip`/`HoverCard`/`ContextMenu` attach to as a raw `View` with `disabled`/`focusable`/`testID` props; kept as the specimen trigger skeleton.
- `src/sg/**` occurrences are public-layer/kit internals (fixtures, kit primitives themselves, `language.tsx`) and outside this demo-only change scope.

## Evidence

- `.agents/reports/2026-12-21-batch3/notes.md` + `kit-1440-dark6-0..6.png`, `kit-1440-light-0..6.png` (1440×900, all five sections), `kit-420-dark-0..3.png` (420×850) and retained round-2 Kit captures; cleanup recorded in notes.md (port 13661 and CDP 9444 free, no `nsh run`/headless Chrome/`nsh-macos-host` processes).
- `AGENTS.md` shell-version sentence now reads `SG_VERSION` from `src/sg/version.ts` (currently `sg-v1.11.0`).
