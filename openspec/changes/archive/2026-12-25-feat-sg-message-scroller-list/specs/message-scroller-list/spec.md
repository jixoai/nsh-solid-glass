# MessageScroller virtualized List body spec

Additive on `sg-v2.7.0`. No existing prop, default, look, testID or keyboard
binding changes; the raw `MessageScrollerViewport` composition is unchanged when
`items` is absent.

## ADDED Requirements

### Requirement: Optional virtualized List body

`MessageScroller` SHALL accept `items?: readonly T[]` and
`renderItem?: (item: () => T, index: () => number) => JSX.Element` (plus
`keyExtractor?`, `estimatedItemSize?`, `contentStyle?`, `header?`, `footer?`,
`empty?`, `accessibilityLabel?`, `onViewableItemsChange?`, `onLoadMore?`,
`onLoadMoreAtStart?`).

#### Scenario: Raw composition is unchanged

- **GIVEN** a `<MessageScroller>` without `items`
- **WHEN** it wraps `MessageScrollerViewport` + `MessageScrollerContent` +
  `MessageScrollerItem` as in `sg-v2.7.0`
- **THEN** it renders the same `Scroll` viewport, mounts every child, keeps its
  `ScrollRef` context, follow timing and jump path (`scrollTo({ y: 1_000_000,
  animated: true })`), and `MessageScrollerButton` behaves as before.

#### Scenario: List body when items are provided

- **GIVEN** a `<MessageScroller items={rows} renderItem={...}>`
- **WHEN** it mounts
- **THEN** it renders one recycling `nsh` `List` (`initialScrollAtEnd`,
  `alignment="bottom"`, `maintainVisibleContentPosition={{
  autoscrollToBottomThreshold: threshold ?? 32 }}`, `role="region"` with
  `accessibilityLabel ?? "Conversation"`, `keyExtractor`, `estimatedItemSize`
  default 96, `contentStyle` default `{ gap: 24 }`, `header`/`footer`/`empty`
  slots, `onViewableItemsChange`, `onLoadMore`, `onLoadMoreAtStart`) and no raw
  `Scroll` of its own. In a 240-row fixture at 180 pt only rows near the viewport
  mount (<= 30); the newest row is visible at open and the first row is not.

### Requirement: Follow state and scroll facts

`MessageScroller` SHALL accept report-only `onAtEndChange?: (atEnd: boolean) =>
void` and `onScroll?: (facts: MessageScrollerScrollFacts) => void` where
`MessageScrollerScrollFacts = { offsetY: number; viewportHeight: number;
contentHeight: number }`.

#### Scenario: atEnd derived from List scroll facts

- **GIVEN** the virtualized List body
- **WHEN** the List reports scroll (`offset`, `size`, `contentSize`)
- **THEN** `atEnd` is `offsetY + viewportHeight >= contentHeight - threshold`
  (threshold `props.threshold ?? 32`); `onContentSizeChange` re-evaluates `atEnd`
  when the content shrinks (height < last content height), and content growth
  while at the end keeps following through `maintainVisibleContentPosition`.

#### Scenario: onAtEndChange transitions and initial report

- **GIVEN** a mounted scroller with `onAtEndChange`
- **WHEN** it mounts, then the reader scrolls up, then the jump control returns
- **THEN** `onAtEndChange` reports `true` once on mount, `false` when follow
  pauses and `true` when it resumes; identical consecutive values are not
  re-reported (deduped).

#### Scenario: Scroll facts reported

- **GIVEN** either body with `onScroll`
- **WHEN** it scrolls or its content height changes
- **THEN** `onScroll` receives `{ offsetY, viewportHeight, contentHeight }`
  from the List's `onScroll`/`onContentSizeChange` or the raw viewport's
  `onScroll`/content layout.

### Requirement: Jump control over the virtualized offset

`MessageScrollerButton` SHALL keep its show-when-not-at-end / `alwaysVisible`
contract and jump through `ListRef.scrollToEnd({ animated: !reduceMotion() })`
on the List body (the shared `followToEnd` targets `ListRef.scrollToEnd({ animated: false })`; the List's
auto-follow is nsh `maintainVisibleContentPosition`), while the raw viewport
keeps `scrollTo({ y: 1_000_000, animated })`.

#### Scenario: Jump from scrolled-up state

- **GIVEN** a 240-row virtualized scroller at the end with no jump button
- **WHEN** the reader scrolls up 400 pt
- **THEN** the button appears and `onAtEndChange(false)` fires; pressing it
  calls `scrollToEnd`, returns to the newest row, hides the button and reports
  `onAtEndChange(true)`.

### Requirement: Slots, viewability, load-more and empty

The List body SHALL forward `header`/`footer`/`empty` slots,
`onViewableItemsChange` tokens and `onLoadMore`/`onLoadMoreAtStart` to the List.

#### Scenario: Header, footer and empty

- **GIVEN** a scroller with `header`, `footer` and a populated list
- **WHEN** it mounts
- **THEN** the header and footer slots render; with `items=[]` the `empty` slot
  renders and no row cell mounts inside that scroller.

#### Scenario: Viewability and load-more

- **GIVEN** a virtualized scroller with `onViewableItemsChange` and
  `onLoadMoreAtStart`
- **WHEN** it mounts and the reader scrolls to the start edge
- **THEN** viewable tokens carry mounted row keys/indices/items and
  `onLoadMoreAtStart` fires once as the start comes near.

### Requirement: Preview, tests and gates

- **WHEN** the Preview `ai` entry `MessageScroller` is browsed
- **THEN** variants `default` (raw viewport) and `virtual` (240 rows, 230 pt,
  header/footer, visible-row readout) render live with en/zh-CN keys
  (`catalog.variant.virtual`, `catalog.spec.ai.virtualHeader`/`virtualFooter`/
  `virtualRow`/`scrollerVisible`); `covers` is unchanged.
- **WHEN** the live tests run
- **THEN** `scroller-list.test.tsx` (5 tests), the panel variant test and the
  existing raw scroller test in `ai.test.tsx` cover bounded mounting, open-at-end,
  jump, at-end transitions, scroll facts, slots, viewability, load-more, empty
  and content growth.
- **WHEN** the contract gate runs
- **THEN** rule (n) pins the props, the List body, jump wiring, facts callbacks,
  the raw viewport branch, `Chat` on the raw viewport, and no literal hex/i18n
  import, with 47 negative self-test cases (377 → 424 self-checks).
- **WHEN** the gates run with nsh 0.11.0 (`02c8f4f`)
- **THEN** `nsh check`, `nsh test .` (622 tests in 69 files), `nsh build`, every
  `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass.mjs --root .`,
  `gen-icon-data.mjs --check`, `check-upstream-pin.mjs --local` and
  `git diff --check` pass; `SG_VERSION`, `nsh.json` and the `sg-v2.7.0` pin stay
  unchanged.
