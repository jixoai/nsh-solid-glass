// Overlay specimens: anchored panes, dialogs, menus, sheets, hovers, the
// command palette and the toast stack.

import { type JSX, signal, Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { Input } from "../../sg/kit/base";
import {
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
  type ToastPlacement,
} from "../../sg/kit/overlays";
import { Btn, Chip, Divider } from "../../sg/ui";
import { corners, R, well } from "../../sg/materials";
import { ErrorLine, LiveNote, Trigger, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function PopoverSpecimen(props: PreviewRendererProps): JSX.Element {
  const open = signal(props.state === "empty");
  const disabled = props.state === "disabled";
  const placement = props.variantId === "right" ? "right" : "bottom";
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <Popover
        open={open()}
        onOpenChange={(next) => open.set(next)}
        placement={placement}
        align="start"
        offset={8}
        popupStyle={{ width: 290, padding: 14, gap: 10 }}
        trigger={<Trigger label={t("preview.spec.popover.label")} icon="bell" testID="preview-popover-trigger" disabled={disabled} onPress={() => open.set(!open())} />}
      >
        {props.state === "empty" ? (
          <View style={{ gap: 10, alignItems: "center", paddingVertical: 16 }}>
            <Text style={{ fontSize: 13.5, fontWeight: "600", color: token("popover-foreground") }}>{t("preview.spec.popover.emptyTitle")}</Text>
            <Text style={{ fontSize: 12, color: token("muted-foreground"), textAlign: "center" }}>{t("preview.spec.popover.emptyDetail")}</Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 15, fontWeight: "600", color: token("popover-foreground") }}>{t("preview.spec.popover.heading")}</Text>
              <Chip label={t("preview.spec.popover.thisDevice")} tone="secondary" />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 9, paddingVertical: 8, ...corners(8), backgroundColor: token("glass-state") }}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{t("preview.spec.popover.catalog")}</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("preview.spec.popover.catalogDetail")}</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 9, paddingVertical: 8, ...corners(8) }}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontSize: 13, color: token("foreground") }}>{t("preview.spec.popover.failures")}</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("preview.spec.popover.failuresDetail")}</Text>
              </View>
            </View>
            <Divider />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{t("preview.spec.popover.closeHint")}</Text>
              <Btn label={t("preview.spec.popover.done")} kind="primary" size="sm" onPress={() => open.set(false)} />
            </View>
          </View>
        )}
      </Popover>
      <LiveNote text={disabled ? t("preview.spec.popover.noteDisabled") : open() ? t("preview.spec.popover.noteOpen") : t("preview.spec.popover.noteClosed")} />
    </View>
  );
}

function DialogSpecimen(props: PreviewRendererProps): JSX.Element {
  const startsOpen = props.state === "empty" || props.state === "error";
  const open = signal(startsOpen);
  const displayName = signal(t("preview.spec.dialog.sampleName"));
  const disabled = props.state === "disabled";
  const form = props.variantId === "form";
  const error = props.state === "error";
  const empty = props.state === "empty";
  const title = error
    ? t("preview.spec.dialog.installFailed")
    : empty
      ? t("preview.spec.dialog.nothingToConfirm")
      : form
        ? t("preview.spec.dialog.editProfileTitle")
        : t("preview.spec.dialog.deleteTitle");
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <Btn
        label={form ? t("preview.spec.dialog.editProfile") : t("preview.spec.dialog.deleteWorkspace")}
        icon={form ? "pencil" : "trash"}
        kind={form ? "secondary" : "primary"}
        disabled={disabled}
        onPress={() => {
          if (!disabled) open.set(true);
        }}
      />
      <Dialog
        open={open()}
        onOpenChange={(next) => open.set(next)}
        title={title}
        description={form ? t("preview.spec.dialog.displayName") : undefined}
        icon={error ? "triangle-alert" : empty ? "inbox" : form ? "pencil" : "trash"}
        closeLabel={t("preview.spec.dialog.close")}
        footer={
          <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
            <Btn label={t("preview.spec.dialog.cancel")} kind="secondary" onPress={() => open.set(false)} />
            <Btn
              label={error ? t("preview.spec.dialog.retry") : empty ? t("preview.spec.dialog.close") : form ? t("preview.spec.dialog.save") : t("preview.spec.dialog.delete")}
              kind={form || empty ? "primary" : "secondary"}
              icon={error ? "refresh-cw" : form ? "check" : empty ? "x" : "trash"}
              onPress={() => open.set(false)}
            />
          </View>
        }
      >
        {error ? (
          <ErrorLine text={t("preview.spec.dialog.errorBody")} />
        ) : empty ? (
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>{t("preview.spec.dialog.emptyBody")}</Text>
        ) : form ? (
          <Input value={displayName()} onChange={(next) => displayName.set(next)} accessibilityLabel={t("preview.spec.dialog.displayName")} />
        ) : (
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>{t("preview.spec.dialog.deleteBody")}</Text>
        )}
      </Dialog>
      <LiveNote text={disabled ? t("preview.spec.dialog.noteDisabled") : open() ? t("preview.spec.dialog.noteOpen") : t("preview.spec.dialog.noteClosed")} />
    </View>
  );
}

