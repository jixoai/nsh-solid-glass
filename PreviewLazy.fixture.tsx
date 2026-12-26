// Lazy preview specimen fixture (a test fixture, not an export):
//
//   - A deferred specimen group: a real action renderer (`Button`) behind a
//     controllable promise wrapped by `lazyComponent` + `createLazyResource`,
//     so the loading pane → specimen transition is deterministic on any engine
//     (the headless test bundler inlines dynamic imports, so the registry's own
//     imports resolve at the microtask and a pending state cannot be observed
//     there).
//   - The real registry's stable renderer identity readout and the preload
//     state, read through `rendererFor` / `specimenReady` (the registry is
//     resolved once at module init via `preloadSpecimen`).

import { mount, signal, Text, token, View } from "nsh";
import type { JSX } from "nsh";
import { Btn } from "./src/sg/ui";
import { createLazyResource, lazyComponent } from "./src/lazy";
import type { PreviewRenderer, PreviewRendererProps } from "./src/preview/specimens/shared";
import { actionRenderers } from "./src/preview/specimens/actions";
import { preloadSpecimen, previewRenderers, rendererFor, specimenReady } from "./src/preview/registry";

// Deferred group: resolves to the real actions map on the press of a button.
let resolveDeferred: ((value: Readonly<Record<string, PreviewRenderer>>) => void) | undefined;
let deferredResolveCount = 0;
const deferred = createLazyResource<Readonly<Record<string, PreviewRenderer>>>(() => {
  deferredResolveCount += 1;
  return new Promise<Readonly<Record<string, PreviewRenderer>>>((resolve) => {
    resolveDeferred = resolve;
  });
});
const LazyAction = lazyComponent(
  deferred,
  (loaded: Readonly<Record<string, PreviewRenderer>>, props: PreviewRendererProps): JSX.Element => {
    const Render = loaded.Button;
    return Render ? <Render variantId={props.variantId} state={props.state} /> : <View />;
  },
  { label: () => "Loading specimen", testID: "preview-loading-Button" },
);

const probe = signal("");
const identityStable = previewRenderers.Button === rendererFor("Button") && previewRenderers.Button === previewRenderers.Button;

function Harness() {
  return (
    <View style={{ width: 900, padding: 20, gap: 12, backgroundColor: token("background") }}>
      <Text testID="probe-identity">{identityStable ? "identity:stable" : "identity:churn"}</Text>
      <Text testID="probe-registry-ready">{`registry-ready:${specimenReady("Button")}`}</Text>
      <Text testID="probe-probe">{probe()}</Text>
      <View testID="probe-lazy-specimen">
        <LazyAction variantId="primary" state="default" />
      </View>
      <Btn label="Resolve group" onPress={() => resolveDeferred?.(actionRenderers)} />
      <Btn
        label="Preload registry group"
        onPress={() => {
          void preloadSpecimen("Button").then(() => probe.set(`preload:${specimenReady("Button")}:${deferredResolveCount}`));
        }}
      />
      <Btn label="Renderer type" onPress={() => probe.set(`type:${typeof rendererFor("Button")}`)} />
    </View>
  );
}

mount(Harness);
