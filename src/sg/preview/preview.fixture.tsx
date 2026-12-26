// Host-owned private catalog fixture for the public PreviewPanel tests.
//
// Every entry here is plain string copy and a host renderer — no demo manifest
// entry and no demo registry lookup. A `?entry=&variant=&state=&theme=` query
// is installed through a module stand-in for `nsh`'s UrlScheme, and a
// `globalThis.location` is not needed.
//
// Signals drive the runtime swaps: `entriesSignal` / `categoriesSignal` /
// `labelsSignal` / `renderersSignal` replace the props while the panel stays
// mounted; `swap` presses a real button so the test drives it like a user.

import { colorScheme, mount, signal, Text, token, View } from "nsh";
import { PreviewPanel, type PreviewCatalogCategory, type PreviewCatalogEntry, type PreviewPanelLabels, type PreviewRenderer } from "../preview";

function RevenueCard(props: { variantId: string; state: string }) {
  const empty = props.state === "empty";
  const compact = props.variantId === "compact";
  return (
    <View testID={empty ? "fixture-revenue-empty" : "fixture-revenue"} style={{ width: 200, padding: 12, gap: 6, backgroundColor: token("card") }}>
      <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{empty ? "No revenue yet" : compact ? "Compact revenue" : "Monthly revenue"}</Text>
      <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{empty ? "Connect a source to begin." : "$48,200"}</Text>
    </View>
  );
}

function RecentActivity(props: { variantId: string; state: string }) {
  return (
    <View testID="fixture-activity" style={{ width: 200, padding: 12, gap: 6, backgroundColor: token("card") }}>
      <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{`Activity · ${props.variantId} · ${props.state}`}</Text>
    </View>
  );
}

function IncidentBanner(props: { variantId: string; state: string }) {
  return (
    <View testID="fixture-incident" style={{ width: 200, padding: 12, gap: 6, backgroundColor: token("card") }}>
      <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{`Incident · ${props.state}`}</Text>
    </View>
  );
}

function GrownWidget() {
  return (
    <View testID="fixture-grown" style={{ width: 200, padding: 12, gap: 6, backgroundColor: token("card") }}>
      <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>Grown widget</Text>
    </View>
  );
}

function LogoLockup() {
  return (
    <View testID="fixture-logo" style={{ width: 200, padding: 12, gap: 6, backgroundColor: token("card") }}>
      <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>Logo lockup</Text>
    </View>
  );
}

function SidebarRow() {
  return (
    <View testID="fixture-sidebar-row" style={{ width: 200, padding: 12, gap: 6, backgroundColor: token("card") }}>
      <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>Sidebar row</Text>
    </View>
  );
}

const baseEntries: readonly PreviewCatalogEntry[] = [
  {
    id: "RevenueCard",
    name: "Revenue card",
    category: "billing",
    tags: ["billing", "metric", "private"],
    summary: "A private billing card with a full and a compact variant.",
    source: "src/app/billing/RevenueCard.tsx",
    renderedBy: "The host's RevenueCard renderer reads variantId and state.",
    covers: ["RevenueCard"],
    variants: [
      { id: "full", label: "Full card" },
      { id: "compact", label: "Compact card" },
    ],
    states: ["default", "empty"],
    explanations: { error: "Billing cards do not declare an error state." },
    notes: "Private notes for the billing card.",
  },
  {
    id: "RecentActivity",
    name: "Recent activity",
    category: "billing",
    tags: ["feed", "activity"],
    summary: "A private activity feed.",
    source: "src/app/billing/RecentActivity.tsx",
    renderedBy: "The host's RecentActivity renderer.",
    covers: ["RecentActivity"],
    variants: [{ id: "full", label: "Full feed" }],
    states: ["default"],
    runtimeNote: "Reads the host's activity stream; no demo registry involved.",
  },
  {
    id: "IncidentBanner",
    name: "Incident banner",
    category: "ops",
    tags: ["incident", "status"],
    summary: "An operations banner with a refusable error state without a custom explanation.",
    source: "src/app/ops/IncidentBanner.tsx",
    renderedBy: "The host's IncidentBanner renderer.",
    covers: ["IncidentBanner"],
    variants: [{ id: "default", label: "Default banner" }],
    states: ["default"],
  },
  {
    id: "NoRendererWidget",
    name: "No renderer widget",
    category: "ops",
    tags: ["broken"],
    summary: "An entry deliberately missing a renderer.",
    source: "src/app/ops/NoRendererWidget.tsx",
    renderedBy: "Missing on purpose.",
    covers: ["NoRendererWidget"],
    variants: [{ id: "default", label: "Default" }],
    states: ["default"],
  },
  {
    id: "NoVariantWidget",
    name: "No variant widget",
    category: "misc",
    tags: ["novariant"],
    summary: "An entry with an empty variants list.",
    source: "src/app/misc/NoVariantWidget.tsx",
    renderedBy: "No variants declared.",
    covers: ["NoVariantWidget"],
    variants: [],
    states: ["default"],
  },
  {
    id: "EmptyCatalogProbe",
    name: "Empty catalog probe",
    category: "misc",
    tags: ["unused"],
    summary: "Only present in the default catalog for the group ordering check.",
    covers: ["EmptyCatalogProbe"],
    variants: [{ id: "default", label: "Default" }],
    states: ["default"],
  },
];

