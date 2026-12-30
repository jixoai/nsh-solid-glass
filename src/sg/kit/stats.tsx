// The traceable statistics card: a host-supplied, backend-traceable history
// series laid into a contiguous UTC-day window, shown as a big value with a
// read-only mini bar chart inside one pressable card, and expanded into a
// read-only detail dialog (full stacked bar chart with axis labels, straight
// grid lines and legend + per-day detail table + close).
//
// Rules kept here, as in the rest of the kit:
// - no history, no card: `points === undefined` (the backend has no series for
//   this view) renders nothing; the card never invents values or draws a 0%
//   chart for an empty window (the detail shows the empty hint instead);
// - window fill never invents values: `buildUsageSeriesWindow` fills omitted
//   (empty) buckets with zero-height points across the requested N-day UTC
//   window and returns undefined for an undefined series;
// - square bars and straight grid lines: every bar and grid line is a
//   `cx.fillRect` (no rounded corners, no paths); the mini chart is 40 pt with
//   no axes; the detail chart has integer axis ticks, a monospace-like
//   tabular label row and a legend;
// - semantic colours only: delivered bars use `token("success")`, failed bars
//   `token("destructive")`, grid lines and muted copy `token("border")` /
//   `token("muted-foreground")`; no literal hex;
// - the whole card is one keyboard-reachable press target (`role="button"`,
//   native press on Enter/Space), named `${label}: ${labels.accessibleHint}`;
// - copy is prop-driven with English defaults (`ChartStatCardLabels`); no
//   `nsh/i18n` import.
//
// Deviation from the statistics-card standard's chart library: `ChartStatCard`
// is the Solid Glass component the standard names for NSH consumers; it
// deliberately draws a static Canvas primitive consistent with the kit's
// existing Canvas primitives (`Waveform`/`RingMeter`): same theme tokens,
// deterministic geometry, one shared `chartScale` for mini and detail, square
// `fillRect` bars, straight 1 pt grid lines, and no hover/tooltip/keyboard-row
// machinery in a read-only card. `nsh/base/plot` (available in nsh 0.11.1) is
// the upstream option to re-evaluate if/when a no-axis mini + read-only detail
// mode fits; consumers use this SG component, not a hand-rolled chart engine.

