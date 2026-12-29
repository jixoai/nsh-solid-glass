// Navigation specimens: tab lists, disclosures, paths, pagers and splits.

import { type JSX, signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { Accordion, Breadcrumb, Collapsible, Pagination, PanelTabs, ResizablePanel, ResizablePanelGroup, ScrollArea, Segmented, Tabs, type AccordionEntry, type NavItem, type PanelTab, type TabOrientation } from "../../sg/kit/navigation";
import { corners, R, well } from "../../sg/materials";
import { Card, CardContent } from "../../sg/kit/base";
import { PageHeader } from "../../sg/kit/consumer";
import { Btn } from "../../sg/ui";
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
  const vertical = props.variantId === "vertical";
  const current = () => tabOptions.find((tab) => tab.id === picked()) ?? tabOptions[0];
  const items = (): NavItem[] => tabOptions.map((tab) => ({ id: tab.id, label: t(tab.labelKey), icon: tab.icon, disabled: props.state === "disabled" && tab.id === "archived" }));
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <Tabs items={items()} value={picked()} onChange={(id) => picked.set(id)} variant={vertical ? "underline" : props.variantId === "pill" ? "pill" : "underline"} orientation={vertical ? "vertical" : "horizontal"} accessibilityLabel={t("preview.entry.Tabs.name")} />
      <View style={{ ...well(), ...corners(R.control), padding: 12, minHeight: 58, alignSelf: "stretch" }}>
        <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t(current().bodyKey)}</Text>
      </View>
      <LiveNote text={props.state === "disabled" ? t("preview.spec.tabs.noteDisabled") : t("preview.spec.tabs.noteSelected", { name: t(current().labelKey) })} />
    </View>
  );
}

type PanelOption = {
  readonly id: string;
  readonly status: "idle" | "ok" | "busy" | "warn" | "error";
  readonly labelKey: "catalog.spec.panelTabs.overview" | "catalog.spec.panelTabs.notes" | "catalog.spec.panelTabs.chat" | "catalog.spec.panelTabs.terminal" | "catalog.spec.panelTabs.logs";
  readonly bodyKey: "catalog.spec.panelTabs.overviewBody" | "catalog.spec.panelTabs.notesBody" | "catalog.spec.panelTabs.chatBody" | "catalog.spec.panelTabs.terminalBody" | "catalog.spec.panelTabs.logsBody";
};

const panelOptions: readonly PanelOption[] = [
  { id: "overview", status: "ok", labelKey: "catalog.spec.panelTabs.overview", bodyKey: "catalog.spec.panelTabs.overviewBody" },
  { id: "notes", status: "busy", labelKey: "catalog.spec.panelTabs.notes", bodyKey: "catalog.spec.panelTabs.notesBody" },
  { id: "chat", status: "warn", labelKey: "catalog.spec.panelTabs.chat", bodyKey: "catalog.spec.panelTabs.chatBody" },
  { id: "terminal", status: "idle", labelKey: "catalog.spec.panelTabs.terminal", bodyKey: "catalog.spec.panelTabs.terminalBody" },
  { id: "logs", status: "error", labelKey: "catalog.spec.panelTabs.logs", bodyKey: "catalog.spec.panelTabs.logsBody" },
];

