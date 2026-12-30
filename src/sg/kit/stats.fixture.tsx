// The ChartStatCard contract fixture: a 7-day window built from a backend
// series (with omitted buckets zero-filled), a no-series card (renders
// nothing), an all-zero window (detail shows the empty hint), and a focus
// tracker around the card so the keyboard test can walk the real Tab order.
// A test fixture, not an export.

import { colorScheme, effect, keymap, mount, setColorScheme, signal, Text, token, View, type JSX } from "nsh";
import { Button } from "./base";
import { ChartStatCard, buildUsageSeriesWindow, type UsageSeriesBucket } from "./stats";

const NOW = new Date(Date.UTC(2026, 11, 30, 12, 0, 0));

// The backend series: 12-26 and 12-28 omitted (empty buckets); 12-29 reports a
// deliveryFailed count that sums with failed (failed: 0 + deliveryFailed: 1).
const SERIES: UsageSeriesBucket[] = [
  { day: "2026-12-24", total: 4, delivered: 4, failed: 0, segments: 8 },
  { day: "2026-12-25", total: 6, delivered: 5, failed: 1, segments: 10 },
  { day: "2026-12-27", total: 3, delivered: 3, failed: 0, segments: 6 },
  { day: "2026-12-29", total: 12, delivered: 11, failed: 0, deliveryFailed: 1, segments: 22 },
  { day: "2026-12-30", total: 12, delivered: 12, failed: 0, segments: 24 },
];

const ZERO_SERIES: UsageSeriesBucket[] = [];

const focus = signal("none");

function FixtureButton(props: { label: string; testID: string; onPress?: () => void }) {
  return (
    <Button
      testID={props.testID}
      label={props.label}
      size="sm"
      variant="secondary"
      onPress={props.onPress}
      style={{ alignSelf: "flex-start" }}
    />
  );
}

function Harness() {
  const week = buildUsageSeriesWindow(SERIES, 7, NOW) ?? [];
  const empty = buildUsageSeriesWindow(ZERO_SERIES, 7, NOW) ?? [];
  const togglePoints = signal(true);
  // The card's points prop is reactive so the test can prove a series swap
  // (no series -> a series) mounts the card and vice versa.
  const reactiveSeries = signal<UsageSeriesBucket[] | undefined>(SERIES);
  const reactivePoints = () => buildUsageSeriesWindow(reactiveSeries(), 7, NOW);
  effect(() => keymap.bind("mod+k", () => reactiveSeries.set(reactiveSeries() === undefined ? SERIES : undefined)));
  // A live scheme switch so the theme test can prove the detail axis labels
  // follow light/dark while the dialog is open (keyboard only: the modal
  // covers the page's buttons).
  effect(() => keymap.bind("mod+shift+l", () => setColorScheme(colorScheme() === "dark" ? "light" : "dark")));
  return (
    <View style={{ width: 760, padding: 18, gap: 16, backgroundColor: token("background") }}>
      <Text testID="stats-focus">{`Focus: ${focus()}`}</Text>
      <View onFocusIn={() => focus.set("before")} style={{ width: 240 }}>
        <FixtureButton label="Before card" testID="stats-before" />
      </View>
      <If when={togglePoints()}>
        <View onFocusIn={() => focus.set("card")} style={{ width: 360 }}>
          <ChartStatCard
            testID="stats-card-week"
            label="Sends in the last 7 days"
            value={37}
            sub="Delivered rate 94.6% · Delivered 35 · Failed 2 · Segments 70"
            points={week}
            detailSummary="Total 37 · Delivered 35 · Failed 2 · Segments 70"
          />
        </View>
      </If>
      <View style={{ width: 360 }}>
        <ChartStatCard
          testID="stats-card-none"
          label="No series"
          value="—"
          points={undefined}
          labels={{ detail: "View details", accessibleHint: "click to view statistics detail" }}
        />
      </View>
      <View style={{ width: 360 }}>
        <ChartStatCard
          testID="stats-card-empty"
          label="Empty window"
          value={0}
          points={empty}
          detailSummary="Total 0 · Delivered 0 · Failed 0 · Segments 0"
          labels={{ emptyHint: "No records in this window" }}
        />
      </View>
      <View style={{ width: 360 }}>
        <ChartStatCard
          testID="stats-card-delivered"
          label="Delivered with zero total"
          value={5}
          points={[{ day: "2026-12-30", label: "12-30", total: 0, delivered: 5, failed: 0, segments: 1 }]}
        />
      </View>
      <View style={{ width: 360 }}>
        <ChartStatCard testID="stats-card-reactive" label="Reactive series" value={37} points={reactivePoints()} />
      </View>
      <FixtureButton label="Toggle week card" testID="stats-toggle-week" onPress={() => togglePoints.set(!togglePoints())} />
      <FixtureButton label="Toggle reactive series" testID="stats-toggle-reactive" onPress={() => reactiveSeries.set(reactiveSeries() === undefined ? SERIES : undefined)} />
    </View>
  );
}

mount(Harness);
