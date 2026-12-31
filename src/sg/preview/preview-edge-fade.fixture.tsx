// Edge-fade fixture for the public PreviewPanel: a host catalog long enough
// for the rail to overflow, with `edgeFade` driven by a signal. It is a test
// fixture, not an export.

import { mount, signal, Text, token, View } from "nsh";
import { PreviewPanel, type PreviewCatalogEntry, type PreviewRenderer } from "../preview";

function Widget(props: { variantId: string; state: string }) {
  return (
    <View testID="edge-fade-widget" style={{ width: 200, padding: 12, backgroundColor: token("card") }}>
      <Text style={{ fontSize: 13, color: token("foreground") }}>{`Widget · ${props.variantId} · ${props.state}`}</Text>
    </View>
  );
}

const entries: readonly PreviewCatalogEntry[] = Array.from({ length: 30 }, (_, i) => ({
  id: `Widget${i + 1}`,
  name: `Widget ${i + 1}`,
  category: "misc",
  covers: ["Widget"],
  variants: [{ id: "default", label: "Default" }],
  states: ["default"],
}));

const renderers: Readonly<Record<string, PreviewRenderer>> = Object.fromEntries(entries.map((entry) => [entry.id, Widget]));

function EdgeFadePreviewFixture() {
  const on = signal(true);
  return (
    <View testID="edge-fade-preview-host" style={{ width: "100%", height: "100%", padding: 12, flexDirection: "column", gap: 8 }}>
      <View
        role="button"
        testID="edge-fade-toggle"
        accessibilityLabel="Toggle edge fade"
        onPress={() => on.set(!on())}
        style={{ padding: 4 }}
      >
        <Text style={{ fontSize: 12, color: token("foreground") }}>{`Edge fade: ${on() ? "on" : "off"}`}</Text>
      </View>
      <PreviewPanel testID="pe" entries={entries} renderers={renderers} edgeFade={on()} style={{ flex: 1, minHeight: 0 }} />
    </View>
  );
}

mount(EdgeFadePreviewFixture);
