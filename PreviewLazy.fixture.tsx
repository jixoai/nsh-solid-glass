// Lazy preview specimen fixture (a test fixture, not an export):
//
//   - A deferred specimen group: a real action renderer (`Button`) behind a
//     controllable promise wrapped by `lazyComponent` + `createLazyResource`,
//     so the loading pane → specimen transition is deterministic on any engine
//     (the headless test bundler inlines dynamic imports, so the registry's own
//     imports resolve at the microtask and a pending state cannot be observed
//     there).
//   - The real registry's renderer identity readout: a baseline captured before
//     mount is compared against `rendererFor("Button")` at render time and
//     again after a re-render and after preload, plus the preload state read
//     through `specimenReady`.

import { computed, mount, signal, Text, token, View } from "nsh";
import type { JSX } from "nsh";
import { Btn } from "./src/sg/ui";
import { createLazyResource, lazyComponent } from "./src/lazy";
import type { PreviewRenderer, PreviewRendererProps } from "./src/preview/specimens/shared";
import { actionRenderers } from "./src/preview/specimens/actions";
import { preloadSpecimen, previewRenderers, rendererFor, specimenReady } from "./src/preview/registry";

// Renderer identity baseline captured at module load, before any mount: the
// renderer for "Button" must stay the same function across renders and after
// preload (the public PreviewPanel keys the bay on renderer identity, so churn
// would remount the specimen).
const baselineRenderer = rendererFor("Button");
const baselineRegistry = previewRenderers.Button;

// Deferred fixture group (the test bundler inlines dynamic imports, so a
// controllable promise is the only way to observe the pending pane).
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
const rerenders = signal(0);
// Recomputed through a computed at render time: the rerender signal invalidates
// the memo, so after a re-render this readout proves the identity read now is
// the same function captured before mount.
const identityReadout = computed(() => {
  rerenders();
  return baselineRenderer !== undefined && rendererFor("Button") === baselineRenderer && previewRenderers.Button === baselineRegistry
    ? "identity:stable"
    : "identity:churn";
});

function Harness() {
  return (
    <View style={{ width: 900, padding: 20, gap: 12, backgroundColor: token("background") }}>
      <Text testID="probe-identity">{identityReadout()}</Text>
      <Text testID="probe-rerenders">{`rerenders:${rerenders()}`}</Text>
      <Text testID="probe-registry-ready">{`registry-ready:${specimenReady("Button")}`}</Text>
      <Text testID="probe-probe">{probe()}</Text>
      <Btn label="Rerender" onPress={() => rerenders.update((count) => count + 1)} />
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