function PanelTabsSpecimen(props: PreviewRendererProps): JSX.Element {
  const disabled = props.state === "disabled";
  const orientation = signal<TabOrientation>(props.variantId === "vertical" ? "vertical" : "horizontal");
  const initial = (): PanelTab[] =>
    panelOptions.map((option) => ({
      id: option.id,
      label: t(option.labelKey),
      dirty: option.id === "notes",
      count: option.id === "chat" ? 3 : undefined,
      status: option.status,
      tooltip: option.id === "notes" ? t("catalog.spec.panelTabs.notesTooltip") : undefined,
      disabled: disabled && option.id === "logs",
    }));
  const tabs = signal<PanelTab[]>(initial());
  const active = signal("overview");
  let created = 0;

  const add = () => {
    created += 1;
    const id = `new-${created}`;
    tabs.update((list) => [...list, { id, label: t("catalog.spec.panelTabs.newLabel", { count: String(created) }), dirty: true }]);
    active.set(id);
  };
  const close = (id: string) => {
    const list = tabs();
    const index = list.findIndex((tab) => tab.id === id);
    const next = list.filter((tab) => tab.id !== id);
    tabs.set(next);
    if (active() === id && next.length > 0) active.set(next[Math.min(index, next.length - 1)].id);
  };
  const current = () => tabs().find((tab) => tab.id === active()) ?? tabs()[0];
  const body = (tab: PanelTab) => {
    const option = panelOptions.find((entry) => entry.id === tab.id);
    return option ? t(option.bodyKey) : t("catalog.spec.panelTabs.newBody");
  };
  const labels = {
    list: t("catalog.spec.panelTabs.listName"),
    add: t("catalog.spec.panelTabs.add"),
    close: (name: string) => t("catalog.spec.panelTabs.close", { name }),
    dirty: (name: string) => t("catalog.spec.panelTabs.dirty", { name }),
    orientation: t("catalog.spec.panelTabs.orientation"),
    horizontal: t("catalog.spec.panelTabs.horizontal"),
    vertical: t("catalog.spec.panelTabs.vertical"),
    status: {
      idle: t("catalog.spec.panelTabs.statusIdle"),
      ok: t("catalog.spec.panelTabs.statusOk"),
      busy: t("catalog.spec.panelTabs.statusBusy"),
      warn: t("catalog.spec.panelTabs.statusWarn"),
      error: t("catalog.spec.panelTabs.statusError"),
    },
  };

  return (
    <View style={{ gap: 10, width: "100%", maxWidth: 520 }}>
      <PanelTabs
        tabs={tabs()}
        value={active()}
        onChange={(id) => active.set(id)}
        orientation={orientation()}
        onOrientationChange={(next) => orientation.set(next)}
        onAddTab={add}
        onCloseTab={close}
        renderPanel={(tab) => (
          <View style={{ ...well(), ...corners(R.control), padding: 12, minHeight: 84, gap: 4 }}>
            <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{tab.label}</Text>
            <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{body(tab)}</Text>
          </View>
        )}
        labels={labels}
        accessibilityLabel={t("catalog.entry.PanelTabs.name")}
        testID="preview-panel-tabs"
        style={{ height: orientation() === "vertical" ? 300 : 260 }}
      />
      <LiveNote
        text={
          disabled
            ? t("catalog.spec.panelTabs.disabledNote")
            : t("catalog.spec.panelTabs.note", {
                name: current()?.label ?? "",
                orientation: orientation() === "vertical" ? t("catalog.spec.panelTabs.vertical") : t("catalog.spec.panelTabs.horizontal"),
                count: String(tabs().length),
              })
        }
      />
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
        // The disabled state disables every segment: the runtime refuses
        // presses and dims each segment (no dim-only look-alike).
        items={segmentOptions.map((option) => ({ id: option.id, label: t(option.key), disabled }))}
        value={picked()}
        onChange={(id) => picked.set(id)}
        accessibilityLabel={t("catalog.entry.Segmented.name")}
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
        // The disabled state disables every section (each trigger dims and
        // refuses presses through the runtime), never a dim-only container.
        items={items().map((item) => ({ ...item, disabled: disabled || Boolean(item.disabled) }))}
        open={open()}
        onOpenChange={(next) => open.set(next)}
        multiple={props.variantId === "multiple"}
        accessibilityLabel={t("catalog.entry.Accordion.name")}
      />
      <LiveNote text={t("catalog.spec.accordion.note", { value: open().join(", ") || t("catalog.spec.common.empty") })} />
    </View>
  );
}

function CollapsibleSpecimen(props: PreviewRendererProps): JSX.Element {
  const open = signal(false);
  const disabled = props.state === "disabled";
  const bare = props.variantId === "bare";
  const body = (
    <Collapsible
      open={open()}
      onOpenChange={(next) => open.set(next)}
      title={t("catalog.spec.collapsible.title")}
      description={t("catalog.spec.collapsible.detail")}
      icon="info"
      disabled={disabled}
      variant={bare ? "bare" : "framed"}
      testID="preview-collapsible"
    >
      <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>{t("catalog.spec.collapsible.body")}</Text>
    </Collapsible>
  );
  return (
    <View style={{ gap: 10, width: "100%" }}>
      {bare ? (
        <Card testID="preview-collapsible-host-card">
          <CardContent>
            {body}
          </CardContent>
        </Card>
      ) : (
        body
      )}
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

function PageHeaderSpecimen(props: PreviewRendererProps): JSX.Element {
  const narrow = props.variantId === "narrow";
  return (
    <View style={{ gap: 12, width: "100%" }}>
      <View style={{ width: narrow ? 360 : 720, maxWidth: "100%" }}>
        <PageHeader
          testID="preview-page-header"
          eyebrow={t("catalog.spec.pageHeader.eyebrow")}
          title={narrow ? t("catalog.spec.pageHeader.narrowTitle") : t("catalog.spec.pageHeader.title")}
          description={narrow ? t("catalog.spec.pageHeader.narrowDescription") : t("catalog.spec.pageHeader.description")}
          actions={
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Btn label={t("catalog.spec.pageHeader.openLog")} kind="secondary" size="sm" />
            </View>
          }
        />
      </View>
      <LiveNote text={t("catalog.spec.pageHeader.note")} />
    </View>
  );
}

export const navigationRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Tabs: TabsSpecimen,
  PanelTabs: PanelTabsSpecimen,
  Segmented: SegmentedSpecimen,
  Accordion: AccordionSpecimen,
  Collapsible: CollapsibleSpecimen,
  Breadcrumb: BreadcrumbSpecimen,
  Pagination: PaginationSpecimen,
  ScrollArea: ScrollAreaSpecimen,
  Resizable: ResizableSpecimen,
  PageHeader: PageHeaderSpecimen,
};
