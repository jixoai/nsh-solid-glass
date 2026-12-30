// The ChartStatCard contract, driven through one live fixture: the pure
// window helpers (undefined series, omitted-bucket zero fill, N-day UTC window
// ending at now's UTC day, value preservation, sums), the no-series no-card
// rule, the card's button role/name/value/sub-line/mini chart, press and
// keyboard activation opening the read-only detail dialog (summary, chart
// with axis labels and legend, per-day table rows, close), the empty-window
// hint instead of a 0% chart, and the reactive series swap.

import { expect, open, test } from "nsh/test";
import { buildUsageSeriesWindow, usagePointsFromSeries, utcDayKey, utcDayStartMs, type UsageSeriesBucket } from "./stats";

const VIEWPORT = { width: 900, height: 1200, platform: "macos" as const, reducedMotion: true };
type App = Awaited<ReturnType<typeof open>>;

const NOW = new Date(Date.UTC(2026, 11, 30, 12, 0, 0));

const SERIES: UsageSeriesBucket[] = [
  { day: "2026-12-24", total: 4, delivered: 4, failed: 0, segments: 8 },
  { day: "2026-12-25", total: 6, delivered: 5, failed: 1, segments: 10 },
  { day: "2026-12-27", total: 3, delivered: 3, failed: 0, segments: 6 },
  { day: "2026-12-29", total: 12, delivered: 11, failed: 0, deliveryFailed: 1, segments: 22 },
  { day: "2026-12-30", total: 12, delivered: 12, failed: 0, segments: 24 },
];

test("series helpers: UTC day keys and the contiguous window with omitted buckets filled with zero-height points", () => {
  const date = new Date(Date.UTC(2026, 0, 5, 23, 59, 59));
  expect(utcDayStartMs(date)).toBe(Date.UTC(2026, 0, 5));
  expect(utcDayKey(date)).toBe("2026-01-05");
  expect(utcDayKey(new Date(Date.UTC(2026, 11, 1, 0, 0, 1)))).toBe("2026-12-01");

  // No series -> undefined: the caller renders nothing.
  expect(buildUsageSeriesWindow(undefined, 7, NOW)).toBe(undefined);
  // An omitted-bucket series fills the 7 UTC days ending at now's UTC day,
  // oldest first, zero for the days the backend omitted, values preserved.
  const week = buildUsageSeriesWindow(SERIES, 7, NOW);
  expect(week?.map((point) => point.day).join(",")).toBe(
    "2026-12-24,2026-12-25,2026-12-26,2026-12-27,2026-12-28,2026-12-29,2026-12-30",
  );
  expect(week?.map((point) => point.label).join(",")).toBe("12-24,12-25,12-26,12-27,12-28,12-29,12-30");
  expect(week?.map((point) => point.total).join(",")).toBe("4,6,0,3,0,12,12");
  expect(week?.map((point) => point.delivered).join(",")).toBe("4,5,0,3,0,11,12");
  // deliveryFailed sums into failed; the omitted days are zero-height points.
  expect(week?.map((point) => point.failed).join(",")).toBe("0,1,0,0,0,1,0");
  expect(week?.map((point) => point.segments).join(",")).toBe("8,10,0,6,0,22,24");
  // Bucket sums equal the window totals (the host summary the card shows).
  const sum = (pick: (point: { total: number; delivered: number; failed: number; segments: number }) => number) =>
    (week ?? []).reduce((acc, point) => acc + pick(point), 0);
  expect(sum((p) => p.total)).toBe(37);
  expect(sum((p) => p.delivered)).toBe(35);
  expect(sum((p) => p.failed)).toBe(2);
  expect(sum((p) => p.segments)).toBe(70);

  // The window's end follows `now`'s UTC day: a next-day `now` shifts the
  // window forward and drops the oldest day; omitted days stay zero.
  const shifted = buildUsageSeriesWindow(SERIES, 7, new Date(Date.UTC(2026, 11, 31, 0, 0, 0)));
  expect(shifted?.map((point) => point.day).join(",")).toBe(
    "2026-12-25,2026-12-26,2026-12-27,2026-12-28,2026-12-29,2026-12-30,2026-12-31",
  );
  expect(shifted?.[6].total).toBe(0);
  expect(shifted?.[0].total).toBe(6);
  // An empty (but defined) series still yields the full zero-filled window;
  // a non-positive days count yields an empty window; non-finite falls to empty.
  const empty = buildUsageSeriesWindow([], 7, NOW);
  expect(empty?.length).toBe(7);
  expect(empty?.every((point) => point.total === 0 && point.delivered === 0 && point.failed === 0)).toBe(true);
  expect(buildUsageSeriesWindow(SERIES, 0, NOW)?.length).toBe(0);
  expect(buildUsageSeriesWindow(SERIES, Number.NaN, NOW)?.length).toBe(0);

  // The raw mapper never invents points; deliveryFailed folds into failed.
  const mapped = usagePointsFromSeries(SERIES);
  expect(mapped.length).toBe(SERIES.length);
  expect(mapped[3].failed).toBe(1);
  expect(mapped[3].label).toBe("12-29");

  // Duplicate day buckets merge by summing in the window (earlier buckets are
  // never dropped); every count clamps negative/non-finite to 0 in both
  // helpers, so a malformed bucket never paints a negative bar or cell.
  const merged = buildUsageSeriesWindow(
    [
      { day: "2026-12-29", total: 12, delivered: 11, failed: 0, deliveryFailed: 1, segments: 22 },
      { day: "2026-12-29", total: 1, delivered: 1, failed: 0, segments: 2 },
      { day: "2026-12-30", total: -5, delivered: Number.NaN, failed: -2, segments: -1 },
    ],
    7,
    NOW,
  );
  expect(merged?.[5].day).toBe("2026-12-29");
  expect(merged?.[5].total).toBe(13);
  expect(merged?.[5].delivered).toBe(12);
  expect(merged?.[5].failed).toBe(1);
  expect(merged?.[5].segments).toBe(24);
  expect(merged?.[6].total).toBe(0);
  expect(merged?.[6].delivered).toBe(0);
  expect(merged?.[6].failed).toBe(0);
  expect(merged?.[6].segments).toBe(0);
  const clamped = usagePointsFromSeries([{ day: "2026-12-30", total: -5, delivered: Number.NaN, failed: -2, deliveryFailed: Number.POSITIVE_INFINITY, segments: -1 }]);
  expect(clamped[0]).toEqual({ day: "2026-12-30", label: "12-30", total: 0, delivered: 0, failed: 0, segments: 0 });
});