import {
  Canvas,
  effect,
  signal,
  Text,
  token,
  View,
  type CanvasRenderingContext2D,
  type JSX,
  type TextStyle,
  type ViewStyle,
} from "nsh";
import { Icon } from "../Icon";
import { liveBlurBlocked } from "../blur-gate";
import { corners, pane } from "../materials";
import { MOTION, motion } from "../motion";
import { Button, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./base";
import { Dialog } from "./overlays";

// ---------------------------------------------------------------------------
// Pure series helpers
// ---------------------------------------------------------------------------

const DAY_MS = 24 * 60 * 60 * 1000;

/** One bucket of the backend's day-aggregated history series (UTC days,
 * empty buckets omitted, ascending). `deliveryFailed` is the API's separate
 * delivery-failure count and is added to `failed` in the chart point. */
export interface UsageSeriesBucket {
  /** The UTC day key `YYYY-MM-DD`. */
  day: string;
  /** Every message counted in the bucket. */
  total: number;
  /** Delivered messages. */
  delivered: number;
  /** Failed messages. */
  failed: number;
  /** Delivery failures reported separately from `failed` (optional summand). */
  deliveryFailed?: number;
  /** Billed SMS segments. */
  segments: number;
}

/** One point of the contiguous window: a backend bucket or a zero-height
 * placeholder for a day the backend omitted. */
export interface UsageSeriesPoint {
  /** The UTC day key `YYYY-MM-DD`. */
  day: string;
  /** The short `MM-DD` axis label. */
  label: string;
  total: number;
  delivered: number;
  failed: number;
  segments: number;
}

/** UTC day start in milliseconds (the same UTC-day bucketing the backend uses). */
export function utcDayStartMs(now: Date = new Date()): number {
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

/** The `YYYY-MM-DD` UTC key of a date. */
export function utcDayKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** One non-negative finite count: negative, NaN and infinite inputs become 0
 * so a malformed backend bucket never paints a negative bar or a raw negative
 * table cell (the chart clamps the same way). */
function count(value: number | undefined): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : 0;
}

/** One chart point from a backend bucket (the single sanitising conversion
 * both public helpers and the card's table read `UsageSeriesPoint` through):
 * every count clamps negative/non-finite to 0 and `failed` folds
 * `deliveryFailed` in. */
function toPoint(day: string, bucket: UsageSeriesBucket | undefined): UsageSeriesPoint {
  return {
    day,
    label: day.slice(5),
    total: count(bucket?.total),
    delivered: count(bucket?.delivered),
    failed: count(bucket?.failed) + count(bucket?.deliveryFailed),
    segments: count(bucket?.segments),
  };
}

/** The backend series → chart points (no zero fill; maps only the buckets the
 * backend returned; `failed` includes `deliveryFailed`; negative/non-finite
 * counts clamp to 0). Duplicate day keys are kept in order, not merged: the
 * series is the backend's, and `buildUsageSeriesWindow` below collapses
 * duplicates by summing a day's counts when it lays the window out. */
export function usagePointsFromSeries(series: readonly UsageSeriesBucket[]): UsageSeriesPoint[] {
  return series.map((bucket) => toPoint(bucket.day, bucket));
}

/**
 * Lay the backend's day series (empty buckets omitted) into the contiguous
 * last `days` UTC-day window ending at `now`'s UTC day (oldest first): a day
 * the backend omitted is a zero-height point, never an invented value.
 * `series === undefined` (the backend has no history series) returns
 * `undefined` and the caller renders no card.
 */
export function buildUsageSeriesWindow(
  series: readonly UsageSeriesBucket[] | undefined,
  days: number,
  now: Date = new Date(),
): UsageSeriesPoint[] | undefined {
  if (series === undefined) return undefined;
  // Duplicate day buckets merge by summing their counts (deliveryFailed folds
  // into failed), so an API that emits two partial buckets for one UTC day
  // never silently drops the earlier one; every count clamps negative and
  // non-finite values to 0 before summing.
  const byDay = new Map<string, UsageSeriesBucket>();
  for (const bucket of series) {
    const prior = byDay.get(bucket.day);
    if (!prior) {
      byDay.set(bucket.day, bucket);
    } else {
      byDay.set(bucket.day, {
        day: bucket.day,
        total: count(prior.total) + count(bucket.total),
        delivered: count(prior.delivered) + count(bucket.delivered),
        failed: count(prior.failed) + count(bucket.failed),
        deliveryFailed: count(prior.deliveryFailed) + count(bucket.deliveryFailed),
        segments: count(prior.segments) + count(bucket.segments),
      });
    }
  }
  const end = utcDayStartMs(now);
  const span = Number.isFinite(days) ? Math.max(0, Math.floor(days)) : 0;
  const points: UsageSeriesPoint[] = [];
  for (let offset = span - 1; offset >= 0; offset -= 1) {
    const day = utcDayKey(new Date(end - offset * DAY_MS));
    points.push(toPoint(day, byDay.get(day)));
  }
  return points;
}

// ---------------------------------------------------------------------------
// Chart geometry and drawing (Canvas, square bars, straight grid lines)
// ---------------------------------------------------------------------------

/** The mini chart's height: 40 pt, no axes. */
const MINI_HEIGHT = 40;
/** The mini chart's top margin so the tallest bar never touches the edge. */
const MINI_TOP_MARGIN = 2;
/** The detail plot's height. */
const CHART_HEIGHT = 168;
/** The detail plot's top margin (the top grid line sits here). */
const CHART_TOP_MARGIN = 8;
/** The y-axis label column width. */
const CHART_Y_AXIS_WIDTH = 34;
/** The widest bar, in points (the reference design's maxBarSize). */
const MAX_BAR_WIDTH = 28;

const canvasFill: ViewStyle = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 };

const focusRing = (): ViewStyle => ({ outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: 1 });

/** The pointer state of the card: a tint over the card's own `pane()` fill,
 * never replacing it. On a blur-capable host `pane()` paints the card as its
 * `backgroundColor`, so one `hover` gradient layer sits over that fill; on a
 * blur-less host `pane()` paints the opaque `background` plus the card as a
 * `backgroundImage` layer, so the hover layer goes over the same card layer.
 * Either way the heavy card face keeps its fill under the pointer (never the
 * airy bare `hover` fill). */
