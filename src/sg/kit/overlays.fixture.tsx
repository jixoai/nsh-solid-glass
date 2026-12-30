// The smallest consumer of the overlay kit: one trigger per overlay, state
// readouts and a few selections. `overlays.test.tsx` opens this entry to prove
// open/close, filtering, selection and toast dismissal. It is a test fixture,
// not an export.

import { effect, mount, signal, Text, token, View, type JSX, type Signal } from "nsh";
import { Icon, type IconName } from "../Icon";
import { control, corners, hovered, panel } from "../materials";
import {
  AlertDialog,
  Command,
  ContextMenu,
  Dialog,
  DropdownMenu,
  HoverCard,
  Popover,
  Sheet,
  ToastCard,
  ToastViewport,
  Tooltip,
  type CommandAction,
  type MenuAction,
  type ToastItem,
} from "./overlays";

const last = signal("nothing yet");

const popoverOpen = signal(false);
const dialogOpen = signal(false);
const largeDialogOpen = signal(false);
const confirmOpen = signal(false);
const menuOpen = signal(false);
const contextOpen = signal(false);
const sheetOpen = signal(false);
const fullscreenOpen = signal(false);
const hoverOpen = signal(false);
const tooltipOpen = signal(false);
const countedDialogOpen = signal(false);
const countedSheetOpen = signal(false);
const dialogMounts = signal(0);
const sheetMounts = signal(0);
const probeDialogOpen = signal(false);
const probeSheetOpen = signal(false);
const probeDialogMode = signal("a");
const probeSheetMode = signal("a");
const scopedDialogOpen = signal(false);
const scopedConfirmOpen = signal(false);
const scopedSheetOpen = signal(false);
const toastShown = signal(true);
const declarativeShown = signal(true);
const dataDismiss = signal("none");
const dataClose = signal("none");
const dataToasts = signal<ToastItem[]>([
  {
    id: "sync",
    title: "Sync finished",
    description: "12 files updated",
    tone: "warning",
    icon: "bell",
    closeLabel: "Dismiss sync",
    action: { label: "Review", onPress: () => last.set("review sync") },
    onClose: () => dataClose.set("sync"),
  },
]);

/** A secondary-button look for a plain View trigger (a popup attaches its press). */
function Trigger(props: { label: string; testID: string; icon?: IconName; onPress?: () => void }) {
  return (
    <View
      role="button"
      focusable
      testID={props.testID}
      accessibilityLabel={props.label}
      onPress={props.onPress}
      hoverStyle={hovered()}
      activeStyle={{ opacity: 0.72 }}
      style={{
        ...control(),
        alignSelf: "flex-start",
        height: 34,
        paddingHorizontal: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
      }}
    >
      <Icon name={props.icon ?? "settings"} size={15} tint={token("foreground")} />
      <Text style={{ fontSize: 13, fontWeight: "500", color: token("foreground") }}>{props.label}</Text>
    </View>
  );
}

function Cell(props: { title: string; children?: JSX.Element }) {
  return (
    <View style={{ width: 292, gap: 10, padding: 14, ...panel() }}>
      <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground") }}>{props.title}</Text>
      <View style={{ gap: 8 }}>{props.children}</View>
    </View>
  );
}

/** Counts its own construction: every nsh lazy children read that builds this
 * subtree runs the mount effect once (issue 111). */
function MountCounter(props: { counter: Signal<number>; testID: string }) {
  effect(() => {
    props.counter.update((n) => n + 1);
  });
  return (
    <Text testID={props.testID} style={{ fontSize: 12.5, color: token("muted-foreground") }}>
      mounts: {props.counter()}
    </Text>
  );
}

/** A lazy child that does not read the mode signal itself: the ternary lives
 * in the overlay's own children getter, so only a reactive read of that getter
 * swaps A for B. `onFlip` is the signal write that must do it. */
function ProbeChild(props: { label: string; flipLabel: string; testID: string; onFlip: () => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Text testID={props.testID} style={{ fontSize: 12.5, color: token("muted-foreground") }}>
        {props.label}
      </Text>
      <Trigger label={props.flipLabel} testID={`${props.testID}-flip`} icon="settings" onPress={props.onFlip} />
    </View>
  );
}