function DropdownMenuSpecimen(): JSX.Element {
  const last = signal("");
  const open = signal(false);
  const items: MenuAction[] = [
    { id: "rename", label: t("catalog.spec.dropdownMenu.rename"), icon: "pencil", shortcut: "⌘R", onSelect: () => last.set(t("catalog.spec.dropdownMenu.rename")) },
    { id: "duplicate", label: t("catalog.spec.dropdownMenu.duplicate"), icon: "copy", separatorBefore: true, onSelect: () => last.set(t("catalog.spec.dropdownMenu.duplicate")) },
    { id: "delete", label: t("catalog.spec.dropdownMenu.delete"), icon: "trash", destructive: true, separatorBefore: true, onSelect: () => last.set(t("catalog.spec.dropdownMenu.delete")) },
  ];
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <DropdownMenu
        open={open()}
        onOpenChange={(next) => open.set(next)}
        trigger={<Trigger label={t("catalog.spec.dropdownMenu.trigger")} icon="ellipsis" testID="preview-menu-trigger" onPress={() => open.set(!open())} />}
        items={items}
        placement="bottom"
        align="start"
        offset={8}
      />
      <LiveNote text={t("catalog.spec.dropdownMenu.note", { value: last() || t("catalog.spec.command.nothing") })} />
    </View>
  );
}

function ContextMenuSpecimen(): JSX.Element {
  const last = signal("");
  const open = signal(false);
  const items: MenuAction[] = [
    { id: "copy", label: t("catalog.spec.contextMenu.copyPath"), icon: "copy", shortcut: "⌘C", onSelect: () => last.set(t("catalog.spec.contextMenu.copyPath")) },
    { id: "star", label: t("catalog.spec.contextMenu.star"), icon: "star", separatorBefore: true, onSelect: () => last.set(t("catalog.spec.contextMenu.star")) },
    { id: "remove", label: t("catalog.spec.contextMenu.remove"), icon: "trash", destructive: true, separatorBefore: true, onSelect: () => last.set(t("catalog.spec.contextMenu.remove")) },
  ];
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <View style={{ width: 300 }}>
        <ContextMenu
          open={open()}
          onOpenChange={(next) => open.set(next)}
          items={items}
          offset={6}
          trigger={
            <View testID="preview-context-row" hoverStyle={{ backgroundColor: token("hover") }} style={{ flexDirection: "row", alignItems: "center", gap: 8, height: 36, paddingHorizontal: 10, ...corners(8), backgroundColor: token("field") }}>
              <Text style={{ flex: 1, fontSize: 13, color: token("foreground") }}>{t("catalog.spec.contextMenu.file")}</Text>
              <Btn label={t("catalog.spec.dropdownMenu.trigger")} kind="ghost" size="sm" icon="ellipsis" onPress={() => open.set(!open())} />
            </View>
          }
        />
      </View>
      <LiveNote text={t("catalog.spec.contextMenu.note", { value: last() || t("catalog.spec.command.nothing") })} />
    </View>
  );
}

function SheetSpecimen(props: PreviewRendererProps): JSX.Element {
  const open = signal(false);
  const side = props.variantId === "bottom" ? "bottom" : "right";
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <Btn label={t("catalog.spec.sheet.open")} icon="panel-bottom" kind="secondary" onPress={() => open.set(true)} />
      <Sheet
        open={open()}
        onOpenChange={(next) => open.set(next)}
        side={side}
        title={t("catalog.spec.sheet.title")}
        description={t("catalog.spec.sheet.description")}
        icon="panel-bottom"
        grabber
        closeLabel={t("catalog.spec.sheet.close")}
        footer={<Btn label={t("catalog.spec.sheet.apply")} kind="primary" onPress={() => open.set(false)} />}
      >
        <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("popover-foreground") }}>{t("catalog.spec.sheet.body")}</Text>
      </Sheet>
      <LiveNote text={t("catalog.spec.sheet.note", { value: open() ? t("catalog.spec.sheet.shown") : t("catalog.spec.sheet.closed") })} />
    </View>
  );
}

