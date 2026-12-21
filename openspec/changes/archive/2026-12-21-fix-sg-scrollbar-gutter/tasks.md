# Tasks: fix-sg-scrollbar-gutter

- [x] Audit all `Scroll`/`List`/`ScrollArea`/`Scrollbar`/DataTable scroll usages in `src/sg/**`, `src/pages/**`, `src/preview/**`; list overlapping instances + chosen fix in this file.
- [x] Fix `ScrollArea` (non-overlapping gutter) and `Scrollbar`/Collections/preview specimen so bars never cover content; keep glass recipe/motion/a11y.
- [x] Fix native Scroll/List viewports in pages/preview/shells (scrollbarInset or trailing padding or custom gutter) so indicators never overlap content; preserve tests.
- [x] Add tests (non-overlap geometry in ScrollArea, updated kit/preview tests) and a scan guard (`scripts/check-scroll-gutter.mjs` + `--self-test`).
- [x] Capture before/after evidence in `.agents/reports/2026-12-21-scrollbar-gutter/`; clean up server/browser/ports; update INTEGRATION docs (and AGENTS gate list).
- [x] Run `nsh check`, `nsh test .`, all `scripts/check-*.mjs`, `lint-solid-glass --root .`, `nsh build`; commit (explicit git add, marker `🤖jixoai/nsh-solid-glass@tube95⌨️`).

## Audit: every scrollable and its gutter

The native indicator is 3 pt (desktop) / 4 pt (web) thick at 2 pt from the edge, so 5–6 pt of
trailing space clears it. The kit's custom track is 10–14 pt, so `SCROLLBAR_GUTTER` (12 pt) is the
shared reserve. "Fixed" means the bar now has a real gutter; "documented" means the content already
reserves more than the indicator occupies, or the bar is deliberately off.

### Public kit (`src/sg/**`)

| Surface | Indicator | Fix |
| --- | --- | --- |
| `src/sg/kit/navigation.tsx:1492` `ScrollArea` viewport | kit bar (10 pt) | **Fixed**: outer row, `Scroll` flex 1 + `SCROLLBAR_GUTTER` track column (12 pt); bar no longer `position: absolute`; `testID-viewport` / `testID-bar` for geometry tests. |
| `src/sg/kit/layout-parts.tsx:71` `Scrollbar` wrapper | kit/native bar overlay | **Fixed contract**: default track 10 pt at `right: 2` inside the 12 pt gutter; docs require the target content to reserve `SCROLLBAR_GUTTER`. |
| `src/sg/kit/navigation.tsx:234` `Tabs` scrollable strip | none | **Deliberate** `scrollbar={false}` + `fadingEdgeLength`; tabs scroll by wheel/swipe. |
| `src/sg/kit/navigation.tsx:771,789` `PanelTabs` strip | none | **Deliberate** `scrollbar={false}` + fading edges (horizontal/vertical). |
| `src/sg/kit/ai.tsx:654` `MessageScroller` | none | **Deliberate** `scrollbar={false}`; the transcript follows the end and owns its offsets. |
| `src/sg/kit/ai.tsx:994` `AttachmentGroup` rail | native horizontal | **Fixed**: content `paddingBottom: 10` clears the 6 pt web / 5 pt desktop bar. |
| `src/sg/kit/ai.tsx:1430` `CodeBlock` | none | **Deliberate** `scrollbar={false}`; code blocks scroll horizontally with line numbers. |
| `src/sg/kit/overlays.tsx:308` Dialog body (`maxHeight`) | none | **Deliberate** `scrollbar={false}`; the dialog is a short body pane. |
| `src/sg/kit/solid-ai.tsx:729` `OutputBlock` | native vertical | **Documented**: `paddingHorizontal: 12` clears the indicator. |
| `src/sg/kit/solid-ai.tsx:1274` `DiffView` | native vertical | **Documented**: rows carry 12 pt horizontal padding. |
| `src/sg/kit/grid.tsx:256` constrained `TileGrid` | native vertical | **Fixed**: `contentStyle.paddingRight: SCROLLBAR_GUTTER` keeps absolutely placed cells off the indicator (grid padding may be 0). |
| `src/sg/kit/base.tsx:1047` scrollable `Table` | native horizontal | **Documented**: the bar rides in the last cell's 10 pt bottom padding, above the panel border; table text is not covered. |
| `src/sg/kit/data.tsx:203` `DataTable` | none by default | **Deliberate** `scrollbar={props.scrollbar ?? false}`; documented in INTEGRATION (pass `scrollbar` to restore base bars). |
| Shell `src/sg/layout.tsx:454,781,896,907` | native vertical | **Documented**: nav rows pad 9–10 pt; page content pads ≥16 pt; floating panels pad 12 pt. |
| Shell `src/sg/native-shell.tsx:590,604,966,1040,1150,1162,1248` | native vertical/horizontal | **Documented**: rows pad 10–12 pt; horizontal strip row sits above the bottom bar; page pads ≥24 pt; sheet rows pad 10 pt. |
| Shell `src/sg/unified-shell.tsx:349,377` | native vertical | **Documented**: nav rows pad 10 pt inside the 8 pt sidebar inset; page pads 24 pt. |
| `src/sg/native-shell-workspace.fixture.tsx:28,33,38` | native vertical | **Documented**: each column pads 16 pt. |

