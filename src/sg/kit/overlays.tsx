// The Solid Glass overlay kit.
//
// nsh/base's overlays are headless: Popover, Menu, ContextMenu, Sheet,
// HoverCard, Tooltip, Dialog, Command, Toast and ToastStack own placement,
// dismissal, focus and keyboard behaviour and leave every surface to the app.
// This module gives each one the Solid Glass popover pane and the shared popup
// motion, so a consumer composes an overlay instead of redrawing the same glass
// around every popup.
//
// The rules behind the styling:
//
// - the surface is `popover()`: the thickest pane, rim + inner hairline + edge +
//   contact + shade, never a gradient across a face;
// - the entry and exit are `popupMotion()` with `POPUP_START` / `POPUP_EXIT`,
//   handed to nsh's native `popupStartingStyle` / `popupEndingStyle` hooks;
// - every radius goes through `corners()`, every nested one through
//   `concentric()`;
// - no colour is literal: tokens only;
// - no label is fetched from i18n: each visible string is a prop with an
//   English default that the consumer overrides.

import {
  Button,
  Command as BaseCommand,
  ContextMenu as BaseContextMenu,
  Dialog as BaseDialog,
  HoverCard as BaseHoverCard,
  Menu as BaseMenu,
  MenuItem,
  MenuSeparator,
  Popover as BasePopover,
  Toast as BaseToast,
  ToastStack as BaseToastStack,
  type CommandEntry,
  type CommandItem,
  type MenuProps as BaseMenuProps,
} from "nsh/base";
import { computed, effect, keymap, platform, safeAreaInsets, Scroll, signal, Text, token, View, type JSX, type StyleProp, type TextStyle, type ViewRef, type ViewStyle } from "nsh";
import { titleBar } from "nsh/desktop";
import { Icon, type IconName } from "../Icon";
import { concentric, MOTION, motion, POPUP_EXIT, POPUP_START, popupMotion } from "../motion";
import { control, corners, hovered, popover, pressed, primary, R, selected, toneInk } from "../materials";
import { glassTooltipBubble } from "../tooltip-bubble";
import { sheetWindowInset } from "../window";

/** The four sides an anchored overlay may take. */
export type OverlayPlacement = "top" | "bottom" | "left" | "right";

/** How an anchored overlay lines up with its trigger along that side. */
export type OverlayAlign = "start" | "center" | "end";

/** Where a toast viewport sits on the screen. */
export type ToastPlacement = "topLeft" | "topCenter" | "topRight" | "bottomLeft" | "bottomCenter" | "bottomRight" | "leftCenter" | "rightCenter";

/** A row of a dropdown menu or a context menu. */
export interface MenuAction {
  /** The app's name for the action (never the label, which changes with the language). */
  id: string;
  label: string;
  icon?: IconName;
  shortcut?: string;
  destructive?: boolean;
  disabled?: boolean;
  /** Draw a hairline above this row, separating it from the group before it. */
  separatorBefore?: boolean;
  /** Checkable state; the app owns the value and swaps it in `onSelect`. */
  checked?: boolean;
  onSelect?: () => void;
}

/** A command of the palette. */
export interface CommandAction {
  id: string;
  label: string;
  group?: string;
  icon?: IconName;
  /** A trailing note beside the row (a scope, a state). */
  hint?: string;
  /** More words the query matches besides the label. */
  keywords?: string[];
  /** The keystroke that runs the same command, shown on the row. */
  shortcut?: string;
  disabled?: boolean;
  checked?: boolean;
  onSelect?: () => void;
}

/** The semantic colour of a toast. */
export type ToastTone = "success" | "info" | "warning" | "error";

/** An inline action on a toast, or any element the caller draws. */
export type ToastAction = { label: string; onPress: () => void } | JSX.Element;

/** The popup surface every anchored overlay shares. */
function popupSurface(style?: ViewStyle): ViewStyle {
  return { ...popover(), ...popupMotion(), ...(style ?? {}) };
}

/** The tint under a modal overlay. */
function backdropStyle(style?: ViewStyle): ViewStyle {
  return { backgroundColor: token("glass-shade"), ...(style ?? {}) };
}

/** A small close control for a dialog or a sheet header. */
function CloseButton(props: { label: string; onPress: () => void; testID?: string; ref?: ViewRef | ((node: ViewRef) => void) }) {
  return (
    <Button
      ref={props.ref}
      accessibilityLabel={props.label}
      testID={props.testID}
      onPress={props.onPress}
      hitSlop={6}
      hoverStyle={hovered()}
      activeStyle={{ opacity: 0.7 }}
      style={{
        width: 28,
        height: 28,
        alignItems: "center",
        justifyContent: "center",
        ...corners(concentric(R.control, 3)),
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
      }}
    >
      <Icon name="x" size={15} tint={token("popover-foreground")} />
    </Button>
  );
}

