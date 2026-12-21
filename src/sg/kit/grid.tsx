// The grid half of the Solid Glass component kit.
//
// `TileGrid` is a geometry layer, not a cell library: it measures its own
// width, packs cells row-major (with column/row spans) at deterministic
// rectangles, and mounts the caller's cells at those rectangles. The same
// rectangles feed an optional overlay in the same coordinate space, so
// connection lines, particles and cursors line up with the cells exactly.
// Colours, radii and surfaces belong to the cells; this module has no copy and
// no i18n import.

import { computed, effect, Scroll, signal, View, type JSX, type ViewStyle } from "nsh";
import { SCROLLBAR_GUTTER } from "../materials";
import { MOTION, motion } from "../motion";

/** One cell of a `TileGrid`. */
export type TileGridItem = {
  /** What identifies the cell in `rects` and in the renderer's context. */
  id: string;
  /** How many columns the cell covers. Default 1, clamped to the grid. */
  colSpan?: number;
  /** How many rows the cell covers. Default 1. */
  rowSpan?: number;
  /** The cell is marked disabled for the caller's renderer. The grid only
   * forwards the item; it does not style or disable the content. */
  disabled?: boolean;
};

/** A cell's frame in the grid's content coordinates: the content box is the
 * container inside `padding`, and the overlay shares it. */
export type TileGridRect = { x: number; y: number; width: number; height: number };

/** The resolved geometry of a `TileGrid`. */
export type TileGridMetrics = {
  /** The measured width of the grid's outer box, in points. */
  width: number;
  /** The content height: rows, gaps and padding. 0 for an empty grid. */
  height: number;
  columns: number;
  rows: number;
  gap: number;
  /** Every item's frame, in the same coordinates as the overlay. */
  rects: Readonly<Record<string, TileGridRect>>;
};

/** What `TileGrid` takes. */
export type TileGridProps<T extends TileGridItem = TileGridItem> = {
  items: readonly T[];
  /** A fixed column count; omit to derive it from the measured width. */
  columns?: number;
  /** The narrowest a column may get while auto-fitting. Default 240. */
  minColumnWidth?: number;
  /** A cap on auto-derived columns (an explicit `columns` wins). */
  maxColumns?: number;
  /** The height of one row track. Default 180. */
  rowHeight?: number;
  /** The gap between tracks. Default 12. */
  gap?: number;
  /** Padding around the content; included in every rect. Default 0. */
  padding?: number;
  /** A fixed viewport height. The grid scrolls inside it when the content is
   * taller. */
  height?: number;
  /** The tallest the grid grows before it scrolls inside itself. */
  maxHeight?: number;
  /** The selected cell's id, passed to `renderCell`. */
  selectedId?: string;
  /** The cell renderer, given its item, index, resolved rect and selection. */
  renderCell: (item: T, ctx: { index: number; rect: TileGridRect; selected: boolean }) => JSX.Element;
  /** A layer above the cells in grid content coordinates (SVG, Canvas,
   * Views). Non-interactive by default so cells keep their presses. */
  overlay?: JSX.Element | ((metrics: TileGridMetrics) => JSX.Element);
  /** Let the overlay take pointer input (a layer of controls). Default false. */
  overlayInteractive?: boolean;
  /** Called once per resolved geometry change. */
  onMetricsChange?: (metrics: TileGridMetrics) => void;
  /** What screen readers call the grid. */
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
};

/** The smallest gap a tile layout accepts, in points. */
const MIN_GAP = 0;
/** The smallest padding a tile layout accepts, in points. */
const MIN_PADDING = 0;

/** A whole number at least `minimum`, from a possibly fractional value. */
function whole(value: number, minimum: number): number {
  return Math.max(minimum, Math.floor(value));
}

/** The column count: explicit when given, else the widest fit at the minimum
 * column width, capped by `maxColumns`. */
function resolveColumns(width: number, explicit: number | undefined, minimumWidth: number, maxColumns: number | undefined, gap: number, padding: number): number {
  if (explicit !== undefined && Number.isFinite(explicit)) return whole(explicit, 1);
  const inner = Math.max(0, width - padding * 2);
  const minimum = Math.max(1, minimumWidth);
  const fit = inner > 0 ? Math.max(1, Math.floor((inner + gap) / (minimum + gap))) : 1;
  return maxColumns !== undefined && Number.isFinite(maxColumns) ? Math.max(1, Math.min(fit, whole(maxColumns, 1))) : fit;
}

/** Row-major first-fit packing with spans. Every item is placed in the first
 * free slot that holds its span; `rects` is the exact geometry the overlay
 * gets. Pure and deterministic, so a test can hold it still. */
function packTiles(items: readonly TileGridItem[], columns: number, columnWidth: number, rowHeight: number, gap: number, padding: number) {
  const occupied: boolean[][] = [];
  const rects: Record<string, TileGridRect> = {};
  const ensureRow = (row: number) => {
    while (occupied.length <= row) occupied.push(new Array(columns).fill(false));
  };
  const fits = (row: number, column: number, colSpan: number, rowSpan: number) => {
    for (let r = row; r < row + rowSpan; r += 1) {
      ensureRow(r);
      for (let c = column; c < column + colSpan; c += 1) {
        if (occupied[r][c]) return false;
      }
    }
    return true;
  };
  let rows = 0;

  for (const item of items) {
    const colSpan = Math.min(columns, whole(item.colSpan ?? 1, 1));
    const rowSpan = whole(item.rowSpan ?? 1, 1);
    let placedRow = 0;
    let placedColumn = 0;
    let placed = false;
    for (let row = 0; !placed; row += 1) {
      ensureRow(row + rowSpan - 1);
      for (let column = 0; column <= columns - colSpan; column += 1) {
        if (fits(row, column, colSpan, rowSpan)) {
          placed = true;
          placedRow = row;
          placedColumn = column;
          break;
        }
      }
    }
    for (let r = placedRow; r < placedRow + rowSpan; r += 1) {
      for (let c = placedColumn; c < placedColumn + colSpan; c += 1) occupied[r][c] = true;
    }
    rows = Math.max(rows, placedRow + rowSpan);
    rects[item.id] = {
      x: padding + placedColumn * (columnWidth + gap),
      y: padding + placedRow * (rowHeight + gap),
      width: colSpan * columnWidth + (colSpan - 1) * gap,
      height: rowSpan * rowHeight + (rowSpan - 1) * gap,
    };
  }

  const height = rows === 0 ? 0 : padding * 2 + rows * rowHeight + (rows - 1) * gap;
  return { rects, rows, height };
}