const hoverTint = (): ViewStyle => ({
  backgroundImage: liveBlurBlocked()
    ? `linear-gradient(${token("hover")}, ${token("hover")}), linear-gradient(${token("card")}, ${token("card")})`
    : `linear-gradient(${token("hover")}, ${token("hover")})`,
});

/** The axis-label text style. Built per read (never at module scope) so the
 * muted-foreground colour follows live light/dark scheme switches. */
const mutedText = (): TextStyle => ({ fontSize: 11, fontVariant: ["tabular-nums"], color: token("muted-foreground") });

/** The one predicate for a point's visible height: the larger of `total` and
 * the stacked delivered+failed (the numbers the bars draw), sanitised. Both
 * `hasData` and `chartScale` derive from it so an empty hint and the chart
 * agree on whether a point is drawable. */
function pointValue(point: UsageSeriesPoint): number {
  return Math.max(count(point.total), count(point.delivered) + count(point.failed));
}

/** The chart's value scale: the tallest point height (`pointValue`) and an
 * even integer top tick so the axis labels stay integers. */
function chartScale(points: readonly UsageSeriesPoint[]): { max: number; tickMax: number } {
  let max = 0;
  for (const point of points) {
    const value = pointValue(point);
    if (value > max) max = value;
  }
  if (max <= 0) return { max: 0, tickMax: 0 };
  return { max, tickMax: Math.ceil(max / 2) * 2 };
}

/** Draw the stacked square bars (delivered below, failed above) for one
 * window into a `usable`-tall area ending at `baseY`. Every bar is one
 * `cx.fillRect` call: square corners, no path, no radius. */
function drawStackedBars(
  cx: CanvasRenderingContext2D,
  points: readonly UsageSeriesPoint[],
  width: number,
  height: number,
  opts: { topMargin: number; tickMax: number },
): void {
  if (points.length === 0 || width <= 0 || height <= 0 || opts.tickMax <= 0) return;
  const usable = Math.max(1, height - opts.topMargin);
  const slot = width / points.length;
  const barWidth = Math.max(1, Math.min(MAX_BAR_WIDTH, slot * 0.58));
  const deliveredColor = token("success");
  const failedColor = token("destructive");
  for (let i = 0; i < points.length; i += 1) {
    const point = points[i];
    const delivered = count(point.delivered);
    const failed = count(point.failed);
    if (delivered <= 0 && failed <= 0) continue;
    const x = i * slot + (slot - barWidth) / 2;
    const deliveredH = (delivered / opts.tickMax) * usable;
    const failedH = (failed / opts.tickMax) * usable;
    if (deliveredH > 0) {
      cx.fillStyle = deliveredColor;
      cx.fillRect(x, height - deliveredH, barWidth, deliveredH);
    }
    if (failedH > 0) {
      cx.fillStyle = failedColor;
      cx.fillRect(x, height - deliveredH - failedH, barWidth, failedH);
    }
  }
}

// ---------------------------------------------------------------------------
// Public types and defaults
// ---------------------------------------------------------------------------

/** The card's copy: every visible string and accessible label has an English
 * default here and can be localized through `labels`. */
export interface ChartStatCardLabels {
  /** The visible detail affordance on the card; "View details" by default. */
  detail: string;
  /** The accessible hint after the label; "click to view statistics detail" by default. */
  accessibleHint: string;
  /** The mini chart's accessible label; `${label} mini bar chart` by default. */
  miniChart: (label: string) => string;
  /** The detail plot's accessible label; `${label} detail chart` by default. */
  detailChart: (label: string) => string;
  /** The detail table's accessible label; "Per-day detail" by default. */
  table: string;
  /** Table column headings. */
  day: string;
  total: string;
  delivered: string;
  failed: string;
  segments: string;
  /** Legend row labels. */
  deliveredLegend: string;
  failedLegend: string;
  /** The empty-window hint (shown instead of a 0% chart); "No records in this window" by default. */
  emptyHint: string;
  /** The detail dialog's close control; "Close" by default. */
  close: string;
}

