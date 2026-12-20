import { type JSX, signal, Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import {
  AlertDialog,
  Command,
  type CommandItem,
  type CommandRef,
  ContextMenu,
  HoverCard,
  Menu,
  MenuItem,
  MenuSeparator,
  Popover,
  Sheet,
  Submenu,
  Toast,
  ToastStack,
  Tooltip,
} from "nsh/base";
import { Icon, type IconName } from "../sg/Icon";
import { Btn, Chip, Demo, Divider, Field, Kbd, Section } from "../sg/ui";
import { control, corners, hovered, popover, pressed, R, selected, toneInk, well } from "../sg/materials";
import { concentric, MOTION, motion, POPUP_EXIT, POPUP_START, popupMotion } from "../sg/motion";
import { containerQuery } from "../sg/container";

/** Translate with percent parameters; the keys and their names are checked by nsh. */
const tr = (key: TranslationKey, params?: Record<string, string | number>) => t(key, (params ?? {}) as never);

/** A status line kept as a key and its parameters so it follows the language. */
type Message = { key: TranslationKey; params?: Record<string, string | number> };

/**
 * The runtime may report an open change as `(open, reason)` or as
 * `({ open, reason })` depending on the release. Follow either.
 */
function readOpen(event: unknown): boolean {
  if (event !== null && typeof event === "object" && "open" in (event as Record<string, unknown>)) return Boolean((event as { open?: boolean }).open);
  return Boolean(event);
}

/** One row of a menu: icon (or a check), label, optional shortcut. */
function MenuRow(props: {
  label: string;
  icon?: IconName;
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  checked?: boolean;
  onSelect?: () => void;
}) {
  return (
    <MenuItem
      disabled={props.disabled}
      onSelect={props.onSelect}
      hoverStyle={hovered()}
      activeStyle={pressed}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 9,
        height: 32,
        paddingHorizontal: 9,
        ...corners(concentric(R.card, 5)),
        opacity: props.disabled ? 0.38 : 1,
        ...motion(MOTION.base, MOTION.ease, "opacity, backgroundColor, boxShadow"),
      }}
    >
      <View style={{ width: 16, alignItems: "center" }}>
        <If when={props.checked}>
          <Icon name="check" size={13} tint={token("popover-foreground")} stroke={2.6} />
        </If>
        <If when={!props.checked && props.icon}>
          <Icon name={props.icon ?? "circle-check"} size={15} tint={props.danger ? token("destructive") : token("muted-foreground")} />
        </If>
      </View>
      <Text style={{ flex: 1, fontSize: 13, color: props.danger ? token("destructive") : token("popover-foreground") }}>{props.label}</Text>
      <If when={props.shortcut}>
        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{props.shortcut ?? ""}</Text>
      </If>
    </MenuItem>
  );
}

/** A row that opens a submenu. */
function SubmenuRow(props: { label: string; icon: IconName; children?: JSX.Element }) {
  return (
    <Submenu
      trigger={
        <View
          hoverStyle={hovered()}
          activeStyle={pressed}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 9,
            height: 32,
            paddingHorizontal: 9,
            ...corners(concentric(R.card, 5)),
            ...motion(MOTION.base, MOTION.ease, "opacity, backgroundColor, boxShadow"),
          }}
        >
          <View style={{ width: 16, alignItems: "center" }}>
            <Icon name={props.icon} size={15} tint={token("muted-foreground")} />
          </View>
          <Text style={{ flex: 1, fontSize: 13, color: token("popover-foreground") }}>{props.label}</Text>
          <Icon name="chevron-right" size={13} tint={token("muted-foreground")} />
        </View>
      }
    >
      {props.children}
    </Submenu>
  );
}

/**
 * A popup anchor with the theme's secondary-button look. nsh's Button owns
 * its own press, so on the current runtime it cannot double as a Popover's
 * anchor (the popup never sees the press); menus, sheets and alerts still
 * use Btn directly.
 */
function Anchor(props: { label: string; icon: IconName; open?: boolean }) {
  return (
    <View
      role="button"
      accessibilityLabel={props.label}
      accessibilityState={{ expanded: props.open }}
      hoverStyle={props.open ? undefined : hovered()}
      activeStyle={pressed}
      style={{
        ...control(),
        ...(props.open ? selected() : {}),
        height: 34,
        paddingHorizontal: 14,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        ...motion(MOTION.base, MOTION.ease, "opacity, backgroundColor, boxShadow"),
      }}
    >
      <Icon name={props.icon} size={16} tint={token("foreground")} />
      <Text style={{ fontSize: 14, fontWeight: "500", color: token("foreground") }}>{props.label}</Text>
    </View>
  );
}

