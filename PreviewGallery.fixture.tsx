// The whole catalog on one page: `src/preview/gallery.test.tsx` opens this to
// prove every manifest entry resolves to a live renderer that mounts without
// throwing. It lives at the repository root so the brand SVG under
// `src/sg/assets` is inside the app's directory; it is a test fixture, not part
// of the public layer.

import { mount, Text, token, View } from "nsh";
import { PREVIEW_ENTRIES } from "./src/preview/manifest";
import { previewRenderers } from "./src/preview/registry";

function Gallery() {
  return (
    <View style={{ width: 940, padding: 16, gap: 20, backgroundColor: token("background") }}>
      <Each of={[...PREVIEW_ENTRIES]}>
        {(entry) => {
          const Render = previewRenderers[entry().id];
          const variantId = entry().variants[0]?.id ?? "";
          const state = entry().states[0] ?? "default";
          return (
            <View testID={`preview-spec-${entry().id}`} style={{ gap: 8, width: "100%" }}>
              <Text style={{ fontSize: 10.5, fontWeight: "600", letterSpacing: 0.4, color: token("muted-foreground") }}>{entry().id.toUpperCase()}</Text>
              <If when={Boolean(Render)}>
                <Render variantId={variantId} state={state} />
              </If>
            </View>
          );
        }}
      </Each>
    </View>
  );
}

mount(Gallery);
