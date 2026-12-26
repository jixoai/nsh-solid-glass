// Live specimens for the ComponentsPreview manifest.
//
// Every renderer mounts the real public component and dresses it with Solid
// Glass materials from src/sg. No screenshots, no static boxes, no hex
// literals: colours come from token() and every surface from materials.ts.
// Copy comes from preview.* / catalog.* locale keys read through t() at render
// time.
//
// The panel remounts the selected renderer when the scenario changes, so a
// renderer reads `variantId` / `state` once at mount and owns its signals from
// there. A test checks this inventory against the manifest's entry ids.

import type { PreviewRenderer } from "./specimens/shared";
import { actionRenderers } from "./specimens/actions";
import { selectionRenderers } from "./specimens/selection";
import { formRenderers } from "./specimens/forms";
import { displayRenderers } from "./specimens/display";
import { feedbackRenderers } from "./specimens/feedback";
import { navigationRenderers } from "./specimens/navigation";
import { overlayRenderers } from "./specimens/overlays";
import { motionRenderers } from "./specimens/motion";
import { aiRenderers } from "./specimens/ai";
import { effectsRenderers } from "./specimens/effects";
import { liquidRenderers } from "./specimens/liquid";
import { shellRenderers } from "./specimens/shell";
import { familyRenderers } from "./specimens/families";
import { editorRenderers } from "./specimens/editors";
import { batch2Renderers } from "./specimens/batch2";
import { hudRenderers } from "./specimens/hud";
import { previewCatalogRenderers } from "./specimens/preview";

export type { PreviewRenderer, PreviewRendererProps } from "./specimens/shared";

/** The full inventory: one live renderer per manifest entry. */
export const previewRenderers: Readonly<Record<string, PreviewRenderer>> = {
  ...actionRenderers,
  ...selectionRenderers,
  ...formRenderers,
  ...displayRenderers,
  ...feedbackRenderers,
  ...navigationRenderers,
  ...overlayRenderers,
  ...motionRenderers,
  ...effectsRenderers,
  ...liquidRenderers,
  ...aiRenderers,
  ...shellRenderers,
  ...familyRenderers,
  ...editorRenderers,
  ...batch2Renderers,
  ...hudRenderers,
  ...previewCatalogRenderers,
};

/** The renderer for a manifest entry, or undefined when the two inventories disagree. */
export function rendererFor(entryId: string): PreviewRenderer | undefined {
  return previewRenderers[entryId];
}
