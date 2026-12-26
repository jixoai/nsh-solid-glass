// ComponentsPreviewPanel: the demo's route wrapper around the public
// `PreviewPanel` (`src/sg/preview`).
//
// This file owns only the demo glue: it adapts the demo manifest
// (`PREVIEW_ENTRIES`), the demo renderer registry, the fixed category order
// and icons, and the `preview.panel.*` / `catalog.panel.covers` locale copy into
// the public panel's props. Copy is read through `t()` inside accessors so a
// language switch relabels the panel in place; the thinking lives in the public
// module and the demo helpers.
//
// `?entry`, `?variant`, `?state` and `?theme` make a reviewed scenario
// reproducible in a browser (the public panel reads them).

import { type JSX, computed } from "nsh";
import { t } from "nsh/i18n";
import { type IconName } from "../sg/Icon";
import { PreviewPanel } from "../sg/preview";
import { demoCatalog, demoCategories } from "./helpers";
import { type PreviewCategory } from "./manifest";
import { preloadSpecimen, previewRenderers } from "./registry";

/** The demo category icons: one Lucide name per manifest category. */
const CATEGORY_ICONS: Record<PreviewCategory, IconName> = {
  action: "circle-play",
  selection: "circle-check",
  form: "text-cursor-input",
  display: "blocks",
  feedback: "bell",
  navigation: "panel-left",
  overlay: "layers",
  motion: "play",
  effects: "sparkles",
  ai: "message-circle",
  primitive: "layers",
  hud: "activity",
  shell: "panel-top",
};

const translate = (key: Parameters<typeof t>[0]): string => t(key);

export function ComponentsPreviewPanel(): JSX.Element {
  // The manifest entries are converted once; the per-field copy stays reactive
  // through the computed accessors below (a language switch re-runs them).
  const entries = computed(() => demoCatalog(translate));
  const categories = computed(() =>
    demoCategories(translate).map((category) => ({
      ...category,
      icon: CATEGORY_ICONS[category.id as PreviewCategory],
    })),
  );
  const labels = computed(() => ({
    count: (shown: number, total: number) => t("preview.panel.count", { shown: String(shown), total: String(total) }),
    search: t("preview.panel.search"),
    searchShort: t("preview.panel.searchShort"),
    clear: t("preview.panel.clear"),
    component: t("preview.panel.component"),
    variant: (count: number) => t("preview.panel.variant", { count: String(count) }),
    state: (count: number) => t("preview.panel.state", { count: String(count) }),
    noVariants: t("preview.panel.noVariants"),
    unsupported: t("preview.panel.unsupported"),
    noMatches: t("preview.panel.noMatches"),
    noMatchesFor: (query: string) => t("preview.panel.noMatchesFor", { query }),
    clearSearch: t("preview.panel.clearSearch"),
    metadata: t("preview.panel.metadata"),
    statesDeclared: (count: number) => t("preview.panel.statesDeclared", { count: String(count) }),
    source: t("preview.panel.source"),
    renderedBy: t("preview.panel.renderedBy"),
    summary: t("preview.panel.summary"),
    tags: t("preview.panel.tags"),
    covers: t("catalog.panel.covers"),
    runtimeNote: t("preview.panel.runtimeNote"),
    declaredLive: (state: string) => t("preview.panel.declaredLive", { state }),
    unsupportedTitle: t("preview.panel.unsupportedTitle"),
    unsupportedDetail: (name: string, state: string) => t("preview.panel.unsupportedDetail", { name, state }),
    noRenderer: (id: string) => t("preview.panel.noRenderer", { id }),
    registryDisagrees: t("preview.panel.registryDisagrees"),
    unsupportedGeneric: t("preview.unsupported.generic"),
    otherCategory: t("preview.panel.otherCategory"),
  }));
  return <PreviewPanel entries={entries()} renderers={previewRenderers} categories={categories()} labels={labels()} onEntryIntent={(id) => void preloadSpecimen(id)} />;
}
