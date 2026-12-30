// Tall-specimen fixture: a host page/composite renderer taller than the
// bounded specimen bay (900 pt, like a real consumer BoardPage wrapper)
// scrolls inside the bay instead of clipping at the panel edge. It is a test
// fixture, not an export.

import { mount, Text, token, View } from "nsh";
import { PreviewPanel, type PreviewCatalogEntry, type PreviewRenderer } from "../preview";

function TallPage(props: { variantId: string; state: string }) {
  return (
    <View testID="tall-specimen" style={{ width: 320, height: 900, padding: 12, gap: 8, justifyContent: "space-between", backgroundColor: token("card") }}>
      <Text testID="tall-top" style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{`Tall page top · ${props.variantId} · ${props.state}`}</Text>
      <Text testID="tall-bottom" style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>Tall page bottom</Text>
    </View>
  );
}

function ShortWidget() {
  return (
    <View testID="short-specimen" style={{ width: 200, padding: 12, backgroundColor: token("card") }}>
      <Text style={{ fontSize: 13, color: token("foreground") }}>Short widget</Text>
    </View>
  );
}

const entries: readonly PreviewCatalogEntry[] = [
  {
    id: "TallPage",
    name: "Tall page",
    category: "pages",
    covers: ["TallPage"],
    variants: [{ id: "default", label: "Default" }],
    states: ["default"],
  },
  {
    id: "ShortWidget",
    name: "Short widget",
    category: "misc",
    covers: ["ShortWidget"],
    variants: [{ id: "default", label: "Default" }],
    states: ["default"],
  },
];

const renderers: Readonly<Record<string, PreviewRenderer>> = { TallPage, ShortWidget };

function TallFixture() {
  return (
    <View testID="tall-host" style={{ width: "100%", height: "100%", padding: 12, flexDirection: "column" }}>
      <PreviewPanel testID="tall" entries={entries} renderers={renderers} style={{ flex: 1, minHeight: 0 }} />
    </View>
  );
}

mount(TallFixture);