/** A button of a dialog footer: ink, clear glass, a tint of failure or plain text. */
function OverlayButton(props: {
  label: string;
  kind?: "primary" | "secondary" | "destructive" | "ghost";
  onPress?: () => void;
  disabled?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  ref?: ViewRef | ((node: ViewRef) => void);
}) {
  const kind = props.kind ?? "secondary";
  const solid = kind === "primary" || kind === "destructive";
  return (
    <Button
      ref={props.ref}
      disabled={props.disabled}
      onPress={props.onPress}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      testID={props.testID}
      hoverStyle={kind === "ghost" ? hovered() : { opacity: 0.94 }}
      activeStyle={{ opacity: kind === "destructive" ? 0.9 : 0.72 }}
      style={{
        height: 34,
        paddingHorizontal: 14,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        ...(kind === "primary"
          ? primary()
          : kind === "destructive"
            ? {
                backgroundColor: `color-mix(in oklab, ${token("destructive")} 88%, ${token("foreground")} 12%)`,
                ...corners(R.control),
                boxShadow: `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}, 0 1px 2px ${token("glass-contact")}, 0 8px 18px -9px ${token("glass-shade")}`,
                ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
              }
            : kind === "ghost"
              ? { ...corners(R.control), ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity") }
              : control()),
      }}
    >
      <Text style={{ fontSize: 14, fontWeight: "500", color: solid ? token("primary-foreground") : token("foreground") }}>{props.label}</Text>
    </Button>
  );
}

// ---------------------------------------------------------------------------
// Popover
// ---------------------------------------------------------------------------

export interface PopoverProps {
  /** What opens the popover. It keeps its own role, presses and look. */
  trigger: JSX.Element;
  children?: JSX.Element;
  /** Controlled open, with `onOpenChange`. Omit both to let the popover own it. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
  placement?: OverlayPlacement;
  align?: OverlayAlign;
  offset?: number;
  margin?: number;
  /** What screen readers call the content pane. */
  accessibilityLabel?: string;
  /** Extra style for the content pane (inside the glass surface). */
  style?: ViewStyle;
  /** Overrides the glass surface itself. */
  popupStyle?: ViewStyle;
  popupStartingStyle?: ViewStyle;
  popupEndingStyle?: ViewStyle;
  testID?: string;
}

/** A glass popover anchored to its trigger, with the shared popup motion. */
export function Popover(props: PopoverProps) {
  return (
    <BasePopover
      trigger={props.trigger}
      open={props.open ?? null}
      defaultOpen={props.defaultOpen}
      onOpenChange={(event) => props.onOpenChange?.(event.open)}
      placement={props.placement}
      align={props.align}
      offset={props.offset}
      margin={props.margin}
      testID={props.testID}
      popupStyle={popupSurface({ padding: 14, gap: 10, minWidth: 240, ...(props.popupStyle ?? {}) })}
      popupStartingStyle={props.popupStartingStyle ?? POPUP_START}
      popupEndingStyle={props.popupEndingStyle ?? POPUP_EXIT}
    >
      <View accessible accessibilityLabel={props.accessibilityLabel} style={{ gap: 10, ...(props.style ?? {}) }}>
        {props.children}
      </View>
    </BasePopover>
  );
}

// ---------------------------------------------------------------------------
// Dialog, ConfirmDialog and AlertDialog
// ---------------------------------------------------------------------------

export type DialogSize = "sm" | "md" | "lg";

/** Where a modal draws: `"window"` (the default) uses `nsh/base` `Dialog`'s
 * native window layer (full-window layer, focus trap, focus restore, Escape/
 * backdrop/swipe close); `"container"` draws an in-tree absolute layer inside
 * the nearest positioned ancestor (a canvas or card viewport): the same glass
 * pane, backdrop, Escape and close controls, without the native focus trap or
 * focus restore (nsh 0.11.1 has no scoped modal host; the upstream
 * longbridge/nsh follow-up is recorded on issue #189). */
export type DialogLayer = "window" | "container";

/** The panel widths of `Dialog`'s size names, in points. */
const DIALOG_WIDTH: Record<DialogSize, number> = { sm: 360, md: 420, lg: 640 };


export interface DialogProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description?: string;
  icon?: IconName;
  children?: JSX.Element;
  footer?: JSX.Element;
  /** A common panel width: `sm` 360, `md` 420 (the default) or `lg` 640. `width` wins. */
  size?: DialogSize;
  /** The panel's width; `size` decides it by default. */
  width?: number;
  /** The share of the window the panel may take; `"92%"` by default. */
  maxWidth?: ViewStyle["maxWidth"];
  /** The tallest the panel grows; a longer body scrolls inside the panel. */
  maxHeight?: number;
  /** What the close control is called; "Close" by default. */
  closeLabel?: string;
  /** How nsh brings the dialog in; a fade by default. */
  animation?: "slide" | "fade" | "none";
  role?: "dialog" | "alertdialog";
  /** Extra style for the glass panel. */
  popupStyle?: ViewStyle;
  backdropStyle?: ViewStyle;
  /** Where the dialog draws (default `"window"`): the native window layer, or
   * `"container"` for an in-tree absolute layer inside the caller's positioned
   * container. Default call sites are unchanged. */
  layer?: DialogLayer;
  testID?: string;
}

/** The dialog's body. nsh builds a lazy `children` prop on every access (the
 * getter constructs the subtree and tracks the signals it reads), and runs
 * component bodies untracked. A plain local freezes the first read, while a
 * guard plus a render builds the child twice; a computed memo constructs it
 * once per open and reruns when a signal inside it changes (issue 111). */
function DialogBody(props: { children?: JSX.Element; maxHeight?: number; testID?: string }) {
  const bodyStyle: ViewStyle = { paddingHorizontal: 18, paddingBottom: 18, gap: 12 };
  const children = computed(() => props.children);
  return (
    <If when={Boolean(children())}>
      <If when={props.maxHeight !== undefined}>
        <Scroll
          testID={props.testID ? `${props.testID}-body` : undefined}
          scrollbar={false}
          style={{ flexShrink: 1, minHeight: 0 }}
          contentStyle={bodyStyle}
        >
          {children()}
        </Scroll>
      </If>
      <If when={props.maxHeight === undefined}>
        <View style={bodyStyle}>{children()}</View>
      </If>
    </If>
  );
}

/** The dialog footer, in the same memo slot as `DialogBody`: one guard and one
 * render share a single construction of the lazy footer child (issue 111). */
function DialogFooter(props: { children?: JSX.Element }) {
  const footer = computed(() => props.children);
  return (
    <If when={Boolean(footer())}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 8,
          padding: 16,
          flexShrink: 0,
          borderTopWidth: 1,
          borderTopColor: token("border"),
        }}
      >
        {footer()}
      </View>
    </If>
  );
}

/** The shared dialog pane: header (optional icon, title, description, close
 * control), body and footer. The window layer puts it in `BaseDialog`; the
 * container layer puts the same pane in an in-tree absolute layer. */
function DialogHeader(props: { icon?: IconName; title: string; description?: string; closeLabel?: string; onClose: () => void; ref?: ViewRef | ((node: ViewRef) => void) }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 18, flexShrink: 0 }}>
      <If when={Boolean(props.icon)}>
        <View style={{ ...control(), width: 34, height: 34, ...corners(concentric(R.card, 4)), alignItems: "center", justifyContent: "center" }}>
          <Icon name={props.icon ?? "info"} size={17} tint={token("foreground")} />
        </View>
      </If>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontSize: 17, fontWeight: "600", letterSpacing: -0.2, color: token("popover-foreground") }}>{props.title}</Text>
        <If when={Boolean(props.description)}>
          <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{props.description ?? ""}</Text>
        </If>
      </View>
      <CloseButton ref={props.ref} label={props.closeLabel ?? "Close"} onPress={props.onClose} />
    </View>
  );
}

/** The `"container"` layer: the same glass pane in an in-tree absolute layer
 * filling the nearest positioned ancestor. Focus enters the header Close (or
 * the ConfirmDialog Cancel, whose effect moves it after this one), Escape and
 * the backdrop cancel, and closing reports onOpenChange(false). Tab is not
 * trapped and focus is not restored: nsh 0.11.1 only scopes focus for its
 * native window-layer modals and exposes no focused-node accessor, so the
 * consumer's positioned canvas stays the layout root. */
