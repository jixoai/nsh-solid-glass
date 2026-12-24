# Tasks: feat-sg-message-scroller-list

Additive `MessageScroller` virtualized List body on top of `sg-v2.7.0`
(first-consumer alignment Slice C: a 1,000-message transcript pinned to
`nsh` `List`'s bounded mounted rows, follow-at-end, paused follow, jump over the
virtualized offset, scroll/offset/content facts and
`maintainVisibleContentPosition` semantics). Merged via PR #156 and released
in `sg-v2.8.0` (archived).

- [x] `src/sg/kit/ai.tsx`: generic `MessageScrollerProps<T>` (`<T = unknown>`)
  with additive `items?`/`renderItem?`/`keyExtractor?`/`estimatedItemSize?`/
  `contentStyle?`/`header?`/`footer?`/`empty?`/`accessibilityLabel?`/
  `onViewableItemsChange?`/`onLoadMore?`/`onLoadMoreAtStart?`/
  `onAtEndChange?`/`onScroll?`; `MessageScrollerScrollFacts`
  (`offsetY`/`viewportHeight`/`contentHeight`); `ScrollerValue` gains
  `setList`/`reportScroll` and deduped `setAtEnd`; `MessageScrollerList` body
  (recycling `nsh` `List`: `initialScrollAtEnd`, `alignment="bottom"`,
  `maintainVisibleContentPosition` at the follow threshold, `role="region"` +
  `accessibilityLabel ?? "Conversation"`, ListRef -> `setList`, `onScroll`/
  `onContentSizeChange` atEnd rule, shrink re-evaluation, facts report);
  `followToEnd`/`jumpToLatest` through `ListRef.scrollToEnd` with the raw
  `scrollTo` fallback; `MessageScrollerViewport` unchanged (`Scroll`,
  `setViewport`, atEnd rule, `reportScroll`); `Chat` unchanged (raw viewport).
  (Done.)
- [x] Preview: `ai` entry `MessageScroller` variants `default`/`virtual`
  (`catalog.variant.virtual`, `catalog.spec.ai.virtualHeader`/`virtualFooter`/
  `virtualRow`/`scrollerVisible` en + zh-CN); `VirtualMessageScrollerSpecimen`
  in `src/preview/specimens/ai.tsx`; `panel.test.tsx` variant test. (Done.)
- [x] Live tests: `src/sg/kit/scroller-list.fixture.tsx` +
  `src/sg/kit/scroller-list.test.tsx` (5 tests: bounded mounted rows + open at
  end; scroll-up pause + jump via `scrollToEnd` + `onAtEndChange`; scroll facts;
  header/footer/viewability/load-more-at-start/empty; content growth keeping
  follow). Raw scroller test in `ai.test.tsx` stays green. (Done.)
- [x] Contract gate: rule (n) 45 probes + 47 self-test negatives → 424
  self-checks (377 → 424); doc header, AGENTS.md and INTEGRATION.md counts
  updated. (Done.)
- [x] Docs: `AGENTS.md` AI Elements bullet, `INTEGRATION.md` AI elements
  paragraph + migration notes for the next release (sg-v2.7.0 pin text frozen),
  `src/preview/README.md` variants, README×12 test/file counts, this OpenSpec
  change. State matrix unchanged (57/90/147); catalog 136 / 276 / 36 unchanged.
  (Done.)
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .` (622 tests /
  69 files), `nsh build`, every `scripts/check-*.mjs` (+ `--self-test`),
  `lint-solid-glass.mjs --root .`, `gen-icon-data.mjs --check`,
  `check-upstream-pin.mjs --local`, `git diff --check`. (Done.)
- [x] Commit explicit paths with the marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); PR #156 opened, reviewed (MERGE),
  follow-up `7ecfcbb` (rule (n) 45 probes + 47 self-tests, follow wording);
  merged and released in `sg-v2.8.0`.
  (Done.)
