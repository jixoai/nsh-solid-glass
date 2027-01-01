// The public entry of the preview module: the host-owned catalog types, the
// prop-driven label defaults/resolver and pure helpers, and the PreviewPanel
// component. Consumers import these from the Solid Glass barrel
// (`src/sg/index.ts`); the demo Components Preview is the first consumer.

export {
  DEFAULT_PREVIEW_PANEL_LABELS,
  PREVIEW_OTHER_CATEGORY,
  PREVIEW_STATES,
  previewExplanationFor,
  previewFilterEntries,
  previewGroupEntries,
  previewIsStateSupported,
  previewParseSelection,
  previewResolveEntry,
  previewResolveState,
  previewResolveVariant,
  previewStateOptions,
  previewSupportFor,
  previewVariantState,
  resolvePreviewPanelLabels,
} from "./catalog";
export type {
  PreviewCatalogCategory,
  PreviewCatalogEntry,
  PreviewCatalogGroup,
  PreviewCatalogVariant,
  PreviewPanelLabels,
  PreviewRenderer,
  PreviewRendererProps,
  PreviewSelection,
  PreviewStateId,
  PreviewStateOption,
} from "./catalog";
export { PreviewPanel } from "./panel";
export type { PreviewPanelProps } from "./panel";
