# tile-grid Specification Delta

## ADDED Requirements

### Requirement: Responsive deterministic tile geometry

`TileGrid` SHALL measure its own width and pack `items` row-major first-fit into either an explicit `columns`
count or auto columns derived from `minColumnWidth` (default 240) and capped by `maxColumns`, with `gap` (default
12), `padding` (default 0) and fixed `rowHeight` (default 180). It SHALL honor `colSpan` and `rowSpan` and SHALL
report `TileGridMetrics` (`width`, `height`, `columns`, `rows`, `gap`, `rects`) through `onMetricsChange`. `rects`
SHALL be the exact content-coordinate frames used to place the cells. Every item SHALL stay mounted; nothing is
virtualized. The grid SHALL import no i18n and carry no business copy.

#### Scenario: Columns follow the width

- **WHEN** the grid's measured width grows or shrinks past the `minColumnWidth` boundaries
- **THEN** the auto column count, row count, height and every rect update deterministically

#### Scenario: Spans pack first-fit

- **WHEN** the first item has `colSpan: 2` and the second `rowSpan: 2` in a two-column grid
- **THEN** the first covers both columns of row 0, the second covers rows 1–2 of column 0, and the next items fill
  the remaining free slots

### Requirement: Coordinate-matched overlay

`renderCell(item, { index, rect, selected })` SHALL receive each item's rect. `overlay` MAY be an element or a
function of the metrics and SHALL be drawn above the cells in the same content coordinate space. The overlay
SHALL take no pointer input by default (`pointerEvents: "none"`), so cells remain pressable; `overlayInteractive`
SHALL let the overlay take input. With no `height`/`maxHeight` the grid SHALL take its intrinsic content height;
with either, it SHALL scroll inside itself and the overlay SHALL scroll with the content.

#### Scenario: Overlay does not block a cell

- **WHEN** an overlay control is drawn over a pressable cell and `overlayInteractive` is not set
- **THEN** the press reaches the cell and the overlay handler does not run

#### Scenario: Constrained grid scrolls

- **WHEN** `height` is smaller than the content height
- **THEN** the grid's viewport keeps that height, the last row starts clipped, and scrolling the grid reveals it

#### Scenario: Empty grid

- **WHEN** `items` is empty
- **THEN** metrics report zero rows and zero height and no cell is rendered
