// The public layout: the native window shell a consumer app starts from.
//
// `AppShell` draws the hidden-title-bar window chrome — a full-width native
// `TitleBar`, a rail that collapses to icons or a drawer, one scrolling content
// region and a glass status dock with a progressive ramp — from caller-owned
// slots. It knows nothing about this demo: import it through `src/sg/index.ts`,
// pass nav items and content, and platform material, safe areas, ambient light
// and the width breakpoints are handled here.
//
// Reactivity: this component body runs once. Everything that can change is
// read where it is used — `props.activeId` in the title and item bindings, the
// window size inside `mode()`, tokens inside style objects. A consumer passes
// a getter (`activeId={route()}`) and the layout follows it.

import { colorScheme, effect, horizontalSizeClass, platform, safeAreaInsets, Scroll, setColorScheme, signal, Text, token, View, windowSize, type JSX } from "nsh";
import { Popover, TitleBar } from "nsh/base";
import { titleBar } from "nsh/desktop";
import { Icon, type IconName } from "./Icon";
import { GlassMark } from "./brand";
import { PageStack } from "./page-transition";
import { Btn, Chip, Dot } from "./ui";
import { BLUR, barSurface, corners, FLOATING_COMPACT_INSET, FLOATING_INSET, FLOATING_PANEL_GAP, floatingChrome, floatingPanel, floatingSurface, popover } from "./materials";
import { backdropBlurAvailable, buildRows, clampSidebarBlurHeight, nativeMode, ProgressiveBlur, sidebarRampFor, type PBMode, type SidebarBlur } from "./progressive-blur";
import { POPUP_EXIT, POPUP_START, popupMotion } from "./motion";
import { APP_BAR_HEIGHT, DOCK_HEIGHT, DOCK_RAMP_HEIGHT, RAIL_COMPACT_BREAKPOINT, RAIL_DRAWER_WIDTH, contentPaddingFor, railModeFor, railWidthFor, systemGlassAvailable, windowBarHeight } from "./window";

/** One navigation entry: the id the caller routes on, plus its rail row. */
export type ShellItem = {
  id: string;
  title: string;
  icon: IconName;
  group: string;
  detail?: string;
  badge?: string;
  /** A trailing count (a mailbox's unread messages), shown in `NativeShell`. */
  count?: number | string;
};

/** The rail and header brand: a name, an optional subtitle, and a mark. With
 * neither `logo` nor `glyph`, the layout renders `GlassMark` (the icon SVG); a `logo` replaces
 * it, and `glyph` keeps the older letter-tile fallback for consumers that
 * still pass one. */
export type ShellBrand = {
  name: string;
  subtitle?: string;
  glyph?: string;
  logo?: JSX.Element;
};

/** The shell's own control labels: defaults are English; a localized app passes
 * its translations through `labels`. */
export type ShellLabels = {
  collapseSidebar: string;
  expandSidebar: string;
  openMenu: string;
  closeMenu: string;
  light: string;
  dark: string;
  switchToLight: string;
  switchToDark: string;
  more: string;
  moreToolbarActions: string;
  allPages: string;
  close: string;
};

export const DEFAULT_SHELL_LABELS: ShellLabels = {
  collapseSidebar: "Collapse sidebar",
  expandSidebar: "Expand sidebar",
  openMenu: "Open menu",
  closeMenu: "Close menu",
  light: "Light",
  dark: "Dark",
  switchToLight: "Switch to light appearance",
  switchToDark: "Switch to dark appearance",
  more: "More",
  moreToolbarActions: "More toolbar actions",
  allPages: "All pages",
  close: "Close",
};

/** The two ends of the status dock; the layout appends the rail-mode readout. */
export type ShellStatus = {
  left?: JSX.Element;
  right?: JSX.Element;
};

/** One rail group: its items in input order. */
export type ShellGroup = {
  group: string;
  items: ShellItem[];
};

/** Optional app-drawn panes inside the floating content card. Both slots are
 * absent by default; each mounts only on a desktop at or above
 * `collapseBelow`, and unmounts below it so the page takes the space back. */
export type FloatingPanels = {
  /** A bottom row inside the card (a timeline, a player, a log). */
  bottom?: JSX.Element;
  /** A right column inside the card (inspector, details, canvas tools). */
  right?: JSX.Element;
  /** The bottom row's height in points. Default 200. */
  bottomHeight?: number;
  /** The right column's width in points. Default 300. */
  rightWidth?: number;
  /** The window width, in points, below which both panels unmount. Default 1100. */
  collapseBelow?: number;
};

