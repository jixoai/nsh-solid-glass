# Change: Solid Glass `MessageScroller` virtualized List body

Additive public surface on top of `sg-v2.7.0`: `MessageScroller`
(`src/sg/kit/ai.tsx`) gains an optional virtualized body — `items` +
`renderItem` (with `keyExtractor`, `estimatedItemSize`, `contentStyle`,
`header`/`footer`/`empty` slots, `accessibilityLabel`, `onViewableItemsChange`,
`onLoadMore`, `onLoadMoreAtStart`) that drives an `nsh` recycling `List`, plus
report-only `onAtEndChange` and `onScroll` facts. The change is additive; no
existing prop, default, look, testID, keymap binding or contract changes, and
the raw `MessageScrollerViewport` composition is unchanged when `items` is
absent. Merged via PR #156 and released in `sg-v2.8.0`.

## Why

The first consumer's AI-elements migration (Slice C "MessageScroller body") runs
its transcript on `nsh`'s virtualized `List` — 1,000-message sessions with a
bounded mounted-row budget (roughly 30 rows per viewport, never more than 64) —
and needs the kit's follow-at-end / paused-follow / jump-to-latest behaviour over
that virtualized offset. As shipped in `sg-v2.7.0`, `MessageScrollerViewport` is
a bare `Scroll` that mounts every child and hands its context a `ScrollRef`, so
a host cannot mount `MessageScroller` around a `List` today. The consumer's ask
offered two API forms: a body-adapter render prop around any `List`, or
`items`/`renderItem` over the same hooks. This change implements the
`items`/`renderItem` form (form B: it mirrors `nsh` `List` and is directly
testable) and exposes the state facts the host asked for — follow-at-end while at
bottom, paused follow after scrolling up, a jump control over a virtualized
offset, `onScroll`/offset/content/viewport facts, and
`maintainVisibleContentPosition` semantics.

## What changes

- **Virtualized body props (`MessageScrollerProps<T>`, `src/sg/kit/ai.tsx`):**
  additive `items?: readonly T[]`, `renderItem?: (item: () => T, index: () =>
  number) => JSX.Element`, `keyExtractor?`, `estimatedItemSize?` (default 96),
  `contentStyle?` (default `{ gap: 24 }`), `header?`, `footer?`, `empty?`,
  `accessibilityLabel?` (default `"Conversation"`), `onViewableItemsChange?`,
  `onLoadMore?`, `onLoadMoreAtStart?`. `MessageScrollerProps` becomes generic
  (`<T = unknown>`); existing `<MessageScroller>` usage is unchanged.
- **`MessageScrollerList` body:** when `items` is provided, `MessageScroller`
  renders one recycling `nsh` `List` (`each={items}`, `keyExtractor`,
  `estimatedItemSize`, `initialScrollAtEnd`, `alignment="bottom"`,
  `maintainVisibleContentPosition={{ autoscrollToBottomThreshold: threshold ??
  32 }}`, `contentStyle`, `header`/`footer`/`empty`, `role="region"` with
  `accessibilityLabel`, `onViewableItemsChange`, `onLoadMore`,
  `onLoadMoreAtStart`) and hands its `ListRef` to the scroller. The raw
  `MessageScrollerViewport` branch renders unchanged when `items` is absent.
- **Follow state and facts:** `ScrollerValue` gains `setList`, `reportScroll`
  and a deduped `setAtEnd`; `onAtEndChange?: (atEnd: boolean) => void` fires once
  on mount and on every follow-state change, `onScroll?: (facts:
  MessageScrollerScrollFacts) => void` reports `{ offsetY, viewportHeight,
  contentHeight }` from both bodies (a host reads it for a top veil and
  per-session restore).
- **Jump and follow:** `jumpToLatest` scrolls the List through
  `ListRef.scrollToEnd({ animated: !reduceMotion() })` and the shared
  `followToEnd` through `ListRef.scrollToEnd({ animated: false })`; the raw
  viewport keeps `scrollTo({ y: 1_000_000, animated: false | true })`. On the
  List body the auto-follow is nsh `List`'s `maintainVisibleContentPosition`
  (the raw viewport keeps its follow timer).
- **Preview:** `ai` entry `MessageScroller` (covers unchanged) gains variants
  `default` (raw) and `virtual` (240 rows in a 230 pt window, header/footer
  slots, live visible-row readout); new `catalog.variant.virtual` and
  `catalog.spec.ai.virtualHeader`/`virtualFooter`/`virtualRow`/`scrollerVisible`
  en + zh-CN keys; a panel test drives the variant.
- **Tests:** `src/sg/kit/scroller-list.fixture.tsx` +
  `src/sg/kit/scroller-list.test.tsx` (5 live tests): bounded mounted rows
  (<= 30 of 240) and open-at-end; scroll-up pauses follow, jump button returns
  through `scrollToEnd`, `onAtEndChange` reports true→false→true; scroll facts
  report offset/viewport/content; header/footer, viewability tokens,
  load-more-at-start and the empty slot; content growth keeps the end follow.
  The raw path test in `ai.test.tsx` stays green.
- **Contract gate (`scripts/check-kit-contracts.mjs`):** new rule (n) with 39
  probes and 47 self-test negative cases (377 → 424 self-checks), pinning the
  additive props, the `items` branch and `MessageScrollerList` List contract,
  `ListRef.scrollToEnd` jump, `onAtEndChange`/`onScroll` wiring, the unchanged
  raw viewport, `Chat` on the raw viewport, no literal hex and no i18n import.

## Limitations

- The headless virtualization proof is the mounted-row count (cells in the
  layout tree), not a pixel measurement of a native host list; `nsh List` owns
  the cell recycling.
- `maintainVisibleContentPosition` auto-follow semantics are `nsh List`'s; the
  kit passes the follow threshold and does not reimplement them.
- The raw `MessageScrollerViewport` stays non-virtualized: it mounts every child
  and is for small transcripts; hosts with long transcripts pass `items`.
- `Chat` is unchanged and wraps the raw viewport (it forwards no `items`).
- No per-session restore helper lives in `sg`; the host restores through
  `ListRef.measureScrollPosition()` / `scrollToIndex()` or its own state, using
  the reported `onScroll` facts.
- `MessageScrollerScrollFacts` carries offset/viewport/content only (no first
  viewable index); a host reads viewable indices from `onViewableItemsChange`.

## Verification

- `nsh check`, `nsh test .` (full; 622 tests in 69 files), `nsh build` on nsh
  0.11.0 (`02c8f4f`).
- `node scripts/check-kit-contracts.mjs` (+ `--self-test`, 424),
  `check-kit-coverage.mjs` (276 components / 136 entries / 36 modules),
  `check-ai-parity.mjs` (112), `check-i18n.mjs`, `check-corners.mjs`,
  `check-contrast.mjs`, `check-motion.mjs`, `check-icon.mjs`, `check-version.mjs`
  (still `sg-v2.7.0`), `check-neutrality.mjs`, `check-upstream-pin.mjs --local`,
  `lint-solid-glass.mjs --root .`, `gen-icon-data.mjs --check`,
  `git diff --check`.
