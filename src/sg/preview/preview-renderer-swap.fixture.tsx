// Renderer-swap fixture: `renderers` is a reactive prop on the public
// `PreviewPanel`. Swapping a renderer for the same selected entry — or adding a
// renderer for an entry that had none — must remount the specimen bay so the
// new renderer is drawn instead of the previous renderer or the no-renderer
// failure.

import { mount, signal, Text, token, View } from "nsh";
import { PreviewPanel, type PreviewCatalogEntry, type PreviewRenderer } from "../preview";

function RenderA(props: { variantId: string; state: string }) {
  return (
    <View testID="probe-render-a" style={{ padding: 10 }}>
      <Text style={{ fontSize: 13, color: token("foreground") }}>{`Render A · ${props.variantId} · ${props.state}`}</Text>
    </View>
  );
}

function RenderB(props: { variantId: string; state: string }) {
  return (
    <View testID="probe-render-b" style={{ padding: 10 }}>
      <Text style={{ fontSize: 13, color: token("foreground") }}>{`Render B · ${props.variantId} · ${props.state}`}</Text>
    </View>
  );
}

function BareRender(props: { variantId: string; state: string }) {
  return (
    <View testID="probe-bare-render" style={{ padding: 10 }}>
      <Text style={{ fontSize: 13, color: token("foreground") }}>{`Bare render · ${props.variantId} · ${props.state}`}</Text>
    </View>
  );
}

const entries: readonly PreviewCatalogEntry[] = [
  {
    id: "Widget",
    name: "Widget",
    category: "misc",
    summary: "A widget with a swappable renderer.",
    covers: ["Widget"],
    variants: [{ id: "default", label: "Default" }],
    states: ["default"],
  },
  {
    id: "Bare",
    name: "Bare",
    category: "misc",
    summary: "An entry that starts without a renderer.",
    covers: ["Bare"],
    variants: [{ id: "default", label: "Default" }],
    states: ["default"],
  },
];

function RendererSwapFixture() {
  const renderers = signal<Readonly<Record<string, PreviewRenderer>>>({ Widget: RenderA });
  return (
    <View testID="swap-root" style={{ width: 1000, padding: 12, gap: 8 }}>
      <View
        role="button"
        testID="swap-renderer"
        accessibilityLabel="Swap renderer"
        onPress={() => renderers.set({ Widget: RenderB })}
      >
        <Text style={{ fontSize: 12, color: token("foreground") }}>Swap renderer</Text>
      </View>
      <View
        role="button"
        testID="add-renderer"
        accessibilityLabel="Add renderer"
        onPress={() => renderers.set({ Widget: RenderB, Bare: BareRender })}
      >
        <Text style={{ fontSize: 12, color: token("foreground") }}>Add renderer</Text>
      </View>
      <PreviewPanel testID="swap" entries={entries} renderers={renderers()} />
    </View>
  );
}

mount(RendererSwapFixture);
