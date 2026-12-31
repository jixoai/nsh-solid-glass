// The private-showcase specimen: a host-owned mini catalog rendered by the
// public `PreviewPanel`. Two fictional business widgets (`RevenueCard`,
// `RecentActivity`) stand in for a consumer project's private composites — no
// demo manifest entry, no registry lookup: the host passes plain-string entries
// and its own renderers. Copy comes from `catalog.spec.preview.*` keys read at
// render so a language switch relabels the showcase.

import { type JSX, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { PreviewPanel, type PreviewCatalogCategory, type PreviewCatalogEntry, type PreviewPanelLabels } from "../../sg/preview";
import { Icon } from "../../sg/Icon";
import { Btn, Chip, Divider } from "../../sg/ui";
import { corners, pane, R } from "../../sg/materials";
import { LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function RevenueCard(props: PreviewRendererProps): JSX.Element {
  const empty = props.state === "empty";
  return (
    <View testID={empty ? "preview-private-revenue-empty" : "preview-private-revenue"} style={{ width: "100%", maxWidth: 280, padding: 16, gap: 10, ...corners(R.card), ...pane() }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Icon name="activity" size={15} tint={token("muted-foreground")} />
        <Text style={{ flex: 1, fontSize: 13, fontWeight: "600", color: token("card-foreground") }}>{t("catalog.spec.preview.revenueTitle")}</Text>
        <Chip label={t("catalog.spec.preview.privateTag")} tone="secondary" />
      </View>
      <Divider />
      <If
        when={empty}
        else={
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 26, fontWeight: "700", color: token("foreground") }}>{t("catalog.spec.preview.revenueValue")}</Text>
            <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("catalog.spec.preview.revenueDetail")}</Text>
          </View>
        }
      >
        <View style={{ gap: 6 }}>
          <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{t("catalog.spec.preview.revenueEmpty")}</Text>
          <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{t("catalog.spec.preview.revenueEmptyDetail")}</Text>
        </View>
      </If>
      <Btn label={t("catalog.spec.preview.revenueAction")} kind="secondary" size="sm" disabled={empty} />
    </View>
  );
}

function RecentActivity(props: PreviewRendererProps): JSX.Element {
  const compact = props.variantId === "compact";
  return (
    <View testID="preview-private-activity" style={{ width: "100%", maxWidth: 320, padding: 14, gap: 8, ...corners(R.card), ...pane() }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Icon name="inbox" size={15} tint={token("muted-foreground")} />
        <Text style={{ flex: 1, fontSize: 13, fontWeight: "600", color: token("card-foreground") }}>{t("catalog.spec.preview.activityTitle")}</Text>
        <Chip label={t("catalog.spec.preview.privateTag")} tone="outline" />
      </View>
      <If
        when={compact}
        else={
          <View style={{ gap: 8 }}>
            <Text style={{ fontSize: 12, color: token("foreground") }}>{t("catalog.spec.preview.activityFirst")}</Text>
            <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("catalog.spec.preview.activitySecond")}</Text>
          </View>
        }
      >
        <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("catalog.spec.preview.activityFirst")}</Text>
      </If>
    </View>
  );
}

const privateRenderers: Readonly<Record<string, PreviewRenderer>> = {
  RevenueCard,
  RecentActivity,
};

