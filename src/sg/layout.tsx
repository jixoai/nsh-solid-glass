// The public layout: the native window shell a consumer app starts from.
//
// `AppShell` draws the hidden-title-bar window chrome — a full-width native
// `TitleBar`, a rail that collapses to icons or a drawer, one scrolling content
// region and a glass status dock with a progressive ramp — from caller-owned
// slots. It knows nothing about this demo: import it through `src/sg/index.ts`,
// pass nav items and content, and platform material, safe areas, ambient light
// and the width breakpoints are handled here.
//
// Shared behavior (nav contract, labels, selected pane, brand mark, appearance
// controls, sidebar scroll measurement + edge ramps, floating-canvas frame +
// panels, content scroll + `PageStack` + ambient light, status primitives) lives
// in `src/sg/shell-core.tsx`; this file owns the Glass Shell skin only.
//
// Reactivity: this component body runs once. Everything that can change is
// read where it is used — `props.activeId` in the title and item bindings, the
// window size inside `mode()`, tokens inside style objects. A consumer passes
// a getter (`activeId={route()}`) and the layout follows it.

import { effect, horizontalSizeClass, platform, safeAreaInsets, Scroll, signal, Text, token, View, windowSize, type JSX } from "nsh";
import { Popover, TitleBar } from "nsh/base";
import { titleBar, windowState } from "nsh/desktop";
import { BackHandler } from "nsh/mobile";
import { Icon } from "./Icon";
import { Btn, Chip } from "./ui";
import { liveBlurBlocked, surfaceStyle } from "./blur-gate";
import { groundedSurface } from "./ground";
import { BLUR, barSurface, corners, floatingWindowChrome, popover } from "./materials";
import { POPUP_EXIT, POPUP_START, popupMotion } from "./motion";
import { buildRows, EdgeFade, type PBMode, type SidebarBlur } from "./progressive-blur";
import { APP_BAR_HEIGHT, DOCK_HEIGHT, DOCK_RAMP_HEIGHT, RAIL_COMPACT_BREAKPOINT, RAIL_DRAWER_WIDTH, appWindowControls, contentPaddingFor, railModeFor, railWidthFor, windowBarHeight } from "./window";
import {
  AmbientLight,
  DEFAULT_BRAND,
  FilledContent,
  FloatingCard,
  FloatingChromeLayer,
  PagedContent,
  ShellAppearanceButton,
  ShellBrandBlock,
  SidebarBlurRamps,
  WindowCaptionControls,
  StatusDock,
  chromeWindowsBlur,
  floatingInsetFor,
  floatingPaddingFor,
  groupItems,
  micaWindow,
  nativeSidebarTint,
  resolveNativeGlass,
  shellBrandMode,
  shellLabel,
  shellToggleAppearance,
  sidebarBlurCapable,
  useContentScroll,
  useFloatingPanels,
  useSidebarBlur,
  type FloatingPanels,
  type ShellBrand,
  type ShellBrandMode,
  type ShellContentMode,
  type ShellGroup,
  type ShellItem,
  type ShellLabels,
  type ShellStatus,
} from "./shell-core";

export { DEFAULT_BRAND_MODE, DEFAULT_SHELL_LABELS, groupItems, shellBrandMode } from "./shell-core";
export type { FloatingPanels, ShellBrand, ShellBrandMode, ShellContentMode, ShellGroup, ShellItem, ShellLabels, ShellStatus } from "./shell-core";

