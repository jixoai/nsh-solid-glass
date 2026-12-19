import { signal, Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger, Collapsible, Tab, Tabs } from "nsh/base";
import { Icon, type IconName } from "../sg/Icon";
import { Btn, Chip, Demo, Divider, Panel, Pane, Section } from "../sg/ui";
import { GlassField } from "../sg/controls";
import { control, corners, hovered, panel, pressed, R, selected, toneInk, well } from "../sg/materials";
import { concentric, MOTION, motion } from "../sg/motion";
import { containerQuery } from "../sg/container";

type ScreenRow = { name: TranslationKey; status: TranslationKey; positive?: boolean };
type Screen = { id: string; label: TranslationKey; icon: IconName; count?: string; rows: ScreenRow[] };

const screens: Screen[] = [
  {
    id: "library",
    label: "navigation.tabs.screens.library",
    icon: "blocks",
    count: "24",
    rows: [
      { name: "navigation.tabs.screens.solidGlassKit", status: "navigation.tabs.screens.stable", positive: true },
      { name: "navigation.tabs.screens.dockArea", status: "navigation.tabs.screens.draft" },
      { name: "navigation.tabs.screens.commandPalette", status: "navigation.tabs.screens.review" },
    ],
  },
  {
    id: "updates",
    label: "navigation.tabs.screens.updates",
    icon: "refresh-cw",
    count: "3",
    rows: [
      { name: "navigation.tabs.screens.app", status: "navigation.tabs.screens.ready", positive: true },
      { name: "navigation.tabs.screens.core", status: "navigation.tabs.screens.downloading" },
      { name: "navigation.tabs.screens.cli", status: "navigation.tabs.screens.ready", positive: true },
    ],
  },
  {
    id: "history",
    label: "navigation.tabs.screens.history",
    icon: "clock",
    rows: [
      { name: "navigation.tabs.screens.publishedCatalog", status: "navigation.tabs.screens.twoMinutes" },
      { name: "navigation.tabs.screens.bumpedVersion", status: "navigation.tabs.screens.oneHour" },
      { name: "navigation.tabs.screens.syncedIcons", status: "navigation.tabs.screens.yesterday" },
    ],
  },
];

const detailTabs: { id: string; labelKey: TranslationKey; bodyKeys: TranslationKey[] }[] = [
  {
    id: "details",
    labelKey: "navigation.tabs.details.label",
    bodyKeys: ["navigation.tabs.details.details1", "navigation.tabs.details.details2"],
  },
  {
    id: "versions",
    labelKey: "navigation.tabs.details.versions",
    bodyKeys: ["navigation.tabs.details.versions1", "navigation.tabs.details.versions2", "navigation.tabs.details.versions3"],
  },
  {
    id: "changelog",
    labelKey: "navigation.tabs.details.changelog",
    bodyKeys: ["navigation.tabs.details.changelog1", "navigation.tabs.details.changelog2", "navigation.tabs.details.changelog3"],
  },
];

const sidebar: { groupKey: TranslationKey; items: { id: string; labelKey: TranslationKey; icon: IconName; count?: string; detailKey: TranslationKey }[] }[] = [
  {
    groupKey: "navigation.lists.groups.workspace",
    items: [
      { id: "store", labelKey: "navigation.lists.items.store", icon: "blocks", count: "24", detailKey: "navigation.lists.items.storeDetail" },
      { id: "library", labelKey: "navigation.lists.items.library", icon: "layers", detailKey: "navigation.lists.items.libraryDetail" },
      { id: "updates", labelKey: "navigation.lists.items.updates", icon: "refresh-cw", count: "3", detailKey: "navigation.lists.items.updatesDetail" },
      { id: "downloads", labelKey: "navigation.lists.items.downloads", icon: "download", count: "2", detailKey: "navigation.lists.items.downloadsDetail" },
    ],
  },
  {
    groupKey: "navigation.lists.groups.system",
    items: [
      { id: "settings", labelKey: "navigation.lists.items.settings", icon: "settings", detailKey: "navigation.lists.items.settingsDetail" },
      { id: "logs", labelKey: "navigation.lists.items.logs", icon: "file-text", detailKey: "navigation.lists.items.logsDetail" },
      { id: "access", labelKey: "navigation.lists.items.access", icon: "lock", detailKey: "navigation.lists.items.accessDetail" },
    ],
  },
];

