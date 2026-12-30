# Change: ChartStatCard — traceable statistics card (mini chart + expandable detail)

On top of `sg-v2.11.0` (`e8392be`). Additive minor: new public component
`ChartStatCard` (and its pure data helpers), Preview entry, docs, contract
gate rule and tests. External ask: jixoai/nsh-solid-glass#190 (Owner
2026-12-30; statistics-card standard: parent repo skill reference). No
theme/motion/runtime change; no breaking change.

## Why

Owner 2026-12-30 rule: any statistics/KPI card must come with a backend-traceable
historical series (append-only events aggregated by bucket); the card embeds a
read-only mini chart and a click expands a read-only detailed chart plus per-day
detail rows. Without a series the card must not render; current snapshot counts
are facts, not cards. A consumer app's web `ChartStatCard`
(`stat-card-chart.tsx` + `buildUsageSeriesWindow`) is the reference; SG needs a
native Solid Glass equivalent so consumer projects do not hand-roll one.

## What changes

- New public module `src/sg/kit/stats.tsx` (39th module; barrel export from
  `src/sg/index.ts` with explicit value/type exports):
  - `ChartStatCard` — whole card is a keyboard-reachable press target
    (`role="button"`, accessible name `${label}: ${labels().accessibleHint}`),
    title row + `View details` affordance, big tabular value + sub-line row,
    a 40 pt read-only Canvas mini stacked-bar chart (no axes, square
    `cx.fillRect` bars, semantic tokens), clicking opens a read-only detail
    dialog (kit `Dialog` `lg`/`maxHeight` 560: title, summary line, full
    stacked Canvas chart with integer y-axis ticks / straight 1 pt grid lines /
    `MM-DD` x labels / legend, kit `Table` per-day detail, close).
    `points === undefined` (no series) -> renders nothing; an all-zero window
    shows the empty hint instead of a 0% chart. Props carry copy
    (`ChartStatCardLabels`, English defaults, no i18n import), no hex.
  - Pure helpers exported and allowlisted: `utcDayStartMs`, `utcDayKey`,
    `usagePointsFromSeries`, `buildUsageSeriesWindow(series, days, now)` (fills
    omitted empty buckets with zero-height points across the N-day UTC window,
    folds `deliveryFailed` into `failed`, never invents values, returns
    `undefined` when `series` is `undefined`), and the types `UsageSeriesBucket`,
    `UsageSeriesPoint`, `ChartStatCardLabels`, `ChartStatCardProps`.
- Preview entry `ChartStatCard` in `display` (covers the component, helpers and
  types), live specimen in `src/preview/specimens/display.tsx` building its
  7-day window through `buildUsageSeriesWindow`; variants `week`/`sparse`,
  states `default`/`empty`; en + zh-CN copy in `locales/preview-catalog.*`.
- INTEGRATION catalog + next-release migration note; AGENTS bullet + counts;
  README ×12 counts (280 components / 39 modules / 140 entries / 731 tests in 78 files); `src/preview/README.md`; OpenSpec change.
- Contract gate rule (aa) for the new module (pure helper behavior, no-series
  no-render, square `fillRect` bars / straight grid lines, integer ticks,
  semantic tokens, no hex/i18n, Dialog+Table detail, barrel/manifest/specimen
  wiring): 48 probes + 33 self-test cases (724 -> 782 self-checks with the merged rule (z) 32 probes + 25 self-test cases; rule (aa) alone 48 probes + 33 cases -> 757).
- Catalog 140 entries / 280 components / 39 modules; state matrix 61/99/160.

## Deviation (standard rule 6 — chart library)

The standard names a chart library; `nsh/base/plot` (`Plot`/`Bar` stack/
`Grid`/`PlotAxis`/`PlotLabel`) ships in nsh 0.11.1, so it is a real option.
`ChartStatCard` deliberately keeps a static Canvas primitive instead:

- it is the Solid Glass component the standard names for NSH consumers, and it
  draws like the kit's existing Canvas primitives (`Waveform`/`RingMeter`):
  same theme tokens, deterministic geometry, one shared `chartScale` for mini
  and detail, square `fillRect` bars, straight 1 pt grid lines;
- the card is read-only (no hover/tooltip/keyboard-row machinery), and a
  no-axis 40 pt mini chart plus a read-only detail has no plot interaction to
  carry;
- `nsh/base/plot` stays the upstream option to re-evaluate if/when a no-axis
  mini + read-only detail mode fits; no hand-rolled consumer chart engine is
  expected — consumers still use this SG component.

The deviation is repeated in `INTEGRATION.md`, `AGENTS.md` and the
`src/sg/kit/stats.tsx` header comment.

## Limits

- Chart bars and grid lines are Canvas-drawn; headless verification proves the
  40 pt mini box, the canvas node, accessible image labels and the geometry/
  copy/table text, not individual rasterized bars (headless `nsh test` does not
  rasterize Canvas); native screenshots are not recaptured (screen locked).
- No theme/motion/runtime/version change; `SG_VERSION`, `nsh.json`, tags and
  Releases are untouched (release lane).
