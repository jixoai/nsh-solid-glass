// The Solid Glass toolbar and menu-bar kit.
//
// nsh/base's toolbars and menu surfaces are headless: Toolbar, ToolbarGroup and
// ToolbarSeparator own the WAI-ARIA roving focus, the disabled cascade and the
// semantics; MenuBar styles the platform application menu through part classes;
// MenuButton opens the system's own menu; Submenu is a menu level. This module
// gives each its Solid Glass surface from the theme tokens and the shared
// motion vocabulary, so a consumer composes a styled bar instead of redrawing
// the same glass around every run of controls.
//
// The rules kept here, as everywhere in the kit:
// - colours come from `token()` (no hex), surfaces from `../materials`;
// - every radius is a superellipse through `corners()`; a nested one goes
//   through `concentric()`;
// - every state change carries `motion()`;
// - labels arrive as props, never from an i18n module.

import { Text, token, View, type JSX, type ViewStyle } from "nsh";
import {
  MenuBar as BaseMenuBar,
  MenuButton as BaseMenuButton,
  MenuItem as BaseMenuItem,
  Submenu as BaseSubmenu,
  Toolbar as BaseToolbar,
  ToolbarGroup as BaseToolbarGroup,
  ToolbarSeparator as BaseToolbarSeparator,
  type MenuBarProps as BaseMenuBarProps,
  type MenuButtonItem as BaseMenuButtonItem,
  type MenuButtonProps as BaseMenuButtonProps,
  type SubmenuProps as BaseSubmenuProps,
  type ToolbarGroupProps as BaseToolbarGroupProps,
  type ToolbarProps as BaseToolbarProps,
  type ToolbarSeparatorProps as BaseToolbarSeparatorProps,
} from "nsh/base";
import { Icon, type IconName } from "../Icon";
import { control, corners, hovered, pressed, R } from "../materials";
import { concentric, MOTION, motion } from "../motion";

/** The axis a toolbar or one of its groups runs along. */
export type ToolbarAxis = "horizontal" | "vertical";

/** The keyboard ring: an outline, so it never replaces a surface's shadow. */
const focusRing = (): ViewStyle => ({ outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: 1 });

/** The transition every interactive item carries in the bar. */
const interactive = () => motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity");

// ---------------------------------------------------------------------------
// Toolbar, ToolbarGroup and ToolbarSeparator
// ---------------------------------------------------------------------------

export interface ToolbarProps extends Omit<BaseToolbarProps, "style"> {
  /** The items of the bar, laid out along `axis`. */
  children?: JSX.Element;
  /** The direction the bar runs; horizontal by default. */
  axis?: ToolbarAxis;
  /** The bar's surface, over the glass recipe. */
  style?: ViewStyle;
}

/**
 * A bar of controls on one pane of clear glass. nsh/base keeps the keyboard
 * model (one focus stop, arrows, Home/End, Space/Return), the disabled cascade
 * and the toolbar role; the kit adds the surface, the radius and the padding.
 */
export function Toolbar(props: ToolbarProps) {
  return (
    <BaseToolbar
      {...props}
      axis={props.axis}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
      class={props.class}
      classList={props.classList}
      style={[
        control(),
        {
          flexDirection: (props.axis ?? "horizontal") === "vertical" ? "column" : "row",
          alignItems: "center",
          gap: 3,
          padding: 4,
          alignSelf: "flex-start",
          opacity: props.disabled ? 0.55 : 1,
          ...corners(R.control),
          ...interactive(),
        },
        props.style ?? {},
      ]}
    >
      {props.children}
    </BaseToolbar>
  );
}

export interface ToolbarGroupProps extends Omit<BaseToolbarGroupProps, "style"> {
  /** The group's items; the toolbar lays them out along its own axis. */
  children?: JSX.Element;
  /** The direction the group's own pane lays out; match the toolbar's axis. */
  axis?: ToolbarAxis;
  /** The group's surface, over the glass recipe. */
  style?: ViewStyle;
}

/**
 * A run of related items inside a toolbar: one inner pane concentric with the
 * bar's radius. The base group keeps the items part of the toolbar's roving
 * focus, so the bar stays a single focus stop.
 */