/** A hairline between groups of items. */
function MenuRule() {
  return <MenuSeparator style={{ height: 1, marginVertical: 4, marginHorizontal: 4, backgroundColor: token("border") }} />;
}

const scopes: [string, TranslationKey, TranslationKey][] = [
  ["all", "overlays.anchored.scopeAll", "overlays.anchored.scopeAllDetail"],
  ["mentions", "overlays.anchored.scopeMentions", "overlays.anchored.scopeMentionsDetail"],
  ["off", "overlays.anchored.scopeOff", "overlays.anchored.scopeOffDetail"],
];

const recent: TranslationKey[] = ["overlays.menus.recentRoadmap", "overlays.menus.recentNotes", "overlays.menus.recentChecklist"];

const samples: { titleKey: TranslationKey; detailKey: TranslationKey; tone: "ok" | "warn" | "info" }[] = [
  { titleKey: "overlays.toast.verifiedTitle", detailKey: "overlays.toast.verifiedDetail", tone: "ok" },
  { titleKey: "overlays.toast.storageTitle", detailKey: "overlays.toast.storageDetail", tone: "warn" },
  { titleKey: "overlays.toast.syncTitle", detailKey: "overlays.toast.syncDetail", tone: "info" },
];

type PreviewComponent = { id: string; nameKey: TranslationKey; icon: IconName; version: string; size: string; detailKey: TranslationKey; tags: TranslationKey[] };

const previewComponents: PreviewComponent[] = [
  {
    id: "kit",
    nameKey: "overlays.hover.kitName",
    icon: "blocks",
    version: "2.4.1",
    size: "128 KB",
    detailKey: "overlays.hover.kitDetail",
    tags: ["overlays.hover.tagStable", "overlays.hover.tagMacos", "overlays.hover.tagWeb"],
  },
  {
    id: "command",
    nameKey: "overlays.hover.commandName",
    icon: "search",
    version: "0.9.6",
    size: "42 KB",
    detailKey: "overlays.hover.commandDetail",
    tags: ["overlays.hover.tagStable", "overlays.hover.tagKeyboard"],
  },
  {
    id: "dock",
    nameKey: "overlays.hover.dockName",
    icon: "panel-bottom",
    version: "0.4.0",
    size: "76 KB",
    detailKey: "overlays.hover.dockDetail",
    tags: ["overlays.hover.tagPreview"],
  },
];

/** The commands: their ids, translated labels and groups, and the words that find them. */
const commands: { id: string; labelKey: TranslationKey; groupKey: TranslationKey; shortcut?: string; keywords?: string[]; disabled?: boolean }[] = [
  { id: "store", labelKey: "overlays.command.goStore", groupKey: "overlays.command.groupNavigate", shortcut: "mod+1", keywords: ["catalog", "components"] },
  { id: "downloads", labelKey: "overlays.command.goDownloads", groupKey: "overlays.command.groupNavigate", shortcut: "mod+2", keywords: ["queue", "transfers", "download", "dow"] },
  { id: "settings", labelKey: "overlays.command.openSettings", groupKey: "overlays.command.groupNavigate", shortcut: "mod+,", keywords: ["preferences", "data root", "settings", "set"] },
  { id: "install", labelKey: "overlays.command.installKit", groupKey: "overlays.command.groupActions", shortcut: "mod+i", keywords: ["add", "component", "install", "kit"] },
  { id: "update", labelKey: "overlays.command.checkUpdates", groupKey: "overlays.command.groupActions", shortcut: "mod+u", keywords: ["refresh", "catalog"] },
  { id: "rebuild", labelKey: "overlays.command.rebuild", groupKey: "overlays.command.groupActions", disabled: true, keywords: ["index", "admin"] },
  { id: "appearance", labelKey: "overlays.command.toggleAppearance", groupKey: "overlays.command.groupAppearance", keywords: ["theme", "glass"] },
  { id: "keys", labelKey: "overlays.command.shortcuts", groupKey: "overlays.command.groupHelp", shortcut: "mod+/" },
];

const commandIcons: Record<string, IconName> = {
  store: "blocks",
  downloads: "download",
  settings: "settings",
  install: "sparkles",
  update: "refresh-cw",
  rebuild: "database",
  appearance: "moon",
  keys: "text-cursor-input",
};

const commandItems = (): CommandItem[] =>
  commands.map((command) => ({
    id: command.id,
    label: t(command.labelKey),
    group: t(command.groupKey),
    shortcut: command.shortcut,
    keywords: command.keywords,
    disabled: command.disabled,
  }));

