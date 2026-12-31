// The unified-toolbar shell: no top bar, a full-height sidebar beside the main
// content, and native window controls floating on the topmost layer. The name
// follows the macOS unified titlebar/toolbar + navigation split-view pattern.
//
// Expanding/collapsing the sidebar is binary: the sidebar is either full width
// or unmounted, never an icon rail. The controls live in an absolute overlay
// bar of native `TitleBar` panes — a sidebar pane at the window's left edge
// when the sidebar is expanded (macOS traffic lights in the sidebar region)
// and a main pane that owns the window's right edge (Windows caption controls
// at the top-right of main, always). When the sidebar collapses the sidebar
// pane unmounts and the main pane spans the window, so the same controls and
// the sidebar toggle naturally appear over the main content.
//
// Shared behavior lives in `src/sg/shell-core.tsx`; this file owns the Unified
// Toolbar skin (no top-bar band, binary sidebar, floating control overlay).
//
// Reactivity matches the other shells: this body runs once, so `props.activeId`,
// `windowSize()` and tokens are read inside the bindings that use them.

import { effect, horizontalSizeClass, platform, safeAreaInsets, Scroll, signal, Text, token, View, windowSize, type JSX } from "nsh";
import { TitleBar } from "nsh/base";
import { titleBar, windowState } from "nsh/desktop";
import { BackHandler } from "nsh/mobile";
import { Icon } from "./Icon";
import { Btn, Chip } from "./ui";
import { liveBlurBlocked } from "./blur-gate";
import { groundedSurface } from "./ground";
import { BLUR, corners, floatingWindowChrome } from "./materials";
import { EdgeFade, type PBMode, type SidebarBlur } from "./progressive-blur";
import { APP_BAR_HEIGHT, appWindowControls, shellSidebarBrandForm, windowBarHeight } from "./window";
import {
  AmbientLight,
  DEFAULT_BRAND,
  FilledContent,
  FloatingCard,
  FloatingChromeLayer,
  PagedContent,
  ShellAppearanceButton,
  ShellAppearanceCircle,
  ShellBrandBlock,
  SidebarBlurRamps,
  SlimStatusBar,
  WindowCaptionControls,
  chromeWindowsBlur,
  contentSurfaceFor,
  floatingInsetFor,
  groupItems,
  micaWindow,
  nativeSidebarTint,
  resolveNativeGlass,
  selectedPane,
  shellBrandMode,
  shellLabel,
  shellToggleAppearance,
  sidebarBlurCapable,
  sidebarInkFor,
  useContentScroll,
  useFloatingPanels,
  useSidebarBlur,
  type FloatingPanels,
  type ShellBrand,
  type ShellBrandMode,
  type ShellContentMode,
  type ShellItem,
  type ShellLabels,
  contentFillFor,
} from "./shell-core";

export type { FloatingPanels, ShellBrand, ShellBrandMode, ShellContentMode, ShellItem, ShellLabels } from "./shell-core";

/** Full sidebar width on a desktop; narrow windows clamp it to leave a sliver. */
const UNIFIED_SIDEBAR_WIDTH = 240;
const UNIFIED_NARROW_BREAKPOINT = 760;