const menuActions: MenuAction[] = [
  { id: "rename", label: "Rename", icon: "file-text", shortcut: "⌘R", onSelect: () => last.set("renamed") },
  { id: "archive", label: "Archive", icon: "archive", disabled: true, onSelect: () => last.set("archived") },
  { id: "duplicate", label: "Duplicate", icon: "copy", separatorBefore: true, onSelect: () => last.set("duplicated") },
  { id: "delete", label: "Delete", icon: "trash", destructive: true, separatorBefore: true, onSelect: () => last.set("deleted") },
];

const contextActions: MenuAction[] = [
  { id: "copy-path", label: "Copy path", icon: "copy", shortcut: "⌘C", onSelect: () => last.set("copied") },
  { id: "star", label: "Star", icon: "star", separatorBefore: true, onSelect: () => last.set("starred") },
  { id: "remove", label: "Remove", icon: "trash", destructive: true, separatorBefore: true, onSelect: () => last.set("removed") },
];

const commandActions: CommandAction[] = [
  { id: "install", label: "Install kit", group: "Actions", icon: "download", keywords: ["add", "component"], onSelect: () => last.set("ran install") },
  { id: "settings", label: "Open settings", group: "Navigate", icon: "settings", keywords: ["preferences"], shortcut: "mod+,", onSelect: () => last.set("ran settings") },
  { id: "cache", label: "Delete cache", group: "Actions", icon: "trash", keywords: ["clear"], onSelect: () => last.set("ran cache") },
];