/** The content of a hover card: what the component is, and the two things to do with it. */
function PreviewCard(props: { item: PreviewComponent; onAction: (key: TranslationKey, params?: Record<string, string | number>) => void }) {
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
        <View style={{ ...control(), width: 32, height: 32, ...corners(concentric(11, 1)), alignItems: "center", justifyContent: "center" }}>
          <Icon name={props.item.icon} size={16} tint={token("foreground")} />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: token("popover-foreground") }}>{t(props.item.nameKey)}</Text>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>
            v{props.item.version} · {props.item.size}
          </Text>
        </View>
      </View>
      <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t(props.item.detailKey)}</Text>
      <View style={{ flexDirection: "row", gap: 6 }}>
        <Each of={props.item.tags}>{(tag) => <Chip label={t(tag())} tone="outline" />}</Each>
      </View>
      <Divider />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Btn label={t("overlays.hover.install")} kind="primary" size="sm" icon="download" onPress={() => props.onAction("overlays.hover.installing", { name: t(props.item.nameKey) })} />
        <Btn label={t("overlays.hover.details")} kind="ghost" size="sm" icon="external-link" onPress={() => props.onAction("overlays.hover.opened", { name: t(props.item.nameKey) })} />
        <View style={{ flex: 1 }} />
      </View>
    </View>
  );
}

const sides = [
  { placement: "top" as const, icon: "arrow-up" as const, labelKey: "overlays.anchored.top", hintKey: "overlays.anchored.onTop" },
  { placement: "bottom" as const, icon: "arrow-down" as const, labelKey: "overlays.anchored.bottom", hintKey: "overlays.anchored.onBottom" },
  { placement: "left" as const, icon: "chevron-left" as const, labelKey: "overlays.anchored.left", hintKey: "overlays.anchored.onLeft" },
  { placement: "right" as const, icon: "chevron-right" as const, labelKey: "overlays.anchored.right", hintKey: "overlays.anchored.onRight" },
] as const;