/** What `UnifiedShell` takes: the nav contract plus the unified-toolbar slots. */
export type UnifiedShellProps = {
  /** Override system material detection (e.g. a GPUI embed reports its host OS
   * but draws no material). Default: platform.idiom !== "terminal" &&
   * systemGlassAvailable(platform.os). */
  nativeGlass?: boolean;
  /** Draw the one-chrome + one-floating-card language: the sidebar sits over
   * the window chrome and the main content becomes one inset card. Default
   * false: the classic full-height sidebar + main surfaces. */
  floatingCanvas?: boolean;
  /** How the chrome gets its window material on Windows. `"blur"` (default)
   * draws the per-view Windows host blur behind the sidebar; `"window"` uses
   * the window's own system backdrop (Windows 11 Mica: an opaque framed
   * `<Window>` / `nsh.json.window` with `"backdrop": "window"`, `"transparent":
   * false`, hidden title bar): the docked sidebar (classic and floating) and
   * the floating chrome layer (if on) wear the 40% `floatingWindowChrome()`
   * wash with no per-view blur; the overlay sidebar over main and the main
   * content keep an opaque readable fill. Other platforms, `nativeGlass={false}`
   * and the default are unchanged. */
  windowBackdrop?: "blur" | "window";
  /** Optional right column and bottom row inside the floating main card. They
   * only mount on a desktop at or above their `collapseBelow`; absent by
   * default. */
  floatingPanels?: FloatingPanels;
  /** Nav items; groups are derived in first-seen order. */
  items: readonly ShellItem[];
  /** The active item id. Pass a getter (`activeId={route()}`) to follow routes. */
  activeId: string;
  /** Called with an item id when a sidebar row is pressed. */
  onNavigate: (id: string) => void;
  /** Intent preload: called with an item id when a sidebar row is hovered
   * (`onMouseEnter`) or takes keyboard focus (`onFocusIn`). The app owns the
   * effect; the look and behaviour are unchanged when omitted. */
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
   * registers its listener only while it may take the press — its overlay
   * sidebar is open or `onBack` is provided — so the Android predictive-back
   * preview and nsh's default back are untouched when neither applies (newest
   * listeners run first; iOS keeps listeners but never calls them on a device).
   * An open overlay sidebar (below 760 pt or a compact size class) is closed
   * by the shell first (reporting `onCollapsedChange(true)`) and returns
   * handled without calling this callback; a docked sidebar is not an overlay
   * and falls through. */
  onBack?: () => boolean;
  /** Brand name/subtitle/mark. Defaults to the theme's own name and glyph. */
  brand?: ShellBrand;
  /** How the brand block draws in the unified control row: `"none"` draws no
   * brand at all (only the functional controls), `"logo"` the mark only,
   * `"full"` (default) the mark with the name and subtitle. The sidebar pane
   * carries the brand while the sidebar is shown; when it is hidden
   * (collapsed or narrow) the main pane carries it (the mark only on narrow
   * bars). The brand never renders in the sidebar body. */
  brandMode?: ShellBrandMode;
  /** Main-header title; defaults to the active item's title. */
  title?: string;
  /** Main-header subtitle; defaults to the active item's detail. */
  subtitle?: string;
  /** Main-header content before the title (e.g. back/forward controls). */
  toolbarLeading?: JSX.Element;
  /** Main-header content at the right, before the language/appearance controls. */
  headerActions?: JSX.Element;
  /** Main-header meta content (chips, a status) before `headerActions`. */
  headerMeta?: JSX.Element;
  /** Extra content in the sidebar's floating control row, after the toggle and
   * brand block. */
  sidebarHeader?: JSX.Element;
  /** A 25 pt search field at the top of the sidebar body (the brand lives in
   * the control row above it). */
  sidebarSearch?: JSX.Element;
  /** Extra sidebar content above the appearance toggle. */
  railFooter?: JSX.Element;
  /** A language control shown in the main header. */
  languageControl?: JSX.Element;
  /** Built-in sun/moon appearance toggle. Default true. */
  appearanceToggle?: boolean;
  /** Called after the built-in appearance toggle switches, with the new scheme. */
  onAppearanceChange?: (scheme: "light" | "dark") => void;
  /** The page content, inside the scrolling main region and the width cap. */
  children?: JSX.Element;
  /** Renders a page by id for the route transition. With it, `children` is
   * ignored for the page body. */
  renderPage?: (id: string) => JSX.Element;
  /** `"padded"` (default): one padded, width-capped scrolling main region.
   * `"fill"`: no outer Scroll, no default page padding or width cap; children
   * fill the main column's remaining height and own their scrolling. */
  contentMode?: ShellContentMode;
  /** Status bar, left slot. The slim row renders when either status slot is set. */
  statusLeft?: JSX.Element;
  /** Status bar, right slot. */
  statusRight?: JSX.Element;
  /** Show the status bar row when a status slot is set. Default true. */
  showStatusBar?: boolean;
  /** Start with the sidebar collapsed. Default: false on a desktop, true below
   * 760 pt or a compact size class. */
  defaultCollapsed?: boolean;
  /** Called when the sidebar expands or collapses, with the new collapsed state. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Localized labels for the shell's own controls. Defaults to English. */
  labels?: Partial<ShellLabels>;
  /** The three radial light pools behind the main content. Default true. */
  ambientLight?: boolean;
  /** The main content column's maximum width in points. Default 1120. */
  contentMaxWidth?: number;
  /** The sidebar edge blur. `"auto"` (default) mounts a ramp only while the
   * sidebar nav overflows; `"always"` draws both ramps whenever there is
   * content; `"off"` removes the ramps and the measurement. */
  sidebarBlur?: SidebarBlur;
  /** Ramp depth in points, clamped to 8–48. Default 18. */
  sidebarBlurHeight?: number;
  /** Native masked blur or the opaque fallback, shared by the sidebar ramps
   * and any edge ramp of this shell. Default `nativeMode()`; a GPUI embed
   * passes `"fallback"` because it reports its host OS. */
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
};

