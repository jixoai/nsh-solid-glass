// Batch 2 layout and navigation wrappers over `nsh/base`: `SplitView`,
// `DockArea`, `NavStack`/`NavPage` (plus `createNavStack`) and a standalone
// `TitleBar`.
//
// `nsh/base` owns the native behaviour — the split view's platform columns,
// the dock area's drags/splits/docks, the navigation stack's routes and
// system headers, and the window title bar's drag/double-click/control
// insets. This module only dresses the surfaces with the Solid Glass
// materials: token fills, `corners()`/`concentric()` radii, `motion()` and
// the `barSurface`/`panel` recipes. No behaviour is reimplemented here.
//
// Rules kept here, as everywhere in the kit:
// - colours come from `token()` and the materials, never hex;
// - every radius is a superellipse through `corners()`; nested panes use
//   `concentric()`;
// - state changes carry `motion()`;
// - copy stays with the app: no i18n import and no visible labels.

import { platform, safeAreaInsets, split, token, type JSX, type ViewStyle } from "nsh";
import { titleBar } from "nsh/desktop";
import {
  DockArea as BaseDockArea,
  NavPage as BaseNavPage,
  NavStack as BaseNavStack,
  SplitView as BaseSplitView,
  TitleBar as BaseTitleBar,
  type DockAreaProps as BaseDockAreaProps,
  type NavPageProps as BaseNavPageProps,
  type NavStackProps as BaseNavStackProps,
  type SplitViewProps as BaseSplitViewProps,
  type TitleBarProps as BaseTitleBarProps,
} from "nsh/base";
import { barSurface, corners, panel, popover, R, toneInk } from "../materials";
import { concentric, MOTION, motion } from "../motion";
import { APP_BAR_HEIGHT, systemGlassAvailable, windowBarHeight } from "../window";

// Re-export the native `createNavStack` and the types a consumer needs.
export { createNavStack } from "nsh/base";
export type {
  ColumnVisibility,
  DockAreaLayout,
  DockAreaRef,
  DockDropIndicator,
  DockInfo,
  DockNode,
  DockPanel,
  DockPanelOptions,
  DockPlacement,
  DockRegion,
  DockTab,
  DockTarget,
  HeaderStyle,
  NavStackChangeEvent,
  NavStackState,
  SplitColumnWidth,
  StatusBar,
  StatusBarForeground,
} from "nsh/base";

// ---------------------------------------------------------------------------
// SplitView
// ---------------------------------------------------------------------------

/** What `SplitView` takes: every `nsh/base` split-view prop (`columnVisibility`,
 * `sidebarWidth`, `contentWidth`, `sidebar`/`content`/`detail` and
 * `onColumnVisibilityChange`) with the kit's surface underneath `style`. */
export type SplitViewProps = BaseSplitViewProps;

function splitViewStyle(): ViewStyle {
  return {
    flex: 1,
    minHeight: 0,
    ...panel(),
    overflow: "hidden",
  };
}

/**
 * Two or three native columns — the sidebar, an optional content column and
 * the detail — each a `NavStack`. `nsh/base` keeps the platform split
 * behaviour (a native `UISplitViewController` on iOS/Catalyst, resizable
 * columns elsewhere, compact collapse on a phone) and the controlled
 * `columnVisibility`; the kit adds the Solid Glass panel surface and
 * continuous corners. `style` overrides the surface; every other prop passes
 * through.
 */
export function SplitView(props: SplitViewProps) {
  return (
    <BaseSplitView
      {...props}
      style={[splitViewStyle(), props.style ?? {}]}
    />
  );
}

// ---------------------------------------------------------------------------
// DockArea
// ---------------------------------------------------------------------------

/** What `DockArea` takes: every `nsh/base` dock prop (`layout`/
 * `defaultLayout`, `panels`, `renderPanel`, `renderTab` and the rest of the
 * part callbacks and callbacks) with the kit's part styles underneath the
 * caller's `*Style` overrides. */
export type DockAreaProps = BaseDockAreaProps;

/** Join class fragments without stray spaces. */
function joinClass(...parts: Array<string | null | undefined>): string | undefined {
  const joined = parts.filter(Boolean).join(" ");
  return joined.length > 0 ? joined : undefined;
}

/** The default tab classes: a glass row whose displayed state uses the one
 * clear-glass selected pane (`selected:` on the group's displayed tab). */
const DOCK_TAB_CLASS =
  "px-2.5 py-1 text-[12.5px] text-muted-foreground hover:bg-hover selected:bg-glass-state selected:text-foreground focus-visible:outline-2 focus-visible:outline-focus-line disabled:opacity-40 rounded-[8px] corner-squircle";

function dockRootStyle(): ViewStyle {
  return { flex: 1, minHeight: 0, ...panel(), overflow: "hidden" };
}