export function OverlaysPage() {
  const q = containerQuery();
  const stacked = () => q.narrow(760);
  const fluid = { minWidth: 0, flexBasis: "100%" as const };
  const popOpen = signal(false);
  const menuOpen = signal(false);
  const scope = signal("mentions");
  const pinned = signal(false);
  const sheetOpen = signal(false);
  const sheetName = signal(t("overlays.sheets.defaultWorkspace"));
  const last = signal<Message>({ key: "overlays.status.nothing" });
  const alertResult = signal<Message>({ key: "overlays.alert.none" });
  const starred = signal<Record<string, boolean>>({ "roadmap.md": true });
  const hoverOpen = signal(false);
  const hoverPinned = signal(false);
  const commandQuery = signal("");
  const commandMatches = signal(commands.length);
  let palette: CommandRef | undefined;
  const toasts = signal<{ id: number; titleKey: TranslationKey; detailKey: TranslationKey; tone: "ok" | "warn" | "info" }[]>([
    { id: 1, titleKey: "overlays.toast.snapshotTitle", detailKey: "overlays.toast.snapshotDetail", tone: "ok" },
    { id: 2, titleKey: "overlays.toast.updateTitle", detailKey: "overlays.toast.updateDetail", tone: "info" },
  ]);
  let seq = 2;

  const say = (key: TranslationKey, params?: Record<string, string | number>) => last.set({ key, params });
  const lastText = () => tr(last().key, last().params);
  const alertText = () => tr(alertResult().key, alertResult().params);
  const scopeRow = (value: string) => scopes.find((row) => row[0] === value) ?? scopes[0];

  const addToast = () => {
    const sample = samples[seq % samples.length];
    seq += 1;
    toasts.set([...toasts(), { id: seq, ...sample }].slice(-3));
  };
  const removeToast = (id: number) => toasts.set(toasts().filter((toast) => toast.id !== id));
  const starOf = (name: string) => Boolean(starred()[name]);

  const askDelete = async () => {
    const answer = await AlertDialog.show({
      title: t("overlays.alert.title"),
      description: t("overlays.alert.description"),
      actions: [
        { label: t("overlays.alert.cancel"), role: "cancel", id: "cancel" },
        { label: t("overlays.alert.delete"), role: "destructive", id: "delete" },
      ],
    });
    // `show` resolves with `{ action }` on the current runtime, and with the
    // action id directly on older ones.
    const action = answer !== null && typeof answer === "object" ? (answer as { action?: string | null }).action : (answer as string | null);
    alertResult.set(
      action === "delete"
        ? { key: "overlays.alert.confirmed" }
        : action == null
          ? { key: "overlays.alert.dismissed" }
          : { key: "overlays.alert.chose", params: { action } },
    );
  };

  return (
    <View style={{ gap: 26 }} onLayout={q.onLayout}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>{t("overlays.title")}</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>{t("overlays.intro")}</Text>
      </View>

      <Section title={t("overlays.anchored.title")} detail={t("overlays.anchored.detail")}>
        <View style={{ flexDirection: stacked() ? "column" : "row", gap: 14, alignItems: stacked() ? "stretch" : "flex-start" }}>
          <Demo title={t("overlays.anchored.popoverTitle")} detail={t("overlays.anchored.popoverDetail")} right={<Chip label="Popover" tone="outline" />} style={{ flex: 1, minWidth: 0, ...(stacked() ? fluid : {}) }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Popover
                open={popOpen()}
                onOpenChange={(event: any) => popOpen.set(readOpen(event))}
                placement="bottom"
                align="start"
                offset={8}
                popupStyle={{ ...popover(), ...popupMotion(), width: 300, padding: 14, gap: 10 }}
                popupStartingStyle={POPUP_START}
                popupEndingStyle={POPUP_EXIT}
                trigger={<Anchor label={t("overlays.anchored.notifications")} icon="bell" open={popOpen()} />}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={{ flex: 1, fontSize: 15, fontWeight: "600", color: token("popover-foreground") }}>{t("overlays.anchored.notifyAbout")}</Text>
                  <Chip label={t("overlays.anchored.sizeChip")} tone="secondary" />
                </View>
                <View style={{ gap: 2 }}>
                  <Each of={scopes}>
                    {(row) => (
                      <View
                        role="button"
                        onPress={() => scope.set(row()[0])}
                        hoverStyle={scope() === row()[0] ? undefined : hovered()}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 9,
                          paddingHorizontal: 9,
                          paddingVertical: 8,
                          ...corners(8),
                          ...(scope() === row()[0] ? selected() : {}),
                          ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
                        }}
                      >
                        <View style={{ width: 14, alignItems: "center" }}>
                          <If when={scope() === row()[0]}>
                            <Icon name="check" size={13} tint={token("foreground")} stroke={2.6} />
                          </If>
                        </View>
                        <View style={{ flex: 1, gap: 1 }}>
                          <Text style={{ fontSize: 13, fontWeight: scope() === row()[0] ? "600" : "400", color: token("foreground") }}>{t(row()[1])}</Text>
                          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t(row()[2])}</Text>
                        </View>
                      </View>
                    )}
                  </Each>
                </View>
                <Divider />
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{t("overlays.anchored.device")}</Text>
                  <Btn label={t("overlays.anchored.reset")} kind="ghost" size="sm" onPress={() => scope.set("mentions")} />
                  <Btn label={t("overlays.anchored.done")} kind="primary" size="sm" onPress={() => popOpen.set(false)} />
                </View>
              </Popover>
              <Text style={{ flex: 1, fontSize: 12, color: token("muted-foreground") }}>{tr("overlays.anchored.chosen", { scope: t(scopeRow(scope())[1]) })}</Text>
            </View>
          </Demo>

          <Demo title={t("overlays.anchored.tooltipTitle")} detail={t("overlays.anchored.tooltipDetail")} right={<Chip label="Tooltip" tone="outline" />} style={{ flex: 1, minWidth: 0, ...(stacked() ? fluid : {}) }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <Each of={sides}>
                {(side) => (
                  <View
                    tooltip={
                      <Tooltip
                        placement={side().placement}
                        offset={8}
                        delay={250}
                        style={{ ...popover(), ...popupMotion(), ...corners(8), paddingHorizontal: 10, paddingVertical: 6 }}
                        startingStyle={POPUP_START}
                        endingStyle={POPUP_EXIT}
                      >
                        <Text style={{ fontSize: 12, color: token("popover-foreground") }}>{t(side().hintKey)}</Text>
                      </Tooltip>
                    }
                  >
                    <Btn label={t(side().labelKey)} icon={side().icon} size="sm" />
                  </View>
                )}
              </Each>
              <View
                tooltip={
                  <Tooltip
                    open={pinned()}
                    placement="bottom"
                    offset={8}
                    style={{ ...popover(), ...popupMotion(), ...corners(8), paddingHorizontal: 10, paddingVertical: 6 }}
                    startingStyle={POPUP_START}
                    endingStyle={POPUP_EXIT}
                  >
                    <Text style={{ fontSize: 12, color: token("popover-foreground") }}>{t("overlays.anchored.pinnedHint")}</Text>
                  </Tooltip>
                }
              >
                <Btn
                  label={pinned() ? t("overlays.anchored.unpin") : t("overlays.anchored.pin")}
                  icon="map-pin"
                  size="sm"
                  kind={pinned() ? "secondary" : "ghost"}
                  selected={pinned()}
                  onPress={() => pinned.set(!pinned())}
                />
              </View>
            </View>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("overlays.anchored.tooltipNote")}</Text>
          </Demo>
        </View>
      </Section>

      <Section title={t("overlays.hover.title")} detail={t("overlays.hover.detail")}>
        <Demo title={t("overlays.hover.demoTitle")} detail={t("overlays.hover.demoDetail")} right={<Chip label="HoverCard" tone="outline" />}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <Each of={previewComponents}>
              {(c, i) => (
                <HoverCard
                  open={i() === 0 ? hoverOpen() || hoverPinned() : undefined}
                  onOpenChange={
                    i() === 0
                      ? (event: unknown) => {
                          if (!hoverPinned()) hoverOpen.set(readOpen(event));
                        }
                      : undefined
                  }
                  openDelay={220}
                  closeDelay={160}
                  placement="bottom"
                  align="start"
                  offset={8}
                  popupStyle={{ ...popover(), ...popupMotion(), width: 300, padding: 14 }}
                  popupStartingStyle={POPUP_START}
                  popupEndingStyle={POPUP_EXIT}
                  trigger={
                    <View
                      role="button"
                      focusable
                      testID={`preview-${c().id}`}
                      accessibilityLabel={t(c().nameKey)}
                      accessibilityState={{ expanded: i() === 0 && (hoverOpen() || hoverPinned()) }}
                      onPress={() => say("overlays.hover.selected", { name: t(c().nameKey) })}
                      hoverStyle={hovered()}
                      activeStyle={pressed}
                      style={{
                        ...control(),
                        height: 36,
                        paddingHorizontal: 12,
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 7,
                        ...motion(MOTION.base, MOTION.ease, "opacity, backgroundColor, boxShadow"),
                      }}
                    >
                      <Icon name={c().icon} size={14} tint={token("foreground")} />
                      <Text style={{ fontSize: 13, fontWeight: "500", color: token("foreground") }}>{t(c().nameKey)}</Text>
                      <Text style={{ fontSize: 11, color: token("muted-foreground") }}>v{c().version}</Text>
                    </View>
                  }
                >
                  <PreviewCard item={c()} onAction={(key, params) => say(key, params)} />
                </HoverCard>
              )}
            </Each>
            <View style={{ flex: 1 }} />
            <Btn
              label={hoverPinned() ? t("overlays.hover.unpin") : t("overlays.hover.pinOpen")}
              icon="map-pin"
              size="sm"
              kind={hoverPinned() ? "secondary" : "ghost"}
              selected={hoverPinned()}
              onPress={() => hoverPinned.set(!hoverPinned())}
            />
          </View>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{tr("overlays.hover.pinNote", { name: t(previewComponents[0].nameKey) })}</Text>
        </Demo>
      </Section>

      <Section title={t("overlays.menus.title")} detail={t("overlays.menus.detail")}>
        <View style={{ flexDirection: stacked() ? "column" : "row", gap: 14, alignItems: stacked() ? "stretch" : "flex-start" }}>
          <Demo title={t("overlays.menus.menuTitle")} detail={t("overlays.menus.menuDetail")} right={<Chip label={tr("overlays.menus.lastChip", { message: lastText() })} tone="secondary" />} style={{ flex: 1, minWidth: 0, ...(stacked() ? fluid : {}) }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Menu
                open={menuOpen()}
                onOpenChange={(event: any) => menuOpen.set(readOpen(event))}
                placement="bottom"
                align="start"
                offset={8}
                popupStyle={{ ...popover(), ...popupMotion(), minWidth: 232, padding: 5 }}
                popupStartingStyle={POPUP_START}
                popupEndingStyle={POPUP_EXIT}
                trigger={<Btn label={t("overlays.menus.projectMenu")} icon="ellipsis" kind="secondary" />}
              >
                <MenuRow icon="file-plus" label={t("overlays.menus.newComponent")} onSelect={() => say("overlays.menus.newComponent")} />
                <MenuRow icon="download" label={t("overlays.menus.saveDraft")} shortcut="⌘S" onSelect={() => say("overlays.menus.saveDraft")} />
                <SubmenuRow label={t("overlays.menus.openRecent")} icon="clock">
                  <Each of={recent}>{(name) => <MenuRow icon="file-text" label={t(name())} onSelect={() => say("overlays.menus.openItem", { name: t(name()) })} />}</Each>
                  <MenuRule />
                  <MenuRow icon="trash" label={t("overlays.menus.clearRecent")} disabled onSelect={() => say("overlays.menus.clearRecent")} />
                </SubmenuRow>
                <MenuRule />
                <MenuRow icon="copy" label={t("overlays.menus.duplicate")} disabled onSelect={() => say("overlays.menus.duplicate")} />
                <MenuRow icon="trash" label={t("overlays.menus.deleteProject")} danger onSelect={() => say("overlays.menus.deleteProject")} />
              </Menu>
              <Text style={{ flex: 1, fontSize: 12, color: token("muted-foreground") }}>{t("overlays.menus.hoverRecent")}</Text>
            </View>
          </Demo>

          <Demo title={t("overlays.menus.contextTitle")} detail={t("overlays.menus.contextDetail")} right={<Chip label={t("overlays.menus.rightClick")} tone="outline" />} style={{ flex: 1, minWidth: 0, ...(stacked() ? fluid : {}) }}>
            <View style={{ gap: 2 }}>
              <Each of={["roadmap.md", "manifest.json", "notes.txt"]}>
                {(name) => (
                  <ContextMenu
                    offset={6}
                    popupStyle={{ ...popover(), ...popupMotion(), minWidth: 210, padding: 5 }}
                    popupStartingStyle={POPUP_START}
                    popupEndingStyle={POPUP_EXIT}
                    trigger={
                      <View hoverStyle={hovered()} style={{ flexDirection: "row", alignItems: "center", gap: 9, height: 34, paddingHorizontal: 9, ...corners(8), ...motion(MOTION.base, MOTION.ease, "backgroundColor") }}>
                        <Icon name={starOf(name()) ? "star" : "file-text"} size={15} tint={starOf(name()) ? toneInk("brand") : token("muted-foreground")} />
                        <Text style={{ flex: 1, fontSize: 13, color: token("foreground") }}>{name()}</Text>
                        <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{name().includes(".") ? name().slice(name().lastIndexOf(".") + 1) : t("overlays.menus.fileType")}</Text>
                      </View>
                    }
                  >
                    <MenuRow icon="external-link" label={t("overlays.menus.open")} onSelect={() => say("overlays.menus.openItem", { name: name() })} />
                    <MenuRow
                      icon="star"
                      label={starOf(name()) ? t("overlays.menus.removeStar") : t("overlays.menus.star")}
                      onSelect={() => {
                        starred.set({ ...starred(), [name()]: !starOf(name()) });
                        say(starOf(name()) ? "overlays.menus.unstarred" : "overlays.menus.starred", { name: name() });
                      }}
                    />
                    <MenuRow icon="copy" label={t("overlays.menus.duplicate")} onSelect={() => say("overlays.menus.duplicated", { name: name() })} />
                    <MenuRule />
                    <MenuRow icon="trash" label={t("overlays.menus.delete")} danger onSelect={() => say("overlays.menus.deleted", { name: name() })} />
                  </ContextMenu>
                )}
              </Each>
            </View>
          </Demo>
        </View>
      </Section>

      <Section title={t("overlays.sheets.title")} detail={t("overlays.sheets.detail")}>
        <View style={{ flexDirection: stacked() ? "column" : "row", gap: 14, alignItems: stacked() ? "stretch" : "flex-start" }}>
          <Demo title={t("overlays.sheets.sheetTitle")} detail={t("overlays.sheets.sheetDetail")} right={<Chip label="Sheet" tone="outline" />} style={{ flex: 1, minWidth: 0, ...(stacked() ? fluid : {}) }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Btn label={t("overlays.sheets.openPanel")} icon="settings" kind="primary" onPress={() => sheetOpen.set(true)} />
              <Text style={{ flex: 1, fontSize: 12, color: token("muted-foreground") }}>{tr("overlays.sheets.workspace", { name: sheetName() })}</Text>
            </View>
            <Sheet
              open={sheetOpen()}
              side="right"
              onOpenChange={(event: any) => sheetOpen.set(readOpen(event))}
              popupStyle={{ ...popover(), width: 320, padding: 20, gap: 14 }}
              backdropStyle={{ backgroundColor: token("glass-shade") }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={{ flex: 1, fontSize: 17, fontWeight: "600", color: token("popover-foreground") }}>{t("overlays.sheets.workspaceSettings")}</Text>
                <Btn kind="ghost" size="sm" icon="x" label={t("overlays.sheets.close")} onPress={() => sheetOpen.set(false)} />
              </View>
              <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("overlays.sheets.sheetNote")}</Text>
              <Divider />
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 11.5, fontWeight: "600", letterSpacing: 0.4, color: token("muted-foreground") }}>{t("overlays.sheets.nameLabel")}</Text>
                <Field value={sheetName()} onChange={(v) => sheetName.set(v)} placeholder={t("overlays.sheets.workspacePlaceholder")} icon="database" />
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 }}>
                <Icon name="globe" size={16} tint={token("muted-foreground")} />
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ fontSize: 13, color: token("foreground") }}>{t("overlays.sheets.published")}</Text>
                  <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("overlays.sheets.publishedDetail")}</Text>
                </View>
                <Chip label={t("overlays.sheets.on")} tone="default" />
              </View>
              <Divider />
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Btn label={t("overlays.sheets.cancel")} kind="secondary" onPress={() => sheetOpen.set(false)} />
                <Btn label={t("overlays.sheets.save")} kind="primary" style={{ flex: 1 }} onPress={() => sheetOpen.set(false)} />
              </View>
            </Sheet>
          </Demo>

          <Demo title={t("overlays.sheets.alertTitle")} detail={t("overlays.sheets.alertDetail")} right={<Chip label={t("overlays.sheets.systemAlert")} tone="secondary" />} style={{ flex: 1, minWidth: 0, ...(stacked() ? fluid : {}) }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Btn label={t("overlays.sheets.deleteWorkspace")} icon="trash" onPress={() => void askDelete()} />
              <Text style={{ flex: 1, fontSize: 12, color: token("muted-foreground") }}>{alertText()}</Text>
            </View>
            <View style={{ ...well(), padding: 12, ...corners(10), gap: 4 }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: token("foreground") }}>{"AlertDialog.show({ … })"}</Text>
              <Text style={{ fontSize: 11.5, lineHeight: 18, color: token("muted-foreground") }}>{t("overlays.sheets.alertNote")}</Text>
            </View>
          </Demo>
        </View>
      </Section>

      <Section title={t("overlays.toast.title")} detail={t("overlays.toast.detail")}>
        <Demo title={t("overlays.toast.demoTitle")} detail={t("overlays.toast.demoDetail")} right={<Chip label={t("overlays.toast.gapChip")} tone="outline" />}>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            <Btn label={t("overlays.toast.show")} icon="bell-ring" kind="primary" onPress={addToast} />
            <Btn label={t("overlays.toast.dismissAll")} kind="ghost" onPress={() => toasts.set([])} />
            <Text style={{ flex: 1, fontSize: 12, color: token("muted-foreground") }}>{tr("overlays.toast.count", { count: toasts().length })}</Text>
          </View>
          <View style={{ ...well(), height: 210, ...corners(R.card), padding: 14, justifyContent: "flex-end", alignItems: "flex-end", overflow: "hidden" }}>
            <ToastStack placement="bottomRight" style={{ width: stacked() ? "100%" : 330 }} onCancel={() => toasts.set([])}>
              <Each of={toasts()}>
                {(toast) => {
                  const title = t(toast().titleKey);
                  const detail = t(toast().detailKey);
                  return (
                    <Toast transitionStatus="present" accessibilityLabel={tr("overlays.toast.itemLabel", { title, detail })} onDismissRequest={() => removeToast(toast().id)}>
                      <View style={{ ...popover(), ...motion(MOTION.slow, MOTION.float, "opacity, transform"), flexDirection: "row", alignItems: "center", gap: 11, padding: 12 }}>
                        <Icon
                          name={toast().tone === "ok" ? "circle-check" : toast().tone === "warn" ? "triangle-alert" : "info"}
                          size={18}
                          tint={toast().tone === "ok" ? token("success") : toast().tone === "warn" ? token("status-interrupted") : toneInk("brand")}
                        />
                        <View style={{ flex: 1, gap: 1 }}>
                          <Text style={{ fontSize: 13, fontWeight: "600", color: token("popover-foreground") }}>{title}</Text>
                          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{detail}</Text>
                        </View>
                        <View
                          role="button"
                          accessibilityLabel={tr("overlays.toast.dismiss", { title })}
                          onPress={() => removeToast(toast().id)}
                          hoverStyle={hovered()}
                          style={{ width: 24, height: 24, ...corners(12), alignItems: "center", justifyContent: "center", ...motion(MOTION.base, MOTION.ease, "opacity, backgroundColor") }}
                        >
                          <Icon name="x" size={13} tint={token("muted-foreground")} />
                        </View>
                      </View>
                    </Toast>
                  );
                }}
              </Each>
            </ToastStack>
          </View>
        </Demo>
      </Section>

      <Section title={t("overlays.command.title")} detail={t("overlays.command.detail")}>
        <Demo title={t("overlays.command.demoTitle")} detail={t("overlays.command.demoDetail")} right={<Chip label={tr("overlays.command.countChip", { matches: commandMatches(), total: commands.length })} tone="secondary" />}>
          <View style={{ flexDirection: stacked() ? "column" : "row", alignItems: stacked() ? "stretch" : "flex-start", gap: 14 }}>
            <View style={{ flex: 1, minWidth: stacked() ? 0 : 320, ...(stacked() ? fluid : {}) }}>
              <Command
                ref={(r) => (palette = r)}
                items={commandItems()}
                query={commandQuery()}
                onQueryChange={async ({ query }) => {
                  commandQuery.set(query);
                  commandMatches.set((await palette?.matchedCount()) ?? 0);
                }}
                onSelect={({ id }) => {
                  const command = commands.find((c) => c.id === id);
                  say("overlays.command.ran", { command: command ? t(command.labelKey) : id });
                }}
                onCancel={() => say("overlays.command.cancelled")}
                placeholder={t("overlays.command.placeholder")}
                accessibilityLabel={t("overlays.command.label")}
                searchAccessibilityLabel={t("overlays.command.searchLabel")}
                style={{ ...popover(), padding: 0, overflow: "hidden" }}
                searchBarStyle={{ flexDirection: "row", alignItems: "center", gap: 8, height: 44, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: token("border") }}
                searchStyle={{
                  flex: 1,
                  height: 42,
                  fontSize: 13.5,
                  color: token("foreground"),
                  placeholderColor: token("muted-foreground"),
                  caretColor: token("brand"),
                  selectionColor: token("brand-muted"),
                }}
                listStyle={{ padding: 6, maxHeight: 268 }}
                groupStyle={{ fontSize: 10.5, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground"), paddingHorizontal: 9, paddingTop: 8, paddingBottom: 3 }}
                separatorStyle={{ height: 1, marginVertical: 4, marginHorizontal: 6, backgroundColor: token("border") }}
                itemClass="rounded-[8px] border border-transparent transition-colors hover:bg-hover-faint focus:bg-glass-state focus:border-glass-state-edge active:opacity-70 disabled:opacity-40 corner-squircle"
                searchPrefix={<Icon name="search" size={15} tint={token("muted-foreground")} />}
                searchSuffix={<Kbd label="esc" />}
                empty={
                  <View style={{ paddingVertical: 22, alignItems: "center", gap: 5 }}>
                    <Icon name="search" size={16} tint={token("muted-foreground")} />
                    <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{t("overlays.command.noMatch")}</Text>
                  </View>
                }
                renderGroup={(group) => <Text style={{ fontSize: 10.5, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground") }}>{group.heading.toUpperCase()}</Text>}
                renderItem={(entry) => (
                  <View style={{ height: 34, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 9 }}>
                    <Icon name={commandIcons[entry.id] ?? "circle-check"} size={15} tint={entry.disabled ? token("muted-foreground") : token("foreground")} />
                    <Text style={{ flex: 1, fontSize: 13, color: entry.disabled ? token("muted-foreground") : token("foreground"), numberOfLines: 1 }}>{entry.label}</Text>
                    <If when={entry.disabled}>
                      <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("overlays.command.admin")}</Text>
                    </If>
                    <If when={entry.shortcutLabel}>
                      <Kbd label={entry.shortcutLabel ?? ""} />
                    </If>
                  </View>
                )}
                footer={
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 7,
                      height: 34,
                      paddingHorizontal: 12,
                      borderTopWidth: 1,
                      borderTopColor: token("border"),
                    }}
                  >
                    <Kbd label="↑↓" />
                    <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("overlays.command.move")}</Text>
                    <Kbd label="↵" />
                    <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("overlays.command.run")}</Text>
                    <Kbd label="esc" />
                    <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("overlays.command.clear")}</Text>
                    <Text style={{ flex: 1, textAlign: "right", fontSize: 11, color: token("muted-foreground") }}>{tr("overlays.command.shown", { count: commandMatches() })}</Text>
                  </View>
                }
              />
            </View>
            <View style={{ width: stacked() ? "100%" : 280, gap: 10, paddingTop: 4 }}>
              <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("overlays.command.tip")}</Text>
              <View style={{ ...well(), padding: 10, ...corners(R.control), gap: 2 }}>
                <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{t("overlays.command.lastCommand")}</Text>
                <Text style={{ fontSize: 13, color: token("foreground") }}>{lastText()}</Text>
              </View>
              <View style={{ flexDirection: "row", gap: 6 }}>
                <Chip label={tr("overlays.command.queryChip", { query: commandQuery() || "—" })} tone="outline" />
                <Chip label={tr("overlays.command.countChip", { matches: commandMatches(), total: commands.length })} tone="secondary" />
              </View>
            </View>
          </View>
        </Demo>
      </Section>
    </View>
  );
}