/** The host-owned catalog, built at render so `t()` follows the current locale. */
function catalog(): { entries: PreviewCatalogEntry[]; categories: PreviewCatalogCategory[]; labels: Partial<PreviewPanelLabels> } {
  const entries: PreviewCatalogEntry[] = [
    {
      id: "RevenueCard",
      name: t("catalog.spec.preview.revenueName"),
      category: "billing",
      tags: ["billing", "metric", "private"],
      summary: t("catalog.spec.preview.revenueSummary"),
      source: "src/preview/specimens/preview.tsx RevenueCard",
      renderedBy: t("catalog.spec.preview.revenueRenderedBy"),
      covers: ["RevenueCard"],
      variants: [{ id: "standard", label: t("catalog.spec.preview.variantStandard") }],
      states: ["default", "empty"],
      explanations: {
        hover: t("catalog.spec.preview.moreState"),
        focus: t("catalog.spec.preview.moreState"),
        disabled: t("catalog.spec.preview.moreState"),
        loading: t("catalog.spec.preview.moreState"),
        error: t("catalog.spec.preview.moreState"),
      },
      notes: t("catalog.spec.preview.revenueNotes"),
    },
    {
      id: "RecentActivity",
      name: t("catalog.spec.preview.activityName"),
      category: "billing",
      tags: ["activity", "feed", "private"],
      summary: t("catalog.spec.preview.activitySummary"),
      source: "src/preview/specimens/preview.tsx RecentActivity",
      renderedBy: t("catalog.spec.preview.activityRenderedBy"),
      covers: ["RecentActivity"],
      variants: [
        { id: "full", label: t("catalog.spec.preview.variantFull") },
        { id: "compact", label: t("catalog.spec.preview.variantCompact") },
      ],
      states: ["default"],
      runtimeNote: t("catalog.spec.preview.activityRuntimeNote"),
    },
  ];
  const categories: PreviewCatalogCategory[] = [{ id: "billing", label: t("catalog.spec.preview.categoryBilling"), icon: "activity" }];
  const labels: Partial<PreviewPanelLabels> = {
    count: (shown, total) => t("catalog.spec.preview.count", { shown: String(shown), total: String(total) }),
    search: t("catalog.spec.preview.search"),
    searchShort: t("catalog.spec.preview.searchShort"),
    clear: t("catalog.spec.preview.label.clear"),
    component: t("catalog.spec.preview.label.component"),
    variant: (count) => t("catalog.spec.preview.variant", { count: String(count) }),
    state: (count) => t("catalog.spec.preview.state", { count: String(count) }),
    noVariants: t("catalog.spec.preview.label.noVariants"),
    unsupported: t("catalog.spec.preview.label.unsupported"),
    noMatches: t("catalog.spec.preview.label.noMatches"),
    noMatchesFor: (query) => t("catalog.spec.preview.label.noMatchesFor", { query }),
    clearSearch: t("catalog.spec.preview.label.clearSearch"),
    metadata: t("catalog.spec.preview.metadata"),
    statesDeclared: (count) => t("catalog.spec.preview.label.statesDeclared", { count: String(count) }),
    source: t("catalog.spec.preview.label.source"),
    renderedBy: t("catalog.spec.preview.label.renderedBy"),
    summary: t("catalog.spec.preview.label.summary"),
    tags: t("catalog.spec.preview.label.tags"),
    covers: t("catalog.spec.preview.label.covers"),
    runtimeNote: t("catalog.spec.preview.label.runtimeNote"),
    declaredLive: (state) => t("catalog.spec.preview.label.declaredLive", { state }),
    unsupportedTitle: t("catalog.spec.preview.unsupportedTitle"),
    unsupportedDetail: (name, state) => t("catalog.spec.preview.label.unsupportedDetail", { name, state }),
    noRenderer: (id) => t("catalog.spec.preview.label.noRenderer", { id }),
    registryDisagrees: t("catalog.spec.preview.label.registryDisagrees"),
    unsupportedGeneric: t("catalog.spec.preview.label.unsupportedGeneric"),
    otherCategory: t("catalog.spec.preview.label.otherCategory"),
  };
  return { entries, categories, labels };
}

function PrivateShowcase(props: { edgeFade?: boolean }): JSX.Element {
  const data = catalog();
  return (
    <View style={{ width: "100%", gap: 10 }}>
      <View style={{ width: "100%", ...corners(R.card), backgroundColor: token("background") }}>
        <PreviewPanel
          testID="preview-private"
          entries={data.entries}
          renderers={privateRenderers}
          categories={data.categories}
          labels={data.labels}
          edgeFade={props.edgeFade}
        />
      </View>
      <LiveNote text={t("catalog.spec.preview.note", { shown: String(data.entries.length), total: String(data.entries.length) })} />
    </View>
  );
}

function PreviewPanelSpecimen(props: PreviewRendererProps): JSX.Element {
  if (props.state === "empty") {
    const data = catalog();
    return (
      <View style={{ width: "100%", gap: 10 }}>
        <View style={{ width: "100%", ...corners(R.card), overflow: "hidden", backgroundColor: token("background") }}>
          <PreviewPanel testID="preview-private-empty" entries={[]} renderers={{}} labels={data.labels} />
        </View>
        <LiveNote text={t("catalog.spec.preview.emptyNote")} />
      </View>
    );
  }
  return <PrivateShowcase edgeFade={props.variantId === "edge-fade"} />;
}

export const previewCatalogRenderers: Readonly<Record<string, PreviewRenderer>> = {
  PreviewPanel: PreviewPanelSpecimen,
};
