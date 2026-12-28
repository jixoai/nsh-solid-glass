// Surface grounding for panes that host masked progressive-blur ramps.
//
// Internal helper (not exported from the barrel): `src/sg/page-transition.tsx`
// (it wraps the rendered page and the outgoing clone in `PageGroundProvider`),
// `src/sg/shell-core.tsx` (the `GroundLayers` type and the
// `PagedContent`/`FilledContent` ground pass-through), the three shells,
// `src/sg/preview/panel.tsx` and the demo pages import it directly.
//
// Why it exists: a masked `backdrop-filter` ramp child samples its host pane's
// group. When the host pane paints a translucent fill and also draws a
// `backdrop-filter`, every ramp layer pulls the pane's pale fill into its
// backdrop and compounds it into a white haze. The finish is fixed at the host
// surface itself — never with extra overlay Views: the host paints an opaque
// ground (`token("background")`) first and lays its own pale token fill (and
// the layers behind the page) over it as `backgroundImage` layers on the same
// element, so a child blur samples a flat opaque composite while the host
// keeps the same visual fill.
//
// `PageGroundProvider` tells a page-scoped pane what sits behind the page
// content: the floating canvas card fill (`card`) or the classic content
// column fill (`contentFillFor()`), passed from the shells through
// `PagedContent`/`FilledContent` → `PageStack`'s `ground` prop, which wraps
// both the live page and the outgoing clone. `groundedFill` and
// `groundedSurface` read `pageGround()` when building a host pane's grounded
// background.

import { context as createContext, token, type JSX } from "nsh";
import { blurStyle } from "./blur-gate";

/** The layers behind the page, topmost first. */
export type GroundLayers = () => readonly string[];

/** Context of the page's ground layers. Defaults to none (the opaque
 * `background` alone). */
export const PageGroundContext = createContext<GroundLayers>(() => []);

/** The layers behind the page, topmost first. Call inside a style binding so
 * the context and token reads follow the appearance. */
export function pageGround(): readonly string[] {
  return PageGroundContext()();
}

/** Provide the page's ground layers to the page subtree. */
export function PageGroundProvider(props: { layers: GroundLayers; children?: JSX.Element }) {
  return <PageGroundContext.Provider value={props.layers}>{props.children}</PageGroundContext.Provider>;
}

/** The grounded background for a translucent pane fill `fill` over `ground`
 * (default: the current page ground): the opaque `background` ground under
 * the ground layers under `fill`, each as a flat `linear-gradient` (first is
 * topmost). Spread it into the same style object as the pane's
 * `backdropFilter` to replace its translucent `backgroundColor`. */
export function groundedFill(fill: string, ground: readonly string[] = pageGround()): { backgroundColor: string; backgroundImage: string } {
  const layers = [fill, ...ground];
  return {
    backgroundColor: token("background"),
    backgroundImage: layers.map((layer) => `linear-gradient(${layer}, ${layer})`).join(", "),
  };
}

/** A grounded host surface with its backdrop blur: the grounded fill layers
 * plus `blur` through the central blur gate (`{}` on blur-less hosts, so the
 * plain grounded fill stays readable there). */
export function groundedSurface(fill: string, blur: string, ground: readonly string[] = pageGround()): { backgroundColor: string; backgroundImage: string; backdropFilter?: string } {
  return { ...groundedFill(fill, ground), ...blurStyle(blur) };
}
