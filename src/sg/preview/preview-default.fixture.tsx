// Minimal default-prefix fixture: `PreviewPanel` with no `testID` prop, so the
// public default prefix `preview` (the demo's prefix) is proved directly.

import { mount, Text, token, View } from "nsh";
import { PreviewPanel, type PreviewCatalogEntry, type PreviewRenderer } from "../preview";

function Widget() {
  return (
    <View style={{ padding: 10 }}>
      <Text style={{ fontSize: 13, color: token("foreground") }}>Default prefix widget</Text>
    </View>
  );
}

const entries: readonly PreviewCatalogEntry[] = [
  {
    id: "Widget",
    name: "Widget",
    category: "misc",
    covers: ["Widget"],
    variants: [{ id: "default", label: "Default" }],
    states: ["default"],
  },
];

const renderers: Readonly<Record<string, PreviewRenderer>> = { Widget };

function DefaultPrefixFixture() {
  return (
    <View style={{ width: 1000, padding: 12 }}>
      <PreviewPanel entries={entries} renderers={renderers} />
    </View>
  );
}

mount(DefaultPrefixFixture);
