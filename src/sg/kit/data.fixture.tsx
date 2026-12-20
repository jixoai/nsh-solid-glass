// Data kit specimens: a sortable/selectable DataTable with live readouts, an
// empty DataTable, and a controlled Tree. Every readout holds the state the
// component actually reported, so tests drive the real controls and read the
// result back rather than inspecting styles behind the runtime's back.

import { colorScheme, mount, setColorScheme, signal, Text, token, View } from "nsh";
import type { DataTableColumn, DataTableSelection, DataTableSort, TreeItem } from "nsh/base";
import { DataTable, Tree } from "./data";

type Release = {
  name: string;
  size: number;
  status: string;
};

const releases: Release[] = [
  { name: "Alpha", size: 120, status: "Ready" },
  { name: "Bravo", size: 80, status: "Queued" },
  { name: "Charlie", size: 40, status: "Blocked" },
];

const columns: DataTableColumn[] = [
  { key: "name", title: "Name", width: 140, sortable: true },
  { key: "size", title: "Size", width: 90, align: "end", sortable: true },
  { key: "status", title: "Status", width: 110 },
];

const treeItems: TreeItem[] = [
  {
    id: "src",
    label: "src",
    children: [
      { id: "main", label: "main.ts" },
      { id: "kit", label: "kit.ts" },
    ],
  },
  { id: "readme", label: "README.md" },
];

function ReleaseTable() {
  const sort = signal<DataTableSort | null>(null);
  const selection = signal<DataTableSelection | null>(null);
  const rowPresses = signal(0);
  const columnPresses = signal(0);
  const sortChanges = signal(0);

  const rows = () => {
    const by = sort();
    if (!by) return releases;
    const direction = by.direction === "descending" ? -1 : 1;
    return releases.slice().sort((a, b) => {
      if (by.key === "size") return (a.size - b.size) * direction;
      return a.name.localeCompare(b.name) * direction;
    });
  };

  return (
    <View style={{ gap: 8, width: 520 }}>
      <Text testID="data-readout">
        {`sort:${sort()?.key ?? "none"}:${sort()?.direction ?? "-"} selected:${selection()?.row ?? "none"} rows:${rowPresses()} columns:${columnPresses()} changes:${sortChanges()}`}
      </Text>
      <DataTable
        testID="data-table"
        accessibilityLabel="Releases"
        columns={columns}
        data={rows()}
        sort={sort()}
        selection={selection()}
        onSortChange={({ sort: next }) => {
          sortChanges.update((value) => value + 1);
          sort.set(next);
          selection.set(null);
        }}
        onSelectionChange={({ selection: next }) => selection.set(next)}
        onRowPress={() => rowPresses.update((value) => value + 1)}
        onColumnPress={() => columnPresses.update((value) => value + 1)}
        rowHeight={34}
        headerHeight={34}
        style={{ height: 180 }}
      />
      <DataTable
        testID="data-empty"
        accessibilityLabel="Empty releases"
        columns={columns}
        data={[]}
        style={{ height: 120 }}
        empty={
          <View style={{ padding: 16, alignItems: "center", gap: 3 }}>
            <Text testID="data-empty-state" style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>
              No releases
            </Text>
            <Text style={{ fontSize: 12, color: token("muted-foreground") }}>Try another filter.</Text>
          </View>
        }
      />
    </View>
  );
}

function ProjectTree() {
  const expanded = signal<string[]>([]);
  const selected = signal<string | null>(null);
  const actions = signal<string[]>([]);

  return (
    <View style={{ gap: 8, width: 320 }}>
      <Text testID="tree-readout">
        {`expanded:${expanded().join("+") || "none"} selected:${selected() ?? "none"} actions:${actions().join("+") || "none"}`}
      </Text>
      <Tree
        testID="data-tree"
        accessibilityLabel="Project files"
        items={treeItems}
        expanded={expanded()}
        selected={selected()}
        onExpandedChange={({ expanded: next }) => expanded.set(next)}
        onSelectedChange={({ selected: next }) => selected.set(next)}
        onAction={({ id }) => actions.update((value) => [...value, id])}
        style={{ height: 200 }}
      />
    </View>
  );
}

function Harness() {
  return (
    <View style={{ padding: 16, gap: 18, backgroundColor: token("background") }}>
      <View role="button" accessibilityLabel="Toggle scheme" onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")} style={{ alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 6, backgroundColor: token("field") }}>
        <Text>Toggle scheme</Text>
      </View>
      <ReleaseTable />
      <ProjectTree />
    </View>
  );
}

mount(Harness);
