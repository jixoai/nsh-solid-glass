import { signal, Text, token, View } from "nsh";
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger, Collapsible, Tab, Tabs } from "nsh/base";
import { Icon, type IconName } from "../sg/Icon";
import { Btn, Chip, Demo, Divider, Field, Panel, Pane, Section } from "../sg/ui";
import { control, hovered, panel, pressed, selected, well } from "../sg/materials";

type Screen = { id: string; label: string; icon: IconName; count?: string; rows: [string, string][] };

const screens: Screen[] = [
  {
    id: "library",
    label: "Library",
    icon: "blocks",
    count: "24",
    rows: [["Solid Glass kit", "stable"], ["Dock area", "draft"], ["Command palette", "review"]],
  },
  {
    id: "updates",
    label: "Updates",
    icon: "refresh-cw",
    count: "3",
    rows: [["Center 2.4.1", "ready"], ["Core 0.9.6", "downloading"], ["CLI 0.3.2", "ready"]],
  },
  {
    id: "history",
    label: "History",
    icon: "clock",
    rows: [["Published catalog", "2 min ago"], ["Bumped version", "1 h ago"], ["Synced icons", "yesterday"]],
  },
];

const detailTabs: { id: string; label: string; body: string[] }[] = [
  { id: "details", label: "Details", body: ["A native component browser for the Solid Glass theme.", "Blur, inset rims and multi-layer shadows are all native."] },
  { id: "versions", label: "Versions", body: ["2.4.1 · 3 November · stable", "2.4.0 · 21 October · stable", "2.4.0-rc.2 · 14 October · preview"] },
  { id: "changelog", label: "Changelog", body: ["Menus and sheets share the popover pane.", "Selected state is one clear-glass swatch.", "Tabs travel with a spring, not a cut."] },
];

const sidebar: { group: string; items: { id: string; label: string; icon: IconName; count?: string; detail: string }[] }[] = [
  {
    group: "Workspace",
    items: [
      { id: "store", label: "Store", icon: "blocks", count: "24", detail: "What the team can install; the catalog is signed." },
      { id: "library", label: "Library", icon: "layers", detail: "Everything installed on this machine, by version." },
      { id: "updates", label: "Updates", icon: "refresh-cw", count: "3", detail: "Three components have a newer signed build." },
      { id: "downloads", label: "Downloads", icon: "download", count: "2", detail: "Two transfers running; both resume where they stopped." },
    ],
  },
  {
    group: "System",
    items: [
      { id: "settings", label: "Settings", icon: "settings", detail: "Data root, autostart and update channel." },
      { id: "logs", label: "Logs", icon: "file-text", detail: "The last session, searchable and copyable." },
      { id: "access", label: "Access", icon: "lock", detail: "Which devices may reach this workspace." },
    ],
  },
];

const crumbs = ["Center", "Components", "Buttons", "Install"];

type Setting = { value: string; icon: IconName; title: string; detail: string; lines: string[]; tags: string[]; disabled?: boolean };

const settings: Setting[] = [
  {
    value: "sync",
    icon: "refresh-cw",
    title: "Sync & offline",
    detail: "Keeps working when the network does not",
    lines: ["Installs queue while offline and resume from the last byte.", "The catalog holds its last signed snapshot, so browsing works on a plane."],
    tags: ["on", "resumes"],
  },
  {
    value: "appearance",
    icon: "palette",
    title: "Appearance",
    detail: "Glass, blur and the one selected state",
    lines: ["Panel, card and popover are one recipe at three thicknesses.", "The finish stays at the edge: rim, hairline, edge, contact and shade."],
    tags: ["light + dark"],
  },
  {
    value: "notifications",
    icon: "bell",
    title: "Notifications",
    detail: "Only the things you asked for",
    lines: ["A toast when an install finishes; silence for everything else.", "The weekly digest stays off until you ask for one."],
    tags: ["quiet"],
  },
  {
    value: "privacy",
    icon: "lock",
    title: "Privacy & access",
    detail: "Who may reach this workspace",
    lines: ["Two devices are paired; either one can revoke the other.", "Logs stay on this machine and are never uploaded."],
    tags: ["2 devices"],
    disabled: true,
  },
];