function HoverCardSpecimen(props: PreviewRendererProps): JSX.Element {
  const cardOpen = signal(false);
  const tipOpen = signal(false);
  const tooltip = props.variantId === "tooltip";
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      {tooltip ? (
        <Tooltip
          content={t("catalog.spec.hoverCard.tooltip")}
          open={tipOpen()}
          onOpenChange={(next) => tipOpen.set(next)}
          placement="bottom"
          accessibilityLabel={t("catalog.spec.hoverCard.tooltip")}
        >
          <Trigger label={t("catalog.spec.hoverCard.tooltipTrigger")} icon="info" onPress={() => tipOpen.set(!tipOpen())} />
        </Tooltip>
      ) : (
        <HoverCard
          open={cardOpen()}
          onOpenChange={(next) => cardOpen.set(next)}
          trigger={<Trigger label={t("catalog.spec.hoverCard.trigger")} icon="blocks" onPress={() => cardOpen.set(!cardOpen())} />}
          accessibilityLabel={t("catalog.spec.hoverCard.title")}
          placement="bottom"
          align="start"
          offset={8}
        >
          <Text style={{ fontSize: 13, fontWeight: "600", color: token("popover-foreground") }}>{t("catalog.spec.hoverCard.title")}</Text>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("catalog.spec.hoverCard.body")}</Text>
        </HoverCard>
      )}
      <LiveNote text={t("catalog.spec.hoverCard.note", { value: tooltip ? (tipOpen() ? t("catalog.spec.hoverCard.shown") : t("catalog.spec.hoverCard.closed")) : cardOpen() ? t("catalog.spec.hoverCard.shown") : t("catalog.spec.hoverCard.closed") })} />
    </View>
  );
}

function CommandSpecimen(props: PreviewRendererProps): JSX.Element {
  const last = signal("");
  const dialog = props.variantId === "dialog";
  const open = signal(false);
  const status = signal<"closed" | "open" | "cancelled">("closed");
  // The empty state is a real no-match query, so the palette renders its
  // empty text instead of the default list; the query stays editable. The
  // loading state runs the real `loading` prop: the list reports busy and the
  // empty pane is hidden while no item shows.
  const query = signal(props.state === "empty" ? t("catalog.spec.command.nomatch") : "");
  const loading = props.state === "loading";
  const items: CommandAction[] = [
    { id: "install", label: t("catalog.spec.command.install"), group: t("catalog.entry.Command.name"), icon: "download", keywords: ["add", "component"], onSelect: () => last.set(t("catalog.spec.command.install")) },
    { id: "settings", label: t("catalog.spec.command.settings"), group: t("catalog.entry.Command.name"), icon: "settings", keywords: ["preferences"], shortcut: "mod+,", onSelect: () => last.set(t("catalog.spec.command.settings")) },
    { id: "cache", label: t("catalog.spec.command.cache"), group: t("catalog.entry.Command.name"), icon: "trash", keywords: ["clear"], onSelect: () => last.set(t("catalog.spec.command.cache")) },
  ];
  if (dialog) {
    const statusText = () => (status() === "open" ? t("catalog.spec.command.dialog.openState") : status() === "cancelled" ? t("catalog.spec.command.dialog.cancelled") : t("catalog.spec.command.dialog.closed"));
    return (
      <View style={{ gap: 12, alignItems: "flex-start" }}>
        <Btn
          label={t("catalog.spec.command.dialog.trigger")}
          icon="terminal"
          kind="secondary"
          onPress={() => {
            status.set("open");
            open.set(true);
          }}
        />
        <Dialog
          open={open()}
          onOpenChange={(next) => {
            open.set(next);
            status.set(next ? "open" : "closed");
          }}
          title={t("catalog.spec.command.dialog.title")}
          description={t("catalog.spec.command.dialog.description")}
          icon="terminal"
          closeLabel={t("catalog.spec.command.dialog.close")}
          testID="preview-command-dialog"
        >
          <Command
            items={items}
            autoFocus
            query={query()}
            onQueryChange={(next) => query.set(next)}
            placeholder={t("catalog.spec.command.placeholder")}
            accessibilityLabel={t("catalog.entry.Command.name")}
            searchAccessibilityLabel={t("catalog.spec.command.search")}
            emptyText={t("catalog.spec.command.empty")}
            loading={loading}
            width={360}
            onSelect={() => {
              open.set(false);
              status.set("closed");
            }}
            onCancel={() => {
              open.set(false);
              status.set("cancelled");
            }}
          />
        </Dialog>
        <LiveNote text={t("catalog.spec.command.dialog.note", { value: statusText() })} />
      </View>
    );
  }
  return (
    <View style={{ gap: 12, alignItems: "stretch" }}>
      <Command
        testID="preview-command"
        items={items}
        query={query()}
        onQueryChange={(next) => query.set(next)}
        placeholder={t("catalog.spec.command.placeholder")}
        accessibilityLabel={t("catalog.entry.Command.name")}
        searchAccessibilityLabel={t("catalog.spec.command.search")}
        emptyText={t("catalog.spec.command.empty")}
        loading={loading}
        width={320}
      />
      <LiveNote text={loading ? t("catalog.spec.command.loadingNote") : t("catalog.spec.command.note", { value: last() || t("catalog.spec.command.nothing") })} />
    </View>
  );
}

