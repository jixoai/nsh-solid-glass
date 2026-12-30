# Stats card spec (ChartStatCard)

## ADDED Requirements

### Requirement: no history, no card

`ChartStatCard` MUST render nothing when `points === undefined` (the backend
has no history series for this view): no shell, no empty chart, no 0% chart.

#### Scenario: undefined series
- **WHEN** `ChartStatCard` receives `points === undefined`
- **THEN** it renders no card (no root testID, no layout node) and the pure helper `buildUsageSeriesWindow(undefined, days, now)` returns `undefined`

### Requirement: mini chart + expandable read-only detail

A non-empty window MUST render one keyboard-reachable `role="button"` card whose
accessible name is `${label}: ${labels.accessibleHint}` (prop-driven labels
with English defaults), showing the title, the detail affordance, the big
tabular value, the optional sub-line and a 40 pt read-only mini stacked-bar
chart with no axes and square bars. Pressing the card (pointer, Enter or Space)
MUST open a read-only kit `Dialog` with a summary line, a full stacked-bar chart
with integer y-axis ticks, straight 1 pt horizontal grid lines, `MM-DD` x-axis
labels and a legend, plus a labelled per-day `Table` (date, total, delivered,
failed, segments) from the same points, and a close control; closing restores
the card.

#### Scenario: opening and closing the detail
- **WHEN** the card is pressed (or Enter/Space is pressed on it)
- **THEN** the detail dialog opens with the summary, chart, axis labels, legend, per-day table rows and close control
- **AND** closing (footer close button or Escape) dismisses the dialog and leaves the card mounted

### Requirement: empty window shows the empty hint

An all-zero window MUST show the empty hint (`emptyHint`, "No records in this
window" default) inside the card and in the detail instead of a 0% chart; the
detail shows no chart and no table for an empty window.

#### Scenario: all-zero series
- **WHEN** the window's points all have `total === 0`
- **THEN** the card shows the empty hint in place of the mini chart and the detail dialog shows the empty hint with no chart or table

### Requirement: window fill never invents values

`buildUsageSeriesWindow(series, days, now)` MUST return `days` contiguous
UTC-day points ending at `now`'s UTC day (oldest first), preserving values for
present buckets, zero for omitted buckets (never invented values), folding
`deliveryFailed` into `failed`, and `undefined` when `series` is `undefined`.

#### Scenario: omitted buckets and sums
- **WHEN** the backend series omits empty days for a 7-day window
- **THEN** the window has 7 points with zero-height points for the omitted days, bucket sums equal the window totals, and the same point list feeds the value, summary, chart and table

### Requirement: semantic colours only, square bars, prop-driven copy

Chart colours MUST come from semantic tokens (`token("success")`,
`token("destructive")`, `token("border")`, `token("muted-foreground")`); bars
and grid lines MUST be drawn with `cx.fillRect` (square corners, no
`roundRect`, no `borderRadius`); the module MUST carry no literal hex and no
`nsh/i18n` import; copy MUST be prop-driven through `ChartStatCardLabels`
(English defaults).

#### Scenario: source contract
- **WHEN** `src/sg/kit/stats.tsx` is scanned by the contract gate
- **THEN** bars and grid lines are `fillRect` calls, no `roundRect`/`borderRadius`/literal hex/i18n import/keymap binding exists, and `ChartStatCard` is exported from the barrel with its helpers and types, covered by a Preview entry and named in tests