const baseCategories: readonly PreviewCatalogCategory[] = [
  { id: "billing", label: "Billing widgets", icon: "activity" },
  { id: "ops", label: "Operations", icon: "panel-top" },
];

const baseRenderers: Readonly<Record<string, PreviewRenderer>> = {
  RevenueCard,
  RecentActivity,
  IncidentBanner,
  NoVariantWidget: LogoLockup,
  EmptyCatalogProbe: SidebarRow,
};

// The swapped catalog replaces the whole list with one new entry: the panel's
// selection (which pointed at the old first entry) must fall back to the new
// first entry; the partial labels override only the named fields.
const swappedEntries: readonly PreviewCatalogEntry[] = [
  {
    id: "GrownWidget",
    name: "Grown widget",
    category: "growth",
    tags: ["growth", "added"],
    summary: "Added after mount.",
    renderedBy: "The host's GrownWidget renderer.",
    covers: ["GrownWidget"],
    variants: [{ id: "default", label: "Default" }],
    states: ["default"],
  },
];

const swappedCategories: readonly PreviewCatalogCategory[] = [{ id: "growth", label: "Growth widgets", icon: "blocks" }];

const swappedRenderers: Readonly<Record<string, PreviewRenderer>> = { GrownWidget };

const swappedLabel: Partial<PreviewPanelLabels> = { tags: "LABELS", search: "Find a widget", metadata: "Details" };

export function PreviewPanelFixture() {
  const entries = signal<readonly PreviewCatalogEntry[]>(baseEntries);
  const categories = signal<readonly PreviewCatalogCategory[]>(baseCategories);
  const renderers = signal<Readonly<Record<string, PreviewRenderer>>>(baseRenderers);
  const labels = signal<Partial<PreviewPanelLabels> | undefined>(undefined);
  const swapped = signal(false);
  const swap = () => {
    swapped.set(!swapped());
    if (swapped()) {
      entries.set(swappedEntries);
      categories.set(swappedCategories);
      renderers.set(swappedRenderers);
      labels.set(swappedLabel);
    } else {
      entries.set(baseEntries);
      categories.set(baseCategories);
      renderers.set(baseRenderers);
      labels.set(undefined);
    }
  };
  return (
    <View testID="preview-fixture-root" style={{ width: "100%", padding: 12, gap: 8 }}>
      <Text testID="fixture-scheme">{`Scheme: ${colorScheme()}`}</Text>
      <View role="button" testID="fixture-swap" accessibilityLabel="Swap catalog" onPress={swap}>
        <Text style={{ fontSize: 12, color: token("foreground") }}>Swap catalog</Text>
      </View>
      <View role="button" testID="fixture-clear" accessibilityLabel="Clear entries" onPress={() => entries.set([])}>
        <Text style={{ fontSize: 12, color: token("foreground") }}>Clear entries</Text>
      </View>
      <PreviewPanel
        testID="x"
        entries={entries()}
        renderers={renderers()}
        categories={categories()}
        labels={labels()}
      />
    </View>
  );
}

mount(PreviewPanelFixture);
