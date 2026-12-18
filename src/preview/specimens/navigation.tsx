// Navigation specimens: tab lists, disclosures, paths, pagers and splits.

import { type JSX, signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { Accordion, Breadcrumb, Collapsible, Pagination, ResizablePanel, ResizablePanelGroup, ScrollArea, Segmented, Tabs, type AccordionEntry, type NavItem } from "../../sg/kit/navigation";
import { corners, R, well } from "../../sg/materials";
import { LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

type TabOption = { readonly id: string; readonly labelKey: "preview.spec.tabs.details" | "preview.spec.tabs.activity" | "preview.spec.tabs.settings" | "preview.spec.tabs.archived"; readonly icon: "file-text" | "activity" | "settings" | "archive"; readonly bodyKey: "preview.spec.tabs.detailsBody" | "preview.spec.tabs.activityBody" | "preview.spec.tabs.settingsBody" | "preview.spec.tabs.archivedBody" };

const tabOptions: readonly TabOption[] = [
  { id: "details", labelKey: "preview.spec.tabs.details", icon: "file-text", bodyKey: "preview.spec.tabs.detailsBody" },
  { id: "activity", labelKey: "preview.spec.tabs.activity", icon: "activity", bodyKey: "preview.spec.tabs.activityBody" },
  { id: "settings", labelKey: "preview.spec.tabs.settings", icon: "settings", bodyKey: "preview.spec.tabs.settingsBody" },
  { id: "archived", labelKey: "preview.spec.tabs.archived", icon: "archive", bodyKey: "preview.spec.tabs.archivedBody" },
];

function TabsSpecimen(props: PreviewRendererProps): JSX.Element {
  const picked = signal("details");
  const current = () => tabOptions.find((tab) => tab.id === picked()) ?? tabOptions[0];
  const items = (): NavItem[] => tabOptions.map((tab) => ({ id: tab.id, label: t(tab.labelKey), icon: tab.icon, disabled: props.state === "disabled" && tab.id === "archived" }));
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <Tabs items={items()} value={picked()} onChange={(id) => picked.set(id)} variant={props.variantId === "pill" ? "pill" : "underline"} accessibilityLabel={t("preview.entry.Tabs.name")} />
      <View style={{ ...well(), ...corners(R.control), padding: 12, minHeight: 58, alignSelf: "stretch" }}>
        <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t(current().bodyKey)}</Text>
      </View>
      <LiveNote text={props.state === "disabled" ? t("preview.spec.tabs.noteDisabled") : t("preview.spec.tabs.noteSelected", { name: t(current().labelKey) })} />
    </View>
  );
}

type SegmentOption = { readonly id: string; readonly key: "catalog.spec.segmented.day" | "catalog.spec.segmented.week" | "catalog.spec.segmented.month" };

const segmentOptions: readonly SegmentOption[] = [
  { id: "day", key: "catalog.spec.segmented.day" },
  { id: "week", key: "catalog.spec.segmented.week" },
  { id: "month", key: "catalog.spec.segmented.month" },
];

function SegmentedSpecimen(props: PreviewRendererProps): JSX.Element {
  const picked = signal("week");
  const disabled = props.state === "disabled";
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <Segmented
        items={segmentOptions.map((option) => ({ id: option.id, label: t(option.key) }))}
        value={picked()}
        onChange={(id) => picked.set(id)}
        accessibilityLabel={t("catalog.entry.Segmented.name")}
        style={{ opacity: disabled ? 0.5 : 1 }}
      />
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : t("catalog.spec.segmented.note", { value: picked() })} />
    </View>
  );
}

function AccordionSpecimen(props: PreviewRendererProps): JSX.Element {
  const open = signal<string[]>(["general"]);
  const disabled = props.state === "disabled";
  const items = (): AccordionEntry[] => [
    {
      value: "general",
      title: t("catalog.spec.accordion.general"),
      description: t("catalog.spec.accordion.generalDetail"),
      icon: "settings",
      content: <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>{t("catalog.spec.accordion.generalBody")}</Text>,
    },
    {
      value: "privacy",
      title: t("catalog.spec.accordion.privacy"),
      description: t("catalog.spec.accordion.privacyDetail"),
      icon: "info",
      content: <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>{t("catalog.spec.accordion.privacyBody")}</Text>,
    },
    {
      value: "legacy",
      title: t("catalog.spec.accordion.legacy"),
      description: t("catalog.spec.accordion.legacyDetail"),
      icon: "archive",
      disabled: true,
      content: <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>{t("catalog.spec.accordion.legacyBody")}</Text>,
    },
  ];
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <Accordion
        items={items()}
        open={open()}
        onOpenChange={(next) => open.set(next)}
        multiple={props.variantId === "multiple"}
        accessibilityLabel={t("catalog.entry.Accordion.name")}
        style={disabled ? { opacity: 0.55 } : undefined}
      />
      <LiveNote text={t("catalog.spec.accordion.note", { value: open().join(", ") || t("catalog.spec.common.empty") })} />
    </View>
  );
}

