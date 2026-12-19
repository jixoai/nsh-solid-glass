// TileGrid specimens: an auto-column grid, a fixed two-column grid with spans,
// an interactive overlay, a constrained (scrolling) grid and an empty grid.
// Readouts hold the metrics the component reported, so a test can compare the
// component's own geometry with where layout actually put the cells.

import { mount, signal, Text, token, View } from "nsh";
import { TileGrid, type TileGridItem, type TileGridMetrics } from "./grid";

const emptyMetrics: TileGridMetrics = { width: 0, height: 0, columns: 0, rows: 0, gap: 0, rects: {} };

const autoItems: TileGridItem[] = Array.from({ length: 7 }, (_, index) => ({ id: `a${index}` }));

const spanItems: TileGridItem[] = [
  { id: "a", colSpan: 2 },
  { id: "b", rowSpan: 2 },
  { id: "c" },
  { id: "d", disabled: true },
];

const constrainedItems: TileGridItem[] = Array.from({ length: 6 }, (_, index) => ({ id: `c${index}` }));

function Cell(props: { id: string; label: string; selected?: boolean }) {
  return (
    <View style={{ flexGrow: 1, padding: 8, gap: 4, backgroundColor: token("hover-faint") }}>
      <Text testID={`cell-readout-${props.id}`}>
        {props.label}
        {props.selected ? " · selected" : ""}
      </Text>
    </View>
  );
}

function AutoGrid() {
  const metrics = signal<TileGridMetrics>(emptyMetrics);
  return (
    <View style={{ gap: 4, width: "100%" }}>
      <Text testID="auto-readout">
        auto cols:{metrics().columns} rows:{metrics().rows} height:{Math.round(metrics().height)}
      </Text>
      <TileGrid
        items={autoItems}
        minColumnWidth={180}
        maxColumns={4}
        gap={10}
        padding={8}
        rowHeight={100}
        onMetricsChange={(next) => metrics.set(next)}
        renderCell={(item, ctx) => <Cell id={`auto-${item.id}`} label={`${item.id} ${Math.round(ctx.rect.width)}x${Math.round(ctx.rect.height)}`} selected={ctx.selected} />}
        overlay={(next) => (
          <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}>
            <Text testID="auto-overlay-readout">
              overlay cols:{next.columns} a0:{Math.round(next.rects.a0?.x ?? 0)},{Math.round(next.rects.a0?.y ?? 0)}
            </Text>
          </View>
        )}
        accessibilityLabel="Auto grid"
        testID="auto-grid"
      />
    </View>
  );
}

function SpanGrid() {
  const metrics = signal<TileGridMetrics>(emptyMetrics);
  const cellPresses = signal(0);
  const overlayPresses = signal(0);
  return (
    <View style={{ gap: 4, width: 640 }}>
      <Text testID="span-readout">
        span cols:{metrics().columns} rows:{metrics().rows} cell:{cellPresses()} overlay:{overlayPresses()}
      </Text>
      <Text testID="span-rects">
        a:{metrics().rects.a?.x},{metrics().rects.a?.y},{metrics().rects.a?.width},{metrics().rects.a?.height} b:
        {metrics().rects.b?.x},{metrics().rects.b?.y},{metrics().rects.b?.width},{metrics().rects.b?.height}
      </Text>
      <TileGrid
        items={spanItems}
        columns={2}
        gap={10}
        padding={0}
        rowHeight={80}
        selectedId="c"
        onMetricsChange={(next) => metrics.set(next)}
        renderCell={(item, ctx) => (
          <View
            role="button"
            accessibilityLabel={`Cell ${item.id} press`}
            testID={`span-press-${item.id}`}
            onPress={() => cellPresses.update((value) => value + 1)}
            style={{ flexGrow: 1, padding: 8, backgroundColor: token("hover-faint") }}
          >
            <Cell id={`span-${item.id}`} label={item.disabled ? `${item.id} disabled` : item.id} selected={ctx.selected} />
          </View>
        )}
        overlay={(next) => (
          <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}>
            <View
              testID="span-overlay-marker"
              style={{
                position: "absolute",
                left: next.rects.a?.x ?? 0,
                top: next.rects.a?.y ?? 0,
                width: 20,
                height: 20,
                backgroundColor: token("brand"),
              }}
            />
            <View
              role="button"
              accessibilityLabel="Overlay press"
              testID="span-overlay-press"
              onPress={() => overlayPresses.update((value) => value + 1)}
              style={{
                position: "absolute",
                left: (next.rects.a?.x ?? 0) + 40,
                top: (next.rects.a?.y ?? 0) + 20,
                width: 80,
                height: 30,
                backgroundColor: token("background"),
              }}
            >
              <Text>Overlay</Text>
            </View>
            <Text testID="span-overlay-readout">
              overlay a:{next.rects.a?.x},{next.rects.a?.y},{next.rects.a?.width},{next.rects.a?.height}
            </Text>
          </View>
        )}
        accessibilityLabel="Span grid"
        testID="span-grid"
      />
    </View>
  );
}