function ScopedDialog(props: DialogProps) {
  let closeRef: ViewRef | null = null;
  const close = () => props.onOpenChange?.(false);
  // The native window layer focuses its first control; the in-tree layer
  // does the same for the header Close (the ConfirmDialog footer Cancel move
  // then takes the focus to its own action).
  effect(() => {
    closeRef?.focus();
  });
  // Escape cancels while the layer is mounted. Boundary: nsh 0.11.1 scopes
  // Escape to its native modal window layer (and to an open toast stack or
  // overlay above it); an in-tree layer has no modal scope, so this window
  // binding is the nearest equivalent and the layer does not trap Tab or
  // restore focus on close.
  effect(() => {
    let stop: (() => void) | undefined;
    try {
      stop = keymap.bind("escape", close);
    } catch {
      // An unavailable binding leaves Escape unbound; the close control and
      // the backdrop still close the dialog.
    }
    return () => stop?.();
  });
  return (
    <View
      testID={props.testID}
      role={props.role ?? "dialog"}
      accessibilityLabel={props.title}
      accessibilityDescription={props.description}
      style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "box-none", flexDirection: "column" }}
    >
      <View
        testID={props.testID ? `${props.testID}-backdrop` : undefined}
        focusable={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onPress={close}
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, ...backdropStyle(props.backdropStyle) }}
      />
      <View
        testID={props.testID ? `${props.testID}-panel` : undefined}
        style={{
          ...popover(),
          margin: "auto",
          width: props.width ?? DIALOG_WIDTH[props.size ?? "md"],
          maxWidth: props.maxWidth ?? "92%",
          ...(props.maxHeight !== undefined ? { maxHeight: props.maxHeight } : {}),
          padding: 0,
          gap: 0,
          overflow: "hidden",
          ...(props.popupStyle ?? {}),
        }}
      >
        <View
          style={{
            flexDirection: "column",
            ...(props.maxHeight !== undefined ? { maxHeight: props.maxHeight } : {}),
          }}
        >
          <DialogHeader
            icon={props.icon}
            title={props.title}
            description={props.description}
            closeLabel={props.closeLabel}
            ref={(node) => {
              closeRef = node;
            }}
            onClose={close}
          />
          <DialogBody maxHeight={props.maxHeight} testID={props.testID}>{props.children}</DialogBody>
          <DialogFooter>{props.footer}</DialogFooter>
        </View>
      </View>
    </View>
  );
}

/** A glass modal dialog: a popover pane, a titled header and one close control. */
export function Dialog(props: DialogProps) {
  return (
    <If
      when={props.layer === "container"}
      else={
        <BaseDialog
          open={props.open}
          onOpenChange={(event) => props.onOpenChange?.(event.open)}
          animation={props.animation ?? "fade"}
          role={props.role ?? "dialog"}
          accessibilityLabel={props.title}
          accessibilityDescription={props.description}
          backdropStyle={backdropStyle(props.backdropStyle)}
          testID={props.testID}
          style={[
            {
              ...popover(),
              margin: "auto",
              width: props.width ?? DIALOG_WIDTH[props.size ?? "md"],
              maxWidth: props.maxWidth ?? "92%",
              ...(props.maxHeight !== undefined ? { maxHeight: props.maxHeight } : {}),
              padding: 0,
              gap: 0,
              overflow: "hidden",
              ...(props.popupStyle ?? {}),
            },
          ]}
        >
          <View
            testID={props.testID ? `${props.testID}-panel` : undefined}
            style={{
              flexDirection: "column",
              ...(props.maxHeight !== undefined ? { maxHeight: props.maxHeight } : {}),
            }}
          >
            <DialogHeader
              icon={props.icon}
              title={props.title}
              description={props.description}
              closeLabel={props.closeLabel}
              onClose={() => props.onOpenChange?.(false)}
            />
            <DialogBody maxHeight={props.maxHeight} testID={props.testID}>{props.children}</DialogBody>
            <DialogFooter>{props.footer}</DialogFooter>
          </View>
        </BaseDialog>
      }
    >
      <If when={props.open}>
        <ScopedDialog
          open={props.open}
          onOpenChange={props.onOpenChange}
          title={props.title}
          description={props.description}
          icon={props.icon}
          footer={props.footer}
          size={props.size}
          width={props.width}
          maxWidth={props.maxWidth}
          maxHeight={props.maxHeight}
          closeLabel={props.closeLabel}
          animation={props.animation}
          role={props.role}
          popupStyle={props.popupStyle}
          backdropStyle={props.backdropStyle}
          testID={props.testID}
        >
          {props.children}
        </ScopedDialog>
      </If>
    </If>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description?: string;
  icon?: IconName;
  /** `"destructive"` paints the confirm button with the failure token. */
  tone?: "default" | "destructive";
  confirmLabel?: string;
  cancelLabel?: string;
  closeLabel?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  children?: JSX.Element;
  /** A common panel width; `md` (420) by default unless `width` is set. */
  size?: DialogSize;
  width?: number;
  maxWidth?: ViewStyle["maxWidth"];
  /** The tallest the panel grows; a longer body scrolls inside it. */
  maxHeight?: number;
  /** Where the dialog draws (default `"window"`; `"container"` is the in-tree
   * layer inside the caller's positioned container, see `DialogProps.layer`). */
  layer?: DialogLayer;
  testID?: string;
}

/**
 * The in-app glass confirmation: a dialog with a cancel and a confirm action.
 * The platform's own `AlertDialog.show` stays available through nsh/base; this
 * one is the app's glass surface instead of the system alert.
 */
export function ConfirmDialog(props: ConfirmDialogProps) {
  let cancelRef: ViewRef | null = null;
  // Per-open focus guard: `focusOpen` mirrors the dialog's open state (and is
  // cleared in the effect cleanup) so a pending microtask bails on
  // close/unmount; `focusPending` is cleared once the move ran; `focusDone`
  // records that this open's move actually ran, so a re-run while still open
  // (e.g. a parent expression that reads another signal in the same tick as
  // opening) reschedules instead of losing the move, and never steals focus
  // back once it ran; `lastOpen` tracks the false->true transition.
  let focusOpen = false;
  let focusPending = false;
  let focusDone = false;
  let lastOpen = false;

  // A dismissal from the dialog itself (Escape, the backdrop, the close
  // control) is a cancel; the footer's confirm calls `onConfirm` directly.
  const closed = (open: boolean) => {
    if (!open) props.onCancel?.();
    props.onOpenChange?.(open);
  };

  // The base dialog focuses its first control (the header Close button);
  // a confirmation's safe default is the footer Cancel. Move focus there once
  // per open in a microtask after the dialog is shown, so the dialog's own
  // open focus has run and the footer's Cancel ref is attached. No timers:
  // close/unmount cancels any pending move through the effect cleanup.
  effect(() => {
    const open = props.open;
    focusOpen = open;
    if (!open) {
      lastOpen = false;
      focusDone = false;
      return;
    }
    if (lastOpen && focusDone) return;
    lastOpen = true;
    focusPending = true;
    queueMicrotask(() => {
      if (!focusPending || !focusOpen) return;
      focusPending = false;
      focusDone = true;
      cancelRef?.focus();
    });
    return () => {
      focusPending = false;
      focusOpen = false;
    };
  });

  return (
    <Dialog
      open={props.open}
      onOpenChange={closed}
      title={props.title}
      description={props.description}
      icon={props.icon}
      size={props.size}
      width={props.width ?? (props.size ? undefined : 400)}
      maxWidth={props.maxWidth}
      maxHeight={props.maxHeight}
      closeLabel={props.closeLabel}
      role="alertdialog"
      animation="fade"
      layer={props.layer}
      testID={props.testID}
      footer={
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8 }}>
          <OverlayButton
            ref={(node) => {
              cancelRef = node;
            }}
            label={props.cancelLabel ?? "Cancel"}
            kind="secondary"
            testID={props.testID ? `${props.testID}-cancel` : undefined}
            onPress={() => {
              props.onCancel?.();
              props.onOpenChange?.(false);
            }}
          />
          <OverlayButton
            label={props.confirmLabel ?? "Confirm"}
            kind={props.tone === "destructive" ? "destructive" : "primary"}
            testID={props.testID ? `${props.testID}-confirm` : undefined}
            onPress={() => {
              props.onConfirm();
              props.onOpenChange?.(false);
            }}
          />
        </View>
      }
    >
      {props.children}
    </Dialog>
  );
}