function CollapsibleSpecimen(props: PreviewRendererProps): JSX.Element {
  const open = signal(false);
  const disabled = props.state === "disabled";
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <Collapsible
        open={open()}
        onOpenChange={(next) => open.set(next)}
        title={t("catalog.spec.collapsible.title")}
        description={t("catalog.spec.collapsible.detail")}
        icon="info"
        disabled={disabled}
      >
        <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>{t("catalog.spec.collapsible.body")}</Text>
      </Collapsible>
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : t("catalog.spec.collapsible.note", { value: open() ? t("catalog.spec.sheet.shown") : t("catalog.spec.sheet.closed") })} />
    </View>
  );
}

function BreadcrumbSpecimen(): JSX.Element {
  const last = signal("");
  return (
    <View style={{ gap: 10, alignItems: "flex-start" }}>
      <Breadcrumb
        items={[
          { label: t("catalog.spec.breadcrumb.home"), icon: "globe", onPress: () => last.set(t("catalog.spec.breadcrumb.home")) },
          { label: t("catalog.spec.breadcrumb.library"), icon: "folder-input", onPress: () => last.set(t("catalog.spec.breadcrumb.library")) },
          { label: t("catalog.spec.breadcrumb.current") },
        ]}
        accessibilityLabel={t("catalog.spec.breadcrumb.current")}
      />
      <LiveNote text={t("catalog.spec.breadcrumb.note", { value: last() || t("catalog.spec.common.empty") })} />
    </View>
  );
}

function PaginationSpecimen(props: PreviewRendererProps): JSX.Element {
  const page = signal(3);
  return (
    <View style={{ gap: 10, alignItems: "flex-start" }}>
      <Pagination
        page={page()}
        pageCount={10}
        onPageChange={(next) => page.set(next)}
        previousLabel={t("catalog.spec.pagination.previous")}
        nextLabel={t("catalog.spec.pagination.next")}
        pageLabel={(value) => t("catalog.spec.pagination.page", { page: String(value) })}
        accessibilityLabel={t("catalog.entry.Pagination.name")}
        disabled={props.state === "disabled"}
      />
      <LiveNote text={t("catalog.spec.pagination.note", { page: String(page()), pages: "10" })} />
    </View>
  );
}

function ScrollAreaSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 10, width: "100%", maxWidth: 340 }}>
      <ScrollArea height={150} contentStyle={{ padding: 8, gap: 6 }} accessibilityLabel={t("catalog.entry.ScrollArea.name")}>
        <Each of={[t("catalog.spec.scrollArea.release"), t("catalog.spec.scrollArea.changelog"), t("catalog.spec.scrollArea.roadmap"), t("catalog.spec.scrollArea.release"), t("catalog.spec.scrollArea.changelog"), t("catalog.spec.scrollArea.roadmap")]}>
          {(label) => (
            <View style={{ ...corners(R.control), paddingHorizontal: 10, paddingVertical: 9, backgroundColor: token("hover-faint") }}>
              <Text style={{ fontSize: 12.5, color: token("foreground") }}>{label()}</Text>
            </View>
          )}
        </Each>
      </ScrollArea>
      <LiveNote text={t("catalog.spec.scrollArea.note")} />
    </View>
  );
}

function ResizableSpecimen(props: PreviewRendererProps): JSX.Element {
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <View style={{ height: 150, ...corners(R.card), overflow: "hidden" }}>
        <ResizablePanelGroup
          axis="horizontal"
          disabled={props.state === "disabled"}
          handleAccessibilityLabel={t("catalog.spec.resizable.handle")}
          style={{ height: 150, ...corners(R.card), overflow: "hidden", backgroundColor: token("field") }}
        >
          <ResizablePanel size={45} minSize={25}>
            <View style={{ flex: 1, padding: 12, gap: 4 }}>
              <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{t("catalog.spec.resizable.left")}</Text>
              <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("catalog.spec.resizable.note")}</Text>
            </View>
          </ResizablePanel>
          <ResizablePanel size={55} minSize={25}>
            <View style={{ flex: 1, padding: 12, gap: 4, backgroundColor: token("hover-faint") }}>
              <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{t("catalog.spec.resizable.right")}</Text>
              <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("catalog.spec.resizable.note")}</Text>
            </View>
          </ResizablePanel>
        </ResizablePanelGroup>
      </View>
      <LiveNote text={props.state === "disabled" ? t("catalog.spec.common.disabled") : t("catalog.spec.resizable.note")} />
    </View>
  );
}

export const navigationRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Tabs: TabsSpecimen,
  Segmented: SegmentedSpecimen,
  Accordion: AccordionSpecimen,
  Collapsible: CollapsibleSpecimen,
  Breadcrumb: BreadcrumbSpecimen,
  Pagination: PaginationSpecimen,
  ScrollArea: ScrollAreaSpecimen,
  Resizable: ResizableSpecimen,
};
