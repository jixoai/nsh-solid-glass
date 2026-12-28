// Host-owned private catalog inside a page ground provider: the panel reads
// `pageGround()` inside the rail's grounded surface, and a sibling readout
// prints the layer count so a headless test can prove the floating canvas's
// card layer reaches the page subtree (viewStyle does not expose
// backgroundImage). A test fixture, not an export.

import { mount, Text, token, View } from "nsh";
import { PreviewPanel, type PreviewCatalogEntry, type PreviewRenderer } from "../preview";
import { PageGroundProvider, pageGround } from "../ground";

function Widget() {
  return (
    <View style={{ padding: 10 }}>
      <Text style={{ fontSize: 13, color: token("foreground") }}>Grounded widget</Text>
    </View>
  );
}

const entries: readonly PreviewCatalogEntry[] = [
  { id: "Widget", name: "Widget", category: "misc", covers: ["Widget"], variants: [{ id: "default", label: "Default" }], states: ["default"] },
];
const renderers: Readonly<Record<string, PreviewRenderer>> = { Widget };

function GroundReadout() {
  return <Text testID="preview-ground-readout">{`ground=${pageGround().length}`}</Text>;
}

function GroundedFixture() {
  return (
    <PageGroundProvider layers={() => [token("card")]}>
      <View style={{ width: 1000, padding: 12, gap: 8 }}>
        <GroundReadout />
        <PreviewPanel testID="pg" entries={entries} renderers={renderers} />
      </View>
    </PageGroundProvider>
  );
}

mount(GroundedFixture);