/** What `AppShell` takes. Every slot is optional except the nav contract. */
export type AppShellProps = {
  /** Nav items; groups are derived in first-seen order. */
  items: readonly ShellItem[];
  /** The active item id. Pass a getter (`activeId={route()}`) to follow routes. */
  activeId: string;
  /** Called with an item id when a rail row is pressed. */
  onNavigate: (id: string) => void;
  /** Brand name/subtitle/mark. Defaults to the theme's own name and glyph. */
  brand?: ShellBrand;
  /** Header title; defaults to the active item's title. */
  title?: string;
  /** Header subtitle; defaults to the active item's detail. */
  subtitle?: string;
  /** Header content shown at the right on every width. */
  headerActions?: JSX.Element;
  /** Header content (version/runtime chips) shown before the actions in the
   * full rail; in compact/drawer modes the layout exposes it from the rail
   * footer's info popover instead of dropping it. */
  headerMeta?: JSX.Element;
  /** Content mode. `"padded"` (default) keeps the scrolling, padded, width-capped
   * page area. `"fullBleed"` gives the page the content region edge-to-edge:
   * no outer Scroll, no page padding and no `contentMaxWidth` cap; the page
   * fills the full width and height (safe-area sides/bottom remain) and owns
   * its own scrolling. Works in classic and `floatingCanvas` (inside the card).
   * `NativeShell.contentMode` uses `"scroll" | "fill"` for the same fill branch. */
  contentMode?: "padded" | "fullBleed";
  /** Optional top-bar slot for a page-level toolbar or tab strip (e.g.
   * `PanelTabs parts="strip"`). A function receives the active page id. It
   * renders inside the native `TitleBar`, so window drag, traffic-light and
   * caption-button insets, and safe areas stay intact. */
  topBar?: JSX.Element | ((activeId: string) => JSX.Element);
  /** Where `topBar` sits relative to the title: `"center"` (default) keeps
   * title/subtitle and gives the slot the flexible center; `"replaceTitle"`
   * replaces the title/subtitle block. On narrow widths (below the compact-rail
   * breakpoint) or a compact size class, title/subtitle give way to the slot. */
  topBarPlacement?: "center" | "replaceTitle";
  /** The page content: inside the padded scroll/width cap, or filling the
   * content region with `contentMode="fullBleed"`. */
  children?: JSX.Element;
  /** Renders a page by id for the route transition: the layout keeps the
   * leaving page for its BlurOut and the entering one for its BlurIn. With it,
   * `children` is ignored for the page body. */
  renderPage?: (id: string) => JSX.Element;
  /** Status dock, left side. Defaults to a status dot and the page title. */
  statusLeft?: JSX.Element;
  /** Status dock, right side; the rail-mode readout follows it. */
  statusRight?: JSX.Element;
  /** Show the bottom status dock and its progressive ramp. Default true. */
  showStatusDock?: boolean;
  /** Extra rail content above the collapse and appearance controls. */
  railFooter?: JSX.Element;
  /** A language control shown in the rail footer (e.g. `LanguageSwitcher`). */
  languageControl?: JSX.Element;
  /** Built-in sun/moon appearance toggle in the rail footer. Default true. */
  appearanceToggle?: boolean;
  /** Called after the built-in appearance toggle switches, with the scheme it
   * switched to. Persist it here; the toggle still calls `setColorScheme`.
   * Default behavior is unchanged when omitted. */
  onAppearanceChange?: (scheme: "light" | "dark") => void;
  /** Localized labels for the shell's own controls. Defaults to English. */
  labels?: Partial<ShellLabels>;
  /** The three radial light pools behind the layout. Default true. */
  ambientLight?: boolean;
  /** The content column's maximum width in points. Default 1120. */
  contentMaxWidth?: number;
  /** Override system material detection (e.g. a GPUI embed reports its host OS
   * but draws no material). Default: platform.idiom !== "terminal" &&
   * systemGlassAvailable(platform.os). */
  nativeGlass?: boolean;
  /** The sidebar/rail edge blur: bottom ramp depth and top ramp minimum in
   * points, clamped 8-48; the top ramp is at least the overlaid header height. `"auto"` (default) mounts a ramp only while
   * the nav overflows: bottom at the top, both mid-scroll, top at the end.
   * `"always"` draws both ramps whenever the sidebar has content; `"off"`
   * removes the ramps and the measurement. */
  sidebarBlur?: SidebarBlur;
  /** Ramp depth in points, clamped to 8–48. Default 18. */
  sidebarBlurHeight?: number;
  /** Native masked blur or the opaque fallback, shared by the sidebar ramps
   * and the dock/status edge ramp. Default `nativeMode()`; a GPUI embed passes
   * `"fallback"` because it reports its host OS. */
  sidebarBlurMode?: PBMode;
  /** Start with the rail collapsed to icons. Default false: the rail starts
   * pinned in full mode (and still follows the width/drawer breakpoints). */
  defaultCollapsed?: boolean;
  /** Called when the rail's pinned state toggles (collapse or expand), with
   * the new collapsed state. Drawer open/close toggles are not reported. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Draw the one-chrome + one-floating-card language instead of the classic
   * full-width bar, rail and content regions. Default false: the classic
   * structure, fills and testIDs stay exactly as they were. */
  floatingCanvas?: boolean;
  /** Optional right column and bottom row inside the floating card. They only
   * mount on a desktop at or above their `collapseBelow`; absent by default. */
  floatingPanels?: FloatingPanels;
};

/** Group items in first-seen order; a group's items keep their input order. */
export function groupItems(items: readonly ShellItem[]): ShellGroup[] {
  const groups: ShellGroup[] = [];
  for (const item of items) {
    const group = groups.find((candidate) => candidate.group === item.group);
    if (group) group.items.push(item);
    else groups.push({ group: item.group, items: [item] });
  }
  return groups;
}

const DEFAULT_BRAND: ShellBrand = { name: "Solid Glass" };