/**
 * The overlay layer, with one memo for the caller's lazy overlay element.
 * The guard and the render would otherwise construct it twice (issue 111).
 */
function TileGridOverlay(props: {
  overlay?: JSX.Element | ((metrics: TileGridMetrics) => JSX.Element);
  metrics: TileGridMetrics;
  interactive: boolean;
}) {
  const overlay = computed(() => props.overlay);
  return (
    <If when={Boolean(overlay())}>
      <View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: props.metrics.width,
          height: props.metrics.height,
          zIndex: 1,
          pointerEvents: props.interactive ? "auto" : "none",
          ...motion(MOTION.base, MOTION.ease, "opacity"),
        }}
      >
        {(() => {
          const value = overlay();
          return typeof value === "function" ? value(props.metrics) : value;
        })()}
      </View>
    </If>
  );
}

/**
 * A responsive tile grid with deterministic cell geometry and an overlay in
 * the same coordinates.
 *
 * Cells are positioned absolutely from the row-major pack, not by the CSS grid
 * algorithm, so every platform reports the same `rects` and the overlay can
 * draw connection lines and cursors that line up with the cells. With no
 * `columns`, the count follows the measured width (`minColumnWidth`,
 * `maxColumns`); an explicit `columns` is honored. `colSpan` and `rowSpan` are
 * packed first-fit.
 *
 * The grid mounts every cell (no virtualization): the caller's `renderCell`
 * owns each web view, editor or GPU surface and its lifetime. With `height` or
 * `maxHeight` the grid scrolls inside itself and the overlay scrolls with the
 * content; otherwise it takes its intrinsic content height and the page
 * scrolls. The overlay is non-interactive unless `overlayInteractive` is set,
 * so cells keep their presses.
 */
export function TileGrid<T extends TileGridItem = TileGridItem>(props: TileGridProps<T>) {
  const measuredWidth = signal(0);
  const gap = () => Math.max(MIN_GAP, props.gap ?? 12);
  const padding = () => Math.max(MIN_PADDING, props.padding ?? 0);
  const rowHeight = () => Math.max(0, props.rowHeight ?? 180);

  const metrics = computed<TileGridMetrics>(() => {
    const width = measuredWidth();
    const columns = resolveColumns(width, props.columns, props.minColumnWidth ?? 240, props.maxColumns, gap(), padding());
    const inner = Math.max(0, width - padding() * 2);
    const columnWidth = Math.max(0, (inner - gap() * (columns - 1)) / columns);
    const packed = packTiles(props.items, columns, columnWidth, rowHeight(), gap(), padding());
    return { width, height: packed.height, columns, rows: packed.rows, gap: gap(), rects: packed.rects };
  });

  effect(() => {
    props.onMetricsChange?.(metrics());
  });

  const constrained = () => props.height !== undefined || props.maxHeight !== undefined;
  const viewportHeight = () => {
    const content = metrics().height;
    if (props.height !== undefined) return Math.max(0, props.height);
    return Math.min(content, Math.max(0, props.maxHeight ?? content));
  };

  const content = () => (
    <View style={{ position: "relative", width: "100%", height: metrics().height }}>
      <Each of={props.items} key={(item) => item.id}>
        {(item, index) => (
          <View
            testID={props.testID ? `${props.testID}-cell-${item().id}` : undefined}
            style={{
              position: "absolute",
              left: metrics().rects[item().id]?.x ?? 0,
              top: metrics().rects[item().id]?.y ?? 0,
              width: metrics().rects[item().id]?.width ?? 0,
              height: metrics().rects[item().id]?.height ?? 0,
            }}
          >
            {props.renderCell(item(), {
              index: index(),
              rect: metrics().rects[item().id] ?? { x: 0, y: 0, width: 0, height: 0 },
              selected: props.selectedId === item().id,
            })}
          </View>
        )}
      </Each>
      <TileGridOverlay overlay={props.overlay} metrics={metrics()} interactive={Boolean(props.overlayInteractive)} />
    </View>
  );

  return (
    <View
      testID={props.testID}
      role={props.accessibilityLabel ? "grid" : undefined}
      accessibilityLabel={props.accessibilityLabel}
      onLayout={(e) => {
        const width = e.bounds.size.width;
        if (width !== measuredWidth()) measuredWidth.set(width);
      }}
      style={{
        width: "100%",
        ...(constrained() ? { height: viewportHeight() } : {}),
        ...(props.style ?? {}),
      }}
    >
      <If when={constrained()}>
        <Scroll contentStyle={{ paddingRight: SCROLLBAR_GUTTER }} style={{ width: "100%", height: "100%", position: "relative" }}>{content()}</Scroll>
      </If>
      <If when={!constrained()}>{content()}</If>
    </View>
  );
}