export function ToolbarGroup(props: ToolbarGroupProps) {
  return (
    <BaseToolbarGroup
      {...props}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
      class={props.class}
      classList={props.classList}
      style={[
        control(),
        {
          flexDirection: (props.axis ?? "horizontal") === "vertical" ? "column" : "row",
          alignItems: "center",
          gap: 2,
          padding: 2,
          ...corners(concentric(R.control, 2)),
          ...interactive(),
        },
        props.style ?? {},
      ]}
    >
      {props.children}
    </BaseToolbarGroup>
  );
}

export interface ToolbarSeparatorProps extends Omit<BaseToolbarSeparatorProps, "style"> {
  /** A vertical hairline in a horizontal bar (the default), a horizontal one in a vertical bar. */
  orientation?: ToolbarAxis;
  /** The separator's line, over the theme hairline. */
  style?: ViewStyle;
}

/** A hairline between runs: it never takes focus or a press. */
export function ToolbarSeparator(props: ToolbarSeparatorProps) {
  return (
    <BaseToolbarSeparator
      {...props}
      testID={props.testID}
      class={props.class}
      classList={props.classList}
      style={[
        {
          width: (props.orientation ?? "vertical") === "vertical" ? 1 : "100%",
          height: (props.orientation ?? "vertical") === "vertical" ? 20 : 1,
          flexShrink: 0,
          marginHorizontal: (props.orientation ?? "vertical") === "vertical" ? 3 : 0,
          marginVertical: (props.orientation ?? "vertical") === "vertical" ? 0 : 3,
          backgroundColor: token("border"),
          ...motion(MOTION.slow, MOTION.ease, "backgroundColor"),
        },
        props.style ?? {},
      ]}
    />
  );
}

// ---------------------------------------------------------------------------
// MenuBar
// ---------------------------------------------------------------------------

/** The bar's menu titles, the triggers the platform draws. */
const MENU_BAR_TITLE_CLASS =
  "rounded-[8px] corner-squircle px-2.5 py-1 text-[13px] font-medium text-foreground hover:bg-hover aria-expanded:bg-glass-state";

/** Each menu's popup: the Solid Glass popover pane, as classes. */
const MENU_BAR_POPUP_CLASS = "rounded-[14px] corner-squircle border border-border bg-popover p-1.5";

/** A row of a menu (an item, or a submenu's trigger). */
const MENU_BAR_ITEM_CLASS =
  "rounded-[9px] corner-squircle px-2.5 py-1.5 text-[13px] text-foreground hover:bg-hover focus:bg-glass-state disabled:opacity-40";

/** A row's trailing shortcut. */
const MENU_BAR_SHORTCUT_CLASS = "pl-6 text-[11.5px] text-muted-foreground";

/** The check mark before a checked item. */
const MENU_BAR_CHECK_CLASS = "text-[12px] text-foreground";

/** The line between groups of a menu. */
const MENU_BAR_SEPARATOR_CLASS = "mx-1 my-1 h-px bg-border";

/** Everything a MenuBar takes: the host props plus the native part classes. */
export type MenuBarProps = BaseMenuBarProps;

/**
 * The platform application menu as a bar, for a title bar the app draws
 * itself on Windows and Linux. nsh/base keeps the system behaviour (the app
 * menu, its standard Edit/Exit entries, the keyboard); the kit supplies the
 * part classes. On macOS, whose menu bar is the system's, and off the
 * desktops it draws nothing — the runtime decides that, not this wrapper.
 */
export function MenuBar(props: MenuBarProps) {
  return (
    <BaseMenuBar
      {...props}
      titleClass={props.titleClass ?? MENU_BAR_TITLE_CLASS}
      popupClass={props.popupClass ?? MENU_BAR_POPUP_CLASS}
      itemClass={props.itemClass ?? MENU_BAR_ITEM_CLASS}
      shortcutClass={props.shortcutClass ?? MENU_BAR_SHORTCUT_CLASS}
      checkClass={props.checkClass ?? MENU_BAR_CHECK_CLASS}
      separatorClass={props.separatorClass ?? MENU_BAR_SEPARATOR_CLASS}
      style={[{ flexDirection: "row", alignItems: "center", gap: 2 }, props.style ?? {}]}
    />
  );
}

