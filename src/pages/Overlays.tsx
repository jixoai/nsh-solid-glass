import { type JSX, signal, Text, token, View } from "nsh";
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
import { control, corners, hovered, popover, pressed, R, selected, well } from "../sg/materials";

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
      style={{ flexDirection: "row", alignItems: "center", gap: 9, height: 32, paddingHorizontal: 9, ...corners(7), opacity: props.disabled ? 0.38 : 1 }}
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
        <View hoverStyle={hovered()} activeStyle={pressed} style={{ flexDirection: "row", alignItems: "center", gap: 9, height: 32, paddingHorizontal: 9, ...corners(7) }}>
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
      style={{ ...control(), ...(props.open ? selected() : {}), height: 34, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 6 }}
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

const scopes = [
  ["all", "All activity", "Mentions, replies and finished runs"],
  ["mentions", "Mentions only", "When someone names you directly"],
  ["off", "Muted", "Nothing until you open the app"],
] as const;

const recent = ["Q3 roadmap", "Solid Glass notes", "Release checklist"];

const samples = [
  { title: "Package verified", detail: "Signature matches the release key", tone: "ok" as const },
  { title: "Storage almost full", detail: "14.2 of 15 GB used", tone: "warn" as const },
  { title: "Sync finished", detail: "4 components updated", tone: "info" as const },
];

type PreviewComponent = { id: string; name: string; icon: IconName; version: string; size: string; detail: string; tags: string[] };

const previewComponents: PreviewComponent[] = [
  {
    id: "kit",
    name: "Solid Glass kit",
    icon: "blocks",
    version: "2.4.1",
    size: "128 KB",
    detail: "Buttons, fields and menus with the five-layer finish: rim, hairline, edge, contact and shade.",
    tags: ["stable", "macOS", "web"],
  },
  {
    id: "command",
    name: "Command palette",
    icon: "search",
    version: "0.9.6",
    size: "42 KB",
    detail: "A search field over the app's commands, filtered natively and drawn one row at a time.",
    tags: ["stable", "keyboard"],
  },
  {
    id: "dock",
    name: "Dock area",
    icon: "panel-bottom",
    version: "0.4.0",
    size: "76 KB",
    detail: "Panels that dock, split and float; each pane keeps the material of the surface it sits on.",
    tags: ["preview"],
  },
];

const commands: CommandItem[] = [
  { id: "store", label: "Go to Store", group: "Navigate", shortcut: "mod+1", keywords: ["catalog", "components"] },
  { id: "downloads", label: "Go to Downloads", group: "Navigate", shortcut: "mod+2", keywords: ["queue", "transfers"] },
  { id: "settings", label: "Open Settings", group: "Navigate", shortcut: "mod+,", keywords: ["preferences", "data root"] },
  { id: "install", label: "Install Solid Glass kit", group: "Actions", shortcut: "mod+i", keywords: ["add", "component"] },
  { id: "update", label: "Check for updates", group: "Actions", shortcut: "mod+u", keywords: ["refresh", "catalog"] },
  { id: "rebuild", label: "Rebuild the catalog", group: "Actions", disabled: true, keywords: ["index", "admin"] },
  { id: "appearance", label: "Toggle light and dark", group: "Appearance", keywords: ["theme", "glass"] },
  { id: "keys", label: "Keyboard shortcuts", group: "Help", shortcut: "mod+/" },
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

/** The content of a hover card: what the component is, and the two things to do with it. */
function PreviewCard(props: { item: PreviewComponent; onAction: (message: string) => void }) {
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
        <View style={{ ...control(), width: 32, height: 32, ...corners(9), alignItems: "center", justifyContent: "center" }}>
          <Icon name={props.item.icon} size={16} tint={token("foreground")} />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: token("popover-foreground") }}>{props.item.name}</Text>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>
            v{props.item.version} · {props.item.size}
          </Text>
        </View>
      </View>
      <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{props.item.detail}</Text>
      <View style={{ flexDirection: "row", gap: 6 }}>
        <Each of={props.item.tags}>{(tag) => <Chip label={tag()} tone="outline" />}</Each>
      </View>
      <Divider />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Btn label="Install" kind="primary" size="sm" icon="download" onPress={() => props.onAction(`Installing ${props.item.name}…`)} />
        <Btn label="Details" kind="ghost" size="sm" icon="external-link" onPress={() => props.onAction(`Opened ${props.item.name}`)} />
        <View style={{ flex: 1 }} />
      </View>
    </View>
  );
}

