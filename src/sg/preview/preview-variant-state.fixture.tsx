// Variant → state sync fixture for the public PreviewPanel: a host-owned
// catalog whose variants carry `props.previewState` mappings (a declared state,
// an undeclared mapped state and unmapped variants), plus a cycle control for
// `syncStateToVariant` (omitted, true, false). A test fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { PreviewPanel, type PreviewCatalogEntry, type PreviewRenderer } from "../preview";

function Widget(props: { variantId: string; state: string }) {
  return (
    <View testID={`vs-render-${props.state}`} style={{ width: 200, padding: 12, backgroundColor: token("card") }}>
      <Text style={{ color: token("foreground") }}>{`Widget · ${props.variantId} · ${props.state}`}</Text>
    </View>
  );
}

function StatusCard(props: { variantId: string; state: string }) {
  return (
    <View testID={`vs-status-${props.state}`} style={{ width: 200, padding: 12, backgroundColor: token("card") }}>
      <Text style={{ color: token("foreground") }}>{`Status · ${props.variantId} · ${props.state}`}</Text>
    </View>
  );
}

const entries: readonly PreviewCatalogEntry[] = [
  {
    id: "Widget",
    name: "Widget",
    category: "misc",
    variants: [
      { id: "full", label: "Full card" },
      { id: "compact", label: "Compact card" },
      { id: "loading", label: "Loading variant", props: { previewState: "loading" } },
    ],
    states: ["default", "empty", "loading"],
    explanations: { error: "No error face." },
  },
  {
    id: "StatusCard",
    name: "Status card",
    category: "misc",
    variants: [
      { id: "idle", label: "Idle" },
      { id: "submitting", label: "Submitting", props: { previewState: "loading" } },
    ],
    states: ["default", "empty"],
  },
];

const renderers: Readonly<Record<string, PreviewRenderer>> = { Widget, StatusCard };

// 0 = syncStateToVariant omitted (undefined), 1 = true, 2 = false.
const mode = signal<number>(0);
const modeLabel = () => (mode() === 0 ? "omitted" : mode() === 1 ? "true" : "false");
const syncProp = (): boolean | undefined => (mode() === 1 ? true : mode() === 2 ? false : undefined);

function VariantStateFixture() {
  return (
    <View style={{ width: 1000, padding: 12, gap: 8 }}>
      <Text testID="vs-sync-mode">{modeLabel()}</Text>
      <View role="button" testID="vs-sync-toggle" accessibilityLabel="Cycle state sync" onPress={() => mode.set((mode() + 1) % 3)}>
        <Text style={{ fontSize: 12, color: token("foreground") }}>Cycle state sync</Text>
      </View>
      <PreviewPanel
        testID="vs"
        entries={entries}
        renderers={renderers}
        categories={[{ id: "misc", label: "Misc widgets", icon: "blocks" }]}
        syncStateToVariant={syncProp()}
      />
    </View>
  );
}

mount(VariantStateFixture);