type PreviewToast = { id: number; titleKey: TranslationKey; detailKey: TranslationKey; tone: "success" | "info" | "error" | "loading" };

function ToastSpecimen(props: PreviewRendererProps): JSX.Element {
  const tone = props.variantId === "info" ? "info" : "success";
  const placement = signal<ToastPlacement>("bottomRight");
  const initial: PreviewToast[] =
    props.state === "empty"
      ? []
      : props.state === "error"
        ? [{ id: 1, titleKey: "preview.spec.toast.installFailedTitle", detailKey: "preview.spec.toast.installFailedDetail", tone: "error" }]
        : props.state === "loading"
          ? [{ id: 1, titleKey: "preview.spec.toast.installingTitle", detailKey: "preview.spec.toast.installingDetail", tone: "loading" }]
          : [
              {
                id: 1,
                titleKey: tone === "info" ? "preview.spec.toast.updateReadyTitle" : "preview.spec.toast.verifiedTitle",
                detailKey: tone === "info" ? "preview.spec.toast.updateReadyDetail" : "preview.spec.toast.verifiedDetail",
                tone,
              },
            ];
  const toasts = signal<PreviewToast[]>(initial);
  let seq = 1;
  const add = () => {
    seq += 1;
    const next: PreviewToast =
      tone === "info"
        ? { id: seq, titleKey: "preview.spec.toast.catalogTitle", detailKey: "preview.spec.toast.catalogDetail", tone: "info" }
        : { id: seq, titleKey: "preview.spec.toast.snapshotTitle", detailKey: "preview.spec.toast.snapshotDetail", tone: "success" };
    toasts.set([...toasts(), next].slice(-3));
  };
  const dismiss = (id: number) => toasts.set(toasts().filter((item) => item.id !== id));
  const toastTone = (item: PreviewToast) => (item.tone === "loading" ? "info" : item.tone);
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Btn label={t("preview.spec.toast.show")} icon="bell-ring" kind="primary" size="sm" onPress={add} />
        <Btn label={t("preview.spec.toast.clear")} kind="ghost" size="sm" onPress={() => toasts.set([])} />
        <Text style={{ flex: 1, fontSize: 11.5, color: token("muted-foreground") }}>{t("preview.spec.toast.stack", { count: String(toasts().length) })}</Text>
      </View>
      <View testID="preview-toast-placements" style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("preview.spec.toastPlacement.placement")}</Text>
        <Each
          of={[
            ["topLeft", "preview.spec.toastPlacement.topLeft"],
            ["topCenter", "preview.spec.toastPlacement.topCenter"],
            ["topRight", "preview.spec.toastPlacement.topRight"],
            ["leftCenter", "preview.spec.toastPlacement.leftCenter"],
            ["rightCenter", "preview.spec.toastPlacement.rightCenter"],
            ["bottomLeft", "preview.spec.toastPlacement.bottomLeft"],
            ["bottomCenter", "preview.spec.toastPlacement.bottomCenter"],
            ["bottomRight", "preview.spec.toastPlacement.bottomRight"],
          ] as const}
        >
          {(option) => (
            <Btn
              label={t(option()[1])}
              kind={placement() === option()[0] ? "primary" : "ghost"}
              size="sm"
              onPress={() => placement.set(option()[0])}
            />
          )}
        </Each>
      </View>
      <View style={{ ...well(), height: 190, ...corners(R.card), overflow: "hidden" }}>
        <ToastViewport placement={placement()} width={300} style={{ padding: 10 }}>
          <Each of={toasts()}>
            {(toast) => {
              const item = toast();
              return (
                <ToastCard
                  title={t(item.titleKey)}
                  description={t(item.detailKey)}
                  tone={toastTone(item)}
                  closeLabel={t("preview.spec.toast.dismiss", { title: t(item.titleKey) })}
                  transitionStatus="present"
                  onClose={() => dismiss(item.id)}
                />
              );
            }}
          </Each>
        </ToastViewport>
        <If when={toasts().length === 0}>
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{t("preview.spec.toast.noteEmpty")}</Text>
          </View>
        </If>
      </View>
      <LiveNote text={toasts().length === 0 ? t("preview.spec.toast.noteEmpty") : t("preview.spec.toast.noteLive")} />
    </View>
  );
}

export const overlayRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Popover: PopoverSpecimen,
  Dialog: DialogSpecimen,
  DropdownMenu: DropdownMenuSpecimen,
  ContextMenu: ContextMenuSpecimen,
  Sheet: SheetSpecimen,
  HoverCard: HoverCardSpecimen,
  Command: CommandSpecimen,
  Toast: ToastSpecimen,
};