const crumbs: TranslationKey[] = [
  "navigation.breadcrumb.home",
  "navigation.breadcrumb.components",
  "navigation.breadcrumb.buttons",
  "navigation.breadcrumb.install",
];

type Setting = { value: string; icon: IconName; titleKey: TranslationKey; detailKey: TranslationKey; lineKeys: TranslationKey[]; tagKeys: TranslationKey[]; disabled?: boolean };

const settings: Setting[] = [
  {
    value: "sync",
    icon: "refresh-cw",
    titleKey: "navigation.accordion.groups.sync.title",
    detailKey: "navigation.accordion.groups.sync.detail",
    lineKeys: ["navigation.accordion.groups.sync.line1", "navigation.accordion.groups.sync.line2"],
    tagKeys: ["navigation.accordion.groups.sync.tagOn", "navigation.accordion.groups.sync.tagResumes"],
  },
  {
    value: "appearance",
    icon: "palette",
    titleKey: "navigation.accordion.groups.appearance.title",
    detailKey: "navigation.accordion.groups.appearance.detail",
    lineKeys: ["navigation.accordion.groups.appearance.line1", "navigation.accordion.groups.appearance.line2"],
    tagKeys: ["navigation.accordion.groups.appearance.tag"],
  },
  {
    value: "notifications",
    icon: "bell",
    titleKey: "navigation.accordion.groups.notifications.title",
    detailKey: "navigation.accordion.groups.notifications.detail",
    lineKeys: ["navigation.accordion.groups.notifications.line1", "navigation.accordion.groups.notifications.line2"],
    tagKeys: ["navigation.accordion.groups.notifications.tag"],
  },
  {
    value: "privacy",
    icon: "lock",
    titleKey: "navigation.accordion.groups.privacy.title",
    detailKey: "navigation.accordion.groups.privacy.detail",
    lineKeys: ["navigation.accordion.groups.privacy.line1", "navigation.accordion.groups.privacy.line2"],
    tagKeys: ["navigation.accordion.groups.privacy.tag"],
    disabled: true,
  },
];

// A chevron that turns as its disclosure opens; the turn is a transform, so
// the shared motion times it without touching layout.
function DisclosureChevron(props: { open: boolean }) {
  return (
    <View
      style={{
        width: 16,
        height: 16,
        alignItems: "center",
        justifyContent: "center",
        transform: props.open ? "rotate(90deg)" : "rotate(0deg)",
        ...motion(MOTION.base, MOTION.float, "transform"),
      }}
    >
      <Icon name="chevron-right" size={14} tint={token("muted-foreground")} />
    </View>
  );
}