/** The glass alert: `ConfirmDialog` under the name an app expects. */
export const AlertDialog = ConfirmDialog;

// ---------------------------------------------------------------------------
// Dropdown and context menus
// ---------------------------------------------------------------------------

function isMenuChecked(item: MenuAction): boolean {
  return Boolean(item.checked);
}

/** One menu row: an icon or a check, the label, the shortcut. The row is a
 * plain menu item (hover/focus tint only — never button chrome); groups are
 * divided by a real MenuSeparator above the row, not a border on the item. */
function MenuActionRow(props: { item: MenuAction }) {
  const item = props.item;
  return (
    <>
      <If when={item.separatorBefore}>
        <MenuSeparator style={{ height: 1, marginVertical: 4, marginHorizontal: 4, backgroundColor: token("border") }} />
      </If>
      <MenuItem
        disabled={item.disabled}
        destructive={item.destructive}
        checked={item.checked}
        onSelect={item.onSelect}
        accessibilityLabel={item.label}
        hoverStyle={hovered()}
        activeStyle={pressed}
        focusStyle={hovered()}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 9,
          height: 32,
          paddingHorizontal: 8,
          ...corners(concentric(R.card, 5)),
          opacity: item.disabled ? 0.38 : 1,
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
        }}
      >
        <View style={{ width: 16, alignItems: "center", justifyContent: "center" }}>
          <If when={isMenuChecked(item)}>
            <Icon name="check" size={13} stroke={2.6} tint={token("popover-foreground")} />
          </If>
          <If when={!isMenuChecked(item) && Boolean(item.icon)}>
            <Icon
              name={item.icon ?? "circle-check"}
              size={15}
              tint={item.destructive ? toneInk("destructive") : token("muted-foreground")}
            />
          </If>
        </View>
        <Text style={{ flex: 1, fontSize: 13, color: item.destructive ? toneInk("destructive") : token("popover-foreground") }}>{item.label}</Text>
        <If when={Boolean(item.shortcut)}>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{item.shortcut ?? ""}</Text>
        </If>
      </MenuItem>
    </>
  );
}

/** The glass popup every menu shares. */
function menuPopupStyle(style?: ViewStyle): ViewStyle {
  return popupSurface({ minWidth: 232, padding: 5, ...(style ?? {}) });
}

/** What `Menu` takes: every `nsh/base` `Menu` prop (`open`/`defaultOpen`,
 * `presentation`, `placement`/`align`/`offset`/`margin`, `trigger`,
 * `children` items, the popup/sheet part props and callbacks) with the kit's
 * Solid Glass popup surface and popup motion underneath the caller's
 * `popupStyle`. `popupStartingStyle`/`popupEndingStyle` default to the shared
 * `POPUP_START`/`POPUP_EXIT` and `backdropStyle` to the kit's backdrop tint. */
export interface MenuProps extends BaseMenuProps {}

/**
 * The native `nsh/base` `Menu` in its Solid Glass popup: the popover pane
 * (`popover()`), the shared popup motion (`popupMotion()` with
 * `POPUP_START`/`POPUP_EXIT`), the `popover` foreground ink and a sheet
 * backdrop tint when the menu presents as a sheet on phones. Placement,
 * focus, keyboard, type-ahead, submenus, sheet presentation and dismissal are
 * all the runtime's; `children` are the runtime's `MenuItem`/`MenuSeparator`/
 * `Submenu` (or the kit's `MenuItem` and `MenuSeparator`, which are the same
 * native parts). `popupStyle` merges over the kit's pane.
 */
export function Menu(props: MenuProps) {
  const popup = (): StyleProp<ViewStyle> => [
    { minWidth: 232, padding: 5 },
    popupSurface(),
    props.popupStyle,
  ];
  return (
    <BaseMenu
      {...props}
      popupStyle={popup()}
      popupStartingStyle={props.popupStartingStyle ?? POPUP_START}
      popupEndingStyle={props.popupEndingStyle ?? POPUP_EXIT}
      backdropStyle={props.backdropStyle ?? backdropStyle()}
    />
  );
}

export interface DropdownMenuProps {
  /** What opens the menu. It keeps its own role, presses and look. */
  trigger: JSX.Element;
  /** The rows; omit and pass `children` to draw custom `MenuItem`s. */
  items?: MenuAction[];
  children?: JSX.Element;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
  placement?: OverlayPlacement;
  align?: OverlayAlign;
  offset?: number;
  /** Extra style for the popup surface. */
  popupStyle?: ViewStyle;
  testID?: string;
}

/** A dropdown menu of the glass kit: trigger, popup motion and glass rows. */
export function DropdownMenu(props: DropdownMenuProps) {
  return (
    <BaseMenu
      trigger={props.trigger}
      open={props.open ?? null}
      defaultOpen={props.defaultOpen}
      onOpenChange={(event) => props.onOpenChange?.(event.open)}
      placement={props.placement}
      align={props.align}
      offset={props.offset}
      testID={props.testID}
      popupStyle={menuPopupStyle(props.popupStyle)}
      popupStartingStyle={POPUP_START}
      popupEndingStyle={POPUP_EXIT}
    >
      <If when={Boolean(props.items)}>
        <Each of={props.items ?? []}>{(item) => <MenuActionRow item={item()} />}</Each>
      </If>
      {props.children}
    </BaseMenu>
  );
}

export interface ContextMenuProps {
  /** What the secondary button (or a held finger) opens the menu on. */
  trigger: JSX.Element;
  items?: MenuAction[];
  children?: JSX.Element;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  offset?: number;
  /** Extra style for the popup surface. */
  popupStyle?: ViewStyle;
  testID?: string;
}

/** The glass context menu: the same rows and pane, opened at the pointer. */
export function ContextMenu(props: ContextMenuProps) {
  return (
    <BaseContextMenu
      trigger={props.trigger}
      open={props.open ?? null}
      onOpenChange={(event) => props.onOpenChange?.(event.open)}
      offset={props.offset}
      testID={props.testID}
      popupStyle={menuPopupStyle({ minWidth: 210, ...(props.popupStyle ?? {}) })}
      popupStartingStyle={POPUP_START}
      popupEndingStyle={POPUP_EXIT}
      backdropStyle={backdropStyle()}
    >
      <If when={Boolean(props.items)}>
        <Each of={props.items ?? []}>{(item) => <MenuActionRow item={item()} />}</Each>
      </If>
      {props.children}
    </BaseContextMenu>
  );
}

// ---------------------------------------------------------------------------
// Sheet
// ---------------------------------------------------------------------------