test("no series, no card: points === undefined renders nothing", async () => {
  const app = await open("./stats.fixture.tsx", VIEWPORT);
  // The no-series card renders no root and no card wrapper at all.
  expect(app.shows("id:stats-card-none")).toBe(false);
  expect(app.layout("id:stats-card-none")).toBeNull();
  expect(app.accessibility("id:stats-card-none")).toBeNull();
  // The week card next to it is real.
  expect(app.shows("id:stats-card-week")).toBe(true);
});

test("the card is one pressable button with the big value, sub-line and a 40 pt mini chart", async () => {
  const app = await open("./stats.fixture.tsx", VIEWPORT);
  const card = app.accessibility("id:stats-card-week");
  expect(card?.role).toBe("button");
  expect(card?.label).toBe("Sends in the last 7 days: click to view statistics detail");
  expect(app.texts("id:stats-card-week-label").join("")).toBe("Sends in the last 7 days");
  expect(app.texts("id:stats-card-week-value").join("")).toBe("37");
  expect(app.texts("id:stats-card-week-sub").join("")).toContain("Delivered rate 94.6%");
  // The card's details: the read-only mini chart sits at 40 pt with no axes
  // (no axis label nodes inside the card) and role=image with a label.
  const mini = app.layout("id:stats-card-week-mini-chart");
  expect(mini).not.toBeNull();
  expect(Math.round(mini?.height ?? 0)).toBe(40);
  expect(app.accessibility("id:stats-card-week-mini-chart")?.role).toBe("image");
  expect(app.accessibility("id:stats-card-week-mini-chart")?.label).toBe("Sends in the last 7 days mini bar chart");
  // The canvas node really drew (the layout tree carries a canvas child).
  const tree = JSON.stringify(app.layoutTree());
  expect(tree.includes('"canvas"')).toBe(true);
  expect(app.shows("id:stats-card-week-detail")).toBe(false);
});