const DEFAULT_CHART_STAT_CARD_LABELS: ChartStatCardLabels = {
  detail: "View details",
  accessibleHint: "click to view statistics detail",
  miniChart: (label) => `${label} mini bar chart`,
  detailChart: (label) => `${label} detail chart`,
  table: "Per-day detail",
  day: "Date",
  total: "Total",
  delivered: "Delivered",
  failed: "Failed",
  segments: "Segments",
  deliveredLegend: "Delivered",
  failedLegend: "Failed",
  emptyHint: "No records in this window",
  close: "Close",
};

/** What `ChartStatCard` takes: the host's summary copy plus the contiguous
 * window points the pure helpers built from the backend series. */
export interface ChartStatCardProps {
  /** The card's label (e.g. "Last 7 days sends"); also the dialog title. */
  label: string;
  /** The headline value the host computed from the same series (e.g. 46). */
  value: string | number;
  /** An optional sub-line under the value (delivered rate, counts...). */
  sub?: JSX.Element | string;
  /** The contiguous window points; `undefined` = no backend series → the card renders nothing. */
  points: UsageSeriesPoint[] | undefined;
  /** The summary line above the detail chart (the same totals as the series). */
  detailSummary?: JSX.Element | string;
  /** Overrides the accessible name; `${label}: ${labels.accessibleHint}` by default. */
  accessibilityLabel?: string;
  /** Partial copy overrides (English defaults). */
  labels?: Partial<ChartStatCardLabels>;
  /** The card root's testID; derived parts use it as a prefix (`chart-stat-card` by default). */
  testID?: string;
  style?: ViewStyle;
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** A string or a caller's element line, rendered as muted copy or a row. */
function CardLine(props: { value?: JSX.Element | string; testID?: string; style?: TextStyle }) {
  return (
    <If when={props.value !== undefined && props.value !== ""}>
      <If
        when={typeof props.value === "string"}
        else={<View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: 10 }}>{props.value}</View>}
      >
        <Text
          testID={props.testID}
          style={{ fontSize: 12, lineHeight: 17, color: token("muted-foreground"), fontVariant: ["tabular-nums"], ...(props.style ?? {}) }}
        >
          {typeof props.value === "string" ? props.value : ""}
        </Text>
      </If>
    </If>
  );
}

function LegendItem(props: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: 8, height: 8, ...corners(2), backgroundColor: props.color }} />
      <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{props.label}</Text>
    </View>
  );
}

function NumberCell(props: { value: number }) {
  return (
    <Text style={{ fontSize: 13, fontVariant: ["tabular-nums"], color: token("foreground") }}>
      {String(count(props.value))}
    </Text>
  );
}

// ---------------------------------------------------------------------------
// ChartStatCard
// ---------------------------------------------------------------------------

/**
 * A traceable statistics card. `points` must be the backend-traceable,
 * bucket-aggregated series laid into a contiguous window by
 * `buildUsageSeriesWindow`; the host supplies the headline value/sub-line
 * from the same series. With no series (`points === undefined`) the component
 * renders nothing. The card is one press target (`role="button"`): pressing
 * it (or Enter/Space on it) opens a read-only detail dialog with the summary,
 * the full stacked chart (integer axis labels, straight grid lines, legend)
 * and the per-day table; an all-zero window shows the empty hint instead of a
 * 0% chart. No value is ever computed or invented here.
 */