// The rail's brand header floats over the scrolling nav. Every height is fixed
// so the overlay and the scroll content's top clearance cannot drift apart:
// the panel padding is part of the header because the overlay starts at the
// panel's top edge (the root carries no top padding), then the brand row, then
// the gap the panel used to put before the nav.
const RAIL_BRAND_PAD_TOP = 6;
const RAIL_BRAND_PAD_BOTTOM = 12;
const RAIL_BRAND_FULL_CONTENT = 28;
const RAIL_BRAND_COMPACT_CONTENT = 26;
const RAIL_HEADER_GAP = 4;
const railPanelPadding = (full: boolean) => (full ? 12 : 8);
const railBrandHeight = (full: boolean) => RAIL_BRAND_PAD_TOP + (full ? RAIL_BRAND_FULL_CONTENT : RAIL_BRAND_COMPACT_CONTENT) + RAIL_BRAND_PAD_BOTTOM;
const railHeaderHeight = (full: boolean) => railPanelPadding(full) + railBrandHeight(full) + RAIL_HEADER_GAP;

/**
 * The native window: a hidden system title bar (`nsh.json`), the app's top row
 * drawn with `nsh/base` `TitleBar`, a rail that collapses to icons or a drawer,
 * one scrolling content region, and a glass dock the content passes under. The
 * platform material is applied per view; where a backend has none the Solid
 * Glass surfaces stay opaque and readable.
 */