// ---------------------------------------------------------------------------
// MenuButton
// ---------------------------------------------------------------------------

/** One row of a MenuButton's system menu. */
export type MenuButtonItem = BaseMenuButtonItem;

export interface MenuButtonProps extends Omit<BaseMenuButtonProps, "items"> {
  /** The menu's rows, as data; the system draws the menu itself. */
  items?: MenuButtonItem[];
  /** A convenience visible label when no `children` are passed. */
  label?: string;
  /** A leading icon, beside the label. */
  icon?: IconName;
}

/**
 * Content that opens the platform's own menu (UIMenu on iOS, the system popup
 * on Android, the context menu on the desktops). The system owns placement,
 * motion, checks and dismissal; the kit gives the trigger the glass control
 * surface. The web has no system menu for a view, so use `DropdownMenu`
 * there.
 */
export function MenuButton(props: MenuButtonProps) {
  return (
    <BaseMenuButton
      {...props}
      items={props.items}
      title={props.title}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityHint={props.accessibilityHint}
      onSelect={props.onSelect}
      testID={props.testID}
      class={props.class}
      classList={props.classList}
      hoverStyle={props.hoverStyle ?? hovered()}
      activeStyle={props.activeStyle ?? { opacity: 0.78 }}
      disabledStyle={props.disabledStyle ?? { opacity: 0.42 }}
      focusVisibleStyle={props.focusVisibleStyle ?? focusRing()}
      style={[
        control(),
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 7,
          height: 30,
          paddingHorizontal: 10,
          alignSelf: "flex-start",
          ...corners(R.control),
          ...interactive(),
        },
        props.style ?? {},
      ]}
    >
      {props.children ?? (
        <>
          <If when={Boolean(props.icon)}>
            <Icon name={props.icon ?? "chevron-down"} size={14} tint={token("muted-foreground")} />
          </If>
          <If when={Boolean(props.label)}>
            <Text style={{ fontSize: 12.5, fontWeight: "500", color: token("foreground") }}>{props.label ?? ""}</Text>
          </If>
        </>
      )}
    </BaseMenuButton>
  );
}

// ---------------------------------------------------------------------------
// Submenu
// ---------------------------------------------------------------------------

/** The default trigger: a glass menu row with a trailing chevron. */
function submenuTrigger(props: SubmenuProps): JSX.Element {
  return (
    <BaseMenuItem
      disabled={props.disabled}
      accessibilityLabel={props.label}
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
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
      }}
    >
      <If when={Boolean(props.icon)}>
        <Icon name={props.icon ?? "share-2"} size={15} tint={token("muted-foreground")} />
      </If>
      <Text style={{ flex: 1, fontSize: 13, color: token("foreground") }}>{props.label ?? ""}</Text>
      <Icon name="chevron-right" size={13} tint={token("muted-foreground")} />
    </BaseMenuItem>
  );
}

export interface SubmenuProps extends Omit<BaseSubmenuProps, "trigger"> {
  /** The row that opens this level. Without it, a Solid Glass row is drawn from `label` and `icon`. */
  trigger?: JSX.Element;
  /** The default trigger's label. */
  label?: string;
  /** The default trigger's leading icon. */
  icon?: IconName;
}

/**
 * A menu inside a menu. nsh/base owns the hover/press opening, the keyboard
 * (Right/Return/Space opens, Left/Escape/back returns to the trigger), the
 * sheet back row and the controlled `open`; the kit draws the default trigger
 * as a glass row. The level's items inherit the parent menu's popup surface.
 * A caller-supplied `trigger` is passed through untouched so the app can keep
 * its own item shape and semantics.
 */
export function Submenu(props: SubmenuProps) {
  return (
    <BaseSubmenu
      open={props.open}
      disabled={props.disabled}
      offset={props.offset}
      back={props.back}
      onOpenChange={props.onOpenChange}
      testID={props.testID}
      style={props.style}
      class={props.class}
      hoverStyle={props.hoverStyle}
      activeStyle={props.activeStyle}
      focusStyle={props.focusStyle}
      focusVisibleStyle={props.focusVisibleStyle}
      disabledStyle={props.disabledStyle}
      trigger={props.trigger ?? submenuTrigger(props)}
    >
      {props.children}
    </BaseSubmenu>
  );
}