test("pressing the card opens the read-only detail dialog with summary, chart, axes, legend and per-day table rows; close returns", async () => {
  const app = await open("./stats.fixture.tsx", VIEWPORT);
  await app.press("id:stats-card-week");
  await app.waitUntil(() => app.shows("id:stats-card-week-detail"));
  const dialog = app.accessibility("id:stats-card-week-detail");
  expect(dialog?.role).toBe("dialog");
  expect(dialog?.label).toBe("Sends in the last 7 days");
  expect(app.texts("id:stats-card-week-detail-summary").join("")).toContain("Total 37");
  // Detail chart: plot image + y-axis indeed + x-axis labels + legend.
  expect(app.shows("id:stats-card-week-detail-chart")).toBe(true);
  expect(app.accessibility("id:stats-card-week-detail-plot")?.role).toBe("image");
  expect(app.accessibility("id:stats-card-week-detail-plot")?.label).toBe("Sends in the last 7 days detail chart");
  expect(app.texts("id:stats-card-week-detail-yaxis").join("|")).toBe("1260");
  expect(app.texts("id:stats-card-week-detail-xaxis").join("|")).toBe("12-2412-2512-2612-2712-2812-2912-30");
  expect(app.texts("id:stats-card-week-detail-legend").join("|")).toBe("DeliveredFailed");
  // Per-day detail table: 7 rows with the date, total, delivered, failed and
  // segment columns from the same points (zero days included).
  const table = app.accessibility("id:stats-card-week-detail-table");
  expect(table?.role).toBe("table");
  expect(table?.label).toBe("Per-day detail");
  const tableText = app.texts("id:stats-card-week-detail-table").join("");
  for (const expected of ["Date", "Total", "Delivered", "Failed", "Segments"]) {
    expect(tableText.includes(expected)).toBe(true);
  }
  for (const daily of ["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30"]) {
    expect(tableText.includes(daily)).toBe(true);
  }
  // The 12-29 row carries the summed deliveryFailed: 12 total, 11 delivered,
  // 1 failed (0 failed + 1 deliveryFailed), 22 segments.
  expect(tableText.includes("2026-12-291211122")).toBe(true);
  expect(tableText.includes("2026-12-280000")).toBe(true);

  // Closing through the footer button dismisses the dialog; the card stays.
  await app.press("id:stats-card-week-detail-close");
  await app.waitUntil(() => !app.shows("id:stats-card-week-detail"));
  expect(app.shows("id:stats-card-week-detail")).toBe(false);
  expect(app.shows("id:stats-card-week")).toBe(true);
});

test("the empty window shows the empty hint instead of a 0% chart", async () => {
  const app = await open("./stats.fixture.tsx", VIEWPORT);
  // The card-level empty face: the mini slot shows the hint and no Canvas;
  // the accessible label is the hint, not an image chart.
  expect(app.shows("id:stats-card-empty-empty")).toBe(true);
  expect(app.shows("id:stats-card-empty-mini-chart")).toBe(true);
  expect(app.accessibility("id:stats-card-empty-mini-chart")?.label).toBe("No records in this window");
  expect(app.accessibility("id:stats-card-empty-mini-chart")?.role).toBe(undefined);
  const emptyTree = JSON.stringify(app.layoutTree());
  expect(emptyTree.includes("stats-card-empty-empty")).toBe(true);
  // A window whose only point has total 0 but delivered 5 is NOT empty: the
  // same predicate (total vs delivered+failed) drives hasData and chartScale.
  expect(app.shows("id:stats-card-delivered-empty")).toBe(false);
  expect(app.accessibility("id:stats-card-delivered-mini-chart")?.role).toBe("image");
  expect(app.accessibility("id:stats-card-delivered-mini-chart")?.label).toBe("Delivered with zero total mini bar chart");
  await app.press("id:stats-card-empty");
  await app.waitUntil(() => app.shows("id:stats-card-empty-detail"));
  expect(app.shows("id:stats-card-empty-detail-empty")).toBe(true);
  expect(app.texts("id:stats-card-empty-detail-empty").join("")).toBe("No records in this window");
  // No detail chart, no table and no 0% mini chart: the empty window has no
  // bars to draw and the detail never substitutes a fake chart.
  expect(app.shows("id:stats-card-empty-detail-chart")).toBe(false);
  expect(app.shows("id:stats-card-empty-detail-table")).toBe(false);
  expect(app.shows("id:stats-card-empty-detail-content")).toBe(false);
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("id:stats-card-empty-detail"));
});