export function NavigationPage() {
  const q = containerQuery();
  const stacked = () => q.narrow(760);
  const stackCrumbActions = () => q.narrow(480);
  const screen = signal("library");
  const picked = signal<TranslationKey>("navigation.tabs.screens.solidGlassKit");
  const detailTab = signal("details");
  const unread = signal(3);
  const detailsOpen = signal(true);
  const advancedOpen = signal(false);
  const noteItem = signal<TranslationKey | null>(null);
  const noteDraft = signal<string | null>(null);
  const section = signal("store");
  const depth = signal(3);
  const openSettings = signal<string[]>(["sync", "appearance"]);

  const settingsOpen = (value: string) => openSettings().includes(value);
  const countOpen = () => settings.filter((s) => settingsOpen(s.value)).length;
  const countAvailable = () => settings.filter((s) => !s.disabled).length;
  const titleOf = (value: string) => {
    const found = settings.find((s) => s.value === value);
    return found ? t(found.titleKey) : value;
  };
  const describeOpen = (values: string[]) =>
    values.length
      ? t("navigation.accordion.settings.noteOpen", { names: values.map(titleOf).join(", ") })
      : t("navigation.accordion.settings.noteClosed");

  const currentScreen = () => screens.find((s) => s.id === screen()) ?? screens[0];
  const currentDetail = () => detailTabs.find((item) => item.id === detailTab()) ?? detailTabs[0];
  const currentItem = () => {
    for (const group of sidebar) {
      const found = group.items.find((i) => i.id === section());
      if (found) return found;
    }
    return sidebar[0].items[0];
  };
  const note = () =>
    noteDraft() ?? (noteItem() ? t("navigation.lists.opened", { name: t(noteItem() as TranslationKey) }) : t("navigation.lists.pinned"));

  return (
    <View style={{ gap: 26 }} onLayout={q.onLayout}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>{t("navigation.title")}</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>{t("navigation.intro")}</Text>
      </View>

      <Section title={t("navigation.tabs.sectionTitle")} detail={t("navigation.tabs.sectionDetail")}>
        <Demo title={t("navigation.tabs.segmented.title")} detail={t("navigation.tabs.segmented.detail")} right={<Chip label={t("navigation.tabs.segmented.chip")} tone="outline" />}>
          <View style={{ flexDirection: "row" }}>
            <Tabs
              style={{ flexDirection: "row", gap: 2, padding: 3, ...corners(concentric(12, 3)), ...well() }}
              indicatorStyle={{ top: 3, bottom: 3, ...corners(concentric(12, 3)), ...selected() }}
            >
              <Each of={screens}>
                {(s) => (
                  <Tab
                    selected={screen() === s().id}
                    onPress={() => screen.set(s().id)}
                    hoverStyle={screen() === s().id ? undefined : hovered()}
                    activeStyle={pressed}
                    style={{
                      height: 32,
                      paddingHorizontal: stacked() ? 9 : 12,
                      ...corners(concentric(12, 3)),
                      flexDirection: "row",
                      alignItems: "center",
                      gap: stacked() ? 4 : 6,
                      ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
                    }}
                  >
                    <Icon name={s().icon} size={14} tint={screen() === s().id ? token("foreground") : token("muted-foreground")} />
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: screen() === s().id ? "600" : "450",
                        color: screen() === s().id ? token("foreground") : token("muted-foreground"),
                        ...motion(MOTION.base, MOTION.ease, "color"),
                      }}
                    >
                      {t(s().label)}
                    </Text>
                    <If when={!stacked() && Boolean(s().count)}>
                      <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{s().count ?? ""}</Text>
                    </If>
                  </Tab>
                )}
              </Each>
            </Tabs>
          </View>
          <Divider />
          <View style={{ gap: 2 }}>
            <Each of={currentScreen().rows}>
              {(row) => (
                <View
                  role="button"
                  onPress={() => picked.set(row().name)}
                  hoverStyle={picked() === row().name ? undefined : hovered()}
                  activeStyle={pressed}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    height: 34,
                    paddingHorizontal: 10,
                    ...corners(8),
                    ...(picked() === row().name ? selected() : {}),
                    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
                  }}
                >
                  <Icon name="circle-check" size={14} tint={picked() === row().name ? token("foreground") : token("muted-foreground")} />
                  <Text style={{ flex: 1, fontSize: 13, color: token("foreground") }}>{t(row().name)}</Text>
                  <Chip label={t(row().status)} tone={row().positive ? "default" : "secondary"} />
                </View>
              )}
            </Each>
          </View>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("navigation.tabs.selected", { name: t(picked()) })}</Text>
        </Demo>

        <Demo
          title={t("navigation.tabs.underline.title")}
          detail={t("navigation.tabs.underline.detail")}
          right={<Chip label={t("navigation.tabs.unread", { count: unread() })} tone={unread() > 0 ? "default" : "secondary"} />}
        >
          <View>
            <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, backgroundColor: token("border") }} />
            <Tabs style={{ flexDirection: "row", gap: 6 }} indicatorStyle={{ bottom: 0, height: 2, ...corners(999), backgroundColor: toneInk("brand") }}>
              <Each of={detailTabs}>
                {(item) => (
                  <Tab
                    selected={detailTab() === item().id}
                    onPress={() => detailTab.set(item().id)}
                    hoverStyle={detailTab() === item().id ? undefined : hovered()}
                    activeStyle={pressed}
                    style={{
                      height: 32,
                      paddingHorizontal: 10,
                      marginBottom: 6,
                      ...corners(7),
                      justifyContent: "center",
                      ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: detailTab() === item().id ? "600" : "450",
                        color: detailTab() === item().id ? token("foreground") : token("muted-foreground"),
                        ...motion(MOTION.base, MOTION.ease, "color"),
                      }}
                    >
                      {t(item().labelKey)}
                    </Text>
                  </Tab>
                )}
              </Each>
            </Tabs>
          </View>
          <View style={{ gap: 4, minHeight: 76 }}>
            <Each of={currentDetail().bodyKeys}>{(line) => <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>{t(line())}</Text>}</Each>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Btn label={t("navigation.tabs.markAllRead")} size="sm" kind="secondary" disabled={unread() === 0} onPress={() => unread.set(0)} />
            <Btn label={t("navigation.tabs.reset")} size="sm" kind="ghost" onPress={() => unread.set(3)} />
            <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{t("navigation.tabs.showing", { name: t(currentDetail().labelKey).toLowerCase() })}</Text>
          </View>
        </Demo>
      </Section>

      <Section title={t("navigation.collapsible.sectionTitle")} detail={t("navigation.collapsible.sectionDetail")}>
        <Demo
          title={t("navigation.collapsible.details.title")}
          detail={t("navigation.collapsible.details.detail")}
          right={<Chip label={t("navigation.collapsible.details.chip")} tone="secondary" />}
        >
          <View>
            <Collapsible
              open={detailsOpen()}
              reveal
              content={
                <View style={{ gap: 8, paddingTop: 4, paddingBottom: 4 }}>
                  <GlassField value={note()} onChange={(value) => noteDraft.set(value)} placeholder={t("navigation.collapsible.details.placeholder")} icon="pencil" />
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Icon name="circle-check" size={13} tint={token("success")} />
                    <Text style={{ flex: 1, minWidth: 0, fontSize: 12, color: token("muted-foreground") }}>{t("navigation.collapsible.details.kept")}</Text>
                  </View>
                </View>
              }
            >
              <View
                role="button"
                accessibilityState={{ expanded: detailsOpen() }}
                onPress={() => detailsOpen.set(!detailsOpen())}
                hoverStyle={hovered()}
                activeStyle={pressed}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  height: 38,
                  paddingHorizontal: 10,
                  ...corners(8),
                  ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
                }}
              >
                <DisclosureChevron open={detailsOpen()} />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 13.5,
                    fontWeight: "500",
                    color: token("foreground"),
                    ...motion(MOTION.base, MOTION.ease, "color"),
                  }}
                >
                  {t("navigation.collapsible.details.panel")}
                </Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{detailsOpen() ? t("navigation.collapsible.details.open") : t("navigation.collapsible.details.closed")}</Text>
              </View>
            </Collapsible>
            <Divider />
            <Collapsible
              open={advancedOpen()}
              reveal
              content={
                <View style={{ gap: 6, paddingHorizontal: 10, paddingTop: 2, paddingBottom: 8 }}>
                  <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("navigation.collapsible.advanced.body")}</Text>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <Chip label={t("navigation.collapsible.advanced.independent")} tone="secondary" />
                    <Chip label={t("navigation.collapsible.advanced.openAdvanced")} tone="outline" />
                  </View>
                </View>
              }
            >
              <View
                role="button"
                accessibilityState={{ expanded: advancedOpen() }}
                onPress={() => advancedOpen.set(!advancedOpen())}
                hoverStyle={hovered()}
                activeStyle={pressed}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  height: 38,
                  paddingHorizontal: 10,
                  ...corners(8),
                  ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
                }}
              >
                <DisclosureChevron open={advancedOpen()} />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 13.5,
                    fontWeight: "500",
                    color: token("foreground"),
                    ...motion(MOTION.base, MOTION.ease, "color"),
                  }}
                >
                  {t("navigation.collapsible.advanced.label")}
                </Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{advancedOpen() ? t("navigation.collapsible.details.open") : t("navigation.collapsible.details.closed")}</Text>
              </View>
            </Collapsible>
          </View>
        </Demo>
      </Section>

      <Section title={t("navigation.accordion.sectionTitle")} detail={t("navigation.accordion.sectionDetail")}>
        <Demo
          title={t("navigation.accordion.settings.title")}
          detail={t("navigation.accordion.settings.detail")}
          right={<Chip label={t("navigation.accordion.settings.chip", { count: countOpen() })} tone={countOpen() > 0 ? "default" : "secondary"} />}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{describeOpen(openSettings())}</Text>
            <Btn
              label={countOpen() === countAvailable() ? t("navigation.accordion.settings.collapseAll") : t("navigation.accordion.settings.expandAll")}
              size="sm"
              kind="ghost"
              onPress={() => {
                const next = countOpen() === countAvailable() ? [] : settings.filter((s) => !s.disabled).map((s) => s.value);
                openSettings.set(next);
              }}
            />
          </View>
          <View style={{ ...panel(), padding: 6 }}>
            <Accordion
              multiple
              value={openSettings()}
              onChange={({ value }) => {
                openSettings.set(value);
              }}
            >
              <Each of={settings}>
                {(item, i) => (
                  <View>
                    <If when={i() > 0}>
                      <View style={{ height: 1, marginHorizontal: 10, backgroundColor: token("border") }} />
                    </If>
                    <AccordionItem value={item().value} disabled={item().disabled}>
                      <AccordionHeader level={3}>
                        <AccordionTrigger
                          class="group"
                          hoverStyle={settingsOpen(item().value) ? undefined : hovered()}
                          activeStyle={pressed}
                          expandedStyle={selected()}
                          disabledStyle={{ opacity: 0.4 }}
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 10,
                            minHeight: 46,
                            paddingHorizontal: 10,
                            paddingVertical: 7,
                            marginVertical: 1,
                            ...corners(concentric(R.card, 6)),
                            ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
                          }}
                        >
                          <View style={{ ...control(), width: 28, height: 28, ...corners(concentric(R.card, 6)), alignItems: "center", justifyContent: "center" }}>
                            <Icon name={item().icon} size={15} tint={settingsOpen(item().value) ? toneInk("brand") : token("muted-foreground")} />
                          </View>
                          <View style={{ flex: 1, gap: 1 }}>
                            <Text
                              style={{
                                fontSize: 13.5,
                                fontWeight: settingsOpen(item().value) ? "600" : "500",
                                color: token("foreground"),
                                ...motion(MOTION.base, MOTION.ease, "color"),
                              }}
                            >
                              {t(item().titleKey)}
                            </Text>
                            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t(item().detailKey)}</Text>
                          </View>
                          <Text style={{ fontSize: 11, color: token("muted-foreground") }}>
                            {settingsOpen(item().value) ? t("navigation.accordion.settings.open") : t("navigation.accordion.settings.closed")}
                          </Text>
                          <DisclosureChevron open={settingsOpen(item().value)} />
                        </AccordionTrigger>
                      </AccordionHeader>
                      <AccordionPanel reveal accessibilityLabel={t(item().titleKey)}>
                        <View style={{ paddingStart: 48, paddingEnd: 12, paddingBottom: 12, gap: 6 }}>
                          <Each of={item().lineKeys}>{(line) => <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t(line())}</Text>}</Each>
                          <View style={{ flexDirection: "row", gap: 6, paddingTop: 2, flexWrap: "wrap" }}>
                            <Each of={item().tagKeys}>{(tag) => <Chip label={t(tag())} tone="outline" />}</Each>
                          </View>
                        </View>
                      </AccordionPanel>
                    </AccordionItem>
                  </View>
                )}
              </Each>
            </Accordion>
          </View>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("navigation.accordion.settings.note")}</Text>
        </Demo>
      </Section>

      <Section title={t("navigation.lists.sectionTitle")} detail={t("navigation.lists.sectionDetail")}>
        <View style={{ flexDirection: stacked() ? "column" : "row", gap: 14, alignItems: "stretch" }}>
          <Panel style={{ width: stacked() ? "100%" : 248, minWidth: 0, padding: 8, gap: 2 }}>
            <Each of={sidebar}>
              {(group, gi) => (
                <View style={{ gap: 2, paddingTop: gi() === 0 ? 2 : 10 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground"), paddingHorizontal: 9, paddingBottom: 3 }}>
                    {t(group().groupKey).toUpperCase()}
                  </Text>
                  <Each of={group().items}>
                    {(item) => (
                      <View
                        role="button"
                        accessibilityLabel={t(item().labelKey)}
                        accessibilityState={{ selected: section() === item().id }}
                        onPress={() => section.set(item().id)}
                        hoverStyle={section() === item().id ? undefined : hovered()}
                        activeStyle={pressed}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 9,
                          height: 32,
                          paddingHorizontal: 9,
                          ...corners(concentric(R.card, 8)),
                          ...(section() === item().id ? selected() : {}),
                          ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
                        }}
                      >
                        <Icon name={item().icon} size={15} tint={section() === item().id ? token("foreground") : token("muted-foreground")} />
                        <Text
                          style={{
                            flex: 1,
                            fontSize: 13,
                            fontWeight: section() === item().id ? "600" : "450",
                            color: section() === item().id ? token("foreground") : token("muted-foreground"),
                            ...motion(MOTION.base, MOTION.ease, "color"),
                          }}
                        >
                          {t(item().labelKey)}
                        </Text>
                        <If when={item().count}>
                          <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{item().count ?? ""}</Text>
                        </If>
                      </View>
                    )}
                  </Each>
                </View>
              )}
            </Each>
          </Panel>

          <Pane style={{ flex: 1, minWidth: 0, padding: 18, gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
              <Icon name={currentItem().icon} size={17} tint={token("foreground")} />
              <Text style={{ flex: 1, fontSize: 16, fontWeight: "600", color: token("card-foreground") }}>{t(currentItem().labelKey)}</Text>
              <Chip label={t(currentItem().labelKey)} tone="secondary" />
            </View>
            <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>{t(currentItem().detailKey)}</Text>
            <View style={{ flexDirection: stacked() ? "column" : "row", gap: 8, alignItems: stacked() ? "stretch" : "center", paddingTop: 2 }}>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Btn
                  label={t("navigation.lists.open")}
                  kind="primary"
                  size="sm"
                  icon="external-link"
                  onPress={() => {
                    noteItem.set(currentItem().labelKey);
                    noteDraft.set(null);
                  }}
                />
                <Btn label={t("navigation.lists.pin")} kind="ghost" size="sm" icon="map-pin" />
              </View>
              <Text style={{ flex: 1, minWidth: 0, fontSize: 11.5, color: token("muted-foreground") }}>{note()}</Text>
            </View>
          </Pane>
        </View>
      </Section>

      <Section title={t("navigation.breadcrumb.sectionTitle")} detail={t("navigation.breadcrumb.sectionDetail")}>
        <Demo
          title={t("navigation.breadcrumb.title")}
          detail={t("navigation.breadcrumb.detail")}
          right={<Chip label={t("navigation.breadcrumb.chip", { depth: depth() })} tone="outline" />}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
            <Each of={crumbs}>
              {(crumb, i) => (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <If when={i() > 0}>
                    <Icon name="chevron-right" size={12} tint={token("muted-foreground")} />
                  </If>
                  <View
                    role="button"
                    accessibilityLabel={t(crumb())}
                    onPress={() => depth.set(i())}
                    hoverStyle={i() === depth() ? undefined : hovered()}
                    activeStyle={pressed}
                    style={{
                      paddingHorizontal: 6,
                      height: 26,
                      justifyContent: "center",
                      ...corners(7),
                      ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: i() === depth() ? "600" : "450",
                        color: i() === depth() ? token("foreground") : token("muted-foreground"),
                        ...motion(MOTION.base, MOTION.ease, "color"),
                      }}
                    >
                      {t(crumb())}
                    </Text>
                  </View>
                </View>
              )}
            </Each>
          </View>
          <Divider />
          <View
            style={{
              flexDirection: stackCrumbActions() ? "column" : "row",
              alignItems: stackCrumbActions() ? "stretch" : "center",
              gap: stackCrumbActions() ? 8 : 10,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0, ...(stackCrumbActions() ? {} : { flex: 1 }) }}>
              <Icon name="folder-input" size={15} tint={token("muted-foreground")} />
              <Text testID="navigation-crumb-path" style={{ flex: 1, minWidth: 0, fontSize: 13, color: token("foreground") }}>
                {crumbs.slice(0, depth() + 1).map((crumb) => t(crumb)).join(" / ")}
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <Btn label={t("navigation.breadcrumb.back")} size="sm" kind="ghost" icon="chevron-left" disabled={depth() === 0} onPress={() => depth.set(Math.max(0, depth() - 1))} />
              <Btn
                label={t("navigation.breadcrumb.deeper")}
                size="sm"
                kind="secondary"
                icon="chevron-right"
                disabled={depth() === crumbs.length - 1}
                onPress={() => depth.set(Math.min(crumbs.length - 1, depth() + 1))}
              />
            </View>
          </View>
        </Demo>
      </Section>
    </View>
  );
}