export interface SheetProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
  /** The edge the panel is on; bottom by default. */
  side?: OverlayPlacement;
  title?: string;
  description?: string;
  icon?: IconName;
  children?: JSX.Element;
  footer?: JSX.Element;
  /** Show the drag handle above the content. */
  grabber?: boolean;
  /** Fill the window: the panel takes the whole window on every side and
   * keeps safe-area insets around its content, plus the desktop title-bar
   * band so the panel clears the window controls. Overrides `width` and the
   * side's own sizing; `side` still picks the edge it animates from. */
  fullscreen?: boolean;
  /** The panel's width on a left or right edge; 360 by default. */
  width?: number;
  /** What the close control is called; "Close" by default. */
  closeLabel?: string;
  /** What screen readers call the sheet; the title by default. */
  accessibilityLabel?: string;
  popupStyle?: ViewStyle;
  backdropStyle?: ViewStyle;
  /** Where the sheet draws (default `"window"`): the native window layer, or
   * `"container"` for an in-tree absolute layer inside the caller's positioned
   * container. Default call sites are unchanged. */
  layer?: DialogLayer;
  testID?: string;
}

/** The sheet's body, a reactive memo once per open for the same reason as `DialogBody`. */
function SheetBody(props: { children?: JSX.Element }) {
  const children = computed(() => props.children);
  return (
    <If when={Boolean(children())}>
      <View style={{ gap: 12 }}>{children()}</View>
    </If>
  );
}

/** The sheet footer, built only while the sheet is open: one memo owns the
 * lazy footer child and the open gate disposes it on close (issue 111). */
function SheetFooter(props: { children?: JSX.Element; fullscreen: () => boolean }) {
  const footer = computed(() => props.children);
  const insets = safeAreaInsets();
  return (
    <If when={Boolean(footer())}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 8,
          padding: 16,
          ...(props.fullscreen()
            ? {
                paddingBottom: 16 + insets().bottom,
                paddingLeft: 16 + insets().left,
                paddingRight: 16 + insets().right,
              }
            : {}),
          borderTopWidth: 1,
          borderTopColor: token("border"),
        }}
      >
        {footer()}
      </View>
    </If>
  );
}

/** The glass pane of the sheet, in the native dialog's full-window layer:
 * the pane owns the header, body and footer, so only the layer positions it. */
function SheetPane(props: {
  side: OverlayPlacement;
  fullscreen: () => boolean;
  width?: number;
  popupStyle?: ViewStyle;
  icon?: IconName;
  title?: string;
  description?: string;
  closeLabel?: string;
  grabber?: boolean;
  onClose: () => void;
  children?: JSX.Element;
  footer?: JSX.Element;
  testID?: string;
  /** The container layer sits inside a host canvas, not the window, so it
   * keeps no desktop title-bar band. */
  insetWindow?: boolean;
  closeRef?: ViewRef | ((node: ViewRef) => void);
}) {
  const horizontal = () => props.side === "left" || props.side === "right";
  const topEdge = () => props.fullscreen() || props.side !== "bottom";
  const insets = safeAreaInsets();
  // The title-bar band sits at the window's top edge: a panel that starts
  // there (fullscreen, top, left or right) clears it, so its header never
  // sits under the traffic lights or the captions (a right panel's Close
  // used to land in the 138 × 44 caption zone; a left panel's icon tile under
  // the traffic lights). A bottom panel sits at the bottom edge and keeps
  // none. Web and terminals report `platform.desktop` true but have no
  // native title bar (`titleBar()` is 0), so only a real desktop OS (macOS,
  // Windows, Linux, not a terminal) carries the band; elsewhere only the
  // safe-area top applies (as before).
  const desktopChrome = platform.desktop && platform.os !== "web" && platform.idiom !== "terminal";
  const topInset = () =>
    props.insetWindow === false
      ? 0
      : sheetWindowInset({
          desktop: desktopChrome,
          titleBarHeight: desktopChrome ? titleBar().height : 0,
          safeTop: insets().top,
          topEdge: topEdge(),
        }).top;
  return (
    <View
      testID={props.testID ? `${props.testID}-panel` : undefined}
      style={{
        ...popover(),
        padding: 0,
        gap: 0,
        ...(props.fullscreen()
          ? { width: "100%", height: "100%", maxWidth: "100%", maxHeight: "100%" }
          : horizontal()
            ? { width: props.width ?? 360, height: "100%" }
            : { width: "100%" }),
        ...(props.popupStyle ?? {}),
      }}
    >
      <If when={Boolean(props.grabber)}>
        <View style={{ paddingVertical: 8, alignItems: "center", justifyContent: "center" }}>
          <View style={{ width: 36, height: 4, ...corners(R.pill), backgroundColor: token("border") }} />
        </View>
      </If>
      <View
        testID={props.testID ? `${props.testID}-body` : undefined}
        style={{
          ...(horizontal() || props.fullscreen() ? { flex: 1 } : {}),
          padding: 20,
          ...(topEdge() ? { paddingTop: 20 + topInset() } : {}),
          ...(props.fullscreen()
            ? {
                paddingBottom: 20 + insets().bottom,
                paddingLeft: 20 + insets().left,
                paddingRight: 20 + insets().right,
              }
            : {}),
          gap: 14,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
          <If when={Boolean(props.icon)}>
            <View style={{ ...control(), width: 30, height: 30, ...corners(concentric(R.card, 4)), alignItems: "center", justifyContent: "center" }}>
              <Icon name={props.icon ?? "panel-bottom"} size={15} tint={token("foreground")} />
            </View>
          </If>
          <View style={{ flex: 1, gap: 2 }}>
            <If when={Boolean(props.title)}>
              <Text style={{ fontSize: 17, fontWeight: "600", letterSpacing: -0.2, color: token("popover-foreground") }}>{props.title ?? ""}</Text>
            </If>
            <If when={Boolean(props.description)}>
              <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{props.description ?? ""}</Text>
            </If>
          </View>
          <CloseButton ref={props.closeRef} label={props.closeLabel ?? "Close"} onPress={props.onClose} />
        </View>
        <SheetBody>{props.children}</SheetBody>
      </View>
      <SheetFooter fullscreen={props.fullscreen}>{props.footer}</SheetFooter>
    </View>
  );
}

/** The `"container"` layer of a sheet: the same Solid Glass pane anchored at
 * its edge inside the nearest positioned ancestor (a canvas or card viewport).
 * Focus enters the header Close, Escape and the backdrop close it; the native
 * layer's focus trap and restore are absent for the same nsh 0.11.1 boundary
 * as `ScopedDialog`. */
function ScopedSheet(props: {
  side: OverlayPlacement;
  fullscreen: boolean;
  width?: number;
  popupStyle?: ViewStyle;
  backdropStyle?: ViewStyle;
  icon?: IconName;
  title?: string;
  description?: string;
  closeLabel?: string;
  accessibilityLabel?: string;
  grabber?: boolean;
  onClose: () => void;
  children?: JSX.Element;
  footer?: JSX.Element;
  testID?: string;
}) {
  let closeRef: ViewRef | null = null;
  const horizontal = () => props.side === "left" || props.side === "right";
  effect(() => {
    closeRef?.focus();
  });
  effect(() => {
    let stop: (() => void) | undefined;
    try {
      stop = keymap.bind("escape", props.onClose);
    } catch {
      // An unavailable binding leaves Escape unbound; the close control and
      // the backdrop still close the sheet.
    }
    return () => stop?.();
  });
  return (
    <View
      testID={props.testID}
      role="dialog"
      accessibilityLabel={props.accessibilityLabel ?? props.title ?? props.closeLabel ?? "Sheet"}
      accessibilityDescription={props.description}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        pointerEvents: "box-none",
        flexDirection: horizontal() ? "row" : "column",
        justifyContent: props.fullscreen || props.side === "left" || props.side === "top" ? "flex-start" : "flex-end",
      }}
    >
      <View
        testID={props.testID ? `${props.testID}-backdrop` : undefined}
        focusable={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onPress={props.onClose}
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, ...backdropStyle(props.backdropStyle) }}
      />
      <SheetPane
        side={props.side}
        fullscreen={() => props.fullscreen}
        width={props.width}
        popupStyle={props.popupStyle}
        icon={props.icon}
        title={props.title}
        description={props.description}
        closeLabel={props.closeLabel}
        grabber={props.grabber}
        onClose={props.onClose}
        testID={props.testID}
        footer={props.footer}
        insetWindow={false}
        closeRef={(node) => {
          closeRef = node;
        }}
      >
        {props.children}
      </SheetPane>
    </View>
  );
}

