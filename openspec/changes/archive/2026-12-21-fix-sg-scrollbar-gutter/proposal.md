# Change: scrollbars never overlap content across the demo and kit (#32/#33 UI polish)

## Why

Owner feedback (2026-12-21): "顺便也能修复滚动条和内容重叠冲突的问题，这滚动条的问题哪哪都是，说明很多地方你的样式都有类似的问题。"
- Custom Solid Glass scrollbars (`ScrollArea` in `src/sg/kit/navigation.tsx`, `Scrollbar` in `src/sg/kit/layout-parts.tsx`, Collections scroll demo, preview Scrollbar specimen) are absolutely positioned over the scroll viewport (`right: 2, width: 10`) and overlap row content/labels/text at the trailing edge.
- Native `Scroll`/`List` scroll indicators in pages, preview and shells overlay content too (no `scrollbarInset` / trailing padding reserve), so text and controls collide with the bar.
- The same root cause repeats across many pages/kit components ("哪哪都是"): consistent gutter treatment is needed, not one-off patches.

## What Changes

- Audit every `Scroll`, `ScrollArea`, `List`, `DataTable`, `Scrollbar` and shell scroll viewport across `src/sg/**`, `src/pages/**`, `src/preview/**`: identify where a scrollbar (native or custom) overlaps content.
- Fix systematically:
  - `ScrollArea` (kit): reserve a scrollbar gutter — e.g. layout the Scroll and a non-overlapping track side by side (track column width 10–12 pt, `Scroll` flex 1) so the thumb never sits over content; keep the glass recipe and accessibility; add a prop if callers need padding; update users (`Kit.tsx` ScrollArea demo, `nav.fixture.tsx`, preview specimens) and `contentStyle` trailing padding where needed.
  - `Scrollbar` kit wrapper / Collections demo / preview specimen: ensure the bar track lives in a gutter (not over content) or content reserves `paddingEnd`/`paddingRight` + `scrollbarInset` so nothing collides; keep thumb recipe.
  - Native `Scroll` viewports in pages/preview/shells: pass `scrollbarInset` (or `scrollbar={false}` + custom `ScrollArea`/`Scrollbar`) and/or add trailing content padding so rows never run under the indicator. Prefer the native `scrollbarInset` feature where it avoids duplicated custom bars, and verify on web (chromium) + existing headless tests.
  - Where `scrollbar={false}` is deliberate (DataTable default, Tab strips, etc.) keep it and document.
- Add quantitative guard: e.g. a headless test or script check asserting ScrollArea's track does not overlap the Scroll viewport (layout geometry), and a small `scripts/check-scroll-gutter.mjs`-style gate (or extend an existing gate) that scans src for overlay scrollbar patterns lacking a gutter; include `--self-test` if adding a gate. At minimum add tests in `src/sg/kit/layout-parts.test.tsx`/`nav` tests for non-overlap and update existing tests.
- Capture before/after screenshots of the worst offenders (Components Preview rail/right edge, Kit Scrollbar/ScrollArea, Collections scroll demo, Preview Scrollbar specimen) at 1440 dark/light + 420 into `.agents/reports/2026-12-21-scrollbar-gutter/` with notes; clean up server/browser/ports.
- Docs: note the gutter contract in INTEGRATION (component catalog ScrollArea/Scrollbar) and AGENTS if a new gate is added.

## Impact

UI-only kit/demo/preview; possible additive ScrollArea props; no theme token/motion/runtime change.