/** What `AppShell` takes. Every slot is optional except the nav contract. */
export type AppShellProps = {
  /** Nav items; groups are derived in first-seen order. */
  items: readonly ShellItem[];
  /** The active item id. Pass a getter (`activeId={route()}`) to follow routes. */
  activeId: string;
  /** Called with an item id when a rail row is pressed. */
  onNavigate: (id: string) => void;
  /** Intent preload: called with an item id when a rail/drawer row is hovered
   * (`onMouseEnter`) or takes keyboard focus (`onFocusIn`). The app owns the
   * effect (e.g. lazily loading the page chunk); the look and behaviour are
   * unchanged when omitted. */
  onItemIntent?: (id: string) => void;
  /** App-level back routing (Android's back button/gesture via `nsh/mobile`'s
   * `BackHandler`; the desktops' back action) for flat in-shell routing: this
   * runs at press time (so a closure over signals follows its state) and
   * returns `true` to handle the press (e.g. step your own in-page history) or
   * `false` to fall through to nsh's default back (the top navigation stack
   * pops, else the app exits; nsh 0.12.0's regression `longbridge/nsh#9242` —
   * a listener returning false suppresses the stack pop — is tracked upstream;
   * pinned 0.11.1 falls through normally). Page-level back interception belongs
   * to `NavPage`'s official contract (`popOnBack`/`onBackPress`/`onDismiss`,
   * see `https://nsh.dev/docs/navigation/`), not to this prop. The shell
   * registers its listener only while it may take the press — its drawer is
   * open or `onBack` is provided — so the Android predictive-back preview and
   * nsh's default back are untouched when neither applies (newest listeners
   * run first; iOS keeps listeners but never calls them on a device). An open
   * drawer is closed by the shell first and returns handled without calling
   * this callback. */
  onBack?: () => boolean;
  /** Brand name/subtitle/mark. Defaults to the theme's own name and glyph. */
  brand?: ShellBrand;
  /** How the brand block in the top bar draws: `"none"` draws no brand at all
   * (only the functional controls), `"logo"` the mark only, `"full"` (default)
   * the mark with the name and subtitle. A compact bar (drawer width / compact
   * size class) shrinks `"full"` to the mark only so the title keeps its room.
   * The brand always lives in the top bar — never in the rail body. */
  brandMode?: ShellBrandMode;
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
   * page area. `"fill"` gives the page the content region edge-to-edge: no
   * outer Scroll, no page padding and no `contentMaxWidth` cap; the page fills
   * the full width and height (safe-area sides/bottom remain) and owns its own
   * scrolling. Works in classic and `floatingCanvas` (inside the card). */
  contentMode?: ShellContentMode;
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
  /** Content placed before the title in the bar (e.g. back/forward controls). */
  toolbarLeading?: JSX.Element;
  /** The page content: inside the padded scroll/width cap, or filling the
   * content region with `contentMode="fill"`. */
  children?: JSX.Element;
  /** Renders a page by id for the route transition: the layout keeps the
   * leaving page for its BlurOut and the entering one for its BlurIn. With it,
   * `children` is ignored for the page body. */
  renderPage?: (id: string) => JSX.Element;
  /** Status bar, left slot. Defaults to a status dot and the page title. */
  statusLeft?: JSX.Element;
  /** Status bar, right slot; the rail-mode readout follows it. */
  statusRight?: JSX.Element;
  /** Show the bottom status bar (the 34 pt glass dock + ramp). Default true. */
  showStatusBar?: boolean;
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
  /** Immersive list edges (`edgeFade`, Owner 2026-12-31): when true, the
   * scrolling nav viewport wears a vertical `maskImage` fade (`edgeFadeMask`)
   * whose edges melt into the background — the bottom edge while content
   * continues past the viewport, the top edge once content has left the top
   * edge, both mid-scroll. Independent of `sidebarBlur`: with
   * `sidebarBlur="off"` the mask still applies (the layout measures the nav
   * for it). nsh 0.11.1's source draws `maskImage` on macOS, iOS, Windows,
   * Linux/GTK and the web; Android's encoder includes it (no Android host run
   * here); GPUI drops `maskImage` (documented boundary). A fitting nav draws
   * no mask. Default false (look unchanged when omitted). */
  edgeFade?: boolean;
  /** A 25 pt search box at the top of the rail (the full rail and the drawer)
   * in its overlay header. The brand lives in the top bar, not above the search. */
  sidebarSearch?: JSX.Element;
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
  /** How the chrome gets its window material on Windows. `"blur"` (default)
   * draws the per-view Windows host blur behind each chrome surface; `"window"`
   * uses the window's own system backdrop (Windows 11 Mica: an opaque framed
   * `<Window>` / `nsh.json.window` with `transparent: false`, `backdrop:
   * "window"` and a hidden title bar) — the floating chrome layer (if any),
   * the classic title bar and the docked rail all paint the 40%
   * `floatingWindowChrome()` wash with no per-view blur, and a drawer over the
   * page gets an opaque readable fill. Other platforms, `nativeGlass={false}`
   * and the default are unchanged. */
  windowBackdrop?: "blur" | "window";
};