export function OverlaysPage() {
  const popOpen = signal(false);
  const menuOpen = signal(false);
  const scope = signal("mentions");
  const pinned = signal(false);
  const sheetOpen = signal(false);
  const sheetName = signal("Platform team");
  const last = signal("nothing yet");
  const alertResult = signal("no dialog opened yet");
  const starred = signal<Record<string, boolean>>({ "roadmap.md": true });
  const hoverOpen = signal(false);
  const hoverPinned = signal(false);
  const commandQuery = signal("");
  const commandMatches = signal(commands.length);
  let palette: CommandRef | undefined;
  const toasts = signal<{ id: number; title: string; detail: string; tone: "ok" | "warn" | "info" }[]>([
    { id: 1, title: "Snapshot saved", detail: "App · just now", tone: "ok" },
    { id: 2, title: "Update ready", detail: "Version 2.4 can install", tone: "info" },
  ]);
  let seq = 2;

  const addToast = () => {
    const sample = samples[seq % samples.length];
    seq += 1;
    toasts.set([...toasts(), { id: seq, ...sample }].slice(-3));
  };
  const removeToast = (id: number) => toasts.set(toasts().filter((t) => t.id !== id));
  const starOf = (name: string) => Boolean(starred()[name]);

  const askDelete = async () => {
    const answer = await AlertDialog.show({
      title: "Delete this workspace?",
      description: "The workspace and its local history are removed. This cannot be undone.",
      actions: [
        { label: "Cancel", role: "cancel", id: "cancel" },
        { label: "Delete", role: "destructive", id: "delete" },
      ],
    });
    // `show` resolves with `{ action }` on the current runtime, and with the
    // action id directly on older ones.
    const action = answer !== null && typeof answer === "object" ? (answer as { action?: string | null }).action : (answer as string | null);
    alertResult.set(action === "delete" ? "confirmed: workspace deleted" : action == null ? "dismissed with no action" : `chose ${action}`);
  };

  return (
    <View style={{ gap: 26 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>Overlays</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>
          Floating surfaces are the thickest material: menus, hover cards, popovers and sheets share one popover pane, lifted clear of the page.
        </Text>
      </View>

      <Section title="Anchored surfaces" detail="A press on the trigger toggles the popup; Escape or a press outside closes it.">
        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
          <Demo title="Popover" detail="A settings panel anchored to its button" right={<Chip label="Popover" tone="outline" />} style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Popover
                open={popOpen()}
                onOpenChange={(event: any) => popOpen.set(readOpen(event))}
                placement="bottom"
                align="start"
                offset={8}
                popupStyle={{ ...popover(), width: 300, padding: 14, gap: 10 }}
                trigger={<Anchor label="Notifications" icon="bell" open={popOpen()} />}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={{ flex: 1, fontSize: 15, fontWeight: "600", color: token("popover-foreground") }}>Notify me about</Text>
                  <Chip label="300 pt" tone="secondary" />
                </View>
                <View style={{ gap: 2 }}>
                  <Each of={scopes}>
                    {(row) => (
                      <View
                        role="button"
                        onPress={() => scope.set(row()[0])}
                        hoverStyle={scope() === row()[0] ? undefined : hovered()}
                        style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 9, paddingVertical: 8, ...corners(8), ...(scope() === row()[0] ? selected() : {}) }}
                      >
                        <View style={{ width: 14, alignItems: "center" }}>
                          <If when={scope() === row()[0]}>
                            <Icon name="check" size={13} tint={token("foreground")} stroke={2.6} />
                          </If>
                        </View>
                        <View style={{ flex: 1, gap: 1 }}>
                          <Text style={{ fontSize: 13, fontWeight: scope() === row()[0] ? "600" : "400", color: token("foreground") }}>{row()[1]}</Text>
                          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{row()[2]}</Text>
                        </View>
                      </View>
                    )}
                  </Each>
                </View>
                <Divider />
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>Applies to this device</Text>
                  <Btn label="Reset" kind="ghost" size="sm" onPress={() => scope.set("mentions")} />
                  <Btn label="Done" kind="primary" size="sm" onPress={() => popOpen.set(false)} />
                </View>
              </Popover>
              <Text style={{ flex: 1, fontSize: 12, color: token("muted-foreground") }}>Chosen: {scope()}</Text>
            </View>
          </Demo>

          <Demo title="Tooltip" detail="A hint on hover, plus one the app pins" right={<Chip label="Tooltip" tone="outline" />} style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <Each of={[["top", "arrow-up", "Top"], ["bottom", "arrow-down", "Bottom"], ["left", "chevron-left", "Left"], ["right", "chevron-right", "Right"]] as const}>
                {(side) => (
                  <View
                    tooltip={
                      <Tooltip placement={side()[0]} offset={8} delay={250}>
                        <View style={{ ...popover(), ...corners(8), paddingHorizontal: 10, paddingVertical: 6 }}>
                          <Text style={{ fontSize: 12, color: token("popover-foreground") }}>On the {side()[2].toLowerCase()}</Text>
                        </View>
                      </Tooltip>
                    }
                  >
                    <Btn label={side()[2]} icon={side()[1]} size="sm" />
                  </View>
                )}
              </Each>
              <View
                tooltip={
                  <Tooltip open={pinned()} placement="bottom" offset={8}>
                    <View style={{ ...popover(), ...corners(8), paddingHorizontal: 10, paddingVertical: 6 }}>
                      <Text style={{ fontSize: 12, color: token("popover-foreground") }}>Pinned: the app holds it open</Text>
                    </View>
                  </Tooltip>
                }
              >
                <Btn label={pinned() ? "Unpin" : "Pin"} icon="map-pin" size="sm" kind={pinned() ? "secondary" : "ghost"} selected={pinned()} onPress={() => pinned.set(!pinned())} />
              </View>
            </View>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>Tooltips never take the pointer; the button under one still works.</Text>
          </Demo>
        </View>
      </Section>

      <Section title="Hover card" detail="Rest the pointer on a component for a preview; the card is the popover pane, and the app can pin it open.">
        <Demo
          title="Component preview"
          detail="Hover a name, then move into the card: it stays while the pointer is on either; Escape or a press outside closes it"
          right={<Chip label="HoverCard" tone="outline" />}
        >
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
                  popupStyle={{ ...popover(), width: 300, padding: 14, transitionProperty: "opacity, transform", transitionDuration: 140 }}
                  popupStartingStyle={{ opacity: 0, translate: [0, -4] }}
                  popupEndingStyle={{ opacity: 0 }}
                  trigger={
                    <View
                      role="button"
                      focusable
                      testID={`preview-${c().id}`}
                      accessibilityLabel={c().name}
                      accessibilityState={{ expanded: i() === 0 && (hoverOpen() || hoverPinned()) }}
                      onPress={() => last.set(`Selected ${c().name}`)}
                      hoverStyle={hovered()}
                      activeStyle={pressed}
                      style={{ ...control(), height: 36, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 7 }}
                    >
                      <Icon name={c().icon} size={14} tint={token("foreground")} />
                      <Text style={{ fontSize: 13, fontWeight: "500", color: token("foreground") }}>{c().name}</Text>
                      <Text style={{ fontSize: 11, color: token("muted-foreground") }}>v{c().version}</Text>
                    </View>
                  }
                >
                  <PreviewCard item={c()} onAction={(message) => last.set(message)} />
                </HoverCard>
              )}
            </Each>
            <View style={{ flex: 1 }} />
            <Btn
              label={hoverPinned() ? "Unpin" : "Pin open"}
              icon="map-pin"
              size="sm"
              kind={hoverPinned() ? "secondary" : "ghost"}
              selected={hoverPinned()}
              onPress={() => hoverPinned.set(!hoverPinned())}
            />
          </View>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>
            Pin holds “Solid Glass kit” open whatever the pointer does; the other two follow the pointer.
          </Text>
        </Demo>
      </Section>

      <Section title="Menus" detail="Items are MenuItems on the glass popover; submenus cascade. Right-click a row for the context menu.">
        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
          <Demo title="Menu and submenu" detail="A project menu with a shortcut, a submenu and a destructive item" right={<Chip label={`last: ${last()}`} tone="secondary" />} style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Menu
                open={menuOpen()}
                onOpenChange={(event: any) => menuOpen.set(readOpen(event))}
                placement="bottom"
                align="start"
                offset={8}
                popupStyle={{ ...popover(), minWidth: 232, padding: 5 }}
                trigger={<Btn label="Project menu" icon="ellipsis" kind="secondary" />}
              >
                <MenuRow icon="file-plus" label="New component" onSelect={() => last.set("New component")} />
                <MenuRow icon="download" label="Save draft" shortcut="⌘S" onSelect={() => last.set("Save draft")} />
                <SubmenuRow label="Open recent" icon="clock">
                  <Each of={recent}>{(name) => <MenuRow icon="file-text" label={name()} onSelect={() => last.set(`Open ${name()}`)} />}</Each>
                  <MenuRule />
                  <MenuRow icon="trash" label="Clear recent" disabled onSelect={() => last.set("Clear recent")} />
                </SubmenuRow>
                <MenuRule />
                <MenuRow icon="copy" label="Duplicate" disabled onSelect={() => last.set("Duplicate")} />
                <MenuRow icon="trash" label="Delete project" danger onSelect={() => last.set("Delete project")} />
              </Menu>
              <Text style={{ flex: 1, fontSize: 12, color: token("muted-foreground") }}>Hover “Open recent” to cascade right.</Text>
            </View>
          </Demo>

          <Demo title="Context menu" detail="The secondary button on a row opens it where the pointer is" right={<Chip label="right click" tone="outline" />} style={{ flex: 1 }}>
            <View style={{ gap: 2 }}>
              <Each of={["roadmap.md", "manifest.json", "notes.txt"]}>
                {(name) => (
                  <ContextMenu
                    offset={6}
                    popupStyle={{ ...popover(), minWidth: 210, padding: 5 }}
                    trigger={
                      <View hoverStyle={hovered()} style={{ flexDirection: "row", alignItems: "center", gap: 9, height: 34, paddingHorizontal: 9, ...corners(8) }}>
                        <Icon name={starOf(name()) ? "star" : "file-text"} size={15} tint={starOf(name()) ? token("brand") : token("muted-foreground")} />
                        <Text style={{ flex: 1, fontSize: 13, color: token("foreground") }}>{name()}</Text>
                        <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{name().split(".").pop() ?? "file"}</Text>
                      </View>
                    }
                  >
                    <MenuRow icon="external-link" label="Open" onSelect={() => last.set(`Open ${name()}`)} />
                    <MenuRow
                      icon="star"
                      label={starOf(name()) ? "Remove star" : "Star"}
                      onSelect={() => {
                        starred.set({ ...starred(), [name()]: !starOf(name()) });
                        last.set(`${starOf(name()) ? "unstarred" : "starred"} ${name()}`);
                      }}
                    />
                    <MenuRow icon="copy" label="Duplicate" onSelect={() => last.set(`Duplicated ${name()}`)} />
                    <MenuRule />
                    <MenuRow icon="trash" label="Delete" danger onSelect={() => last.set(`Deleted ${name()}`)} />
                  </ContextMenu>
                )}
              </Each>
            </View>
          </Demo>
        </View>
      </Section>

      <Section title="Sheets and alerts" detail="A sheet is a full-height glass panel at an edge; an alert is the platform's own dialog.">
        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
          <Demo title="Sheet" detail="A right-edge panel, opened and closed by state" right={<Chip label="Sheet" tone="outline" />} style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Btn label="Open panel" icon="settings" kind="primary" onPress={() => sheetOpen.set(true)} />
              <Text style={{ flex: 1, fontSize: 12, color: token("muted-foreground") }}>Workspace: {sheetName()}</Text>
            </View>
            <Sheet
              open={sheetOpen()}
              side="right"
              onOpenChange={(event: any) => sheetOpen.set(readOpen(event))}
              popupStyle={{ ...popover(), width: 320, padding: 20, gap: 14 }}
              backdropStyle={{ backgroundColor: token("glass-shade") }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={{ flex: 1, fontSize: 17, fontWeight: "600", color: token("popover-foreground") }}>Workspace settings</Text>
                <Btn kind="ghost" size="sm" icon="x" label="Close" onPress={() => sheetOpen.set(false)} />
              </View>
              <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>
                A sheet keeps the page behind it; the backdrop takes the press that closes it.
              </Text>
              <Divider />
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 11.5, fontWeight: "600", letterSpacing: 0.4, color: token("muted-foreground") }}>NAME</Text>
                <Field value={sheetName()} onChange={(v) => sheetName.set(v)} placeholder="Workspace name" icon="database" />
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 }}>
                <Icon name="globe" size={16} tint={token("muted-foreground")} />
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ fontSize: 13, color: token("foreground") }}>Published to the team</Text>
                  <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>Anyone with the link can read it</Text>
                </View>
                <Chip label="on" tone="default" />
              </View>
              <Divider />
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Btn label="Cancel" kind="secondary" onPress={() => sheetOpen.set(false)} />
                <Btn label="Save" kind="primary" style={{ flex: 1 }} onPress={() => sheetOpen.set(false)} />
              </View>
            </Sheet>
          </Demo>

          <Demo title="Alert dialog" detail="The platform's alert: the app awaits the chosen action" right={<Chip label="system alert" tone="secondary" />} style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Btn label="Delete workspace…" icon="trash" onPress={() => void askDelete()} />
              <Text style={{ flex: 1, fontSize: 12, color: token("muted-foreground") }}>{alertResult()}</Text>
            </View>
            <View style={{ ...well(), padding: 12, ...corners(10), gap: 4 }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: token("foreground") }}>{"AlertDialog.show({ … })"}</Text>
              <Text style={{ fontSize: 11.5, lineHeight: 18, color: token("muted-foreground") }}>
                Resolves with the action id, or null when dismissed. The dialog is native, so it is not glass.
              </Text>
            </View>
          </Demo>
        </View>
      </Section>

      <Section title="Toasts" detail="Small glass messages over the page: the newest sits nearest the anchored edge.">
        <Demo
          title="Toast stack"
          detail="Show, dismiss one, or clear them all; rest the pointer on the stack to spread it"
          right={<Chip label="runtime gap: toast() helper" tone="outline" />}
        >
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            <Btn label="Show a toast" icon="bell-ring" kind="primary" onPress={addToast} />
            <Btn label="Dismiss all" kind="ghost" onPress={() => toasts.set([])} />
            <Text style={{ flex: 1, fontSize: 12, color: token("muted-foreground") }}>{toasts().length} in the stack · up to 3</Text>
          </View>
          <View style={{ ...well(), height: 210, ...corners(R.card), padding: 14, justifyContent: "flex-end", alignItems: "flex-end", overflow: "hidden" }}>
            <ToastStack placement="bottomRight" style={{ width: 330 }} onCancel={() => toasts.set([])}>
              <Each of={toasts()}>
                {(t) => (
                  <Toast transitionStatus="present" accessibilityLabel={`${t().title}. ${t().detail}`} onDismissRequest={() => removeToast(t().id)}>
                    <View style={{ ...popover(), flexDirection: "row", alignItems: "center", gap: 11, padding: 12 }}>
                      <Icon
                        name={t().tone === "ok" ? "circle-check" : t().tone === "warn" ? "triangle-alert" : "info"}
                        size={18}
                        tint={t().tone === "ok" ? token("success") : t().tone === "warn" ? token("status-interrupted") : token("brand")}
                      />
                      <View style={{ flex: 1, gap: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: "600", color: token("popover-foreground") }}>{t().title}</Text>
                        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t().detail}</Text>
                      </View>
                      <View role="button" accessibilityLabel={`Dismiss ${t().title}`} onPress={() => removeToast(t().id)} hoverStyle={hovered()} style={{ width: 24, height: 24, ...corners(12), alignItems: "center", justifyContent: "center" }}>
                        <Icon name="x" size={13} tint={token("muted-foreground")} />
                      </View>
                    </View>
                  </Toast>
                )}
              </Each>
            </ToastStack>
          </View>
        </Demo>
      </Section>

      <Section title="Command palette" detail="A search field filters the commands natively; the highlighted row is the shared clear-glass state.">
        <Demo
          title="Inline palette"
          detail="Type to filter by label or keyword; only the rows in view are made"
          right={<Chip label={`${commandMatches()} of ${commands.length}`} tone="secondary" />}
        >
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 14 }}>
            <View style={{ flex: 1, minWidth: 320 }}>
              <Command
                ref={(r) => (palette = r)}
                items={commands}
                query={commandQuery()}
                onQueryChange={async ({ query }) => {
                  commandQuery.set(query);
                  commandMatches.set((await palette?.matchedCount()) ?? 0);
                }}
                onSelect={({ id }) => {
                  const command = commands.find((c) => c.id === id);
                  last.set(command ? `Ran ${command.label}` : `Ran ${id}`);
                }}
                onCancel={() => last.set("Escape on an empty query")}
                placeholder="Type a command or a component…"
                accessibilityLabel="Commands"
                searchAccessibilityLabel="Search commands"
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
                itemClass="rounded-[8px] border border-transparent hover:bg-hover-faint focus:bg-glass-state focus:border-glass-state-edge active:opacity-70 disabled:opacity-40 corner-squircle"
                searchPrefix={<Icon name="search" size={15} tint={token("muted-foreground")} />}
                searchSuffix={<Kbd label="esc" />}
                empty={
                  <View style={{ paddingVertical: 22, alignItems: "center", gap: 5 }}>
                    <Icon name="search" size={16} tint={token("muted-foreground")} />
                    <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>No command matches</Text>
                  </View>
                }
                renderGroup={(group) => (
                  <Text style={{ fontSize: 10.5, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground") }}>{group.heading.toUpperCase()}</Text>
                )}
                renderItem={(entry) => (
                  <View style={{ height: 34, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 9 }}>
                    <Icon
                      name={commandIcons[entry.id] ?? "circle-check"}
                      size={15}
                      tint={entry.disabled ? token("muted-foreground") : token("foreground")}
                    />
                    <Text
                      style={{ flex: 1, fontSize: 13, color: entry.disabled ? token("muted-foreground") : token("foreground"), numberOfLines: 1 }}
                    >
                      {entry.label}
                    </Text>
                    <If when={entry.disabled}>
                      <Text style={{ fontSize: 11, color: token("muted-foreground") }}>admin</Text>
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
                    <Text style={{ fontSize: 11, color: token("muted-foreground") }}>move</Text>
                    <Kbd label="↵" />
                    <Text style={{ fontSize: 11, color: token("muted-foreground") }}>run</Text>
                    <Kbd label="esc" />
                    <Text style={{ fontSize: 11, color: token("muted-foreground") }}>clear</Text>
                    <Text style={{ flex: 1, textAlign: "right", fontSize: 11, color: token("muted-foreground") }}>{commandMatches()} shown</Text>
                  </View>
                }
              />
            </View>
            <View style={{ width: 280, gap: 10, paddingTop: 4 }}>
              <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>
                Try “set”, “dow” or “kit” in the field: the query matches labels and keywords. Up and Down walk the list, Return runs the row, Escape clears the query.
              </Text>
              <View style={{ ...well(), padding: 10, ...corners(R.control), gap: 2 }}>
                <Text style={{ fontSize: 11, color: token("muted-foreground") }}>Last command</Text>
                <Text style={{ fontSize: 13, color: token("foreground") }}>{last()}</Text>
              </View>
              <View style={{ flexDirection: "row", gap: 6 }}>
                <Chip label={`query: ${commandQuery() || "—"}`} tone="outline" />
                <Chip label={`${commandMatches()} of ${commands.length}`} tone="secondary" />
              </View>
            </View>
          </View>
        </Demo>
      </Section>
    </View>
  );
}