function dockGroupStyle(): ViewStyle {
  return {
    backgroundColor: token("panel"),
    ...corners(concentric(R.card, 1)),
  };
}

function dockTabBarStyle(): ViewStyle {
  return {
    paddingHorizontal: 6,
    paddingVertical: 5,
    backgroundColor: token("hover-faint"),
    borderBottomWidth: 1,
    borderBottomColor: token("border"),
    ...motion(MOTION.slow, MOTION.ease, "backgroundColor, boxShadow"),
  };
}

function dockTabStyle(): ViewStyle {
  return {
    ...corners(concentric(R.card, 6)),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
  };
}

function dockContentStyle(): ViewStyle {
  return { flex: 1, minHeight: 0 };
}

function dockHandleStyle(): ViewStyle {
  return {
    backgroundColor: token("border"),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
  };
}

function dockHandleThumbStyle(): ViewStyle {
  return {
    backgroundColor: token("muted-foreground"),
    opacity: 0.55,
    ...corners(R.pill),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
  };
}

function dockDropIndicatorStyle(): ViewStyle {
  return {
    backgroundColor: token("brand-muted"),
    borderWidth: 1,
    borderColor: toneInk("brand"),
    ...corners(concentric(R.card, 4)),
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
  };
}

function dockDockStyle(): ViewStyle {
  return { backgroundColor: token("background") };
}

function dockDrawerStyle(): ViewStyle {
  return { ...popover() };
}

function dockSheetStyle(): ViewStyle {
  return { ...popover() };
}

function dockBackdropStyle(): ViewStyle {
  return { backgroundColor: token("glass-shade") };
}

/**
 * A native dockable workspace: splits of tab groups in the center, docks on
 * the left, right and bottom edges, tabs dragged between groups, resizable
 * splits and a compact drawer/sheet presentation. `nsh/base` owns the whole
 * interaction, controlled `layout`/`onLayoutChange` and the ref methods; the
 * kit supplies Solid Glass part styles (panel frame, glass tab bar and tab
 * states, hairline handles with pill thumbs, brand-tinted drop indicator,
 * popover pane for docks and compact drawers). Every `<part>Style` prop the
 * caller passes is merged over the kit's recipe; `tabClass` is merged with
 * the kit's tab classes.
 */
export function DockArea(props: DockAreaProps) {
  return (
    <BaseDockArea
      {...props}
      style={[dockRootStyle(), props.style ?? {}]}
      groupStyle={[dockGroupStyle(), props.groupStyle ?? {}]}
      tabBarStyle={[dockTabBarStyle(), props.tabBarStyle ?? {}]}
      tabStyle={[dockTabStyle(), props.tabStyle ?? {}]}
      contentStyle={[dockContentStyle(), props.contentStyle ?? {}]}
      handleStyle={[dockHandleStyle(), props.handleStyle ?? {}]}
      handleThumbStyle={[dockHandleThumbStyle(), props.handleThumbStyle ?? {}]}
      dropIndicatorStyle={[dockDropIndicatorStyle(), props.dropIndicatorStyle ?? {}]}
      dockStyle={[dockDockStyle(), props.dockStyle ?? {}]}
      drawerStyle={[dockDrawerStyle(), props.drawerStyle ?? {}]}
      sheetStyle={[dockSheetStyle(), props.sheetStyle ?? {}]}
      backdropStyle={[dockBackdropStyle(), props.backdropStyle ?? {}]}
      tabClass={joinClass(DOCK_TAB_CLASS, props.tabClass)}
    />
  );
}

// ---------------------------------------------------------------------------
// NavStack and NavPage
// ---------------------------------------------------------------------------

/** What `NavStack` takes: the native routes/state props plus `style`/`class`
 * for the stack surface. */
export type NavStackProps<R> = BaseNavStackProps<R>;

/** What `NavPage` takes: the native page props (desktop `header`,
 * iOS/Android `headerLeft`/`headerRight`/`headerTitle`/`headerStyle`/
 * `headerClass`, system header options and callbacks) with the kit's page
 * surface underneath `style`. */
export type NavPageProps = BaseNavPageProps;

function navStackStyle(): ViewStyle {
  return {
    flex: 1,
    minHeight: 0,
    backgroundColor: token("background"),
    ...motion(MOTION.slow, MOTION.ease, "backgroundColor"),
  };
}

function navPageStyle(): ViewStyle {
  return {
    flex: 1,
    minHeight: 0,
    backgroundColor: token("background"),
    ...motion(MOTION.slow, MOTION.ease, "backgroundColor"),
  };
}

function navPageHeaderStyle() {
  return {
    backgroundColor: token("background"),
    color: token("foreground"),
    tintColor: token("foreground"),
  };
}