function InteractiveGrid() {
  const metrics = signal<TileGridMetrics>(emptyMetrics);
  const overlayPresses = signal(0);
  return (
    <View style={{ gap: 4, width: 640 }}>
      <Text testID="interactive-readout">
        interactive overlay:{overlayPresses()} cols:{metrics().columns}
      </Text>
      <TileGrid
        items={spanItems}
        columns={2}
        gap={10}
        padding={0}
        rowHeight={80}
        overlayInteractive
        onMetricsChange={(next) => metrics.set(next)}
        renderCell={(item) => <Cell id={`interactive-${item.id}`} label={item.id} />}
        overlay={(next) => (
          <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}>
            <View
              role="button"
              accessibilityLabel="Interactive overlay press"
              testID="interactive-overlay-press"
              onPress={() => overlayPresses.update((value) => value + 1)}
              style={{
                position: "absolute",
                left: (next.rects.a?.x ?? 0) + 40,
                top: (next.rects.a?.y ?? 0) + 20,
                width: 80,
                height: 30,
                backgroundColor: token("background"),
              }}
            >
              <Text>Overlay</Text>
            </View>
          </View>
        )}
        accessibilityLabel="Interactive grid"
        testID="interactive-grid"
      />
    </View>
  );
}

function ConstrainedGrid() {
  const metrics = signal<TileGridMetrics>(emptyMetrics);
  return (
    <View style={{ gap: 4, width: 400 }}>
      <Text testID="constrained-readout">
        constrained cols:{metrics().columns} rows:{metrics().rows} height:{Math.round(metrics().height)}
      </Text>
      <TileGrid
        items={constrainedItems}
        columns={2}
        gap={10}
        rowHeight={80}
        height={140}
        onMetricsChange={(next) => metrics.set(next)}
        renderCell={(item) => <Cell id={`constrained-${item.id}`} label={item.id} />}
        accessibilityLabel="Constrained grid"
        testID="constrained-grid"
      />
    </View>
  );
}

function Harness() {
  const empty = signal<TileGridMetrics>(emptyMetrics);
  return (
    <View style={{ padding: 12, gap: 18, backgroundColor: token("background") }}>
      <AutoGrid />
      <SpanGrid />
      <InteractiveGrid />
      <ConstrainedGrid />
      <View style={{ gap: 4, width: 400 }}>
        <Text testID="empty-readout">
          empty cols:{empty().columns} rows:{empty().rows} height:{empty().height}
        </Text>
        <TileGrid
          items={[]}
          columns={3}
          onMetricsChange={(next) => empty.set(next)}
          renderCell={() => <Text>unused</Text>}
          accessibilityLabel="Empty grid"
          testID="empty-grid"
        />
      </View>
    </View>
  );
}

mount(Harness);