export function ChartStatCard(props: ChartStatCardProps) {
  const points = (): UsageSeriesPoint[] | undefined => props.points;
  const detailPoints = (): UsageSeriesPoint[] => points() ?? [];
  // The same predicate chartScale uses: a point with delivered+failed > 0 is
  // data even when its total reads 0, so the empty hint never hides a bar.
  const hasData = (): boolean => detailPoints().some((point) => pointValue(point) > 0);
  const labels = (): ChartStatCardLabels => ({ ...DEFAULT_CHART_STAT_CARD_LABELS, ...(props.labels ?? {}) });
  const prefix = (): string => props.testID ?? "chart-stat-card";
  const accessibleName = (): string => props.accessibilityLabel ?? `${props.label}: ${labels().accessibleHint}`;
  const open = signal(false);
  // A transient no-series gap (the backend drops the series while the dialog
  // is open) closes the detail, so when the series returns the card does not
  // reopen the dialog by itself.
  effect(() => {
    if (points() === undefined && open()) open.set(false);
  });

  const yTicks = (): number[] => {
    const scale = chartScale(detailPoints());
    return [scale.tickMax, scale.tickMax / 2, 0];
  };
  const xLabelStride = (): number => Math.max(1, Math.ceil(detailPoints().length / 8));
  const showsXLabel = (index: number, total: number): boolean => index % xLabelStride() === 0 || index === total - 1;

  // The mini chart: 40 pt, no axes, stacked square bars (delivered + failed).
  const drawMini = (cx: CanvasRenderingContext2D, { width, height }: { width: number; height: number }) => {
    cx.clearRect(0, 0, width, height);
    const list = detailPoints();
    const scale = chartScale(list);
    if (scale.max <= 0) return;
    drawStackedBars(cx, list, width, height, { topMargin: MINI_TOP_MARGIN, tickMax: scale.tickMax });
  };

  // The detail chart: straight horizontal grid lines at 0 / half / max, then
  // the same stacked square bars on the same scale.
  const drawDetail = (cx: CanvasRenderingContext2D, { width, height }: { width: number; height: number }) => {
    cx.clearRect(0, 0, width, height);
    const list = detailPoints();
    const scale = chartScale(list);
    if (list.length === 0 || scale.max <= 0 || width <= 0 || height <= 0) return;
    const usable = Math.max(1, height - CHART_TOP_MARGIN);
    const yFor = (value: number): number => height - (Math.max(0, value) / scale.tickMax) * usable;
    cx.fillStyle = token("border");
    for (const tick of [0, scale.tickMax / 2, scale.tickMax]) {
      const y = Math.round(yFor(tick));
      cx.fillRect(0, Math.max(0, Math.min(height - 1, y)), width, 1);
    }
    drawStackedBars(cx, list, width, height, { topMargin: CHART_TOP_MARGIN, tickMax: scale.tickMax });
  };

  return (
    <If when={points() !== undefined}>
      <>
        <View
          testID={props.testID}
          role="button"
          accessibilityLabel={accessibleName()}
          onPress={() => open.set(true)}
          hoverStyle={hoverTint()}
          activeStyle={{ opacity: 0.92 }}
          focusVisibleStyle={focusRing()}
          style={[
            pane(),
            {
              flexDirection: "column",
              gap: 8,
              paddingHorizontal: 16,
              paddingVertical: 14,
              ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
            },
            props.style ?? {},
          ]}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <Text testID={`${prefix()}-label`} style={{ fontSize: 12, color: token("muted-foreground"), numberOfLines: 1 }}>
              {props.label}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 2, flexShrink: 0 }}>
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{labels().detail}</Text>
              <Icon name="chevron-right" size={13} tint={token("muted-foreground")} />
            </View>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", gap: 4, columnGap: 10 }}>
            <Text
              testID={`${prefix()}-value`}
              style={{
                fontSize: 26,
                lineHeight: 31,
                fontWeight: "600",
                letterSpacing: -0.5,
                fontVariant: ["tabular-nums"],
                color: token("foreground"),
              }}
            >
              {String(props.value)}
            </Text>
            <CardLine value={props.sub} testID={`${prefix()}-sub`} />
          </View>
          <View
            testID={`${prefix()}-mini-chart`}
            accessible
            accessibilityLabel={hasData() ? labels().miniChart(props.label) : labels().emptyHint}
            role={hasData() ? "image" : undefined}
            style={{ width: "100%", height: MINI_HEIGHT, position: "relative", justifyContent: "center" }}
          >
            <If
              when={hasData()}
              else={
                <View testID={`${prefix()}-empty`} style={{ alignItems: "center", justifyContent: "center", height: MINI_HEIGHT }}>
                  <Text style={{ fontSize: 11.5, lineHeight: 16, color: token("muted-foreground"), textAlign: "center" }}>{labels().emptyHint}</Text>
                </View>
              }
            >
              <Canvas draw={drawMini} style={{ ...canvasFill, pointerEvents: "none" }} />
            </If>
          </View>
        </View>

        <Dialog
          open={open()}
          onOpenChange={(next) => open.set(next)}
          title={props.label}
          icon="chart-candlestick"
          size="lg"
          maxHeight={560}
          closeLabel={labels().close}
          testID={`${prefix()}-detail`}
          footer={
            <Button
              testID={`${prefix()}-detail-close`}
              label={labels().close}
              variant="outline"
              size="sm"
              onPress={() => open.set(false)}
            />
          }
        >
          <View style={{ gap: 12, width: "100%" }}>
            <If when={props.detailSummary !== undefined && props.detailSummary !== ""}>
              <View testID={`${prefix()}-detail-summary`}>
                <CardLine value={props.detailSummary} />
              </View>
            </If>
            <If
              when={hasData()}
              else={
                <View
                  testID={`${prefix()}-detail-empty`}
                  style={{ paddingVertical: 28, alignItems: "center", justifyContent: "center" }}
                >
                  <Text style={{ fontSize: 13, lineHeight: 19, color: token("muted-foreground"), textAlign: "center" }}>
                    {labels().emptyHint}
                  </Text>
                </View>
              }
            >
              <View testID={`${prefix()}-detail-content`} style={{ gap: 12, width: "100%" }}>
                <View testID={`${prefix()}-detail-chart`} style={{ gap: 6, width: "100%" }}>
                  <View style={{ flexDirection: "row", alignItems: "stretch" }}>
                    <View
                      testID={`${prefix()}-detail-yaxis`}
                      style={{
                        width: CHART_Y_AXIS_WIDTH,
                        height: CHART_HEIGHT,
                        paddingTop: CHART_TOP_MARGIN,
                        paddingRight: 6,
                        justifyContent: "space-between",
                        alignItems: "flex-end",
                      }}
                    >
                      <Each of={yTicks()} key="index">
                        {(tick) => <Text style={mutedText()}>{String(Math.round(tick()))}</Text>}
                      </Each>
                    </View>
                    <View
                      testID={`${prefix()}-detail-plot`}
                      accessible
                      accessibilityLabel={labels().detailChart(props.label)}
                      role="image"
                      style={{ flex: 1, height: CHART_HEIGHT, position: "relative" }}
                    >
                      <Canvas draw={drawDetail} style={{ ...canvasFill, pointerEvents: "none" }} />
                    </View>
                  </View>
                  <View
                    testID={`${prefix()}-detail-xaxis`}
                    style={{ flexDirection: "row", marginLeft: CHART_Y_AXIS_WIDTH }}
                  >
                    <Each of={detailPoints()} key={(point) => point.day}>
                      {(point, index) => (
                        <View style={{ flex: 1, alignItems: "center", minWidth: 0 }}>
                          <If when={showsXLabel(index(), detailPoints().length)}>
                            <Text style={mutedText()}>{point().label}</Text>
                          </If>
                        </View>
                      )}
                    </Each>
                  </View>
                  <View
                    testID={`${prefix()}-detail-legend`}
                    style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 16, marginTop: 2 }}
                  >
                    <LegendItem color={token("success")} label={labels().deliveredLegend} />
                    <LegendItem color={token("destructive")} label={labels().failedLegend} />
                  </View>
                </View>
                <Table testID={`${prefix()}-detail-table`} accessibilityLabel={labels().table} scrollable={false}>
                  <TableHeader>
                    <TableRow>
                      <TableHead flex={1.3}>{labels().day}</TableHead>
                      <TableHead flex={0.8} align="end">{labels().total}</TableHead>
                      <TableHead flex={0.8} align="end">{labels().delivered}</TableHead>
                      <TableHead flex={0.8} align="end">{labels().failed}</TableHead>
                      <TableHead flex={0.8} align="end">{labels().segments}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <Each of={detailPoints()} key={(point) => point.day}>
                      {(point) => (
                        <TableRow>
                          <TableCell flex={1.3}>{point().day}</TableCell>
                          <TableCell flex={0.8} align="end"><NumberCell value={point().total} /></TableCell>
                          <TableCell flex={0.8} align="end"><NumberCell value={point().delivered} /></TableCell>
                          <TableCell flex={0.8} align="end"><NumberCell value={point().failed} /></TableCell>
                          <TableCell flex={0.8} align="end"><NumberCell value={point().segments} /></TableCell>
                        </TableRow>
                      )}
                    </Each>
                  </TableBody>
                </Table>
              </View>
            </If>
          </View>
        </Dialog>
      </>
    </If>
  );
}
