// Every declared state of the catalog entries that declare more than one: one
// cell per (entry, state) pair, so `src/preview/gallery.test.tsx` can prove
// each declared state really mounts (not just the first state of each entry).
// It lives at the repository root so one fixture can import the whole catalog;
// it is a test fixture, not part of the public layer.

import { mount, Text, token, View } from "nsh";
import { PREVIEW_ENTRIES } from "./src/preview/manifest";
import { previewRenderers } from "./src/preview/registry";

const CELLS = PREVIEW_ENTRIES.filter((entry) => entry.states.length > 1).flatMap((entry) =>
  entry.states.map((state) => ({ id: entry.id, state, variantId: entry.variants[0]?.id ?? "" })),
);

function StatesGallery() {
  return (
    <View style={{ width: 940, padding: 16, gap: 20, backgroundColor: token("background") }}>
      <Each of={CELLS}>
        {(cell) => {
          const Render = previewRenderers[cell().id];
          return (
            <View testID={`preview-state-${cell().id}-${cell().state}`} style={{ gap: 8, width: "100%" }}>
              <Text style={{ fontSize: 10.5, fontWeight: "600", letterSpacing: 0.4, color: token("muted-foreground") }}>
                {`${cell().id.toUpperCase()} · ${cell().state.toUpperCase()}`}
              </Text>
              <If when={Boolean(Render)}>
                <View testID={`preview-state-spec-${cell().id}-${cell().state}`} style={{ width: "100%" }}>
                  <Render variantId={cell().variantId} state={cell().state} />
                </View>
              </If>
            </View>
          );
        }}
      </Each>
    </View>
  );
}

mount(StatesGallery);