// The rail's optional search row floats over the scrolling nav. The brand now
// lives in the top bar, so the overlay header carries only the search row;
// every height is fixed so the overlay and the scroll content's top clearance
// cannot drift apart: the panel padding is part of the header because the
// overlay starts at the panel's top edge (the root carries no top padding),
// then the optional search row, plus the gap the panel used to put before the
// nav. Without a search the overlay is just the padding and gap, and the top
// ramp still covers the header height function.
const RAIL_HEADER_PAD_TOP = 6;
const RAIL_HEADER_GAP = 4;
const RAIL_SEARCH_HEIGHT = 25;
const RAIL_SEARCH_GAP = 4;
const RAIL_SEARCH_MARGIN_BOTTOM = 4;
const railPanelPadding = (full: boolean) => (full ? 12 : 8);
const railHeaderHeight = (full: boolean, withSearch = false) =>
  railPanelPadding(full) + (withSearch ? RAIL_HEADER_PAD_TOP + RAIL_SEARCH_HEIGHT + RAIL_SEARCH_MARGIN_BOTTOM : 0) + RAIL_HEADER_GAP;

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
  const scroll = useContentScroll(() => props.activeId);

  const mode = () => railModeFor(windowSize().width, horizontalSizeClass(), pinned());
  const isDrawer = () => mode() === "drawer";
  const fullRail = () => mode() === "full";
  const insets = safeAreaInsets();
  // The platform draws the rail's glass where it has a material; the app fill
  // and blur are the fallback for backends without one. A terminal reports the
  // machine's OS but draws cells, so it always takes the fallback.
  const nativeGlass = resolveNativeGlass(props.nativeGlass);
  // A non-native drawer floats over the page (not the window): its token fill
  // plus blur lets the page show through and its layers read grey. It paints
  // one opaque readable fill (the same tint the Mica drawer uses) with no
  // backdrop blur and no edge ramps; native materials and Mica are unchanged.
  const drawerOpaque = () => !nativeGlass;
  // Windows 11 Mica: the window's own material is behind the client area, so
  // no per-view `windows={{ backdrop: { material: "blur" } }}` may paint and
  // the chrome/navigation surfaces wear the 40% wash instead of a fill.
  const mica = () => micaWindow(nativeGlass, props.windowBackdrop);
  // The bar height is snapshotted once in the body, outside every style
  // function: `titleBar()` is a reactive `nsh/desktop` memo that settles after
  // mount, and a reactive style patch on the native `TitleBar` host drops press
  // handling for every nested Rust-component button in its slots (nsh 0.10.x,
  // issue #141). Trade-off: a post-mount change in the system title-bar area
  // (macOS full screen) or in the safe-area top (a rotation) is not followed by
  // this height; the native `TitleBar` still reflows its own control insets.
  // All shells and the kit TitleBar share the `barHeightInitial` name for the
  // contract gate.
  const barHeightInitial =
    platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, insets().top);
  const barHeight = () => barHeightInitial;
  // A frameless Windows window (a transparent window: nsh draws no caption
  // strip and `titleBar()` reports zeros) needs the app to draw its three
  // caption buttons with `desktop={{ windowControl }}` (the system still
  // hit-tests and performs them). Framed hidden-title-bar windows (Mica) keep
  // the runtime's captions through `titleBar().right`.
  const caption = () =>
    appWindowControls({
      os: platform.os,
      desktop: platform.desktop,
      idiom: platform.idiom,
      nativeRight: platform.desktop ? titleBar().right : 0,
      fullScreen: windowState()?.mode === "fullScreen",
    });

  // The floating canvas: one chrome layer owns the window material, the top
  // bar and rail draw no fill over it, and one card carries the page. The
  // classic branch below is untouched when the prop is absent/false.
  const floating = () => props.floatingCanvas === true;
  const floatingInset = () =>
    floatingInsetFor(windowSize().width < RAIL_COMPACT_BREAKPOINT || horizontalSizeClass() === "compact");
  // The card clears the chrome by the inset on top/left/right; the dock and
  // scroll already reserve `insets().bottom`, so bottom padding stays the
  // floating inset without double-counting the safe area.
  const floatingPadding = () =>
    floatingPaddingFor(floatingInset(), {
      leftExtra: isDrawer() ? insets().left : 0,
      rightInset: insets().right,
    });
  const panels = useFloatingPanels(floating, () => props.floatingPanels);

  const items = () => props.items;
  const brand = () => props.brand ?? DEFAULT_BRAND;
  const activeItem = () => items().find((item) => item.id === props.activeId);
  const title = () => props.title ?? activeItem()?.title ?? "";
  const subtitle = () => props.subtitle ?? activeItem()?.detail ?? "";
  const status = (): ShellStatus => ({ left: props.statusLeft, right: props.statusRight });
  const label = <K extends keyof ShellLabels>(key: K): string => shellLabel(props.labels, key);
  const showDock = () => props.showStatusBar ?? true;
  const appearanceOn = () => props.appearanceToggle ?? true;
  const ambientOn = () => props.ambientLight ?? true;
  const maxWidth = () => props.contentMaxWidth ?? 1120;

  // Sidebar edge blur. `auto` follows the measured nav; `always` needs no
  // measurement but shares the same path; `off` returns no ramps. An opaque
  // fallback drawer has no blur or ramps to draw, so it takes `off` (no
  // measurement handlers, no stacks).
  const blur = useSidebarBlur({
    sidebarBlur: () => (isDrawer() && drawer() && drawerOpaque() ? "off" : props.sidebarBlur),
    sidebarBlurHeight: () => props.sidebarBlurHeight,
    sidebarBlurMode: () => props.sidebarBlurMode,
    resetKey: () => `${mode()}:${drawer()}`,
    edgeFade: () => props.edgeFade === true,
  });

  // Android's back button (and a desktop back action): register only while the
  // shell may take the press — its drawer is open or the consumer passed
  // `onBack`. With neither, no listener exists, so nsh's default back (the top
  // NavStack pops, else the app exits) and Android's predictive-back preview
  // stay untouched. The effect re-runs per open state and removes the listener
  // via its cleanup.
  effect(() => {
    const own = isDrawer() && drawer();
    const host = Boolean(props.onBack);
    if (!own && !host) return;
    const stop = BackHandler.on("press", () => {
      if (isDrawer() && drawer()) {
        drawer.set(false);
        return true;
      }
      return props.onBack?.() === true;
    });
    return stop;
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
  const toggleAppearance = () => shellToggleAppearance(props.onAppearanceChange);

  // The brand lives in the top bar (never the rail body). Its mode is the
  // additive `brandMode` prop; the bar stays compact (mark only) whenever the
  // rail is not full so the title keeps its room.
  const brandMode = () => shellBrandMode(props.brandMode);
  const brandShown = () => brandMode() !== "none";

  const navItem = (item: () => ShellItem, full: () => boolean) => {
    const active = () => props.activeId === item().id;
    return (
      <Btn
        kind="ghost"
        selected={active()}
        onPress={() => go(item().id)}
        onMouseEnter={props.onItemIntent ? () => props.onItemIntent?.(item().id) : undefined}
        onFocusIn={props.onItemIntent ? () => props.onItemIntent?.(item().id) : undefined}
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
            <If when={item().count !== undefined}>
              <Text style={{ fontSize: 12, color: token("muted-foreground"), fontVariant: ["tabular-nums"] }}>{String(item().count)}</Text>
            </If>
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

  const hasSidebarSearch = (full: () => boolean) => full() && Boolean(props.sidebarSearch);

  // The nav scroll has two identities: with blur off it mounts no measurement
  // handlers at all, so toggling the mode back on remounts it and measures the
  // current content instead of trusting a stale height. `edgeFade` needs the
  // same measurements even with blur off, so it keeps them wired and the
  // edge mask lives on a wrapper around the Scroll (the viewport box, not the
  // scrolling content, so the mask fades the list's edges as rows move).
  const sidebarNavScroll = (full: () => boolean, inDrawer: boolean, measure: boolean) => (
    <EdgeFade
      enabled={blur.edgeFade}
      state={blur.edgeState}
      testID={inDrawer ? "sg-shell-drawer-edge-fade" : "sg-shell-rail-edge-fade"}
      style={{ flex: 1, minHeight: 0 }}
    >
      <Scroll
        testID={inDrawer ? "sg-shell-drawer-nav" : "sg-shell-rail-nav"}
        onLayout={blur.scrollLayout(measure)}
        onScroll={blur.scrollEvent(measure)}
        style={{ flex: 1 }}
      >
        <View
          style={{
            // The panel's own padding moves into the scroll content, the
            // overlaid header and the footer, so the edge ramps span the
            // panel's true left/right edges instead of stopping at the padding.
            paddingTop: railHeaderHeight(full(), hasSidebarSearch(full)),
            paddingLeft: railPanelPadding(full()) + (inDrawer ? 0 : insets().left),
            paddingRight: railPanelPadding(full()),
          }}
          onLayout={blur.contentLayout(measure)}
        >
          {navList(full)}
        </View>
      </Scroll>
    </EdgeFade>
  );

  const appearanceButton = (full: () => boolean) => (
    <ShellAppearanceButton label={label} showLabel={full} onPress={toggleAppearance} />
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

  // The search header is an absolute overlay above the scroll, anchored at the
  // panel's top edge so scrolled rows pass beneath it and the top edge ramp.
  // The brand now lives in the top bar, so the rail overlay carries only the
  // optional search row.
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
        height: railHeaderHeight(full(), hasSidebarSearch(full)),
        boxSizing: "border-box",
        paddingTop: railPanelPadding(full()),
        // The overlay spans the panel's true edge; its content keeps the pad
        // the panel used to carry so the search sits where it did.
        paddingLeft: railPanelPadding(full()) + (inDrawer ? 0 : insets().left),
        paddingRight: railPanelPadding(full()),
        paddingBottom: RAIL_HEADER_GAP,
        gap: RAIL_SEARCH_GAP,
      }}
    >
      <If when={hasSidebarSearch(full)}>
        <View
          testID={inDrawer ? "sg-shell-drawer-search" : "sg-shell-sidebar-search"}
          style={{
            height: RAIL_SEARCH_HEIGHT,
            justifyContent: "center",
            ...corners(7),
            backgroundColor: token("glass-control"),
            boxShadow: `inset 0 0 0 1px ${token("glass-edge")}`,
            paddingHorizontal: 7,
            marginBottom: RAIL_SEARCH_MARGIN_BOTTOM,
          }}
        >
          {props.sidebarSearch}
        </View>
      </If>
    </View>
  );

  const railPanel = (full: () => boolean, inDrawer = false) => (
    <View
      testID={inDrawer ? "sg-shell-drawer" : "sg-shell-rail"}
      macos={floating() && !inDrawer ? undefined : { backdrop: { material: "sidebar", blending: inDrawer ? "withinWindow" : "behindWindow" } }}
      windows={floating() && !inDrawer ? undefined : chromeWindowsBlur(mica())}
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
          : mica()
            ? inDrawer
              // A drawer floats over the page, not the window: it needs an
              // opaque readable fill rather than the Mica wash.
              ? { backgroundColor: nativeSidebarTint(true) }
              : floatingWindowChrome()
            : nativeGlass
              ? platform.os === "ios" && !liveBlurBlocked()
                ? { backdropFilter: BLUR.pane }
                : {}
              : inDrawer && drawerOpaque()
                ? { backgroundColor: nativeSidebarTint(true) }
                : sidebarBlurCapable(props.nativeGlass)
                  ? { ...groundedSurface(token("sidebar"), BLUR.pane, []) }
                  : { backgroundColor: nativeSidebarTint(true) }),
        boxShadow: floating() && !inDrawer ? undefined : `inset -1px 0 0 ${token("sidebar-border")}, inset 0 1px 0 ${token("glass-inner")}`,
      }}
    >
      <View style={{ flex: 1, minHeight: 0, position: "relative" }}>
        {railHeader(full, inDrawer)}
        <If when={blur.setting() === "off" && !blur.edgeFade()}>{sidebarNavScroll(full, inDrawer, false)}</If>
        <If when={blur.setting() !== "off" || blur.edgeFade()}>{sidebarNavScroll(full, inDrawer, true)}</If>
        <SidebarBlurRamps
          idPrefix="sg"
          blur={blur}
          headerHeight={() => railHeaderHeight(full(), hasSidebarSearch(full))}
        />
      </View>
      {railFooter(full, inDrawer)}
    </View>
  );

  const fillContent = () => props.contentMode === "fill";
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
  // The wide title block is centered in the middle region between the brand
  // cluster and the right actions; a drawer or compact width falls back to
  // left alignment after the brand. A top-bar slot in `"center"` placement
  // keeps the title beside the slot instead.
  const titleCentered = () => titleShown() && !hasTopBar() && !narrowBar();

  const barContent = (
    <View
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingLeft: 12 + insets().left,
        paddingRight: caption().shown ? 0 : 12 + insets().right,
        paddingTop: platform.idiom === "terminal" ? 0 : insets().top,
      }}
    >
      {/* Left cluster: the navigation toggle, the brand block and any leading
          controls. The brand lives here in every mode — never in the rail. */}
      <View testID="sg-bar-left" style={{ flexDirection: "row", alignItems: "center", gap: 9, minWidth: 0, flexShrink: 1 }}>
        <Btn
          kind="ghost"
          size="sm"
          icon="panel-left"
          selected={drawer()}
          accessibilityLabel={isDrawer() ? (drawer() ? label("closeMenu") : label("openMenu")) : pinned() ? label("collapseSidebar") : label("expandSidebar")}
          onPress={toggleRail}
        />
        <If when={brandShown()}>
          <View testID="sg-bar-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 0, flexShrink: 1 }}>
            <ShellBrandBlock
              brand={brand}
              mode={brandMode}
              compact={narrowBar}
              markTestID="sg-brand-mark"
              size={24}
            />
          </View>
        </If>
        <If when={Boolean(props.toolbarLeading)}>{props.toolbarLeading}</If>
      </View>
      {/* Middle region: the page title/subtitle, centered on wide widths and
          left-aligned after the brand on narrow ones; the top-bar slot shares
          this region when present. */}
      <View
        testID="sg-shell-title-region"
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: titleCentered() || hasTopBar() ? "center" : "flex-start",
          gap: hasTopBar() ? 10 : 0,
        }}
      >
        <If when={titleShown()}>
          <View
            testID="sg-shell-title-block"
            style={{
              flexDirection: "column",
              gap: 1,
              minWidth: 0,
              alignItems: titleCentered() ? "center" : "flex-start",
              maxWidth: "100%",
              flexShrink: 1,
              ...(hasTopBar() ? { maxWidth: 220 } : {}),
            }}
          >
            <Text
              testID="sg-shell-title"
              role="header"
              style={{
                fontSize: 13,
                fontWeight: "600",
                color: token("foreground"),
                numberOfLines: 1,
                maxWidth: "100%",
                ...(titleCentered() ? { textAlign: "center" } : {}),
              }}
            >
              {title()}
            </Text>
            <If when={!isDrawer() && Boolean(subtitle())}>
              <Text
                testID="sg-shell-subtitle"
                style={{
                  fontSize: 10.5,
                  color: token("muted-foreground"),
                  numberOfLines: 1,
                  maxWidth: "100%",
                  ...(titleCentered() ? { textAlign: "center" } : {}),
                }}
              >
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
      </View>
      <If when={fullRail()}>{props.headerMeta}</If>
      {props.headerActions}
      <If when={caption().shown}>
        <WindowCaptionControls label={label} height={barHeight} />
      </If>
    </View>
  );

  const barStyle = () => ({
    height: barHeight(),
    // The floating canvas reads the top bar as part of the chrome: no app
    // fill or shadow of its own, only the card below it floats. On the Mica
    // path the classic bar wears the 40% wash over the window material with
    // no per-view host blur.
    ...(floating()
      ? {}
      : mica()
        ? { ...floatingWindowChrome(), boxShadow: barSurface("bottom").boxShadow }
        : {
            ...surfaceStyle(barSurface("bottom").backgroundColor, BLUR.pane),
            boxShadow: barSurface("bottom").boxShadow,
          }),
  });

  // The page area shared by both branches: ambient light, the one scroll (or
  // fill body), the page stack and the status dock/ramp. The classic branch
  // wraps it in the opaque content column; the floating branch puts it inside
  // the card.
  const contentBody = (
    <>
      <AmbientLight on={ambientOn} />
      <If when={fillContent()}>
        <FilledContent
          testID="sg-shell-fill"
          style={() => ({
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
          })}
          activeId={() => props.activeId}
          renderPage={() => props.renderPage}
          body={() => props.children}
          ground={() => (floating() ? [token("card")] : [])}
        />
      </If>
      <If when={!fillContent()}>
        <PagedContent
          testID="sg-shell-scroll"
          scroll={scroll}
          activeId={() => props.activeId}
          renderPage={() => props.renderPage}
          body={() => props.children}
          ground={() => (floating() ? [token("card")] : [])}
          paddingLeft={() =>
            (floating() ? contentPaddingFor(mode()) - floatingInset() : contentPaddingFor(mode())) + (!floating() && isDrawer() ? insets().left : 0)
          }
          paddingRight={() =>
            (floating() ? contentPaddingFor(mode()) - floatingInset() : contentPaddingFor(mode())) + (floating() ? 0 : insets().right)
          }
          paddingTop={() => 22}
          paddingBottom={() => (showDock() ? DOCK_HEIGHT + DOCK_RAMP_HEIGHT : 0) + insets().bottom}
          maxWidth={maxWidth}
        />
      </If>

      {/* Content scrolls under the glass dock; the ramp softens the seam. */}
      <If when={showDock()}>
        <StatusDock
          left={() => status().left}
          right={() => status().right}
          title={title}
          readout={mode}
          bottomInset={() => insets().bottom}
          paddingLeft={() => 14 + (!floating() && isDrawer() ? insets().left : 0)}
          paddingRight={() => 14 + (floating() ? 0 : insets().right)}
          rows={() => buildRows({ count: 3, maxBlur: 2, dir: "bottom", mode: blur.rampMode() })}
        />
      </If>
    </>
  );

  return (
    <View testID="sg-shell" style={{ flex: 1, backgroundColor: nativeGlass ? undefined : token("background") }}>
      <View style={{ flex: 1, flexDirection: "column" }}>
        <FloatingChromeLayer
          testID="sg-shell-chrome"
          floating={floating}
          nativeGlass={() => nativeGlass}
          explicitNativeGlass={() => props.nativeGlass}
          windowBackdrop={() => props.windowBackdrop}
        />
        {platform.idiom === "terminal" ? (
          <View testID="sg-shell-bar" style={barStyle()}>{barContent}</View>
        ) : (
          <TitleBar
            testID="sg-shell-bar"
            style={barStyle()}
            macos={floating() ? undefined : { backdrop: { material: "titlebar", blending: "withinWindow" } }}
            windows={floating() ? undefined : chromeWindowsBlur(mica())}
            ios={floating() ? undefined : { backdropMaterial: "thick" }}
          >
            {barContent}
          </TitleBar>
        )}

        <View style={{ flex: 1, flexDirection: "row", minHeight: 0 }}>
          <If when={!isDrawer()}>{railPanel(fullRail)}</If>

          <If when={floating()}>
            <FloatingCard
              testID="sg-shell-canvas"
              padding={floatingPadding}
              body={() => contentBody}
              bottom={panels.bottom}
              right={panels.right}
              bottomHeight={panels.bottomHeight}
              rightWidth={panels.rightWidth}
              bottomTestID="sg-shell-panel-bottom"
              rightTestID="sg-shell-panel-right"
            />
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
              testID="sg-shell-drawer-band"
              style={{
                // A landscape notch sits over the drawer's edge: widen the
                // band and pad the content clear of it.
                width: RAIL_DRAWER_WIDTH + insets().left,
                paddingLeft: insets().left,
                paddingBottom: insets().bottom,
                // The drawer's own pane is transparent on native glass: the
                // rail inside carries the material. The fallback keeps an
                // opaque readable fill (the rail panel carries the same fill)
                // so the page never shows through over content.
                ...(nativeGlass ? {} : { backgroundColor: nativeSidebarTint(true) }),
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