function Harness() {
  return (
    <View style={{ flex: 1, backgroundColor: token("background"), padding: 16, gap: 14 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Text style={{ fontSize: 16, fontWeight: "600", color: token("foreground") }}>Overlay kit fixture</Text>
        <Text testID="overlay-last" style={{ fontSize: 12, color: token("muted-foreground") }}>
          {last()}
        </Text>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, alignItems: "flex-start" }}>
        <Cell title="POPOVER">
          <Popover
            open={popoverOpen()}
            onOpenChange={(open) => popoverOpen.set(open)}
            trigger={<Trigger label="Open notifications" testID="overlay-popover-trigger" icon="bell" />}
            accessibilityLabel="Notifications"
            placement="bottom"
            align="start"
            popupStyle={{ width: 264 }}
          >
            <Text style={{ fontSize: 13, fontWeight: "600", color: token("popover-foreground") }}>Popover body</Text>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>A pane of clear glass over the page.</Text>
          </Popover>
          <Text testID="overlay-popover-state" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
            {popoverOpen() ? "popover open" : "popover closed"}
          </Text>
        </Cell>

        <Cell title="DIALOG">
          <Trigger label="Open dialog" testID="overlay-dialog-open" icon="info" onPress={() => dialogOpen.set(true)} />
          <Dialog
            open={dialogOpen()}
            onOpenChange={(open) => dialogOpen.set(open)}
            title="About Solid Glass"
            description="A native UI layer, drawn by the runtime."
            icon="info"
            testID="overlay-dialog"
            footer={<Trigger label="Acknowledge" testID="overlay-dialog-ack" icon="check" onPress={() => dialogOpen.set(false)} />}
          >
            <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>
              The dialog keeps the popover material: rim, hairline, edge, contact and shade.
            </Text>
          </Dialog>
          <Text testID="overlay-dialog-state" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
            {dialogOpen() ? "dialog open" : "dialog closed"}
          </Text>
        </Cell>

        <Cell title="DIALOG SIZE">
          <Trigger label="Open large dialog" testID="overlay-dialog-large-open" icon="info" onPress={() => largeDialogOpen.set(true)} />
          <Dialog
            open={largeDialogOpen()}
            onOpenChange={(open) => largeDialogOpen.set(open)}
            title="Large dialog"
            description="A capped panel with a scrolling body."
            icon="info"
            size="lg"
            maxHeight={260}
            testID="overlay-dialog-large"
            footer={<Trigger label="Close large" testID="overlay-dialog-large-close" icon="check" onPress={() => largeDialogOpen.set(false)} />}
          >
            <View style={{ height: 900, gap: 10 }}>
              <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>Dialog body start</Text>
              <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>Dialog body end</Text>
            </View>
          </Dialog>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{largeDialogOpen() ? "large open" : "large closed"}</Text>
        </Cell>

        <Cell title="DIALOG CHILDREN ONCE">
          <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
            <Trigger label="Open counted dialog" testID="overlay-counted-dialog-open" icon="info" onPress={() => countedDialogOpen.set(true)} />
            <Trigger
              label="Open probe dialog"
              testID="overlay-probe-dialog-open"
              icon="info"
              onPress={() => {
                probeDialogMode.set("a");
                probeDialogOpen.set(true);
              }}
            />
          </View>
          <Dialog
            open={countedDialogOpen()}
            onOpenChange={(open) => countedDialogOpen.set(open)}
            title="Counted dialog"
            closeLabel="Close counted dialog"
            testID="overlay-counted-dialog"
          >
            <MountCounter counter={dialogMounts} testID="overlay-counted-dialog-mounts" />
          </Dialog>
          <Dialog
            open={probeDialogOpen()}
            onOpenChange={(open) => probeDialogOpen.set(open)}
            title="Probe dialog"
            closeLabel="Close probe dialog"
            testID="overlay-probe-dialog"
          >
            {probeDialogMode() === "a" ? (
              <ProbeChild testID="overlay-probe-dialog-child" label="dialog child A" flipLabel="Flip dialog probe" onFlip={() => probeDialogMode.set("b")} />
            ) : (
              <ProbeChild testID="overlay-probe-dialog-child" label="dialog child B" flipLabel="Flip dialog probe back" onFlip={() => probeDialogMode.set("a")} />
            )}
          </Dialog>
        </Cell>

        <Cell title="SHEET CHILDREN ONCE">
          <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
            <Trigger label="Open counted sheet" testID="overlay-counted-sheet-open" icon="panel-bottom" onPress={() => countedSheetOpen.set(true)} />
            <Trigger
              label="Open probe sheet"
              testID="overlay-probe-sheet-open"
              icon="panel-bottom"
              onPress={() => {
                probeSheetMode.set("a");
                probeSheetOpen.set(true);
              }}
            />
          </View>
          <Sheet
            open={countedSheetOpen()}
            onOpenChange={(open) => countedSheetOpen.set(open)}
            side="right"
            title="Counted sheet"
            closeLabel="Close counted sheet"
            testID="overlay-counted-sheet"
          >
            <MountCounter counter={sheetMounts} testID="overlay-counted-sheet-mounts" />
          </Sheet>
          <Sheet
            open={probeSheetOpen()}
            onOpenChange={(open) => probeSheetOpen.set(open)}
            side="right"
            title="Probe sheet"
            closeLabel="Close probe sheet"
            testID="overlay-probe-sheet"
          >
            {probeSheetMode() === "a" ? (
              <ProbeChild testID="overlay-probe-sheet-child" label="sheet child A" flipLabel="Flip sheet probe" onFlip={() => probeSheetMode.set("b")} />
            ) : (
              <ProbeChild testID="overlay-probe-sheet-child" label="sheet child B" flipLabel="Flip sheet probe back" onFlip={() => probeSheetMode.set("a")} />
            )}
          </Sheet>
        </Cell>

        <Cell title="CONFIRM">
          <Trigger label="Delete note" testID="overlay-confirm-open" icon="trash" onPress={() => confirmOpen.set(true)} />
          <AlertDialog
            open={confirmOpen()}
            onOpenChange={(open) => confirmOpen.set(open)}
            title="Delete note?"
            description="The note and its local history are removed. This cannot be undone."
            icon="triangle-alert"
            tone="destructive"
            confirmLabel="Delete"
            cancelLabel="Cancel"
            testID="overlay-confirm"
            onConfirm={() => last.set("confirmed")}
            onCancel={() => last.set("cancelled")}
          />
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{confirmOpen() ? "confirm open" : "confirm closed"}</Text>
        </Cell>

        <Cell title="DROPDOWN MENU">
          <DropdownMenu
            open={menuOpen()}
            onOpenChange={(open) => menuOpen.set(open)}
            trigger={<Trigger label="Open project menu" testID="overlay-menu-trigger" icon="ellipsis" />}
            items={menuActions}
            placement="bottom"
            align="start"
            offset={8}
          />
          <Text testID="overlay-menu-state" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
            {menuOpen() ? "menu open" : "menu closed"}
          </Text>
        </Cell>

        <Cell title="CONTEXT MENU">
          <Trigger label="Show context menu" testID="overlay-context-open" icon="ellipsis" onPress={() => contextOpen.set(true)} />
          <ContextMenu
            open={contextOpen()}
            onOpenChange={(open) => contextOpen.set(open)}
            items={contextActions}
            offset={6}
            trigger={
              <View
                testID="overlay-context-row"
                hoverStyle={hovered()}
                style={{ flexDirection: "row", alignItems: "center", gap: 8, height: 34, paddingHorizontal: 9, ...corners(8) }}
              >
                <Icon name="file-text" size={15} tint={token("muted-foreground")} />
                <Text style={{ flex: 1, fontSize: 13, color: token("foreground") }}>report.txt</Text>
              </View>
            }
          />
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{contextOpen() ? "context open" : "context closed"}</Text>
        </Cell>

        <Cell title="SHEET">
          <Trigger label="Open sheet" testID="overlay-sheet-open" icon="panel-bottom" onPress={() => sheetOpen.set(true)} />
          <Sheet
            open={sheetOpen()}
            onOpenChange={(open) => sheetOpen.set(open)}
            side="right"
            title="Filters"
            description="Narrow the list without leaving the page."
            icon="panel-bottom"
            grabber
            closeLabel="Close sheet"
            testID="overlay-sheet"
            footer={<Trigger label="Apply" testID="overlay-sheet-apply" icon="check" onPress={() => sheetOpen.set(false)} />}
          >
            <Text style={{ fontSize: 12.5, color: token("popover-foreground") }}>Sheet body</Text>
          </Sheet>
          <Text testID="overlay-sheet-state" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
            {sheetOpen() ? "sheet open" : "sheet closed"}
          </Text>
        </Cell>

        <Cell title="FULLSCREEN SHEET">
          <Trigger label="Open fullscreen sheet" testID="overlay-fullsheet-open" icon="panel-left" onPress={() => fullscreenOpen.set(true)} />
          <Sheet
            open={fullscreenOpen()}
            onOpenChange={(open) => fullscreenOpen.set(open)}
            side="right"
            width={280}
            fullscreen
            title="Fullscreen"
            description="The panel fills the window."
            icon="panel-left"
            closeLabel="Close fullscreen"
            testID="overlay-fullsheet"
          >
            <Text style={{ fontSize: 12.5, color: token("popover-foreground") }}>Fullscreen body</Text>
          </Sheet>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{fullscreenOpen() ? "fullscreen open" : "fullscreen closed"}</Text>
        </Cell>

        <Cell title="HOVER CARD">
          <Trigger label="Toggle hover card" testID="overlay-hover-toggle" icon="info" onPress={() => hoverOpen.set(!hoverOpen())} />
          <HoverCard
            open={hoverOpen()}
            onOpenChange={(open) => hoverOpen.set(open)}
            trigger={<Trigger label="Preview kit" testID="overlay-hover-trigger" icon="blocks" />}
            accessibilityLabel="Kit preview"
            placement="bottom"
            align="start"
            offset={8}
          >
            <Text style={{ fontSize: 13, fontWeight: "600", color: token("popover-foreground") }}>Hover card body</Text>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>A preview, held while the pointer rests.</Text>
          </HoverCard>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{hoverOpen() ? "hover open" : "hover closed"}</Text>
        </Cell>

        <Cell title="TOOLTIP">
          <Tooltip
            content="Pinned hint"
            open={tooltipOpen()}
            onOpenChange={(open) => tooltipOpen.set(open)}
            placement="bottom"
            accessibilityLabel="Pinned hint"
            testID="overlay-tooltip"
          >
            <Trigger label="Toggle tooltip" testID="overlay-tooltip-toggle" icon="info" onPress={() => tooltipOpen.set(!tooltipOpen())} />
          </Tooltip>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{tooltipOpen() ? "tooltip open" : "tooltip closed"}</Text>
        </Cell>

        <Cell title="COMMAND">
          <Command
            items={commandActions}
            placeholder="Type a command"
            accessibilityLabel="Commands"
            searchAccessibilityLabel="Search commands"
            width={260}
            emptyText="No matching command"
          />
        </Cell>

        <Cell title="TOAST">
          <View style={{ position: "relative", width: 260, height: 150, overflow: "hidden", ...corners(10), backgroundColor: token("field") }}>
            <ToastViewport placement="bottomRight" width={244} style={{ padding: 8 }}>
              <If when={toastShown()}>
                <ToastCard
                  title="Snapshot saved"
                  description="App · just now"
                  tone="success"
                  closeLabel="Dismiss snapshot"
                  action={{ label: "Undo", onPress: () => last.set("undo") }}
                  onClose={() => toastShown.set(false)}
                  testID="overlay-toast"
                />
              </If>
            </ToastViewport>
          </View>
          <Text testID="overlay-toast-state" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
            {toastShown() ? "toast shown" : "toast gone"}
          </Text>
        </Cell>

        <Cell title="DATA TOASTS">
          <View style={{ position: "relative", width: 280, height: 160, overflow: "hidden", ...corners(10), backgroundColor: token("field") }}>
            <ToastViewport
              placement="topLeft"
              width={264}
              toasts={dataToasts()}
              onDismiss={(id) => {
                dataDismiss.set(id);
                dataToasts.set(dataToasts().filter((item) => item.id !== id));
              }}
              style={{ padding: 8 }}
            >
              <If when={declarativeShown()}>
                <ToastCard
                  title="Declarative toast"
                  description="children still render"
                  closeLabel="Dismiss declarative"
                  onClose={() => {
                    declarativeShown.set(false);
                    last.set("declarative closed");
                  }}
                />
              </If>
            </ToastViewport>
          </View>
          <Text testID="data-dismiss" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
            Dismissed: {dataDismiss()}
          </Text>
          <Text testID="data-close" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
            Item closed: {dataClose()}
          </Text>
        </Cell>
        <Cell title="CONTAINER LAYER">
          <Trigger label="Open scoped dialog" testID="overlay-scoped-dialog-open" icon="info" onPress={() => scopedDialogOpen.set(true)} />
          <Trigger label="Open scoped confirm" testID="overlay-scoped-confirm-open" icon="trash" onPress={() => scopedConfirmOpen.set(true)} />
          <Trigger label="Open scoped sheet" testID="overlay-scoped-sheet-open" icon="panel-bottom" onPress={() => scopedSheetOpen.set(true)} />
          <View testID="overlay-canvas" style={{ position: "relative", width: 360, height: 300, overflow: "hidden", ...corners(10), backgroundColor: token("field") }}>
            <Text testID="overlay-canvas-state" style={{ fontSize: 11.5, color: token("muted-foreground") }}>
              {`scoped dialog=${scopedDialogOpen()} confirm=${scopedConfirmOpen()} sheet=${scopedSheetOpen()}`}
            </Text>
            <Dialog
              open={scopedDialogOpen()}
              onOpenChange={(open) => scopedDialogOpen.set(open)}
              title="Scoped dialog"
              description="Inside the canvas viewport."
              icon="info"
              width={240}
              layer="container"
              testID="overlay-scoped-dialog"
              footer={<Trigger label="Close scoped" testID="overlay-scoped-dialog-close" icon="check" onPress={() => scopedDialogOpen.set(false)} />}
            >
              <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>Scoped body</Text>
            </Dialog>
            <AlertDialog
              open={scopedConfirmOpen()}
              onOpenChange={(open) => scopedConfirmOpen.set(open)}
              title="Scoped confirm?"
              description="Inside the canvas viewport."
              confirmLabel="Remove"
              cancelLabel="Keep"
              layer="container"
              testID="overlay-scoped-confirm"
              onConfirm={() => last.set("scoped confirmed")}
              onCancel={() => last.set("scoped cancelled")}
            />
            <Sheet
              open={scopedSheetOpen()}
              onOpenChange={(open) => scopedSheetOpen.set(open)}
              side="right"
              width={200}
              title="Scoped sheet"
              closeLabel="Close scoped sheet"
              layer="container"
              testID="overlay-scoped-sheet"
              footer={<Trigger label="Scoped apply" testID="overlay-scoped-sheet-apply" icon="check" onPress={() => scopedSheetOpen.set(false)} />}
            >
              <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>Scoped sheet body</Text>
            </Sheet>
          </View>
          <Text testID="overlay-scoped-last" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{last()}</Text>
        </Cell>


      </View>
    </View>
  );
}

mount(Harness);