/**
 * A glass panel at an edge or filling the window, presented on `nsh/base`'s
 * native `Dialog` layer: the platform's own window layer, focus trap, Escape /
 * back / backdrop close and iOS sheet presentation, with the Solid Glass
 * popover pane as the content. Every panel that starts at the window's top
 * edge (fullscreen, top, left and right) clears the desktop native title-bar
 * band (`titleBar().height`, on macOS/Windows/Linux but not web or terminals)
 * as well as the safe area, so its header sits below the traffic lights and
 * caption controls; a bottom panel sits at the bottom edge and keeps none. A
 * fullscreen panel also keeps the bottom/left/right safe insets around its
 * content and footer. Controlled (`open`/`onOpenChange`) and uncontrolled
 * (`defaultOpen`) opening both work. Left, right and top panels fade in;
 * bottom and fullscreen panels use the native slide; the pane carries no CSS
 * popup motion.
 */
export function Sheet(props: SheetProps) {
  const side = (): OverlayPlacement => props.side ?? "bottom";
  const horizontal = () => side() === "left" || side() === "right";
  const fullscreen = () => Boolean(props.fullscreen);
  // `Dialog` reads its children only while shown, and `openState` tracks an
  // uncontrolled sheet's own open state so its Close control and the native
  // close events close it; a controlled `open` stays authoritative.
  const openState = signal(Boolean(props.defaultOpen) || Boolean(props.open));
  const isOpen = () => props.open ?? openState();
  const close = () => {
    if (props.open === undefined) openState.set(false);
    props.onOpenChange?.(false);
  };
  return (
    <If
      when={props.layer === "container"}
      else={
    <BaseDialog
      open={isOpen()}
      onOpenChange={(event) => {
        openState.set(event.open);
        props.onOpenChange?.(event.open);
      }}
      animation={fullscreen() || side() === "bottom" ? "slide" : "fade"}
      role="dialog"
      accessibilityLabel={props.accessibilityLabel ?? props.title ?? props.closeLabel ?? "Sheet"}
      accessibilityDescription={props.description}
      backdropStyle={backdropStyle(props.backdropStyle)}
      backdropTestID={props.testID ? `${props.testID}-backdrop` : undefined}
      testID={props.testID}
      style={{
        width: "100%",
        height: "100%",
        pointerEvents: "box-none",
        flexDirection: horizontal() ? "row" : "column",
        justifyContent: fullscreen() || side() === "left" || side() === "top" ? "flex-start" : "flex-end",
      }}
    >
      <SheetPane
        side={side()}
        fullscreen={fullscreen}
        width={props.width}
        popupStyle={props.popupStyle}
        icon={props.icon}
        title={props.title}
        description={props.description}
        closeLabel={props.closeLabel}
        grabber={props.grabber}
        onClose={close}
        testID={props.testID}
        footer={props.footer}
      >
        {props.children}
      </SheetPane>
    </BaseDialog>
      }
    >
      <If when={isOpen()}>
        <ScopedSheet
          side={side()}
          fullscreen={fullscreen()}
          width={props.width}
          popupStyle={props.popupStyle}
          backdropStyle={props.backdropStyle}
          icon={props.icon}
          title={props.title}
          description={props.description}
          closeLabel={props.closeLabel}
          accessibilityLabel={props.accessibilityLabel}
          grabber={props.grabber}
          onClose={close}
          footer={props.footer}
          testID={props.testID}
        >
          {props.children}
        </ScopedSheet>
      </If>
    </If>
  );
}

// ---------------------------------------------------------------------------
// HoverCard and Tooltip
// ---------------------------------------------------------------------------

export interface HoverCardProps {
  /** Resting the pointer on it (pressing it on touch screens) opens the card. */
  trigger: JSX.Element;
  children?: JSX.Element;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
  placement?: OverlayPlacement;
  align?: OverlayAlign;
  offset?: number;
  /** Milliseconds the pointer rests before it opens; nsh's default is 600. */
  openDelay?: number;
  /** Milliseconds after the pointer leaves both before it closes; nsh's default is 300. */
  closeDelay?: number;
  /** What screen readers call the card. */
  accessibilityLabel?: string;
  popupStyle?: ViewStyle;
  testID?: string;
}

/** A glass preview card, shown next to its trigger with the popup motion. */
export function HoverCard(props: HoverCardProps) {
  return (
    <BaseHoverCard
      trigger={props.trigger}
      open={props.open ?? null}
      defaultOpen={props.defaultOpen}
      onOpenChange={(event) => props.onOpenChange?.(event.open)}
      placement={props.placement}
      align={props.align}
      offset={props.offset}
      openDelay={props.openDelay}
      closeDelay={props.closeDelay}
      testID={props.testID}
      popupStyle={popupSurface({ width: 300, padding: 14, gap: 10, ...(props.popupStyle ?? {}) })}
      popupStartingStyle={POPUP_START}
      popupEndingStyle={POPUP_EXIT}
    >
      <View accessible accessibilityLabel={props.accessibilityLabel} style={{ gap: 10 }}>
        {props.children}
      </View>
    </BaseHoverCard>
  );
}

export interface TooltipProps {
  /** The hint: text, or any element. */
  content: string | JSX.Element;
  /** The element the hint is about; it keeps its own role and presses. */
  children?: JSX.Element;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  placement?: OverlayPlacement;
  align?: OverlayAlign;
  offset?: number;
  /** Milliseconds the pointer rests before the hint shows. */
  delay?: number;
  disabled?: boolean;
  /** What screen readers call the bubble. */
  accessibilityLabel?: string;
  style?: ViewStyle;
  testID?: string;
}