export function NavigationPage() {
  const screen = signal("library");
  const picked = signal("Solid Glass kit");
  const detailTab = signal("details");
  const unread = signal(3);
  const detailsOpen = signal(true);
  const advancedOpen = signal(false);
  const note = signal("Pinned to the top of the panel");
  const section = signal("store");
  const depth = signal(3);
  const openSettings = signal<string[]>(["sync", "appearance"]);
  const settingsNote = signal("Open: Sync & offline, Appearance");

  const settingsOpen = (value: string) => openSettings().includes(value);
  const countOpen = () => settings.filter((s) => settingsOpen(s.value)).length;
  const countAvailable = () => settings.filter((s) => !s.disabled).length;
  const describeOpen = (values: string[]) =>
    values.length ? `Open: ${values.map((v) => settings.find((s) => s.value === v)?.title ?? v).join(", ")}` : "All sections closed";

  const currentScreen = () => screens.find((s) => s.id === screen()) ?? screens[0];
  const currentDetail = () => detailTabs.find((t) => t.id === detailTab()) ?? detailTabs[0];
  const currentItem = () => {
    for (const group of sidebar) {
      const found = group.items.find((i) => i.id === section());
      if (found) return found;
    }
    return sidebar[0].items[0];
  };

  return (
    <View style={{ gap: 26 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>Navigation</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>
          Tabs, accordions, disclosures and lists: selection is the same small pane of clear glass wherever it appears.
        </Text>
      </View>

      <Section title="Tabs" detail="The indicator is drawn by the core and springs from one tab to the next; the app owns content and labels.">
        <Demo title="Segmented" detail="A pill track for switching a section; the indicator is the selected material" right={<Chip label="Tabs · Tab" tone="outline" />}>
          <View style={{ flexDirection: "row" }}>
            <Tabs
              style={{ flexDirection: "row", gap: 2, padding: 3, borderRadius: 12, ...well() }}
              indicatorStyle={{ top: 3, bottom: 3, borderRadius: 9, ...selected() }}
            >
              <Each of={screens}>
                {(s) => (
                  <Tab
                    selected={screen() === s().id}
                    onPress={() => screen.set(s().id)}
                    hoverStyle={screen() === s().id ? undefined : hovered()}
                    activeStyle={pressed}
                    style={{ height: 32, paddingHorizontal: 12, borderRadius: 9, flexDirection: "row", alignItems: "center", gap: 6 }}
                  >
                    <Icon name={s().icon} size={14} tint={screen() === s().id ? token("foreground") : token("muted-foreground")} />
                    <Text style={{ fontSize: 13, fontWeight: screen() === s().id ? "600" : "450", color: screen() === s().id ? token("foreground") : token("muted-foreground") }}>{s().label}</Text>
                    <If when={s().count}>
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
                  onPress={() => picked.set(row()[0])}
                  hoverStyle={picked() === row()[0] ? undefined : hovered()}
                  style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 34, paddingHorizontal: 10, borderRadius: 8, ...(picked() === row()[0] ? selected() : {}) }}
                >
                  <Icon name="circle-check" size={14} tint={picked() === row()[0] ? token("foreground") : token("muted-foreground")} />
                  <Text style={{ flex: 1, fontSize: 13, color: token("foreground") }}>{row()[0]}</Text>
                  <Chip label={row()[1]} tone={row()[1] === "stable" || row()[1] === "ready" ? "default" : "secondary"} />
                </View>
              )}
            </Each>
          </View>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>Selected: {picked()}</Text>
        </Demo>

        <Demo
          title="Underline"
          detail="Tabs as wide as their labels; the line travels and stretches"
          right={<Chip label={`${unread()} unread`} tone={unread() > 0 ? "default" : "secondary"} />}
        >
          <View>
            <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, backgroundColor: token("border") }} />
            <Tabs style={{ flexDirection: "row", gap: 6 }} indicatorStyle={{ bottom: 0, height: 2, borderRadius: 1, backgroundColor: token("brand") }}>
              <Each of={detailTabs}>
                {(t) => (
                  <Tab
                    selected={detailTab() === t().id}
                    onPress={() => detailTab.set(t().id)}
                    hoverStyle={detailTab() === t().id ? undefined : hovered()}
                    activeStyle={pressed}
                    style={{ height: 32, paddingHorizontal: 10, marginBottom: 6, borderRadius: 7, justifyContent: "center" }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: detailTab() === t().id ? "600" : "450", color: detailTab() === t().id ? token("foreground") : token("muted-foreground") }}>{t().label}</Text>
                  </Tab>
                )}
              </Each>
            </Tabs>
          </View>
          <View style={{ gap: 4, minHeight: 76 }}>
            <Each of={currentDetail().body}>{(line) => <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>{line()}</Text>}</Each>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Btn label="Mark all read" size="sm" kind="secondary" disabled={unread() === 0} onPress={() => unread.set(0)} />
            <Btn label="Reset" size="sm" kind="ghost" onPress={() => unread.set(3)} />
            <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>Showing {currentDetail().label.toLowerCase()}</Text>
          </View>
        </Demo>
      </Section>

      <Section title="Collapsible" detail="The header flips open; content is made once and kept, so the field keeps its text.">
        <Demo title="Details" detail="Collapse it, type in the field, open it again: the text is still there" right={<Chip label="state kept" tone="secondary" />}>
          <View>
            <Collapsible
              open={detailsOpen()}
              content={
                <View style={{ gap: 8, paddingTop: 4, paddingBottom: 4 }}>
                  <Field value={note()} onChange={(v) => note.set(v)} placeholder="A note about this panel" icon="pencil" />
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Icon name="circle-check" size={13} tint={token("success")} />
                    <Text style={{ fontSize: 12, color: token("muted-foreground") }}>The content stayed mounted while it was closed.</Text>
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
                style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 38, paddingHorizontal: 10, borderRadius: 8 }}
              >
                <Icon name={detailsOpen() ? "arrow-down" : "chevron-right"} size={14} tint={token("muted-foreground")} />
                <Text style={{ flex: 1, fontSize: 13.5, fontWeight: "500", color: token("foreground") }}>Panel details</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{detailsOpen() ? "open" : "closed"}</Text>
              </View>
            </Collapsible>
            <Divider />
            <Collapsible
              open={advancedOpen()}
              content={
                <View style={{ gap: 6, paddingHorizontal: 10, paddingTop: 2, paddingBottom: 8 }}>
                  <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>
                    Two disclosures open independently: opening one leaves the other as it was, and each keeps what it holds.
                  </Text>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <Chip label="independent" tone="secondary" />
                    <Chip label="open: advanced" tone="outline" />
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
                style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 38, paddingHorizontal: 10, borderRadius: 8 }}
              >
                <Icon name={advancedOpen() ? "arrow-down" : "chevron-right"} size={14} tint={token("muted-foreground")} />
                <Text style={{ flex: 1, fontSize: 13.5, fontWeight: "500", color: token("foreground") }}>Advanced</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{advancedOpen() ? "open" : "closed"}</Text>
              </View>
            </Collapsible>
          </View>
        </Demo>
      </Section>

      <Section title="Accordion" detail="A settings card: sections open independently, and an open row wears the same clear-glass state as a selected row.">
        <Demo
          title="Settings sections"
          detail="Open two at once, collapse all, or read the note under the card; the last item is disabled"
          right={<Chip label={`${countOpen()} open`} tone={countOpen() > 0 ? "default" : "secondary"} />}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{settingsNote()}</Text>
            <Btn
              label={countOpen() === countAvailable() ? "Collapse all" : "Expand all"}
              size="sm"
              kind="ghost"
              onPress={() => {
                const next = countOpen() === countAvailable() ? [] : settings.filter((s) => !s.disabled).map((s) => s.value);
                openSettings.set(next);
                settingsNote.set(describeOpen(next));
              }}
            />
          </View>
          <View style={{ ...panel(), padding: 6 }}>
            <Accordion
              multiple
              value={openSettings()}
              onChange={({ value }) => {
                openSettings.set(value);
                settingsNote.set(describeOpen(value));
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
                            borderRadius: 9,
                          }}
                        >
                          <View style={{ ...control(), width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" }}>
                            <Icon name={item().icon} size={15} tint={settingsOpen(item().value) ? token("brand") : token("muted-foreground")} />
                          </View>
                          <View style={{ flex: 1, gap: 1 }}>
                            <Text style={{ fontSize: 13.5, fontWeight: settingsOpen(item().value) ? "600" : "500", color: token("foreground") }}>{item().title}</Text>
                            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{item().detail}</Text>
                          </View>
                          <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{settingsOpen(item().value) ? "open" : "closed"}</Text>
                          <View
                            style={{
                              width: 16,
                              height: 16,
                              alignItems: "center",
                              justifyContent: "center",
                              transform: settingsOpen(item().value) ? "rotate(90deg)" : "rotate(0deg)",
                              transitionProperty: "transform",
                              transitionDuration: 180,
                            }}
                          >
                            <Icon name="chevron-right" size={14} tint={token("muted-foreground")} />
                          </View>
                        </AccordionTrigger>
                      </AccordionHeader>
                      <AccordionPanel reveal accessibilityLabel={item().title}>
                        <View style={{ paddingStart: 48, paddingEnd: 12, paddingBottom: 12, gap: 6 }}>
                          <Each of={item().lines}>{(line) => <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{line()}</Text>}</Each>
                          <View style={{ flexDirection: "row", gap: 6, paddingTop: 2 }}>
                            <Each of={item().tags}>{(tag) => <Chip label={tag()} tone="outline" />}</Each>
                          </View>
                        </View>
                      </AccordionPanel>
                    </AccordionItem>
                  </View>
                )}
              </Each>
            </Accordion>
          </View>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>
            The panel springs open natively (`reveal`); a closed panel is zero high, so its padding lives on the content.
          </Text>
        </Demo>
      </Section>

      <Section title="Lists" detail="A sidebar selects one row; the selected row is the shared clear-glass pane, not a new colour.">
        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch" }}>
          <Panel style={{ width: 248, padding: 8, gap: 2 }}>
            <Each of={sidebar}>
              {(group, gi) => (
                <View style={{ gap: 2, paddingTop: gi() === 0 ? 2 : 10 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground"), paddingHorizontal: 9, paddingBottom: 3 }}>
                    {group().group.toUpperCase()}
                  </Text>
                  <Each of={group().items}>
                    {(item) => (
                      <View
                        role="button"
                        accessibilityLabel={item().label}
                        accessibilityState={{ selected: section() === item().id }}
                        onPress={() => section.set(item().id)}
                        hoverStyle={section() === item().id ? undefined : hovered()}
                        activeStyle={pressed}
                        style={{ flexDirection: "row", alignItems: "center", gap: 9, height: 32, paddingHorizontal: 9, borderRadius: 8, ...(section() === item().id ? selected() : {}) }}
                      >
                        <Icon name={item().icon} size={15} tint={section() === item().id ? token("foreground") : token("muted-foreground")} />
                        <Text style={{ flex: 1, fontSize: 13, fontWeight: section() === item().id ? "600" : "450", color: section() === item().id ? token("foreground") : token("muted-foreground") }}>{item().label}</Text>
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

          <Pane style={{ flex: 1, padding: 18, gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
              <Icon name={currentItem().icon} size={17} tint={token("foreground")} />
              <Text style={{ flex: 1, fontSize: 16, fontWeight: "600", color: token("card-foreground") }}>{currentItem().label}</Text>
              <Chip label={section()} tone="secondary" />
            </View>
            <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>{currentItem().detail}</Text>
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center", paddingTop: 2 }}>
              <Btn label="Open" kind="primary" size="sm" icon="external-link" onPress={() => note.set(`Opened ${currentItem().label}`)} />
              <Btn label="Pin" kind="ghost" size="sm" icon="map-pin" />
              <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{note()}</Text>
            </View>
          </Pane>
        </View>
      </Section>

      <Section title="Breadcrumb" detail="Text and chevrons; any earlier crumb is a link back up the path.">
        <Demo title="Current location" detail="Click a crumb to go back; the trail drives the panel below" right={<Chip label={`depth ${depth()}`} tone="outline" />}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
            <Each of={crumbs}>
              {(crumb, i) => (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <If when={i() > 0}>
                    <Icon name="chevron-right" size={12} tint={token("muted-foreground")} />
                  </If>
                  <View
                    role="button"
                    accessibilityLabel={crumb()}
                    onPress={() => depth.set(i())}
                    hoverStyle={i() === depth() ? undefined : hovered()}
                    activeStyle={pressed}
                    style={{ paddingHorizontal: 6, height: 26, justifyContent: "center", borderRadius: 7 }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: i() === depth() ? "600" : "450",
                        color: i() === depth() ? token("foreground") : token("muted-foreground"),
                      }}
                    >
                      {crumb()}
                    </Text>
                  </View>
                </View>
              )}
            </Each>
          </View>
          <Divider />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Icon name="folder-input" size={15} tint={token("muted-foreground")} />
            <Text style={{ flex: 1, fontSize: 13, color: token("foreground") }}>
              {crumbs.slice(0, depth() + 1).join(" / ")}
            </Text>
            <Btn label="Back" size="sm" kind="ghost" icon="chevron-left" disabled={depth() === 0} onPress={() => depth.set(Math.max(0, depth() - 1))} />
            <Btn label="Deeper" size="sm" kind="secondary" icon="chevron-right" disabled={depth() === crumbs.length - 1} onPress={() => depth.set(Math.min(crumbs.length - 1, depth() + 1))} />
          </View>
        </Demo>
      </Section>
    </View>
  );
}