/**
 * A native navigation stack: UINavigationController on iOS (swipe back,
 * native header), a stack with a toolbar and predictive back on Android, and
 * on the desktops and web the app's own headers. `state` comes from
 * `createNavStack(routes)` and routes/push/pop/replace/removal semantics stay
 * the runtime's; the kit adds the Solid Glass page background and transition
 * on the stack container. `style` overrides the surface.
 */
export function NavStack<R>(props: NavStackProps<R>) {
  return (
    <BaseNavStack
      {...props}
      style={[navStackStyle(), props.style]}
    />
  );
}

/**
 * One page of a `NavStack`: its desktop `header` and the system header
 * options (iOS, Android). `nsh/base` owns the page transition, dismiss/back
 * callbacks and system header; the kit applies the Solid Glass page surface
 * (`style`) and token-coloured default system header colours (`headerStyle`),
 * while every header prop (`header`, `headerLeft`, `headerRight`,
 * `headerTitle`, `headerClass`, `headerStyle`, …) passes through — a caller's
 * `headerStyle` overrides the default.
 *
 * Official back contract (`https://nsh.dev/docs/navigation/`), passed straight
 * through to `nsh/base` with no wrapper override:
 * - `popOnBack` — a reactive boolean prop (default `true`), decided natively:
 *   while false a back press keeps the route on the stack (it is the prop, not
 *   a returning callback, because the main thread never waits for app code).
 * - `onBackPress` — reports every back press whether or not `popOnBack` let it
 *   pop (count attempts, or react to a blocked press).
 * - `onDismiss` — fires after the route is removed from the stack.
 * - `popOnSwipe` — the interactive swipe gesture only.
 * Desktop and web draw the app-owned `header` slot: the app renders a back
 * control calling `state.pop()` there. iOS and Android draw the system header's
 * own back button (`headerBackVisible` / `headerBackTitle`, with `headerLeft` /
 * `headerRight` / `headerTitle` / `headerStyle` for the rest).
 */
export function NavPage(props: NavPageProps) {
  return (
    <BaseNavPage
      {...props}
      headerStyle={{ ...navPageHeaderStyle(), ...(props.headerStyle ?? {}) }}
      style={[navPageStyle(), props.style]}
    />
  );
}

// ---------------------------------------------------------------------------
// TitleBar
// ---------------------------------------------------------------------------

export interface TitleBarProps extends BaseTitleBarProps {
  /** Force the token-fill fallback instead of the native window material
   * (a GPUI or embedded host with no system material); defaults to the
   * runtime's `systemGlassAvailable(platform.os)` and terminal check. */
  nativeGlass?: boolean;
}

function titleBarStyle(height: number): ViewStyle {
  return {
    height,
    ...barSurface("bottom"),
  };
}

/**
 * A standalone Solid Glass window title bar over `nsh/base` `TitleBar`.
 * The runtime owns window drag, double-click, traffic-light/caption control
 * padding and full-screen reflow; this wrapper adds the shell's bar surface
 * (the `barSurface("bottom")` fill, blur and hairline on the fallback
 * backends, the native title-bar material on macOS/Windows/iOS where the
 * platform has one) and the shell's bar height (`windowBarHeight`, or
 * `APP_BAR_HEIGHT + safeAreaInsets().top` off the desktops). Children are
 * laid out in the bar's row as the runtime lays them out. `style` overrides
 * the bar's own style.
 *
 * The bar height is snapshotted once in the body (`barHeightInitial`) outside
 * the style binding: a reactive style patch on the native `TitleBar` host
 * drops nested Rust-component button presses (nsh 0.10.x, issue #141), and
 * `titleBar()` is a reactive memo that settles after mount. A post-mount
 * change in the system title-bar area (macOS full screen) or in the top safe
 * area (a rotation) is therefore not followed by this height; the runtime's
 * own `TitleBar` still reflows its control padding.
 */
const TITLEBAR_OWN_PROPS = ["children", "nativeGlass", "style", "macos", "windows", "ios"] as const;

export function TitleBar(props: TitleBarProps) {
  const native = () => props.nativeGlass ?? (platform.idiom !== "terminal" && systemGlassAvailable(platform.os));
  const [, rest] = split(props, TITLEBAR_OWN_PROPS);
  // The bar height snapshot (see the JSDoc above; issue #141).
  const barHeightInitial =
    platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, safeAreaInsets()().top);
  const barHeight = () => barHeightInitial;
  return (
    <BaseTitleBar
      {...rest}
      style={[titleBarStyle(barHeight()), props.style ?? {}]}
      macos={props.macos ?? (native() ? { backdrop: { material: "titlebar", blending: "withinWindow" } } : undefined)}
      windows={props.windows ?? (native() ? { backdrop: { material: "blur" } } : undefined)}
      ios={props.ios ?? (native() ? { backdropMaterial: "thick" } : undefined)}
    >
      {props.children}
    </BaseTitleBar>
  );
}