test("keyboard: Tab reaches the card and Space/Enter open the detail; Escape closes", async () => {
  const app = await open("./stats.fixture.tsx", VIEWPORT);
  // The focus tracker around the card reports the real Tab order.
  const focusOf = () => app.texts("id:stats-focus").join("");
  let reached = false;
  for (let i = 0; i < 12; i += 1) {
    await app.keyboard.press("tab");
    if (focusOf() === "Focus: card") {
      reached = true;
      break;
    }
  }
  expect(reached).toBe(true);
  await app.keyboard.press("space");
  await app.waitUntil(() => app.shows("id:stats-card-week-detail"));
  expect(app.shows("id:stats-card-week-detail")).toBe(true);
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("id:stats-card-week-detail"));
  // Back on the card, Enter opens it too.
  expect(focusOf()).toBe("Focus: card");
  await app.keyboard.press("enter");
  await app.waitUntil(() => app.shows("id:stats-card-week-detail"));
  expect(app.shows("id:stats-card-week-detail")).toBe(true);
});

test("a reactive series swap mounts and unmounts the card; no series when removed", async () => {
  const app = await open("./stats.fixture.tsx", VIEWPORT);
  expect(app.shows("id:stats-card-reactive")).toBe(true);
  // Open the detail first: a transient no-series gap closes the dialog with
  // the card, and when the series returns the dialog stays closed (never
  // reopens by itself from stale `open` state).
  await app.press("id:stats-card-reactive");
  await app.waitUntil(() => app.shows("id:stats-card-reactive-detail"));
  expect(app.shows("id:stats-card-reactive-detail")).toBe(true);
  await app.keyboard.press("mod+k");
  await app.waitUntil(() => !app.shows("id:stats-card-reactive"));
  expect(app.shows("id:stats-card-reactive")).toBe(false);
  expect(app.shows("id:stats-card-reactive-detail")).toBe(false);
  expect(app.layout("id:stats-card-reactive")).toBeNull();
  await app.keyboard.press("mod+k");
  await app.waitUntil(() => app.shows("id:stats-card-reactive"));
  expect(app.shows("id:stats-card-reactive")).toBe(true);
  expect(app.shows("id:stats-card-reactive-detail")).toBe(false);
  // The card's accessible name follows its label; locale-style overrides
  // come from labels (the component itself has no i18n import).
  expect(app.accessibility("id:stats-card-reactive")?.label).toBe("Reactive series: click to view statistics detail");
});

test("detail axis labels follow a live light/dark switch and the card hover keeps its pane fill", async () => {
  const app = await open("./stats.fixture.tsx", { ...VIEWPORT, colorScheme: "dark" });
  // Resting card fill: the pane() material (card colour over background); the
  // hover state must keep that heavy fill, only tinting over it.
  const rest = app.viewStyle("id:stats-card-week");
  expect(rest?.backgroundColor).toBeDefined();
  const restColor = rest?.backgroundColor ?? "";
  await app.hover("id:stats-card-week");
  await app.wait(80);
  const hovered = app.viewStyle("id:stats-card-week");
  // The hover fill is the same heavy card colour (the hover tint is a second
  // background gradient over it), never the airy bare `hover` token.
  expect(hovered?.backgroundColor).toBe(restColor);
  expect(hovered?.backgroundColor).not.toBe("#ffffff14");
  expect(hovered?.backgroundColor).not.toBe("#292e381a");
  await app.press("id:stats-card-week");
  await app.waitUntil(() => app.shows("id:stats-card-week-detail"));
  const darkInk = app.spanStyle("id:stats-card-week-detail-yaxis >> text:12").color;
  expect(darkInk).toBeDefined();
  await app.keyboard.press("mod+shift+l");
  await app.wait(160);
  const lightInk = app.spanStyle("id:stats-card-week-detail-yaxis >> text:12").color;
  // The muted axis-label ink is built per read (token("muted-foreground")) so
  // the live scheme switch relabels it instead of freezing the dark colour.
  expect(lightInk).not.toBe(darkInk);
  expect(lightInk).toBeDefined();
});