/**
 * The unified-toolbar window: a full-height sidebar or main content, with the
 * native controls floating at the top and migrating between the sidebar and
 * main panes as the sidebar opens and closes.
 */
export function UnifiedShell(props: UnifiedShellProps) {
  const collapsedAtMount = () =>
    windowSize().width < UNIFIED_NARROW_BREAKPOINT || horizontalSizeClass() === "compact";
  const pinned = signal(!(props.defaultCollapsed ?? collapsedAtMount()));
  const scroll = useContentScroll(() => props.activeId);

  const insets = safeAreaInsets();
  const nativeGlass = resolveNativeGlass(props.nativeGlass);
  // Windows 11 Mica: the window's own material is behind the client area, so
  // no per-view `windows={{ backdrop: { material: "blur" } }}` may paint and
  // the navigation/chrome surfaces wear the 40% wash instead of a fill.
  const mica = () => micaWindow(nativeGlass, props.windowBackdrop);
  const narrow = () => windowSize().width < UNIFIED_NARROW_BREAKPOINT || horizontalSizeClass() === "compact";
  const sidebarShown = () => pinned();
  const overlay = () => sidebarShown() && narrow();
  const sidebarWidth = () => Math.min(UNIFIED_SIDEBAR_WIDTH, Math.max(160, windowSize().width - 48)) + insets().left;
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
  // The native TitleBar's automatic left padding (its overlap with the system
  // window controls, `title_bar_insets` in nsh-base) is the runtime's
  // `titleBar().left` (≈77 pt on macOS) for the sidebar pane at the window's
  // left edge. It settles after mount (a body-level read sees 0; the runtime
  // memo reports 77 once the window exists), so it is read reactively inside
  // the brand binding — never in a `TitleBar` style function (issue #141: a
  // reactive style patch on the TitleBar host drops slot presses). Headless
  // runs report 0 and add no padding.
  const titleLeft = (): number => (platform.desktop && platform.idiom !== "terminal" ? Math.max(0, titleBar().left) : 0);
  // A frameless Windows window (a transparent window: nsh draws no caption
  // strip and `titleBar()` reports zeros) needs the app to draw its three
  // caption buttons through `desktop={{ windowControl }}`; the main pane ends
  // at the window's right edge, so the controls live at the end of its bar.
  const caption = () =>
    appWindowControls({
      os: platform.os,
      desktop: platform.desktop,
      idiom: platform.idiom,
      nativeRight: platform.desktop ? titleBar().right : 0,
      fullScreen: windowState()?.mode === "fullScreen",
    });

  // The floating canvas: one chrome layer owns the window material, the
  // docked sidebar draws no fill over it, and the main content becomes one
  // inset card (with optional right/bottom panels). The classic branch stays
  // untouched when the prop is absent/false.
  const floating = () => props.floatingCanvas === true;
  const floatingInset = () =>
    floatingInsetFor(windowSize().width < UNIFIED_NARROW_BREAKPOINT || horizontalSizeClass() === "compact");
  const panels = useFloatingPanels(floating, () => props.floatingPanels);
  const mainPadding = () =>
    floating()
      ? {
          // Clear the floating control row and the window chrome by the inset;
          // the card respects the side safe areas.
          paddingTop: barHeight() + floatingInset(),
          paddingBottom: floatingInset(),
          paddingLeft: floatingInset() + (sidebarShown() && !narrow() ? 0 : insets().left),
          paddingRight: floatingInset() + insets().right,
        }
      : {
          paddingTop: barHeight(),
          paddingLeft: sidebarShown() && !narrow() ? 0 : insets().left,
          paddingRight: insets().right,
          paddingBottom: statusBarShown() ? 0 : insets().bottom,
        };

  // The sidebar's fallback is translucent + blurred only where the backend can
  // actually draw the backdrop; on Linux/GTK, Android (every API level in 0.11.1, nsh issue 8715), a terminal,
  // a GPUI embed (`nativeGlass={false}`) and any host without backdrop blur it
  // becomes an opaque composite tint, so the overlay sidebar never lets the
  // page show through its text.
  const sidebarCanBlur = () => sidebarBlurCapable(props.nativeGlass);
  // A non-native overlay sidebar floats over the page content, not the window:
  // it always takes the opaque readable fill (no blur, no ramps), even where
  // the backend can blur, so page text never shows through it. Mica and native
  // materials keep their own branches.
  const overlayOpaque = () => overlay() && !nativeGlass;
  const sidebarFill = (opaque: boolean) => nativeSidebarTint(opaque);
  const contentSurface = () => contentSurfaceFor(nativeGlass);
  const sidebarInk = () => sidebarInkFor();

  const items = () => props.items;
  const label = <K extends keyof ShellLabels>(key: K): string => shellLabel(props.labels, key);
  const brand = (): ShellBrand => props.brand ?? DEFAULT_BRAND;
  const activeItem = () => items().find((item) => item.id === props.activeId);
  const title = () => props.title ?? activeItem()?.title ?? "";
  const subtitle = () => props.subtitle ?? activeItem()?.detail ?? "";
  const appearanceOn = () => props.appearanceToggle ?? true;
  const ambientOn = () => props.ambientLight ?? true;
  const maxWidth = () => props.contentMaxWidth ?? 1120;
  const fillContent = () => props.contentMode === "fill";

  // An opaque overlay sidebar draws no blur or ramps, so it takes `off`.
  const blur = useSidebarBlur({
    sidebarBlur: () => (overlayOpaque() ? "off" : props.sidebarBlur),
    sidebarBlurHeight: () => props.sidebarBlurHeight,
    sidebarBlurMode: () => props.sidebarBlurMode,
    resetKey: () => `${sidebarShown()}:${overlay()}`,
    edgeFade: () => props.edgeFade === true,
  });

  // Android's back button (and a desktop back action): register only while the
  // shell may take the press — its overlay sidebar is open or the consumer
  // passed `onBack`. With neither, no listener exists, so nsh's default back
  // (the top NavStack pops, else the app exits) and Android's predictive-back
  // preview stay untouched. The effect re-runs per open state and removes the
  // listener via its cleanup.
  effect(() => {
    const own = overlay() && pinned();
    const host = Boolean(props.onBack);
    if (!own && !host) return;
    const stop = BackHandler.on("press", () => {
      if (overlay() && pinned()) {
        pinned.set(false);
        props.onCollapsedChange?.(true);
        return true;
      }
      return props.onBack?.() === true;
    });
    return stop;
  });

  const go = (id: string) => {
    props.onNavigate(id);
    if (overlay() && pinned()) {
      pinned.set(false);
      props.onCollapsedChange?.(true);
    }
  };
  const toggleSidebar = () => {
    const next = !pinned();
    pinned.set(next);
    props.onCollapsedChange?.(!next);
  };
  // The built-in toggle switches immediately and hands the new scheme to the
  // consumer for persistence.
  const toggleAppearance = () => shellToggleAppearance(props.onAppearanceChange);

  // The brand lives in the unified control row (sidebar pane while the
  // sidebar shows, main pane otherwise), never in the sidebar body.
  const brandMode = () => shellBrandMode(props.brandMode);
  const brandShown = () => brandMode() !== "none";
  // The sidebar pane is 240 pt at the window's left edge: on a real host the
  // runtime's traffic-light inset (`titleBar().left`, ≈77 pt) plus the 34 pt
  // toggle and the pane's gap/padding leave too little room for the full brand
  // block (name + subtitle would ellipsis-clip), so the pane's brand shrinks to
  // the mark only — and the same holds when a `sidebarHeader` slot shares the
  // pane. Headless reports left 0, so the pure helper takes the inset
  // explicitly (tests stub `nsh/desktop` `titleBar.left`).
  const sidebarBrandMode = () =>
    shellSidebarBrandForm({
      mode: brandMode(),
      narrow: false,
      paneWidth: UNIFIED_SIDEBAR_WIDTH + insets().left,
      toggleWidth: 34,
      pad: 10 + 8 + 6 + 6,
      leftInset: titleLeft(),
      slot: Boolean(props.sidebarHeader),
      fullWidth: 117,
    });

  const toggleButton = () => (
    <Btn
      kind="ghost"
      size="sm"
      icon="panel-left"
      accessibilityLabel={pinned() ? label("collapseSidebar") : label("expandSidebar")}
      onPress={toggleSidebar}
    />
  );

  const appearanceButton = () => <ShellAppearanceButton label={label} showLabel={() => true} onPress={toggleAppearance} />;
  const appearanceCircle = () => <ShellAppearanceCircle label={label} onPress={toggleAppearance} />;

  const navRow = (item: () => ShellItem) => {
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
          minHeight: 30,
          justifyContent: "flex-start",
          gap: 9,
          paddingHorizontal: 10,
          paddingVertical: 5,
          ...corners(7),
          ...(active() ? selectedPane() : {}),
        }}
      >
        <Icon name={item().icon} size={15} tint={active() ? token("foreground") : token("muted-foreground")} />
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 }}>
          <Text style={{ fontSize: 13, fontWeight: active() ? "600" : "450", color: active() ? token("foreground") : sidebarInk(), numberOfLines: 1 }}>
            {item().title}
          </Text>
          <View style={{ flex: 1 }} />
          <If when={item().count !== undefined}>
            <Text style={{ fontSize: 12, color: sidebarInk(), fontVariant: ["tabular-nums"] }}>{String(item().count)}</Text>
          </If>
          <If when={Boolean(item().badge)}>
            <Chip label={item().badge ?? ""} tone="secondary" />
          </If>
        </View>
      </Btn>
    );
  };

  const navList = () => (
    <View style={{ gap: 12, paddingBottom: 10 }}>
      <Each of={groupItems(items())} key={(group) => group.group}>
        {(group) => (
          <View style={{ gap: 2 }}>
            <Text style={{ fontSize: 11, fontWeight: "600", color: sidebarInk(), paddingHorizontal: 12, paddingBottom: 3 }}>{group().group}</Text>
            <Each of={group().items} key={(item) => item.id}>
              {(item) => navRow(item)}
            </Each>
          </View>
        )}
      </Each>
    </View>
  );

  const sidebarFooter = () => (
    <View style={{ gap: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: token("border"), marginLeft: 8 + insets().left, marginRight: 8, paddingHorizontal: 8, paddingBottom: 4 }}>
      {props.railFooter}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, width: "100%" }}>
        <If when={appearanceOn()}>{appearanceButton()}</If>
      </View>
    </View>
  );

  // The sidebar Scroll measures its own overflow for the edge ramps; with blur
  // off it mounts no handlers, and turning it back on remounts it. `edgeFade`
  // keeps the measurements wired even with blur off; the mask lives on a
  // wrapper around the Scroll (the viewport box, not the scrolling content).
  // The panel carries no horizontal padding itself — the header, search, scroll
  // content and footer carry it — so the ramps reach the sidebar's true edges.
  const sidebarNavScroll = (measure: boolean) => (
    <EdgeFade
      enabled={blur.edgeFade}
      state={blur.edgeState}
      testID="unified-sidebar-edge-fade"
      style={{ flex: 1, minHeight: 0 }}
    >
      <Scroll testID="unified-sidebar-scroll" onLayout={blur.scrollLayout(measure)} onScroll={blur.scrollEvent(measure)} style={{ flex: 1 }}>
        <View onLayout={blur.contentLayout(measure)} style={{ paddingLeft: 8 + insets().left, paddingRight: 8 }}>
          {navList()}
        </View>
      </Scroll>
    </EdgeFade>
  );

  const sidebarPanel = () => (
    <View
      testID="unified-sidebar"
      macos={
        floating() && !overlay()
          ? undefined
          : nativeGlass
            ? { backdrop: { material: "sidebar", blending: overlay() ? "withinWindow" : "behindWindow" } }
            : undefined
      }
      windows={floating() && !overlay() ? undefined : nativeGlass ? chromeWindowsBlur(mica()) : undefined}
      ios={floating() && !overlay() ? undefined : nativeGlass ? { backdropMaterial: "regular" } : undefined}
      style={{
        ...(overlay()
          ? { position: "absolute", top: 0, bottom: 0, left: 0, width: sidebarWidth() }
          : { width: sidebarWidth(), flexShrink: 0 }),
        paddingTop: barHeight(),
        paddingBottom: insets().bottom,
        gap: 0,
        flexDirection: "column",
        // Native materials draw the sidebar; on a backend that really paints
        // backdrop blur the token tint + blur keep it readable. Without blur
        // (Linux/GTK, terminal, GPUI embed, `nativeGlass={false}`) the sidebar
        // gets an opaque fill and no backdropFilter. iOS needs the positive
        // blur radius beside the backdrop material. On the floating canvas the
        // chrome owns the material, so a docked sidebar adds no fill; an
        // overlay sidebar floats over the card and keeps its own.
        ...(floating() && !overlay()
          ? {}
          : mica()
            ? overlay()
              // The overlay sidebar floats over the main card, not the window:
              // it keeps an opaque readable fill instead of the Mica wash.
              ? { backgroundColor: sidebarFill(true) }
              : floatingWindowChrome()
            : nativeGlass
              ? platform.os === "ios" && !liveBlurBlocked()
                ? { backdropFilter: BLUR.pane }
                : {}
              : overlayOpaque()
                ? { backgroundColor: sidebarFill(true) }
                : sidebarCanBlur()
                  ? { ...groundedSurface(sidebarFill(false), BLUR.pane, []) }
                  : { backgroundColor: sidebarFill(true) }),
        boxShadow: floating() && !overlay()
          ? undefined
          : overlay()
            ? `inset -1px 0 0 ${token("sidebar-border")}, 8px 0 30px -16px ${token("glass-shade")}`
            : `inset -1px 0 0 ${token("sidebar-border")}`,
      }}
    >
      <If when={Boolean(props.sidebarSearch)}>
        <View
          style={{
            height: 25,
            justifyContent: "center",
            ...corners(7),
            backgroundColor: token("glass-control"),
            boxShadow: `inset 0 0 0 1px ${token("glass-edge")}`,
            paddingHorizontal: 7,
            marginLeft: 8 + insets().left,
            marginRight: 8,
            marginTop: 10,
            marginBottom: 6,
          }}
        >
          {props.sidebarSearch}
        </View>
      </If>
      <View style={{ flex: 1, minHeight: 0, position: "relative" }}>
        <If when={blur.setting() === "off" && !blur.edgeFade()}>{sidebarNavScroll(false)}</If>
        <If when={blur.setting() !== "off" || blur.edgeFade()}>{sidebarNavScroll(true)}</If>
        <SidebarBlurRamps idPrefix="unified" blur={blur} />
      </View>
      {sidebarFooter()}
    </View>
  );

  const statusBarShown = () => (props.showStatusBar ?? true) && Boolean(props.statusLeft || props.statusRight);

  // The main page area: ambient light, the scroll or fill body, the page
  // stack and the optional status row. In classic mode the main column carries
  // its surface and safe-area padding; the floating branch puts it in the card.
  const contentBody = (
    <>
      <AmbientLight on={ambientOn} />
      <If when={fillContent()}>
        <FilledContent
          testID="unified-shell-fill"
          style={() => ({ paddingBottom: floating() && !statusBarShown() ? insets().bottom : 0 })}
          activeId={() => props.activeId}
          renderPage={() => props.renderPage}
          body={() => props.children}
          ground={() => (floating() ? [token("card")] : [contentFillFor()])}
        />
      </If>
      <If when={!fillContent()}>
        <PagedContent
          testID="unified-main-scroll"
          scroll={scroll}
          activeId={() => props.activeId}
          renderPage={() => props.renderPage}
          body={() => props.children}
          ground={() => (floating() ? [token("card")] : [contentFillFor()])}
          // Inside the floating card the outer inset owns the sides; subtract
          // it so the padded page keeps the classic grid at every breakpoint.
          paddingLeft={() => (narrow() ? 16 : 24) - (floating() ? floatingInset() : 0)}
          paddingRight={() => (narrow() ? 16 : 24) - (floating() ? floatingInset() : 0)}
          paddingTop={() => 20}
          paddingBottom={() => 28 + (floating() && !statusBarShown() ? insets().bottom : 0)}
          maxWidth={maxWidth}
        />
      </If>
      <If when={statusBarShown()}>
        <SlimStatusBar
          testID="unified-status-bar"
          left={() => props.statusLeft}
          right={() => props.statusRight}
          paddingLeft={() => 18}
          paddingRight={() => 18}
          paddingBottom={() => 6 + insets().bottom}
          background={() => (floating() ? {} : { backgroundColor: contentFillFor() })}
        />
      </If>
    </>
  );

  const mainPanel = () => (
    <View
      testID="unified-main"
      style={{
        flex: 1,
        minWidth: 0,
        flexDirection: "column",
        ...(floating() ? {} : contentSurface()),
        ...mainPadding(),
      }}
    >
      <If when={floating()}>
        <FloatingCard
          testID="unified-canvas"
          padding={() => ({})}
          body={() => contentBody}
          bottom={panels.bottom}
          right={panels.right}
          bottomHeight={panels.bottomHeight}
          rightWidth={panels.rightWidth}
          bottomTestID="unified-panel-bottom"
          rightTestID="unified-panel-right"
        />
      </If>
      <If when={!floating()}>{contentBody}</If>
    </View>
  );

  // The sidebar pane's control row: toggle, brand block and `sidebarHeader`.
  // The brand leaves the sidebar body; in the `full` sidebar width it shows
  // the mark with name + subtitle (unless `brandMode` says otherwise).
  const sidebarBar = () => (
    <View
      style={{
        flex: 1,
        height: "100%",
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingLeft: 10 + insets().left,
        paddingRight: 8,
        paddingTop: platform.idiom === "terminal" ? 0 : insets().top,
      }}
    >
      {/* The toggle never shrinks and the brand mark itself keeps its 20 pt
          (`ShellBrandBlock` wraps the mark in a non-shrinking `flexShrink: 0`
          holder: without it a wide slot collapses the wrapper to width 0 and
          the mark paints under the slot). The brand wrapper stays shrinkable
          so a long brand name ellipsizes inside the pane, and the slot
          container takes the leftover room, shrinks and clips its single line
          so a wide slot never overlaps the mark nor overflows the pane. */}
      <View testID="unified-sidebar-toggle" style={{ flexShrink: 0 }}>{toggleButton()}</View>
      <If when={brandShown()}>
        <View testID="unified-sidebar-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 20, flexShrink: 1 }}>
          <ShellBrandBlock brand={brand} mode={sidebarBrandMode} compact={() => narrow()} markTestID="unified-brand-mark" size={20} gap={7} subtitleSize={9.5} />
        </View>
      </If>
      <If when={Boolean(props.sidebarHeader)}>
        <View testID="unified-sidebar-slot" style={{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", minWidth: 0, overflow: "hidden", flexDirection: "row", alignItems: "center" }}>
          {props.sidebarHeader}
        </View>
      </If>
    </View>
  );

  // The main pane's control row: the toggle and brand block when the sidebar
  // is hidden (collapsed or narrow overlay base), then the leading slot, the
  // centered title block and the right-hand meta/actions/captions. The title
  // is centered on wide widths and left-aligned on narrow ones.
  const mainBar = () => (
    <View
      style={{
        flex: 1,
        height: "100%",
        minWidth: 0,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingLeft: 12 + (sidebarShown() ? 0 : insets().left),
        paddingRight: caption().shown ? 0 : 12 + insets().right,
        paddingTop: platform.idiom === "terminal" ? 0 : insets().top,
      }}
    >
      <If when={!sidebarShown()}>
        <View testID="unified-main-toggle">{toggleButton()}</View>
      </If>
      <If when={!sidebarShown() && brandShown()}>
        <View testID="unified-main-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 0, flexShrink: 1 }}>
          <ShellBrandBlock brand={brand} mode={brandMode} compact={() => narrow()} markTestID="unified-brand-mark" size={20} gap={7} subtitleSize={9.5} />
        </View>
      </If>
      <If when={Boolean(props.toolbarLeading)}>{props.toolbarLeading}</If>
      <View
        testID="unified-title-region"
        style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", justifyContent: narrow() ? "flex-start" : "center" }}
      >
        <View style={{ flexDirection: "column", gap: 0, minWidth: 0, alignItems: narrow() ? "flex-start" : "center", maxWidth: "100%" }}>
          <Text
            testID="unified-title"
            role="header"
            style={{ fontSize: 14, fontWeight: "600", color: token("foreground"), numberOfLines: 1, maxWidth: "100%", ...(narrow() ? {} : { textAlign: "center" }) }}
          >
            {title()}
          </Text>
          <If when={!narrow() && Boolean(subtitle())}>
            <Text
              testID="unified-subtitle"
              style={{ fontSize: 11, color: token("muted-foreground"), numberOfLines: 1, maxWidth: "100%", textAlign: "center" }}
            >
              {subtitle() ?? ""}
            </Text>
          </If>
        </View>
      </View>
      <If when={!narrow() && Boolean(props.headerMeta)}>{props.headerMeta}</If>
      {props.headerActions}
      <If when={Boolean(props.languageControl)}>{props.languageControl}</If>
      <If when={appearanceOn() && !sidebarShown()}>{appearanceCircle()}</If>
      <If when={caption().shown}>
        <WindowCaptionControls label={label} height={barHeight} />
      </If>
    </View>
  );

  // The bar frame's style is passed as a lazy accessor and read inside the
  // native TitleBar element: `sidebarWidth()` reads the reactive
  // `windowSize()`/`insets()` and an eagerly evaluated style object ties the
  // enclosing child effect to layout; a resize re-ran it and replaced the
  // native `TitleBar` node (the same node-replacement mechanism behind issue
  // #141's press drop). Reading `style()` inside the JSX
  // emits a getter on the `TitleBar` props, so the component's props effect
  // patches the host style in place while the node and slots stay mounted.
  // Keep every style argument lazy: pass an accessor, never an already-computed
  // object that reads `windowSize()`/`insets()`.
  const barFrame = (testID: string, style: () => object, content: JSX.Element) =>
    platform.idiom === "terminal" ? (
      <View testID={testID} style={style()}>{content}</View>
    ) : (
      <TitleBar testID={testID} style={style()}>{content}</TitleBar>
    );

  return (
    <View testID="unified-shell" style={{ flex: 1, backgroundColor: nativeGlass ? undefined : token("background") }}>
      <FloatingChromeLayer
        testID="unified-chrome"
        floating={floating}
        nativeGlass={() => nativeGlass}
        explicitNativeGlass={() => props.nativeGlass}
        windowBackdrop={() => props.windowBackdrop}
      />
      <View style={{ flex: 1, flexDirection: "row", minHeight: 0 }}>
        <If when={sidebarShown() && !narrow()}>{sidebarPanel()}</If>
        {mainPanel()}
        <If when={overlay()}>{sidebarPanel()}</If>
      </View>
      {/* The floating native control layer: always the topmost row of the
          window, never a top-bar band. When the sidebar is present its
          TitleBar pane starts at the window's left edge; when collapsed the
          main pane spans the window and owns the left controls. */}
      <View
        testID="unified-controls"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: barHeight(),
          flexDirection: "row",
        }}
      >
        <If when={sidebarShown()}>
          {barFrame("unified-sidebar-bar", () => ({ width: sidebarWidth(), height: barHeight() }), sidebarBar())}
        </If>
        {barFrame("unified-main-bar", () => ({ flex: 1, height: barHeight() }), mainBar())}
      </View>
    </View>
  );
}