export function AppShell(props: AppShellProps) {
  const pinned = signal(!(props.defaultCollapsed ?? false));
  const drawer = signal(false);
  // Sidebar nav measurements: the Scroll viewport, the nav content and the
  // current offset. They exist even when blur is off; `off` short-circuits the
  // handlers so no work happens.
  const sidebarViewport = signal(0);
  const sidebarContent = signal(0);
  const sidebarOffset = signal(0);
  // The content Scroll's vertical offset, read by PageStack when a navigation
  // starts so the outgoing clone stays anchored where the page sat.
  const contentOffsetY = signal(0);
  type ScrollHandle = { scrollTo(options: { x?: number; y?: number; animated?: boolean }): void };
  let contentScroll: ScrollHandle | null = null;

  // A new page starts at its top: the content scroll belongs to the shell, so
  // it would otherwise keep the previous page's offset. The reset runs after
  // the new page is laid out, which is what clamps a stale offset. Reading
  // `props.activeId` here subscribes the effect when the consumer passes a
  // getter.
  effect(() => {
    props.activeId;
    setTimeout(() => contentScroll?.scrollTo({ y: 0, animated: false }), 0);
  });

  const mode = () => railModeFor(windowSize().width, horizontalSizeClass(), pinned());
  const isDrawer = () => mode() === "drawer";
  const fullRail = () => mode() === "full";
  const insets = safeAreaInsets();
  // The platform draws the rail's glass where it has a material; the app fill
  // and blur are the fallback for backends without one. A terminal reports the
  // machine's OS but draws cells, so it always takes the fallback.
  const nativeGlass = props.nativeGlass ?? (platform.idiom !== "terminal" && systemGlassAvailable(platform.os));
  const barHeight = () =>
    platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, insets().top);

  // The floating canvas: one chrome layer owns the window material, the top
  // bar and rail draw no fill over it, and one card carries the page. The
  // classic branch below is untouched when the prop is absent/false.
  const floating = () => props.floatingCanvas === true;
  const floatingInset = () =>
    windowSize().width < RAIL_COMPACT_BREAKPOINT || horizontalSizeClass() === "compact" ? FLOATING_COMPACT_INSET : FLOATING_INSET;
  // The card clears the chrome by the inset on top/left/right; the dock and
  // scroll already reserve `insets().bottom`, so bottom padding stays the
  // floating inset without double-counting the safe area.
  const floatingPadding = () => ({
    paddingTop: floatingInset(),
    paddingBottom: floatingInset(),
    paddingLeft: floatingInset() + (isDrawer() ? insets().left : 0),
    paddingRight: floatingInset() + insets().right,
  });
  const panels = () => props.floatingPanels;
  const panelsShown = () => floating() && platform.desktop && windowSize().width >= (panels()?.collapseBelow ?? 1100);
  const bottomPanel = () => (panelsShown() ? panels()?.bottom : undefined);
  const rightPanel = () => (panelsShown() ? panels()?.right : undefined);
  const bottomHeight = () => panels()?.bottomHeight ?? 200;
  const rightWidth = () => panels()?.rightWidth ?? 300;
  // Native platforms keep the system material alone. A backend without one
  // paints a 78% token tint + blur; Linux/GTK, a terminal and an explicit
  // `nativeGlass={false}` (a GPUI/embedded host) get the opaque tint instead,
  // because a transparent window or backdrop blur there would be a lie.
  const chromeStyle = () => {
    if (nativeGlass) return platform.os === "ios" ? { backdropFilter: BLUR.pane } : {};
    if (props.nativeGlass === false || platform.idiom === "terminal" || !backdropBlurAvailable()) return floatingChrome(true);
    return floatingChrome();
  };

  const items = () => props.items;
  const brand = () => props.brand ?? DEFAULT_BRAND;
  const activeItem = () => items().find((item) => item.id === props.activeId);
  const title = () => props.title ?? activeItem()?.title ?? "";
  const subtitle = () => props.subtitle ?? activeItem()?.detail ?? "";
  const status = (): ShellStatus => ({ left: props.statusLeft, right: props.statusRight });
  const label = <K extends keyof ShellLabels>(key: K): string => props.labels?.[key] ?? DEFAULT_SHELL_LABELS[key];
  const showDock = () => props.showStatusDock ?? true;
  const appearanceOn = () => props.appearanceToggle ?? true;
  const ambientOn = () => props.ambientLight ?? true;
  const maxWidth = () => props.contentMaxWidth ?? 1120;

  // Sidebar edge blur. `auto` follows the measured nav; `always` needs no
  // measurement but shares the same path; `off` returns no ramps.
  const sidebarBlurSetting = () => props.sidebarBlur ?? "auto";
  const sidebarBlurHeight = () => clampSidebarBlurHeight(props.sidebarBlurHeight);
  // The effective ramp mode is shared by the sidebar ramps and the dock edge
  // ramp: an explicit `sidebarBlurMode` wins, otherwise the backend decides.
  const rampMode = (): PBMode =>
    props.sidebarBlurMode === "fallback" ? "fallback" : props.sidebarBlurMode === "blur" ? "blur" : nativeMode();
  const sidebarRamps = () =>
    sidebarRampFor({
      mode: sidebarBlurSetting(),
      offsetY: sidebarOffset(),
      contentHeight: sidebarContent(),
      viewportHeight: sidebarViewport(),
    });
  // Three layers, matching the tightened dock and phone ramps.
  // The opaque fallback equals the sidebar fill composited over the page
  // background: the same tint at the edge, without a translucent hole text
  // could show through where no blur is drawn.
  const sidebarFallbackTint = () =>
    `color-mix(in oklab, ${token("foreground")} ${colorScheme() === "dark" ? 6 : 4}%, ${token("background")})`;
  const sidebarRampRows = (dir: "top" | "bottom") => () =>
    buildRows({ count: 3, maxBlur: Math.min(2, Math.max(1, sidebarBlurHeight() / 9)), dir, mode: rampMode(), tint: sidebarFallbackTint() });
  // A rail mounted at a new mode or a drawer opening starts at the top of its
  // own scroll; clearing the offset stops a stale one from lighting the top
  // ramp before the new Scroll reports. Content/viewport stay measured for the
  // shared nav; onLayout replaces them for the new sidebar.
  let sidebarKey = "";
  effect(() => {
    const next = `${mode()}:${drawer()}`;
    if (next === sidebarKey) return;
    sidebarKey = next;
    sidebarOffset.set(0);
  });

  const go = (id: string) => {
    props.onNavigate(id);
    drawer.set(false);
  };
  const toggleRail = () => {
    if (isDrawer()) {
      drawer.set(!drawer());
    } else {
      const next = !pinned();
      pinned.set(next);
      props.onCollapsedChange?.(!next);
    }
  };
  // The built-in toggle switches the scheme as before, then reports the new
  // value so the consumer can persist it.
  const toggleAppearance = () => {
    const next = colorScheme() === "dark" ? "light" : "dark";
    setColorScheme(next);
    props.onAppearanceChange?.(next);
  };

  const brandMark = (size: number) => {
    if (brand().logo) return brand().logo;
    if (brand().glyph) {
      return (
        <View
          style={{
            width: size,
            height: size,
            ...corners(Math.round(size * 0.3)),
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: token("primary"),
            boxShadow: `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}`,
          }}
        >
          <Text style={{ fontSize: Math.round(size * 0.5), fontWeight: "800", color: token("primary-foreground") }}>{brand().glyph}</Text>
        </View>
      );
    }
    return <GlassMark size={size} testID="sg-brand-mark" />;
  };

  const navItem = (item: () => ShellItem, full: () => boolean) => {
    const active = () => props.activeId === item().id;
    return (
      <Btn
        kind="ghost"
        selected={active()}
        onPress={() => go(item().id)}
        accessibilityLabel={item().title}
        style={{
          width: "100%",
          justifyContent: full() ? "flex-start" : "center",
          gap: 9,
          paddingHorizontal: full() ? 9 : 0,
          paddingVertical: 7,
          ...corners(8),
        }}
      >
        <Icon name={item().icon} size={15} tint={active() ? token("foreground") : token("muted-foreground")} />
        <If when={full()}>
          <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 }}>
            <Text style={{ fontSize: 13, fontWeight: active() ? "600" : "450", color: active() ? token("foreground") : token("muted-foreground") }}>
              {item().title}
            </Text>
            <View style={{ flex: 1 }} />
            <If when={Boolean(item().badge)}>
              <Chip label={item().badge ?? ""} tone="secondary" />
            </If>
          </View>
        </If>
      </Btn>
    );
  };

  const navList = (full: () => boolean) => (
    <View style={{ gap: 14, paddingBottom: 12 }}>
      <Each of={groupItems(items())} key={(group) => group.group}>
        {(group) => (
          <View style={{ gap: 2 }}>
            <If when={full()}>
              <Text style={{ fontSize: 10, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground"), paddingHorizontal: 9, paddingBottom: 4 }}>
                {group().group.toUpperCase()}
              </Text>
            </If>
            <Each of={group().items} key={(item) => item.id}>
              {(item) => navItem(item, full)}
            </Each>
          </View>
        )}
      </Each>
    </View>
  );

  // The nav scroll has two identities: with blur off it mounts no measurement
  // handlers at all, so toggling the mode back on remounts it and measures the
  // current content instead of trusting a stale height.
  const sidebarNavScroll = (full: () => boolean, inDrawer: boolean, measure: boolean) => (
    <Scroll
      testID={inDrawer ? "sg-shell-drawer-nav" : "sg-shell-rail-nav"}
      onLayout={
        measure
          ? (event) => {
              const height = event.bounds.size.height;
              if (height !== sidebarViewport()) sidebarViewport.set(height);
            }
          : undefined
      }
      onScroll={
        measure
          ? (event) => {
              if (event.size.height !== sidebarViewport()) sidebarViewport.set(event.size.height);
              if (event.contentSize.height !== sidebarContent()) sidebarContent.set(event.contentSize.height);
              const offset = Math.max(0, event.offset.y);
              if (offset !== sidebarOffset()) sidebarOffset.set(offset);
            }
          : undefined
      }
      style={{ flex: 1 }}
    >
      <View
        style={{
          // The panel's own padding moves into the scroll content, the
          // overlaid header and the footer, so the edge ramps span the
          // panel's true left/right edges instead of stopping at the padding.
          paddingTop: railHeaderHeight(full()),
          paddingLeft: railPanelPadding(full()) + (inDrawer ? 0 : insets().left),
          paddingRight: railPanelPadding(full()),
        }}
        onLayout={
          measure
            ? (event) => {
                const height = event.bounds.size.height;
                if (height !== sidebarContent()) sidebarContent.set(height);
              }
            : undefined
        }
      >
        {navList(full)}
      </View>
    </Scroll>
  );

  const brandRow = (full: () => boolean) => (
    <View
      style={{
        height: railBrandHeight(full()),
        boxSizing: "border-box",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: full() ? "flex-start" : "center",
        gap: 9,
        paddingHorizontal: full() ? 7 : 0,
        paddingTop: RAIL_BRAND_PAD_TOP,
        paddingBottom: RAIL_BRAND_PAD_BOTTOM,
        pointerEvents: "none",
      }}
    >
      {brandMark(26)}
      <If when={full()}>
        <View style={{ gap: 0 }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: token("foreground"), numberOfLines: 1 }}>{brand().name}</Text>
          <If when={Boolean(brand().subtitle)}>
            <Text style={{ fontSize: 10, color: token("muted-foreground"), numberOfLines: 1 }}>{brand().subtitle ?? ""}</Text>
          </If>
        </View>
      </If>
    </View>
  );

  const appearanceButton = (full: () => boolean) => (
    <Btn
      kind="ghost"
      size="sm"
      icon={colorScheme() === "dark" ? "sun" : "moon"}
      accessibilityLabel={colorScheme() === "dark" ? label("switchToLight") : label("switchToDark")}
      label={full() ? (colorScheme() === "dark" ? label("light") : label("dark")) : undefined}
      onPress={toggleAppearance}
    />
  );

  // The header's meta (version/runtime chips) is only in the bar while the
  // full rail is shown. Compact and drawer widths keep the same information
  // one press away from the rail footer instead of dropping it.
  const metaPopover = () => (
    <Popover
      placement="top"
      align="start"
      popupStyle={{ ...popover(), ...popupMotion(), padding: 10, maxWidth: 250 }}
      popupStartingStyle={POPUP_START}
      popupEndingStyle={POPUP_EXIT}
      trigger={<Btn kind="ghost" size="sm" icon="info" accessibilityLabel={label("moreToolbarActions")} />}
    >
      <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>{props.headerMeta}</View>
    </Popover>
  );

  const railFooter = (full: () => boolean, inDrawer: boolean) => (
    <View
      testID={inDrawer ? "sg-shell-drawer-footer" : "sg-shell-rail-footer"}
      style={{
        gap: 6,
        paddingTop: 10,
        // The footer carries the panel's side and bottom pad now that the
        // panel itself has none, so the ramps can reach the edge.
        paddingLeft: railPanelPadding(full()) + (inDrawer ? 0 : insets().left),
        paddingRight: railPanelPadding(full()),
        paddingBottom: railPanelPadding(full()),
        borderTopWidth: floating() ? 0 : 1,
        borderTopColor: token("border"),
      }}
    >
      {props.railFooter}
      <If when={(inDrawer || !full()) && Boolean(props.headerMeta)}>
        <View style={{ width: "100%", alignItems: full() ? "flex-start" : "center" }}>{metaPopover()}</View>
      </If>
      <View style={{ flexDirection: full() ? "row" : "column", alignItems: "center", gap: 6, width: "100%" }}>
        <If when={!inDrawer}>
          <Btn
            kind="ghost"
            size="sm"
            icon="panel-left"
            accessibilityLabel={isDrawer() ? label("openMenu") : full() ? label("collapseSidebar") : label("expandSidebar")}
            selected={!full()}
            onPress={toggleRail}
            style={full() ? undefined : { width: "100%" }}
          />
        </If>
        <If when={full() && Boolean(props.languageControl)}>{props.languageControl}</If>
        <If when={!full() && Boolean(props.languageControl)}>
          <View style={{ width: "100%", alignItems: "center" }}>{props.languageControl}</View>
        </If>
        <If when={appearanceOn() && full()}>{appearanceButton(full)}</If>
        <If when={appearanceOn() && !full()}>
          <View style={{ width: "100%", alignItems: "center" }}>{appearanceButton(full)}</View>
        </If>
      </View>
    </View>
  );

  // The brand header is an absolute overlay above the scroll, anchored at the
  // panel's top edge so scrolled rows pass beneath it and the top edge ramp.
  const railHeader = (full: () => boolean, inDrawer: boolean) => (
    <View
      testID={inDrawer ? "sg-shell-drawer-header" : "sg-shell-rail-header"}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1,
        pointerEvents: "box-none",
        height: railHeaderHeight(full()),
        boxSizing: "border-box",
        paddingTop: railPanelPadding(full()),
        // The overlay spans the panel's true edge; its content keeps the pad
        // the panel used to carry so the brand row sits where it did.
        paddingLeft: railPanelPadding(full()) + (inDrawer ? 0 : insets().left),
        paddingRight: railPanelPadding(full()),
        paddingBottom: RAIL_HEADER_GAP,
      }}
    >
      {brandRow(full)}
    </View>
  );

  const railPanel = (full: () => boolean, inDrawer = false) => (
    <View
      testID={inDrawer ? "sg-shell-drawer" : "sg-shell-rail"}
      macos={floating() && !inDrawer ? undefined : { backdrop: { material: "sidebar", blending: inDrawer ? "withinWindow" : "behindWindow" } }}
      windows={floating() && !inDrawer ? undefined : { backdrop: { material: "blur" } }}
      ios={floating() && !inDrawer ? undefined : { backdropMaterial: "regular" }}
      style={{
        width: inDrawer ? RAIL_DRAWER_WIDTH : railWidthFor(mode()) + insets().left,
        ...(inDrawer ? { flex: 1 } : {}),
        // No panel padding: the header overlay, the nav content and the
        // footer carry it, so the edge ramps and their clipped blur reach the
        // panel's true edges. The scroll also reaches the panel's top edge;
        // the overlay header covers the top inset instead.
        gap: 4,
        // On macOS/Windows/iOS the system material is the sidebar; an app fill
        // or blur over it would hide exactly what the platform drew. Elsewhere
        // the token fill and blur keep the rail readable. On the floating
        // canvas the chrome layer already carries the material, so the docked
        // rail adds no fill of its own; a drawer keeps its material because it
        // floats over the card.
        // iOS needs a positive blur radius beside `backdropMaterial` to draw
        // the system material; macOS/Windows use the backdrop prop alone.
        ...(floating() && !inDrawer
          ? {}
          : nativeGlass
            ? platform.os === "ios"
              ? { backdropFilter: BLUR.pane }
              : {}
            : { backgroundColor: token("sidebar"), backdropFilter: BLUR.pane }),
        boxShadow: floating() && !inDrawer ? undefined : `inset -1px 0 0 ${token("sidebar-border")}, inset 0 1px 0 ${token("glass-inner")}`,
      }}
    >
      <View style={{ flex: 1, minHeight: 0, position: "relative" }}>
        {railHeader(full, inDrawer)}
        <If when={sidebarBlurSetting() === "off"}>{sidebarNavScroll(full, inDrawer, false)}</If>
        <If when={sidebarBlurSetting() !== "off"}>{sidebarNavScroll(full, inDrawer, true)}</If>
        <If when={sidebarRamps().top}>
          <ProgressiveBlur
            testID="sg-sidebar-blur-top"
            rows={sidebarRampRows("top")}
            style={{ top: 0, left: 0, right: 0, height: Math.max(sidebarBlurHeight(), railHeaderHeight(full())) }}
          />
        </If>
        <If when={sidebarRamps().bottom}>
          <ProgressiveBlur
            testID="sg-sidebar-blur-bottom"
            rows={sidebarRampRows("bottom")}
            style={{ bottom: 0, left: 0, right: 0, height: sidebarBlurHeight() }}
          />
        </If>
      </View>
      {railFooter(full, inDrawer)}
    </View>
  );

  const fullBleed = () => props.contentMode === "fullBleed";
  const hasTopBar = () => props.topBar !== undefined && props.topBar !== null;
  const topBarSlot = () => {
    const slot = props.topBar;
    if (slot === undefined || slot === null) return undefined;
    return typeof slot === "function" ? slot(props.activeId) : slot;
  };
  const narrowBar = () =>
    windowSize().width < RAIL_COMPACT_BREAKPOINT || horizontalSizeClass() === "compact";
  const titleShown = () =>
    // With a top-bar slot, title/subtitle only keep their room on a wide
    // window; narrow/drawer widths give the whole bar to the slot. A wide
    // window with a deliberately collapsed rail still has room for the title.
    hasTopBar() ? props.topBarPlacement !== "replaceTitle" && !narrowBar() : true;

  const barContent = (
    <View
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingLeft: 12 + insets().left,
        paddingRight: 12 + insets().right,
        paddingTop: platform.idiom === "terminal" ? 0 : insets().top,
      }}
    >
      <Btn
        kind="ghost"
        size="sm"
        icon="panel-left"
        selected={drawer()}
        accessibilityLabel={isDrawer() ? (drawer() ? label("closeMenu") : label("openMenu")) : pinned() ? label("collapseSidebar") : label("expandSidebar")}
        onPress={toggleRail}
      />
      {/* The bar carries the brand only when no rail is visible: the rail's
          own brand row owns it in full and compact modes, and the open drawer
          owns it in drawer mode. One brand per screen. */}
      <If when={isDrawer() && !drawer()}>
        <View testID="sg-bar-brand" style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
          {brandMark(24)}
          {/* The drawer names the app when it opens; on a phone the bar keeps
              only the mark so the page title owns the rest of the width. */}
        </View>
        <View style={{ width: 1, height: 18, backgroundColor: token("border"), marginHorizontal: 2 }} />
      </If>
      <If when={titleShown()}>
        <View
          style={{
            ...(hasTopBar() ? { flexShrink: 1, maxWidth: 220 } : { flex: 1 }),
            gap: 1,
            minWidth: 0,
          }}
        >
          <Text testID="sg-shell-title" role="header" style={{ fontSize: 13, fontWeight: "600", color: token("foreground"), numberOfLines: 1 }}>
            {title()}
          </Text>
          <If when={!isDrawer() && Boolean(subtitle())}>
            <Text testID="sg-shell-subtitle" style={{ fontSize: 10.5, color: token("muted-foreground"), numberOfLines: 1 }}>
              {subtitle()}
            </Text>
          </If>
        </View>
      </If>
      <If when={hasTopBar()}>
        <View testID="sg-shell-topbar" style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 8 }}>
          {topBarSlot()}
        </View>
      </If>
      <If when={fullRail()}>{props.headerMeta}</If>
      {props.headerActions}
    </View>
  );

  const barStyle = () => ({
    height: barHeight(),
    // The floating canvas reads the top bar as part of the chrome: no app
    // fill or shadow of its own, only the card below it floats.
    ...(floating()
      ? {}
      : {
          backgroundColor: barSurface("bottom").backgroundColor,
          backdropFilter: BLUR.pane,
          boxShadow: barSurface("bottom").boxShadow,
        }),
  });

  // The page area shared by both branches: ambient light, the one scroll, the
  // page stack and the status dock/ramp. The classic branch wraps it in the
  // opaque content column; the floating branch puts it inside the card.
  const contentBody = (
    <>
      {/* Ambient light: three radial pools over the content background. */}
      <If when={ambientOn()}>
        <>
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 8% 0%, ${token("light-1")}, transparent 62%)` }} />
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 96% 2%, ${token("light-2")}, transparent 60%)` }} />
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 52% 100%, ${token("light-3")}, transparent 62%)` }} />
        </>
      </If>
      <If when={fullBleed()}>
        <View
          testID="sg-shell-fullbleed"
          style={{
            flex: 1,
            minHeight: 0,
            minWidth: 0,
            flexDirection: "column",
            overflow: "hidden",
            // No page padding/width cap/outer Scroll: the page owns the full
            // content region. Keep the shell's safe-area sides and bottom so
            // notched hosts stay readable; inside the floating card the outer
            // inset owns the sides and only the bottom safe area remains.
            paddingLeft: floating() ? 0 : isDrawer() ? insets().left : 0,
            paddingRight: floating() ? 0 : insets().right,
            paddingBottom: insets().bottom,
          }}
        >
          <PageStack fill activeId={props.activeId} renderPage={props.renderPage}>{props.children}</PageStack>
        </View>
      </If>
      <If when={!fullBleed()}>
        <Scroll
          testID="sg-shell-scroll"
          ref={(node) => { contentScroll = node as unknown as ScrollHandle; }}
          onScroll={(event) => contentOffsetY.set(Math.max(0, event.offset.y))}
          style={{ flex: 1 }}
        >
          <View
            style={{
              // The docked rail already carries the left inset; the content
              // column carries the right one, and both in drawer mode. Inside
              // the floating card the outer inset owns the safe areas, so the
              // inner padding is reduced by that inset to keep the same page
              // grid (and full width on phones) as the classic layout.
              paddingLeft: (floating() ? contentPaddingFor(mode()) - floatingInset() : contentPaddingFor(mode())) + (!floating() && isDrawer() ? insets().left : 0),
              paddingRight: (floating() ? contentPaddingFor(mode()) - floatingInset() : contentPaddingFor(mode())) + (floating() ? 0 : insets().right),
              paddingTop: 22,
              paddingBottom: (showDock() ? DOCK_HEIGHT + DOCK_RAMP_HEIGHT : 0) + insets().bottom,
              alignItems: "center",
            }}
          >
            <View style={{ width: "100%", maxWidth: maxWidth() }}>
              <PageStack activeId={props.activeId} renderPage={props.renderPage} scrollY={contentOffsetY()}>{props.children}</PageStack>
            </View>
          </View>
        </Scroll>
      </If>

      {/* Content scrolls under the glass dock; the ramp softens the seam. */}
      <If when={showDock()}>
        <>
          <ProgressiveBlur
            testID="sg-shell-dock-ramp"
            rows={() => buildRows({ count: 3, maxBlur: 2, dir: "bottom", mode: rampMode() })}
            style={{ position: "absolute", left: 0, right: 0, bottom: DOCK_HEIGHT + insets().bottom, height: DOCK_RAMP_HEIGHT }}
          />
          <View
            testID="sg-shell-dock"
            macos={{ backdrop: { material: "hudWindow", blending: "withinWindow" } }}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: DOCK_HEIGHT + insets().bottom,
              paddingBottom: insets().bottom,
              // Inside the floating card the outer inset already respects the
              // side safe areas; the dock adds no second side inset there.
              paddingLeft: 14 + (!floating() && isDrawer() ? insets().left : 0),
              paddingRight: 14 + (floating() ? 0 : insets().right),
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              ...barSurface("top"),
            }}
          >
            {status().left ?? (
              <>
                <Dot tone="ok" />
                <Text style={{ fontSize: 10.5, color: token("muted-foreground"), numberOfLines: 1 }}>{title()}</Text>
              </>
            )}
            <View style={{ flex: 1 }} />
            {status().right}
            <If when={Boolean(status().right)}>
              <View style={{ width: 1, height: 14, backgroundColor: token("border") }} />
            </If>
            <Text style={{ fontSize: 10.5, color: token("muted-foreground"), numberOfLines: 1 }}>{mode()}</Text>
          </View>
        </>
      </If>
    </>
  );

  return (
    <View testID="sg-shell" style={{ flex: 1, backgroundColor: nativeGlass ? undefined : token("background") }}>
      <View style={{ flex: 1, flexDirection: "column" }}>
        <If when={floating()}>
          <View
            testID="sg-shell-chrome"
            style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none", ...chromeStyle() }}
            macos={nativeGlass ? { backdrop: { material: "sidebar", blending: "behindWindow" } } : undefined}
            windows={nativeGlass ? { backdrop: { material: "blur" } } : undefined}
            ios={nativeGlass ? { backdropMaterial: "regular" } : undefined}
          />
        </If>
        {platform.idiom === "terminal" ? (
          <View testID="sg-shell-bar" style={barStyle()}>{barContent}</View>
        ) : (
          <TitleBar
            testID="sg-shell-bar"
            style={barStyle()}
            macos={floating() ? undefined : { backdrop: { material: "titlebar", blending: "withinWindow" } }}
            windows={floating() ? undefined : { backdrop: { material: "blur" } }}
            ios={floating() ? undefined : { backdropMaterial: "thick" }}
          >
            {barContent}
          </TitleBar>
        )}

        <View style={{ flex: 1, flexDirection: "row", minHeight: 0 }}>
          <If when={!isDrawer()}>{railPanel(fullRail)}</If>

          <If when={floating()}>
            <View style={{ flex: 1, minWidth: 0, ...floatingPadding() }}>
              <View
                testID="sg-shell-canvas"
                style={{ flex: 1, minHeight: 0, flexDirection: "row", overflow: "hidden", ...floatingSurface() }}
              >
                <View style={{ flex: 1, minWidth: 0, flexDirection: "column" }}>
                  <View style={{ flex: 1, minHeight: 0 }}>{contentBody}</View>
                  <If when={Boolean(bottomPanel())}>
                    <View
                      testID="sg-shell-panel-bottom"
                      style={{ height: bottomHeight(), flexShrink: 0, margin: FLOATING_PANEL_GAP, overflow: "hidden", ...floatingPanel() }}
                    >
                      <Scroll style={{ flex: 1 }}>
                        <View style={{ padding: 12 }}>{bottomPanel()}</View>
                      </Scroll>
                    </View>
                  </If>
                </View>
                <If when={Boolean(rightPanel())}>
                  <View
                    testID="sg-shell-panel-right"
                    style={{ width: rightWidth(), flexShrink: 0, margin: FLOATING_PANEL_GAP, overflow: "hidden", ...floatingPanel() }}
                  >
                    <Scroll style={{ flex: 1 }}>
                      <View style={{ padding: 12 }}>{rightPanel()}</View>
                    </Scroll>
                  </View>
                </If>
              </View>
            </View>
          </If>

          <If when={!floating()}>
            <View testID="sg-shell-content" style={{ flex: 1, minWidth: 0, backgroundColor: token("background") }}>
              {contentBody}
            </View>
          </If>
        </View>

        {/* The drawer: the same rail, over the content, with a press-away scrim. */}
        <If when={isDrawer() && drawer()}>
          <View style={{ position: "absolute", top: barHeight(), left: 0, right: 0, bottom: 0, flexDirection: "row" }}>
            <View
              style={{
                // A landscape notch sits over the drawer's edge: widen the
                // band and pad the content clear of it.
                width: RAIL_DRAWER_WIDTH + insets().left,
                paddingLeft: insets().left,
                paddingBottom: insets().bottom,
                // The drawer's own pane is transparent on native glass: the
                // rail inside carries the material. The fallback keeps the
                // token fill so the drawer stays readable over the page.
                ...(nativeGlass ? {} : { backgroundColor: token("sidebar") }),
                boxShadow: `inset -1px 0 0 ${token("sidebar-border")}, 8px 0 30px -16px ${token("glass-shade")}`,
              }}
            >
              <View style={{ flex: 1 }}>{railPanel(() => true, true)}</View>
            </View>
            <View
              onPress={() => drawer.set(false)}
              style={{ flex: 1, backgroundColor: `color-mix(in oklab, ${token("background")} 62%, transparent)` }}
            />
          </View>
        </If>
      </View>
    </View>
  );
}