### Demo pages and preview

| Surface | Indicator | Fix |
| --- | --- | --- |
| `src/pages/Kit.tsx:643` ScrollArea demo | kit bar | **Fixed** by `ScrollArea`'s gutter; removed the old `contentStyle.paddingEnd: 12` (the gutter now owns it). |
| `src/pages/Kit.tsx:594,598,601` horizontal tab/segmented wrappers | native horizontal | **Fixed**: `contentStyle.paddingBottom: 8` clears the bar under the strips. |
| `src/pages/Collections.tsx:1372,1398` custom scroll pane | raw `Scrollbar` 14 pt | **Fixed/verified**: rows reserve `SCROLLBAR_GUTTER + 12` (24 pt), track at the pane's trailing edge; `Collections.test.tsx` measures it. |
| `src/pages/Collections.tsx:847` DataTable | none by default | **Deliberate** wrapper default; the table's controls keep their padding. |
| `src/pages/Layout.tsx:136,227,390,423,729,764,790` | native vertical | **Documented**: content pads 8–14 pt (file tree row pad 8, editors/logs ≥12). |
| `src/pages/ProgressiveBlur.tsx:228,253` | native vertical | **Documented**: body rows pad 16 pt. |
| `src/preview/ComponentsPreviewPanel.tsx:335` rail | native vertical | **Documented**: entry rows pad 8 pt; the indicator stays in the row's trailing padding/chevron gap. |
| `src/preview/specimens/navigation.tsx:263` ScrollArea specimen | kit bar | **Fixed** by `ScrollArea`'s gutter; content keeps its 8 pt padding. |
| `src/preview/specimens/families.tsx:331` Scrollbar specimen | kit bar | **Fixed**: rows reserve `10 + SCROLLBAR_GUTTER`; `panel.test.tsx` measures row vs track. |
| `src/sg/kit/nav.fixture.tsx:87,98` ScrollArea fixtures | kit bar | **Fixed** by `ScrollArea`'s gutter; geometry test in `nav.test.tsx`. |
| `src/sg/kit/layout-parts.fixture.tsx:40,62` Scrollbar fixture | kit bar | **Fixed**: vertical rows pad 20 pt, horizontal cells pad bottom 20 pt; both geometry assertions added. |

### Guard and evidence

- Headless geometry: `nav.test.tsx` (viewport vs track, track width/height, thumb inside track),
  `layout-parts.test.tsx` (track in the 12 pt gutter, rows/cells clear of it),
  `Collections.test.tsx` (14 pt track vs trailing text), `panel.test.tsx` (preview Scrollbar row vs track).
- Static: `scripts/check-scroll-gutter.mjs` (ScrollArea row/gutter/no-absolute; overlay bar reserve) with
  `--self-test`; wired into CI and the AGENTS build gate.
- Screenshots and measurements: `.agents/reports/2026-12-21-scrollbar-gutter/` (before/after at 1440
  dark/light and 420; see `notes.md`).