/** A glass hint about the element it wraps. */
export function Tooltip(props: TooltipProps) {
  return (
    <View testID={props.testID}>
      <View
        tooltip={glassTooltipBubble({
          content: props.content,
          accessibilityLabel: props.accessibilityLabel,
          open: props.open,
          onOpenChange: props.onOpenChange,
          placement: props.placement,
          align: props.align,
          offset: props.offset,
          delay: props.delay,
          disabled: props.disabled,
          style: props.style,
        })}
      >
        {props.children}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Command palette
// ---------------------------------------------------------------------------

export interface CommandProps {
  items: CommandAction[];
  placeholder?: string;
  /** Shown while the query matches nothing; "No matching command" by default. */
  emptyText?: string;
  /** Controlled query; omit to let the palette own it. */
  query?: string;
  onQueryChange?: (query: string) => void;
  onSelect?: (item: CommandAction) => void;
  /** Escape with an empty query (the host closes a Dialog around the palette). */
  onCancel?: () => void;
  /** Focus the search field once shown; false by default. */
  autoFocus?: boolean;
  /** A search is under way: the list is busy and the empty state is hidden. */
  loading?: boolean;
  /** What shows before the search field; a search icon by default. */
  searchPrefix?: JSX.Element;
  /** What shows after the search field; the `esc` hint pill by default. */
  searchSuffix?: JSX.Element;
  /** What screen readers call the list; "Commands" by default. */
  accessibilityLabel?: string;
  /** What screen readers call the search field; the list's name by default. */
  searchAccessibilityLabel?: string;
  footer?: JSX.Element;
  width?: number;
  /** Extra style for the glass palette; the surface is included. */
  style?: ViewStyle;
  testID?: string;
}

/** A glass command palette: nsh filters and walks the rows, the kit draws them. */
export function Command(props: CommandProps) {
  // Read props here, in the JSX expressions, so the palette follows new items.
  const asBase = (): CommandItem[] =>
    props.items.map((item) => ({
      id: item.id,
      label: item.label,
      group: item.group,
      keywords: item.keywords,
      shortcut: item.shortcut,
      disabled: item.disabled,
      checked: item.checked,
    }));
  const actionFor = (id: string): CommandAction | undefined => props.items.find((item) => item.id === id);
  return (
    <BaseCommand
      items={asBase()}
      query={props.query}
      onQueryChange={(event) => props.onQueryChange?.(event.query)}
      onSelect={(event) => {
        const action = actionFor(event.id);
        if (action) {
          action.onSelect?.();
          props.onSelect?.(action);
        }
      }}
      autoFocus={props.autoFocus ?? false}
      loading={props.loading ?? false}
      onCancel={() => props.onCancel?.()}
      placeholder={props.placeholder ?? "Search commands…"}
      accessibilityLabel={props.accessibilityLabel ?? "Commands"}
      searchAccessibilityLabel={props.searchAccessibilityLabel}
      testID={props.testID}
      style={[
        popupSurface({
          width: props.width ?? 420,
          maxWidth: "96%",
          padding: 0,
          gap: 0,
          overflow: "hidden",
          ...(props.style ?? {}),
        }),
      ]}
      searchBarStyle={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        height: 44,
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: token("border"),
      }}
      searchStyle={{
        flex: 1,
        height: 42,
        fontSize: 13.5,
        color: token("foreground"),
        placeholderColor: token("muted-foreground"),
        caretColor: token("brand"),
        selectionColor: token("brand-muted"),
      }}
      searchPrefix={props.searchPrefix ?? <Icon name="search" size={15} tint={token("muted-foreground")} />}
      searchSuffix={
        props.searchSuffix ?? (
          <View style={{ ...control(), paddingHorizontal: 6, paddingVertical: 2, ...corners(5) }}>
            <Text style={{ fontSize: 11, fontWeight: "500", color: token("muted-foreground") }}>esc</Text>
          </View>
        )
      }
      listStyle={{ padding: 6, maxHeight: 320 }}
      itemClass="border border-transparent hover:bg-hover-faint focus:bg-glass-state focus:border-glass-state-edge active:opacity-70 disabled:opacity-40"
      itemStyle={{
        ...corners(concentric(R.card, 5)),
        ...motion(MOTION.fast, MOTION.ease, "backgroundColor, boxShadow, opacity"),
      }}
      groupStyle={{ fontSize: 10.5, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground"), paddingHorizontal: 9, paddingTop: 8, paddingBottom: 3 }}
      separatorStyle={{ height: 1, marginVertical: 4, marginHorizontal: 6, backgroundColor: token("border") }}
      empty={
        <View style={{ paddingVertical: 22, alignItems: "center", gap: 5 }}>
          <Icon name="search" size={16} tint={token("muted-foreground")} />
          <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{props.emptyText ?? "No matching command"}</Text>
        </View>
      }
      renderGroup={(group) => (
        <Text style={{ fontSize: 10.5, fontWeight: "600", letterSpacing: 0.5, color: token("muted-foreground") }}>{group.heading}</Text>
      )}
      renderItem={(entry: CommandEntry) => {
        const action = actionFor(entry.id);
        return (
          <View style={{ height: 34, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 9 }}>
            <Icon
              name={action?.icon ?? "circle-check"}
              size={15}
              tint={entry.disabled ? token("muted-foreground") : token("foreground")}
            />
            <Text
              style={{
                flex: 1,
                fontSize: 13,
                color: entry.disabled ? token("muted-foreground") : token("foreground"),
                numberOfLines: 1,
              }}
            >
              {entry.label}
            </Text>
            <If when={Boolean(action?.hint)}>
              <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{action?.hint ?? ""}</Text>
            </If>
            <If when={Boolean(entry.shortcutLabel)}>
              <View style={{ ...control(), paddingHorizontal: 6, paddingVertical: 2, ...corners(5) }}>
                <Text style={{ fontSize: 11, fontWeight: "500", color: token("muted-foreground") }}>{entry.shortcutLabel ?? ""}</Text>
              </View>
            </If>
          </View>
        );
      }}
      footer={props.footer}
    />
  );
}

// ---------------------------------------------------------------------------
// Toasts
// ---------------------------------------------------------------------------

function toastIcon(tone: ToastTone): IconName {
  if (tone === "success") return "circle-check";
  if (tone === "warning") return "triangle-alert";
  if (tone === "error") return "circle-x";
  return "info";
}

function toastTint(tone: ToastTone): string {
  if (tone === "success") return toneInk("success");
  if (tone === "warning") return toneInk("warning");
  if (tone === "error") return toneInk("destructive");
  return toneInk("brand");
}

function isInlineAction(action: ToastAction | undefined): action is { label: string; onPress: () => void } {
  return Boolean(action) && typeof action === "object" && action !== null && "label" in (action as object) && "onPress" in (action as object);
}

export interface ToastCardProps {
  title: string;
  description?: string;
  tone?: ToastTone;
  icon?: IconName;
  /** A small action button, or any element. */
  action?: ToastAction;
  onClose?: () => void;
  /** What the close control is called; "Dismiss" by default. */
  closeLabel?: string;
  /** nsh's lifecycle phase: `"starting"`, `"present"` or `"ending"`. */
  transitionStatus?: "starting" | "present" | "ending";
  /** What screen readers read; the title and description by default. */
  accessibilityLabel?: string;
  testID?: string;
}

/** One glass toast: tone icon, title, description, an optional action and close. */
export function ToastCard(props: ToastCardProps) {
  const tone = props.tone ?? "info";
  const status = props.transitionStatus ?? "present";
  const text = props.description ? `${props.title}. ${props.description}` : props.title;
  // One memo owns the action element; it feeds a guard, an inline/non-inline
  // branch and three reads, which otherwise construct it several times (issue 111).
  const action = computed(() => props.action);
  const inline = computed(() => {
    const value = action();
    return isInlineAction(value) ? value : undefined;
  });
  return (
    <BaseToast
      transitionStatus={status}
      accessibilityLabel={props.accessibilityLabel ?? text}
      onDismissRequest={props.onClose}
      testID={props.testID}
    >
      <View
        style={{
          ...popover(),
          flexDirection: "row",
          alignItems: "flex-start",
          gap: 11,
          padding: 12,
          ...(status === "starting" ? POPUP_START : status === "ending" ? POPUP_EXIT : {}),
          ...popupMotion(),
        }}
      >
        <View
          style={{
            width: 28,
            height: 28,
            alignItems: "center",
            justifyContent: "center",
            ...corners(concentric(R.card, 6)),
            backgroundColor: token("glass-control"),
            boxShadow: `inset 0 1px 0 ${token("glass-control-rim")}, 0 0 0 1px ${token("glass-edge")}`,
          }}
        >
          <Icon name={props.icon ?? toastIcon(tone)} size={16} tint={toastTint(tone)} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 13, fontWeight: "600", color: token("popover-foreground") }}>{props.title}</Text>
          <If when={Boolean(props.description)}>
            <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>{props.description ?? ""}</Text>
          </If>
          <If when={Boolean(action())}>
            <If when={Boolean(inline())}>
              <Button
                accessibilityLabel={inline()?.label ?? "Action"}
                onPress={() => inline()?.onPress()}
                hoverStyle={hovered()}
                activeStyle={{ opacity: 0.7 }}
                style={{
                  alignSelf: "flex-start",
                  marginTop: 4,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  ...corners(concentric(R.control, 4)),
                  ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: "600", color: toneInk("brand") }}>
                  {inline()?.label ?? ""}
                </Text>
              </Button>
            </If>
            <If when={!inline()}>{inline() ? undefined : (action() as JSX.Element)}</If>
          </If>
        </View>
        <CloseButton label={props.closeLabel ?? "Dismiss"} onPress={() => props.onClose?.()} />
      </View>
    </BaseToast>
  );
}

/** The toast alias an app expects (`ToastCard` with the terse name). */
export const Toast = ToastCard;

/**
 * One toast for the data-driven viewport. There is no auto-dismiss timer:
 * `nsh/base`'s toast stack lays toasts out and reports dismissal requests but
 * owns no clock, so the caller removes an item in `onDismiss` (a timer in the
 * caller can do so).
 */
export interface ToastItem {
  /** What identifies it in `onDismiss` and in the list. */
  id: string;
  title: string;
  description?: string;
  tone?: ToastTone;
  icon?: IconName;
  /** A small action button, or any element. */
  action?: ToastAction;
  /** What the close control is called; "Dismiss" by default. */
  closeLabel?: string;
  /** This toast's own close callback, after `ToastViewport.onDismiss`. */
  onClose?: () => void;
}

export interface ToastViewportProps {
  placement?: ToastPlacement;
  /** Escape while the stack holds toasts, as nsh's stack reports it. */
  onCancel?: () => void;
  /** The stack's width; 340 by default. */
  width?: number;
  /** Toasts rendered from data, oldest first. They render before `children`;
   * both forms may coexist. */
  toasts?: readonly ToastItem[];
  /** A toast asked to close: remove `id` from the caller's `toasts`. */
  onDismiss?: (id: string) => void;
  /** Hand-drawn `ToastCard`s, after the data `toasts`. */
  children?: JSX.Element;
  testID?: string;
  style?: ViewStyle;
}

function placementAlignment(placement: ToastPlacement): { alignItems: "flex-start" | "center" | "flex-end"; justifyContent: "flex-start" | "center" | "flex-end"; top: boolean; bottom: boolean } {
  const top = placement.startsWith("top");
  const bottom = placement.startsWith("bottom");
  // `leftCenter` / `rightCenter` name the horizontal edge in the prefix;
  // the top/bottom placements name it in the suffix.
  const isLeft = placement.startsWith("left") || placement.endsWith("Left");
  const isRight = placement.startsWith("right") || placement.endsWith("Right");
  const align = isLeft ? "flex-start" : isRight ? "flex-end" : "center";
  return { alignItems: align, justifyContent: top ? "flex-start" : bottom ? "flex-end" : "center", top, bottom };
}

/** A full-window toast layer: nsh's stack, placed at a safe-area edge. */
export function ToastViewport(props: ToastViewportProps) {
  const insets = safeAreaInsets();
  const placement = () => props.placement ?? "bottomRight";
  const alignment = () => placementAlignment(placement());
  return (
    <View
      testID={props.testID}
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        pointerEvents: "box-none",
        alignItems: alignment().alignItems,
        justifyContent: alignment().justifyContent,
        paddingTop: alignment().top ? 16 + insets().top : 16,
        paddingBottom: alignment().bottom ? 16 + insets().bottom : 16,
        paddingLeft: 16 + insets().left,
        paddingRight: 16 + insets().right,
        ...(props.style ?? {}),
      }}
    >
      <BaseToastStack placement={placement()} onCancel={props.onCancel} style={{ width: props.width ?? 340 }}>
        <Each of={props.toasts ?? []} key={(toast) => toast.id}>
          {(toast) => (
            <ToastCard
              title={toast().title}
              description={toast().description}
              tone={toast().tone}
              icon={toast().icon}
              action={toast().action}
              closeLabel={toast().closeLabel}
              onClose={() => {
                props.onDismiss?.(toast().id);
                toast().onClose?.();
              }}
            />
          )}
        </Each>
        {props.children}
      </BaseToastStack>
    </View>
  );
}

/** The toast layer under the name an app expects. */
export const ToastStack = ToastViewport;

// ---------------------------------------------------------------------------
// MenuSectionHeading
// ---------------------------------------------------------------------------

export interface MenuSectionHeadingProps {
  /** The section's title; rendered as a muted small-caps heading row. */
  label: string;
  style?: TextStyle;
  testID?: string;
}

/** A muted, non-focusable section heading for a `Menu` / `DropdownMenu` /
 * `ContextMenu`'s children: the same small-caps recipe as the kit's Combobox
 * group heading, so a long menu reads in sections without a button-like row. */
export function MenuSectionHeading(props: MenuSectionHeadingProps) {
  return (
    <View testID={props.testID} role="header" accessibilityLevel={3} style={{ paddingHorizontal: 9, paddingTop: 8, paddingBottom: 3 }}>
      <Text
        style={{
          fontSize: 10.5,
          fontWeight: "600",
          letterSpacing: 0.5,
          color: token("muted-foreground"),
          ...(props.style ?? {}),
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}

// Re-export the menu parts so consumers can compose custom menus with the
// same row/separator primitives the kit uses.
export { MenuItem, MenuSeparator };
