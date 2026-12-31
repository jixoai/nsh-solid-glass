// The native-app shell: a second public layout beside the glass gallery shell.
//
// The reference is a macOS app like Mail or the App Store: one translucent
// window chrome — traffic lights in the sidebar's top band, a toolbar that
// spans the content above it — a vibrancy sidebar with grouped sections,
// counts and one rounded selected row, and a content surface distinct from
// both. Collapsing hides the sidebar and moves its toggle into the toolbar;
// a narrow desktop keeps a drawer, and a phone moves the first four items to a
// bottom bar with the rest behind More in a bottom sheet.
//
// Shared behavior lives in `src/sg/shell-core.tsx`; this file owns the Native
// Vibrancy skin (split title-bar panes, sidebar/toolbar fills, Windows
// captions and phone bottom bar). Every desktop platform — Windows included —
// keeps the first-level navigation in the left sidebar (full, collapsed rail
// or narrow-window drawer); only phones move it to a bottom bar.
//
// Reactivity matches `AppShell`: this body runs once, so `props.activeId`,
// `windowSize()` and tokens are read inside the bindings that use them. A
// consumer passes getters (`activeId={route()}`) to follow its own state.

import { colorScheme, effect, horizontalSizeClass, platform, safeAreaInsets, Scroll, signal, Text, token, View, windowSize, type JSX } from "nsh";
import { Popover, Sheet, TitleBar } from "nsh/base";
import { titleBar, windowState } from "nsh/desktop";
import { BackHandler } from "nsh/mobile";
import { Icon, type IconName } from "./Icon";
import { Btn, Chip } from "./ui";
import { blurStyle, liveBlurBlocked, surfaceStyle } from "./blur-gate";
import { groundedSurface } from "./ground";
import { BLUR, corners, floatingWindowChrome } from "./materials";
import { buildRows, EdgeFade, ProgressiveBlur, type PBMode, type SidebarBlur } from "./progressive-blur";
import { APP_BAR_HEIGHT, RAIL_COMPACT_BREAKPOINT, appWindowControls, nativeToolbarBrandShown, shellSidebarBrandForm, windowBarHeight } from "./window";
import {
  AmbientLight,
  DEFAULT_BRAND,
  FilledContent,
  FloatingCard,
  FloatingChromeLayer,
  PagedContent,
  ShellAppearanceCircle,
  ShellAppearanceButton,
  ShellBrandBlock,
  SlimStatusBar,
  WindowCaptionControls,
  SidebarBlurRamps,
  chromeWindowsBlur,
  contentFillFor,
  contentSurfaceFor,
  floatingInsetFor,
  floatingPaddingFor,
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
} from "./shell-core";

export type { ShellBrand, ShellBrandMode, ShellContentMode, ShellItem, ShellLabels } from "./shell-core";
export type { FloatingPanels } from "./shell-core";

/** The expanded sidebar (fig2), the drawer, and the phone bottom bar. */
const RAIL_FULL = 192;
const RAIL_DRAWER = 280;
const MOBILE_NAV_HEIGHT = 54;
const MOBILE_NAV_MAX = 4;
const MOBILE_RAMP_HEIGHT = 16;

// The sidebar's optional search floats over the nav Scroll, which starts at the
// panel's top edge. The brand now lives in the top bar (the sidebar TitleBar
// pane in `full` mode, the toolbar pane otherwise), so the overlay carries only
// the search row. Fixed heights keep the overlay and the scroll content's top
// clearance equal: panel top padding, the optional search row, and the gap the
// panel used to put before the nav.
const NATIVE_HEADER_PAD_TOP = 4;
const NATIVE_HEADER_GAP = 4;
const NATIVE_SEARCH_HEIGHT = 25;
const NATIVE_SEARCH_GAP = 4;
const NATIVE_SEARCH_MARGIN_BOTTOM = 4;
const nativePanelPadding = (full: boolean) => (full ? 8 : 6);
const nativeHeaderHeight = (full: boolean, withSearch: boolean) =>
  nativePanelPadding(full) + (withSearch ? NATIVE_HEADER_PAD_TOP + NATIVE_SEARCH_HEIGHT + NATIVE_SEARCH_MARGIN_BOTTOM : 0) + NATIVE_HEADER_GAP;

/** How the shell is arranged at this width. */
type ShellMode = "full" | "collapsed" | "drawer" | "mobile";

/** One row of the optional second nav column (a settings section, a workspace
 * view). Consumer-owned: the shell draws the row and reports the press. */
export type SecondaryNavItem = {
  id: string;
  title: string;
  icon?: IconName;
  count?: number | string;
  badge?: string;
  detail?: string;
  disabled?: boolean;
};

/** The optional second nav column, shown between the primary sidebar and the
 * content on desktop widths. Its `activeId` is consumer content state: the
 * primary `activeId` still drives the page transition. */
export type NativeShellSecondaryNav = {
  items: readonly SecondaryNavItem[];
  activeId: string;
  onNavigate: (id: string) => void;
  /** Accessible label for the secondary nav column; also its heading when set. */
  title?: string;
  accessibilityLabel?: string;
  /** Column width in points, default 200 (clamped to the window). */
  width?: number;
  /** Optional heading above the list. */
  header?: JSX.Element;
};

/** What `NativeShell` takes: the nav contract plus the native-app slots. */
export type NativeShellProps = {
  /** Override system material detection (e.g. a GPUI embed reports its host OS
   * but draws no material). Default: platform.idiom !== "terminal" &&
   * systemGlassAvailable(platform.os). */
  nativeGlass?: boolean;
  /** Draw the one-chrome + one-floating-card language instead of the classic
   * toolbar/sidebar/content regions. Default false. */
  floatingCanvas?: boolean;
  /** How the chrome gets its window material on Windows. `"blur"` (default)
   * draws the per-view `windows={{ backdrop: { material: "blur" } }}` host blur
   * behind the sidebar and toolbar. `"window"` uses the window's own
   * system backdrop instead (Windows 11 Mica: an opaque framed `<Window>` /
   * `nsh.json.window` with `"backdrop": "window"`, `"transparent": false`, hidden
   * title bar): every navigation/chrome surface (sidebar, sidebar band, toolbar,
   * toolbar band, the floating chrome layer if on) paints
   * the 40% `floatingWindowChrome()` wash over the material with no per-view
   * blur, a drawer over the page gets an opaque readable fill, and the content
   * column keeps its opaque readable fill. Windows only; other platforms,
   * `nativeGlass={false}` and the default are unchanged. */
  windowBackdrop?: "blur" | "window";
  /** Optional right column and bottom row inside the floating card. They only
   * mount on a desktop at or above their `collapseBelow`; absent by default. */
  floatingPanels?: FloatingPanels;
  /** Nav items; groups are derived in first-seen order, counts shown when full. */
  items: readonly ShellItem[];
  /** The active item id. Pass a getter (`activeId={route()}`) to follow routes. */
  activeId: string;
  /** Called with an item id when a sidebar row or phone tab is pressed. */
  onNavigate: (id: string) => void;
  /** Intent preload: called with an item id when a sidebar row or phone tab is
   * hovered (`onMouseEnter`) or takes keyboard focus
   * (`onFocusIn`). The app owns the effect; the look and behaviour are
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
   * this callback; the phone More sheet is a native Dialog, which takes the
   * back press before any `BackHandler` listener. */
  onBack?: () => boolean;
  /** Brand name/subtitle/mark. Defaults to the theme's own name and glyph. */
  brand?: ShellBrand;
  /** How the brand block draws in the top bar: `"none"` draws no brand at all
   * (only the functional controls), `"logo"` the mark only, `"full"` (default)
   * the mark with the name and subtitle. In `full` mode the brand sits in the
   * sidebar's `TitleBar` pane; when the sidebar is collapsed, a drawer, or the
   * phone layout is on, the toolbar carries it (the mark only on narrow bars).
   * The brand never renders in the sidebar body. */
  brandMode?: ShellBrandMode;
  /** Toolbar title; defaults to the active item's title. */
  title?: string;
  /** Toolbar subtitle; defaults to the active item's detail. */
  subtitle?: string;
  /** Toolbar content at the far right, after the action cluster. */
  headerActions?: JSX.Element;
  /** Toolbar content after the title (chips, a segmented control). */
  headerMeta?: JSX.Element;
  /** The page content, inside the scrolling region and the width cap. */
  children?: JSX.Element;
  /** `"padded"` (default): one padded, max-width-capped scrolling page area.
   * `"fill"`: no outer `Scroll` and no page padding or width cap; children fill
   * the content column's remaining height (below the toolbar, above the status
   * bar / phone nav) so the consumer can render independent scrolling columns. */
  contentMode?: ShellContentMode;
  /** An optional second nav column (desktop/non-mobile) between the primary
   * sidebar and content. The primary `activeId` still drives page transitions;
   * this selection is consumer content state. Hidden in the phone layout. */
  secondaryNav?: NativeShellSecondaryNav;
  /** Called after the built-in sun/moon toggle switches appearance, with the
   * scheme it switched to. Persist it here; the toggle still calls
   * `setColorScheme`. Default behavior is unchanged when omitted. */
  onAppearanceChange?: (scheme: "light" | "dark") => void;
  /** Renders a page by id for the route transition: the layout keeps the
   * leaving page for its BlurOut and the entering one for its BlurIn. With it,
   * `children` is ignored for the page body. */
  renderPage?: (id: string) => JSX.Element;
  /** Extra content in the sidebar's top band, after the toggle and brand block
   * in the sidebar `TitleBar` pane. */
  sidebarHeader?: JSX.Element;
  /** A 25 pt search field at the sidebar's top edge (overlay), below the
   * `TitleBar` pane; hidden when collapsed. */
  sidebarSearch?: JSX.Element;
  /** Toolbar content before the title, in a pill capsule (back/forward). */
  toolbarLeading?: JSX.Element;
  /** Toolbar actions after the title, in a pill capsule (refresh, compose). */
  toolbarActions?: JSX.Element;
  /** A 31 pt search pill at the toolbar's far right. */
  toolbarSearch?: JSX.Element;
  /** Extra sidebar content above the appearance toggle. */
  railFooter?: JSX.Element;
  /** A language control shown in the toolbar (e.g. `LanguageSwitcher`). */
  languageControl?: JSX.Element;
  /** Built-in sun/moon appearance toggle in the chrome. Default true. */
  appearanceToggle?: boolean;
  /** Localized labels for the shell's own controls. Defaults to English. */
  labels?: Partial<ShellLabels>;
  /** The three radial light pools behind the layout. Default true. */
  ambientLight?: boolean;
  /** The content column's maximum width in points. Default 1120. */
  contentMaxWidth?: number;
  /** Status bar, left slot. The slim row renders when either status slot is
   * set (desktop; hidden on phones). */
  statusLeft?: JSX.Element;
  /** Status bar, right slot. */
  statusRight?: JSX.Element;
  /** Show the status bar row when a status slot is set. Default true. */
  showStatusBar?: boolean;
  /** Bottom navigation on phones and narrow non-desktop windows. Default true. */
  mobileNav?: boolean;
  /** How many items the bottom bar shows before More. Default 4. */
  mobileNavMax?: number;
  /** Draw the phone shell on any platform, for a preview or a tablet app. */
  forceMobile?: boolean;
  /** Start with the sidebar collapsed. Default false. */
  defaultCollapsed?: boolean;
  /** Called when the sidebar's pinned state toggles (collapse or expand), with
   * the new collapsed state. Drawer open/close toggles are not reported. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** The sidebar edge blur. `"auto"` (default) mounts a ramp only while the
   * nav overflows: bottom at the top, both mid-scroll, top at the end.
   * `"always"` draws both ramps whenever the sidebar has content; `"off"`
   * removes the ramps and the measurement. */
  sidebarBlur?: SidebarBlur;
  /** Ramp depth in points, clamped to 8–48. Default 18. */
  sidebarBlurHeight?: number;
  /** Native masked blur or the opaque fallback, shared by the sidebar ramps
   * and the phone bottom-bar edge ramp. Default `nativeMode()`; a GPUI embed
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

/** One circular 31 pt glass control (secondary), shared by the toolbar toggle,
 * the sidebar collapse control and the compact overflow trigger. */
function circleButton(icon: IconName, label: string, onPress: () => void, selected = false) {
  return (
    <Btn
      kind="secondary"
      size="sm"
      icon={icon}
      accessibilityLabel={label}
      selected={selected}
      onPress={onPress}
      style={{ width: 31, height: 31, paddingHorizontal: 0, paddingVertical: 0, ...corners(999) }}
    />
  );
}

/**
 * The native window: one `TitleBar` across the window with a vibrancy sidebar
 * band and a toolbar band, a grouped sidebar that hides when collapsed, and a
 * phone bottom bar with a More sheet.
 */
export function NativeShell(props: NativeShellProps) {
  const pinned = signal(!(props.defaultCollapsed ?? false));
  const drawer = signal(false);
  const more = signal(false);
  const scroll = useContentScroll(() => props.activeId);

  const insets = safeAreaInsets();
  // The sidebar is the platform's material on macOS/Windows/iOS: the app fill
  // and blur only exist where no system material would draw (web, Linux,
  // Android, a terminal — which reports the machine's OS but draws cells; a
  // GPUI embed reports its host OS and is a documented boundary there).
  const nativeGlass = resolveNativeGlass(props.nativeGlass);
  // A non-native drawer floats over the page (not the window): its translucent
  // tint plus blur lets the page show through and its layers read grey. It
  // paints one opaque readable fill (the tint the Mica drawer uses) with no
  // backdrop blur and no edge ramps; native materials and Mica are unchanged.
  const drawerOpaque = () => !nativeGlass;
  // Windows 11 Mica: the window's own material is behind the client area, so
  // no per-view `windows={{ backdrop: { material: "blur" } }}` may paint and
  // the navigation/chrome surfaces wear the 40% wash instead of a fill.
  const mica = () => micaWindow(nativeGlass, props.windowBackdrop);
  const isMobile = () =>
    (props.mobileNav ?? true) &&
    (props.forceMobile ?? (!platform.desktop && platform.idiom !== "terminal" && (windowSize().width < 600 || horizontalSizeClass() === "compact")));
  const mode = (): ShellMode => {
    if (isMobile()) return "mobile";
    const width = windowSize().width;
    if (width < 760 || horizontalSizeClass() === "compact") return "drawer";
    return pinned() ? "full" : "collapsed";
  };
  const railShown = () => mode() === "full";
  const railWidth = () => (mode() === "full" ? RAIL_FULL : 0);
  // A frameless Windows window (a transparent window: nsh draws no caption
  // strip and `titleBar()` reports zeros) needs the app to draw its three
  // caption buttons through `desktop={{ windowControl }}`. Framed
  // hidden-title-bar windows (Mica) keep the runtime's captions.
  const caption = () =>
    appWindowControls({
      os: platform.os,
      desktop: platform.desktop,
      idiom: platform.idiom,
      nativeRight: platform.desktop ? titleBar().right : 0,
      fullScreen: windowState()?.mode === "fullScreen",
    });
  // The native TitleBar reserves these from its own place; the split bars make
  // the sidebar pane own the left controls and the toolbar pane own the right.
  // (`toolbarControlInset()` in `window.ts` states that contract for tests and
  // readouts; the sidebar is the left rail on every desktop platform.)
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

  // The floating canvas: one chrome layer owns the window material, the bar
  // panes and sidebar draw no fill over it, and one card carries the page.
  // The classic branch below stays untouched when the prop is absent/false.
  const floating = () => props.floatingCanvas === true;
  const floatingInset = () =>
    floatingInsetFor(windowSize().width < RAIL_COMPACT_BREAKPOINT || horizontalSizeClass() === "compact");
  // The card clears the chrome by the inset on top/left/right; the
  // content/status/phone bar already reserve `insets().bottom`, so bottom
  // padding stays the floating inset without double-counting the safe area.
  const floatingPadding = () =>
    floatingPaddingFor(floatingInset(), {
      leftExtra: railShown() ? 0 : insets().left,
      rightInset: insets().right,
    });
  const panels = useFloatingPanels(floating, () => props.floatingPanels);

  // The three native surfaces. Dark: toolbar lighter than sidebar, both above
  // the content; light: content brightest, sidebar deepest. All are derived
  // from the theme tokens, so a brand override or light/dark switch follows.
  const sidebarFill = () => nativeSidebarTint(false);
  const toolbarFill = () =>
    colorScheme() === "dark"
      ? `color-mix(in oklab, ${token("foreground")} 9%, ${token("background")})`
      : `color-mix(in oklab, ${token("background")} 88%, ${token("glass-rim")})`;
  const contentSurface = () => contentSurfaceFor(nativeGlass);
  const sidebarInk = () => sidebarInkFor();

  const items = () => props.items;
  const label = <K extends keyof ShellLabels>(key: K): string => shellLabel(props.labels, key);
  const brand = () => props.brand ?? DEFAULT_BRAND;
  const activeItem = () => items().find((item) => item.id === props.activeId);
  const title = () => props.title ?? activeItem()?.title ?? "";
  const subtitle = () => props.subtitle ?? activeItem()?.detail ?? "";
  const appearanceOn = () => props.appearanceToggle ?? true;
  const ambientOn = () => props.ambientLight ?? true;
  const maxWidth = () => props.contentMaxWidth ?? 1120;
  const fillContent = () => props.contentMode === "fill";
  const secondary = () => props.secondaryNav;

  // Sidebar edge blur, shared by the docked sidebar and the drawer. An opaque
  // fallback drawer draws no blur or ramps, so it takes `off` (no measurement
  // handlers, no stacks).
  const blur = useSidebarBlur({
    sidebarBlur: () => (mode() === "drawer" && drawer() && drawerOpaque() ? "off" : props.sidebarBlur),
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
    const own = mode() === "drawer" && drawer();
    const host = Boolean(props.onBack);
    if (!own && !host) return;
    const stop = BackHandler.on("press", () => {
      if (mode() === "drawer" && drawer()) {
        drawer.set(false);
        return true;
      }
      return props.onBack?.() === true;
    });
    return stop;
  });
  // The second column is desktop chrome: the phone layout drops it rather than
  // squeezing the content column. It stays when the primary rail is collapsed
  // because it is independent of the rail.
  const secondaryShown = () => mode() !== "mobile" && secondary() !== undefined;
  const secondaryWidth = () => Math.max(160, Math.min(secondary()?.width ?? 200, windowSize().width - 420));
  const mobileTabs = () => items().slice(0, Math.max(1, props.mobileNavMax ?? MOBILE_NAV_MAX));
  const showMore = () => items().length > mobileTabs().length;
  const moreActive = () => more() || !mobileTabs().some((item) => item.id === props.activeId);
  const compactToolbar = () => mode() === "drawer" && windowSize().width < 760;
  const compactOverflow = () =>
    compactToolbar() && (Boolean(props.headerMeta) || Boolean(props.toolbarActions) || Boolean(props.toolbarSearch));
  const sheetHeight = () => Math.max(420, Math.min(640, Math.round(windowSize().height * 0.68)));

  const go = (id: string) => {
    props.onNavigate(id);
    drawer.set(false);
    more.set(false);
  };
  const toggleDrawer = () => drawer.set(!drawer());
  const toggleSidebar = () => {
    if (mode() === "drawer") toggleDrawer();
    else {
      const next = !pinned();
      pinned.set(next);
      props.onCollapsedChange?.(!next);
    }
  };
  // The built-in toggle keeps its behavior — the scheme switches immediately —
  // and then hands the new value to the consumer so it can persist it.
  const toggleAppearance = () => shellToggleAppearance(props.onAppearanceChange);

  // The brand lives in the top bar (the sidebar TitleBar pane in `full` mode,
  // the toolbar pane otherwise) — never in the sidebar body. `brandMode` is
  // the additive prop; `nativeToolbarBrandShown` decides the toolbar half and
  // the sidebar pane owns the brand whenever the sidebar is shown.
  const brandMode = () => shellBrandMode(props.brandMode);
  const brandShown = () => brandMode() !== "none";
  // A narrow bar (compact toolbar, drawer, phone) shrinks `"full"` to the mark
  // only so the page title keeps its width.
  const brandCompact = () => compactToolbar() || mode() === "drawer" || mode() === "mobile";
  // The sidebar TitleBar pane is 192 pt at the window's left edge: on a real
  // host the runtime's traffic-light inset (`titleBar().left`, ≈77 pt) plus the
  // 31 pt toggle and the pane's gap/padding leave too little room for the full
  // brand block (name + subtitle would ellipsis-clip), so the pane's brand
  // shrinks to the mark only — and the same holds when a `sidebarHeader` slot
  // shares the pane. Headless reports left 0, so the pure helper takes the
  // inset explicitly (tests stub `nsh/desktop` `titleBar.left`).
  const sidebarBrandMode = () =>
    shellSidebarBrandForm({
      mode: brandMode(),
      narrow: false,
      paneWidth: RAIL_FULL + insets().left,
      toggleWidth: 31,
      pad: 10 + 6,
      leftInset: titleLeft(),
      slot: Boolean(props.sidebarHeader),
    });

  // A full-pill capsule of grouped actions: two layers of glass-control, a
  // top rim, a hairline and a contact shadow. Give it 1 pt Views as dividers.
  const capsule = (content: JSX.Element) => (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 2,
        paddingHorizontal: 3,
        paddingVertical: 2,
        ...corners(999),
        backgroundColor: token("glass-control"),
        backgroundImage: `linear-gradient(${token("glass-control")}, ${token("glass-control")})`,
        ...blurStyle(BLUR.control),
        boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 0 0 1px ${token("glass-inner")}, 0 0 0 1px ${token("glass-edge")}, 0 1px 2px ${token("glass-contact")}`,
      }}
    >
      {content}
    </View>
  );

  const searchPill = (content: JSX.Element) => (
    <View
      style={{
        height: 31,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        ...corners(999),
        backgroundColor: token("glass-control"),
        backgroundImage: `linear-gradient(180deg, ${token("glass-rim")}, transparent)`,
        ...blurStyle(BLUR.control),
        boxShadow: `inset 0 0 0 1px ${token("glass-edge")}, 0 1px 2px ${token("glass-contact")}`,
      }}
    >
      {content}
    </View>
  );

  const navRow = (item: () => ShellItem, full: () => boolean) => {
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
          minHeight: 28,
          justifyContent: full() ? "flex-start" : "center",
          gap: 9,
          paddingHorizontal: full() ? 10 : 0,
          paddingVertical: 4,
          ...corners(7),
          ...(active() ? selectedPane() : {}),
        }}
      >
        <Icon name={item().icon} size={15} tint={active() ? token("foreground") : token("muted-foreground")} />
        <If when={full()}>
          <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 }}>
            <Text style={{ fontSize: 13, fontWeight: active() ? "600" : "450", color: active() ? token("foreground") : sidebarInk() }}>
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
        </If>
      </Btn>
    );
  };

  const navList = (full: () => boolean) => (
    <View style={{ gap: 12, paddingBottom: 10 }}>
      <Each of={groupItems(items())} key={(group) => group.group}>
        {(group) => (
          <View style={{ gap: 2 }}>
            <If when={full()}>
              <Text style={{ fontSize: 11, fontWeight: "600", color: sidebarInk(), paddingHorizontal: 12, paddingBottom: 3 }}>
                {group().group}
              </Text>
            </If>
            <Each of={group().items} key={(item) => item.id}>
              {(item) => navRow(item, full)}
            </Each>
          </View>
        )}
      </Each>
    </View>
  );

  const secondaryRow = (item: () => SecondaryNavItem) => {
    const active = () => secondary()?.activeId === item().id;
    const disabled = () => item().disabled === true;
    return (
      <Btn
        kind="ghost"
        disabled={disabled()}
        selected={active()}
        onPress={() => {
          if (!disabled()) secondary()?.onNavigate(item().id);
        }}
        accessibilityLabel={item().title}
        style={{
          width: "100%",
          minHeight: 28,
          justifyContent: "flex-start",
          gap: 9,
          paddingHorizontal: 10,
          paddingVertical: 5,
          ...corners(7),
          ...(active() ? selectedPane() : {}),
        }}
      >
        <If when={Boolean(item().icon)}>
          <Icon name={item().icon as IconName} size={15} tint={active() ? token("foreground") : token("muted-foreground")} />
        </If>
        <View style={{ flex: 1, gap: 1, minWidth: 0 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 }}>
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
          <If when={Boolean(item().detail)}>
            <Text style={{ fontSize: 11, color: sidebarInk(), numberOfLines: 1 }}>{item().detail ?? ""}</Text>
          </If>
        </View>
      </Btn>
    );
  };

  // A second column of the workspace: its own scroll, its own selection, the
  // same small pane of glass for the selected row as the primary sidebar. It
  // sits beside the content on every desktop mode, including a collapsed rail;
  // the phone layout does not render it.
  const secondaryPanel = () => {
    const nav = secondary();
    if (!nav) return null;
    const label = nav.accessibilityLabel ?? nav.title;
    return (
      <View
        testID="native-secondary-nav"
        role="navigation"
        accessibilityLabel={label}
        style={{
          width: secondaryWidth(),
          flexShrink: 0,
          // Inside the floating card the secondary column is an internal pane
          // of the one card, so it drops its own fill and keeps a hairline.
          ...(floating() ? {} : contentSurface()),
          // The column separates from the sidebar (when one is docked) and
          // from the content; the content drops its own left rule so the
          // boundary is one hairline, not two.
          boxShadow:
            floating() || !railShown()
              ? `inset -1px 0 0 ${token("border")}`
              : `inset 1px 0 0 ${token("border")}, inset -1px 0 0 ${token("border")}`,
        }}
      >
        <If when={Boolean(nav.header)}>
          <View style={{ paddingHorizontal: 12, paddingTop: 12, paddingBottom: 4 }}>{nav.header}</View>
        </If>
        <If when={!nav.header && Boolean(nav.title)}>
          <Text role="header" style={{ fontSize: 11, fontWeight: "600", color: sidebarInk(), paddingHorizontal: 18, paddingTop: 12, paddingBottom: 4 }}>
            {nav.title ?? ""}
          </Text>
        </If>
        <Scroll testID="native-secondary-nav-scroll" style={{ flex: 1 }}>
          <View style={{ gap: 2, paddingHorizontal: 8, paddingVertical: 8 }}>
            <Each of={nav.items} key={(item) => item.id}>
              {(item) => secondaryRow(item)}
            </Each>
          </View>
        </Scroll>
      </View>
    );
  };

  // With blur off the sidebar mounts no measurement handlers; turning it back
  // on remounts the Scroll and measures the current nav instead of a stale one.
  // `edgeFade` keeps the measurements wired even with blur off; the mask lives
  // on a wrapper around the Scroll (the viewport box, not the scrolling
  // content) so it fades the list's edges as rows move.
  const sidebarNavScroll = (full: () => boolean, inDrawer: boolean, measure: boolean) => (
    <EdgeFade
      enabled={blur.edgeFade}
      state={blur.edgeState}
      testID={inDrawer ? "native-drawer-edge-fade" : "native-sidebar-edge-fade"}
      style={{ flex: 1, minHeight: 0 }}
    >
      <Scroll
        testID={inDrawer ? "native-drawer-sidebar-nav" : "native-sidebar-nav"}
        onLayout={blur.scrollLayout(measure)}
        onScroll={blur.scrollEvent(measure)}
        style={{ flex: 1 }}
      >
        <View
          style={{
            paddingTop: nativeHeaderHeight(full(), full() && Boolean(props.sidebarSearch)),
            // The panel has no padding of its own, so the nav content carries
            // it and the edge ramps span the panel's true left/right edges.
            paddingLeft: nativePanelPadding(full()) + (inDrawer ? 0 : insets().left),
            paddingRight: nativePanelPadding(full()),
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

  const sidebarFooter = (full: () => boolean, inDrawer: boolean) => (
    <View
      testID={inDrawer ? "native-drawer-footer" : "native-sidebar-footer"}
      style={{
        gap: 6,
        paddingTop: 10,
        // The footer carries the panel's side and bottom pad so the ramps
        // above it can span the panel's full width.
        paddingLeft: nativePanelPadding(full()) + (inDrawer ? 0 : insets().left),
        paddingRight: nativePanelPadding(full()),
        paddingBottom: nativePanelPadding(full()),
        borderTopWidth: floating() ? 0 : 1,
        borderTopColor: token("border"),
      }}
    >
      {props.railFooter}
      <View style={{ flexDirection: full() ? "row" : "column", alignItems: "center", gap: 6, width: "100%" }}>
        <If when={appearanceOn() && full()}>{appearanceButton(full)}</If>
        <If when={appearanceOn() && !full()}>
          <View style={{ width: "100%", alignItems: "center" }}>{appearanceButton(full)}</View>
        </If>
      </View>
    </View>
  );

  // The optional search floats over the full-height nav Scroll, anchored at
  // the panel's top edge so scrolled rows pass beneath it and the top ramp.
  // The brand now lives in the top bar, so the overlay carries only the search.
  const sidebarHeaderOverlay = (full: () => boolean, inDrawer: boolean) => (
    <View
      testID={inDrawer ? "native-drawer-sidebar-header" : "native-sidebar-overlay-header"}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1,
        pointerEvents: "box-none",
        height: nativeHeaderHeight(full(), full() && Boolean(props.sidebarSearch)),
        boxSizing: "border-box",
        paddingTop: nativePanelPadding(full()),
        // The overlay reaches the panel's true edge; its content keeps the
        // pad the panel used to carry so the search sits where it did.
        paddingLeft: nativePanelPadding(full()) + (inDrawer ? 0 : insets().left),
        paddingRight: nativePanelPadding(full()),
        paddingBottom: NATIVE_HEADER_GAP,
        gap: NATIVE_SEARCH_GAP,
      }}
    >
      <If when={full() && Boolean(props.sidebarSearch)}>
        <View
          testID={inDrawer ? "native-drawer-sidebar-search" : "native-sidebar-search"}
          style={{
            height: NATIVE_SEARCH_HEIGHT,
            justifyContent: "center",
            ...corners(7),
            backgroundColor: token("glass-control"),
            boxShadow: `inset 0 0 0 1px ${token("glass-edge")}`,
            paddingHorizontal: 7,
            marginBottom: NATIVE_SEARCH_MARGIN_BOTTOM,
          }}
        >
          {props.sidebarSearch}
        </View>
      </If>
    </View>
  );

  const sidebarPanel = (full: () => boolean, inDrawer = false) => (
    <View
      testID={inDrawer ? "native-drawer-sidebar" : "native-sidebar"}
      macos={floating() && !inDrawer ? undefined : { backdrop: { material: "sidebar", blending: inDrawer ? "withinWindow" : "behindWindow" } }}
      windows={floating() && !inDrawer ? undefined : chromeWindowsBlur(mica())}
      ios={floating() && !inDrawer ? undefined : { backdropMaterial: "regular" }}
      style={{
        width: inDrawer ? RAIL_DRAWER : railWidth() + insets().left,
        ...(inDrawer ? { flex: 1 } : {}),
        // No panel padding: the header overlay, the nav content and the
        // footer carry it, so the edge ramps span the panel's true edges. The
        // nav Scroll still reaches the panel's top edge; the overlay header
        // owns the top inset instead.
        gap: 4,
        // Native glass platforms show the system material alone; on fallback
        // platforms the token-derived tint and blur carry the sidebar. iOS
        // pairs `backdropMaterial` with a positive blur radius to draw. On
        // the floating canvas the chrome owns the material, so a docked
        // sidebar adds no fill; a drawer keeps its material because it floats
        // over the card.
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
                  ? { ...groundedSurface(sidebarFill(), BLUR.pane, []) }
                  : { backgroundColor: nativeSidebarTint(true) }),
        boxShadow: floating() && !inDrawer ? undefined : `inset -1px 0 0 ${token("sidebar-border")}, inset 0 1px 0 ${token("glass-inner")}`,
      }}
    >
      <View style={{ flex: 1, minHeight: 0, position: "relative" }}>
        {sidebarHeaderOverlay(full, inDrawer)}
        <If when={blur.setting() === "off" && !blur.edgeFade()}>{sidebarNavScroll(full, inDrawer, false)}</If>
        <If when={blur.setting() !== "off" || blur.edgeFade()}>{sidebarNavScroll(full, inDrawer, true)}</If>
        <SidebarBlurRamps
          idPrefix="native"
          blur={blur}
          headerHeight={() => nativeHeaderHeight(full(), full() && Boolean(props.sidebarSearch))}
        />
      </View>
      {sidebarFooter(full, inDrawer)}
    </View>
  );

  const toolbar = (
    <View
      testID="native-toolbar"
      style={{
        flex: 1,
        minWidth: 0,
        height: "100%",
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingLeft: (railShown() ? 10 : 12) + insets().left,
        paddingRight: caption().shown ? 0 : 12 + insets().right,
        paddingTop: platform.idiom === "terminal" ? 0 : insets().top,
        // On the floating canvas the full-window chrome owns the material;
        // the classic layout keeps its own toolbar fill, blur and hairline.
        // On the Mica path the bar frame (`toolbarBarStyle`) owns the 40%
        // wash and the bottom hairline across the full band (including the
        // caption reserve), so the inner toolbar paints no fill or shadow.
        ...(floating()
          ? {}
          : mica()
            ? {}
            : {
                ...surfaceStyle(toolbarFill(), BLUR.pane),
                boxShadow: `inset 0 -1px 0 ${token("border")}`,
              }),
      }}
    >
      {/* Left cluster: the sidebar toggle (when the sidebar is gone), the brand
          block (when the sidebar pane does not own it) and the leading capsule. */}
      <If when={!railShown() && mode() !== "mobile"}>
        {circleButton("panel-left", mode() === "drawer" ? (drawer() ? label("closeMenu") : label("openMenu")) : label("expandSidebar"), toggleSidebar, drawer())}
      </If>
      <If when={brandShown() && nativeToolbarBrandShown(mode(), compactToolbar(), drawer())}>
        <View testID="native-toolbar-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 0, flexShrink: 1 }}>
          <ShellBrandBlock brand={brand} mode={brandMode} compact={brandCompact} markTestID="native-brand-mark" size={24} />
        </View>
      </If>
      <If when={!compactToolbar() && Boolean(props.toolbarLeading)}>{capsule(props.toolbarLeading)}</If>
      {/* Middle region: the title/subtitle block is centered on wide widths
          and left-aligned after the brand on compact/drawer/mobile bars. */}
      <View
        testID="native-title-region"
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: brandCompact() ? "flex-start" : "center",
        }}
      >
        <View style={{ flexDirection: "column", gap: 0, minWidth: 0, alignItems: brandCompact() ? "flex-start" : "center", maxWidth: "100%" }}>
          <Text
            testID="native-shell-title"
            role="header"
            style={{ fontSize: 14, fontWeight: "600", color: token("foreground"), numberOfLines: 1, maxWidth: "100%", ...(brandCompact() ? {} : { textAlign: "center" }) }}
          >
            {title()}
          </Text>
          <If when={!compactToolbar() && Boolean(subtitle())}>
            <Text
              testID="native-shell-subtitle"
              style={{ fontSize: 11, color: token("muted-foreground"), numberOfLines: 1, maxWidth: "100%", ...(brandCompact() ? {} : { textAlign: "center" }) }}
            >
              {subtitle()}
            </Text>
          </If>
        </View>
      </View>
      <If when={!compactToolbar() && mode() !== "mobile"}>{props.headerMeta}</If>
      <If when={!compactToolbar() && mode() !== "mobile" && Boolean(props.toolbarActions)}>{capsule(props.toolbarActions)}</If>
      {props.headerActions}
      <If when={Boolean(props.languageControl)}>{props.languageControl}</If>
      <If when={!railShown() && appearanceOn()}>
        <ShellAppearanceCircle label={label} onPress={toggleAppearance} />
      </If>
      <If when={!compactToolbar() && mode() !== "mobile" && Boolean(props.toolbarSearch)}>{searchPill(props.toolbarSearch)}</If>
      <If when={compactOverflow()}>
        <Popover
          placement="bottom"
          align="end"
          popupStyle={{ ...popoverSurface(), padding: 10 }}
          trigger={<Btn kind="secondary" size="sm" icon="ellipsis" accessibilityLabel={label("moreToolbarActions")} style={{ width: 31, height: 31, paddingHorizontal: 0, paddingVertical: 0, ...corners(999) }} />}
        >
          <View style={{ gap: 8, alignItems: "flex-start" }}>
            {props.headerMeta}
            <If when={Boolean(props.toolbarActions)}>{capsule(props.toolbarActions)}</If>
            <If when={Boolean(props.toolbarSearch)}>{searchPill(props.toolbarSearch)}</If>
          </View>
        </Popover>
      </If>
      <If when={caption().shown}>
        <WindowCaptionControls label={label} height={barHeight} />
      </If>
    </View>
  );

  // The sidebar's own top band: the left cluster is the collapse control, the
  // brand block and the optional `sidebarHeader`. The brand leaves the sidebar
  // body; it is only here in the split `TitleBar` pane while the sidebar shows.
  const sidebarHeaderBar = (
    <View
      testID="native-sidebar-header"
      style={{
        flex: 1,
        height: "100%",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-start",
        gap: 6,
        paddingRight: 10,
        paddingTop: platform.idiom === "terminal" ? 0 : insets().top,
      }}
    >
      {/* The toggle never shrinks and the brand mark itself keeps its 24 pt
          (`ShellBrandBlock` wraps the mark in a non-shrinking `flexShrink: 0`
          holder: without it a wide slot collapses the wrapper to width 0 and
          the mark paints under the slot). The brand wrapper stays shrinkable
          so a long brand name ellipsizes inside the pane, and the slot
          container takes the leftover room, shrinks and clips its single line
          so a wide slot never overlaps the mark nor overflows the pane. */}
      <View style={{ flexShrink: 0, flexDirection: "row", alignItems: "center" }}>{circleButton("panel-left", label("collapseSidebar"), toggleSidebar)}</View>
      <If when={brandShown()}>
        <View testID="native-sidebar-brand" style={{ flexDirection: "row", alignItems: "center", minWidth: 24, flexShrink: 1 }}>
          <ShellBrandBlock brand={brand} mode={sidebarBrandMode} compact={() => false} markTestID="native-brand-mark" size={24} gap={8} />
        </View>
      </If>
      <If when={Boolean(props.sidebarHeader)}>
        <View testID="native-sidebar-slot" style={{ flexGrow: 1, flexShrink: 1, flexBasis: "auto", minWidth: 0, overflow: "hidden", flexDirection: "row", alignItems: "center" }}>
          {props.sidebarHeader}
        </View>
      </If>
    </View>
  );

  // A split title bar: the sidebar pane owns the traffic-light edge and the
  // toolbar pane ends at the caption-button edge, so each native TitleBar
  // reserves exactly the system room for the pane it covers. `toolbarControlInset`
  // in `window.ts` states that contract for tests and readouts.
  // The sidebar top band uses the sidebar material so its vibrancy matches
  // the sidebar below; the toolbar band keeps the titlebar material over its fill.
  //
  // The style is passed as a getter on the `TitleBar` props, not as an eagerly
  // evaluated value: `toolbarBarStyle`/`sidebarBarStyle` read scheme-reactive
  // tokens, and evaluating them here would tie the enclosing child effect to
  // the scheme. A scheme flip would then re-run the effect and replace the
  // native `TitleBar` node (re-parenting its slot children), which drops press
  // handling for nested Rust-component buttons in those slots (same family as
  // issue #141; toggling appearance made header slot buttons inert before this
  // fix). The getter is read by the component's own props effect and updates
  // the host style in place (`Op::SetStyle`), so the surface still reacts to
  // light/dark while the node stays mounted. Keep every style argument lazy:
  // call `barFrame(..., () => style, ...)` or pass a style accessor, never an
  // already-computed object that reads `token()`/`colorScheme()`.
  const barFrame = (testID: string, style: () => object, content: JSX.Element, sidebar = false) =>
    platform.idiom === "terminal" ? (
      <View testID={testID} style={style()}>{content}</View>
    ) : (
      <TitleBar
        testID={testID}
        style={style()}
        macos={floating() ? undefined : { backdrop: { material: sidebar ? "sidebar" : "titlebar", blending: "behindWindow" } }}
        windows={floating() ? undefined : chromeWindowsBlur(mica())}
        ios={floating() ? undefined : { backdropMaterial: sidebar ? "regular" : "thick" }}
      >
        {content}
      </TitleBar>
    );

  const sidebarBarStyle = () => ({
    width: railWidth() + insets().left,
    height: barHeight(),
    // Same rule as the sidebar panel: the system material owns this band on
    // native platforms; the token tint and blur are the readable fallback.
    // On the floating canvas the full-window chrome layer owns it instead.
    ...(floating()
      ? {}
      : mica()
        ? floatingWindowChrome()
        : nativeGlass
          ? platform.os === "ios" && !liveBlurBlocked()
            ? { backdropFilter: BLUR.pane }
            : {}
          : sidebarBlurCapable(props.nativeGlass)
            ? { ...groundedSurface(sidebarFill(), BLUR.pane, []) }
            : { backgroundColor: nativeSidebarTint(true) }),
    boxShadow: floating() ? undefined : `inset -1px 0 0 ${token("sidebar-border")}`,
  });

  const toolbarBarStyle = () => ({
    flex: 1,
    height: barHeight(),
    ...(floating()
      ? {}
      : mica()
        // On the Mica path the bar frame itself carries the 40% wash and the
        // bottom hairline so both span the caption-button reserve the native
        // TitleBar keeps on its right (the inner toolbar stops at its content
        // box); a second wash on the inner toolbar would double the tint.
        ? { ...floatingWindowChrome(), boxShadow: `inset 0 -1px 0 ${token("border")}` }
        : {
            ...surfaceStyle(toolbarFill(), BLUR.pane),
            boxShadow: `inset 0 -1px 0 ${token("border")}`,
          }),
  });

  const topRow = (
    <View style={{ flexDirection: "row", minWidth: 0 }}>
      <If when={railShown()}>{barFrame("native-sidebar-bar", sidebarBarStyle, sidebarHeaderBar, true)}</If>
      {barFrame("native-toolbar-bar", toolbarBarStyle, toolbar)}
    </View>
  );

  const mobileTab = (item: () => ShellItem) => {
    const active = () => props.activeId === item().id;
    return (
      <Btn
        kind="ghost"
        selected={active()}
        accessibilityLabel={item().title}
        onPress={() => go(item().id)}
        onMouseEnter={props.onItemIntent ? () => props.onItemIntent?.(item().id) : undefined}
        onFocusIn={props.onItemIntent ? () => props.onItemIntent?.(item().id) : undefined}
        style={{ flex: 1, flexDirection: "column", gap: 3, paddingHorizontal: 2, paddingVertical: 5, ...corners(10), ...(active() ? selectedPane() : {}) }}
      >
        <Icon name={item().icon} size={17} tint={active() ? token("foreground") : token("muted-foreground")} />
        <Text style={{ fontSize: 10, fontWeight: active() ? "600" : "450", color: active() ? token("foreground") : token("muted-foreground"), numberOfLines: 1 }}>
          {item().title}
        </Text>
      </Btn>
    );
  };

  const moreTab = () => (
    <Btn
      kind="ghost"
      selected={moreActive()}
      accessibilityLabel={label("more")}
      onPress={() => more.set(true)}
      style={{ flex: 1, flexDirection: "column", gap: 3, paddingHorizontal: 2, paddingVertical: 5, ...corners(10), ...(moreActive() ? selectedPane() : {}) }}
    >
      <Icon name="ellipsis" size={17} tint={moreActive() ? token("foreground") : token("muted-foreground")} />
      <Text style={{ fontSize: 10, fontWeight: "450", color: token("muted-foreground"), numberOfLines: 1 }}>{label("more")}</Text>
    </Btn>
  );

  const contentPadding = () => (mode() === "mobile" ? 16 : railShown() ? 24 : 22);
  const statusBarShown = () =>
    mode() !== "mobile" && (props.showStatusBar ?? true) && Boolean(props.statusLeft || props.statusRight);
  const contentBottom = () => (mode() === "mobile" ? MOBILE_NAV_HEIGHT + insets().bottom + 14 : 24 + (statusBarShown() ? 0 : insets().bottom));

  // The page area shared by both branches: ambient light, the scroll or fill
  // body, the status bar and the phone nav. The classic branch wraps it in the
  // opaque content column; the floating branch puts it inside the card.
  const contentBody = (
    <>
      <AmbientLight on={ambientOn} />
      {/* Fill mode: the page fills the column and owns its own scrolling,
          with the safe-area sides/bottom and the phone nav kept clear. */}
      <If when={fillContent()}>
        <FilledContent
          testID="native-shell-fill"
          style={() => ({
            paddingLeft: floating() || railShown() ? 0 : insets().left,
            paddingRight: floating() ? 0 : insets().right,
            paddingBottom: mode() === "mobile" ? MOBILE_NAV_HEIGHT + insets().bottom : statusBarShown() ? 0 : insets().bottom,
          })}
          activeId={() => props.activeId}
          renderPage={() => props.renderPage}
          body={() => props.children}
          ground={() => (floating() ? [token("card")] : [contentFillFor()])}
        />
      </If>
      <If when={!fillContent()}>
        <PagedContent
          testID="native-shell-scroll"
          scroll={scroll}
          activeId={() => props.activeId}
          renderPage={() => props.renderPage}
          body={() => props.children}
          ground={() => (floating() ? [token("card")] : [contentFillFor()])}
          paddingLeft={() => (floating() ? contentPadding() - floatingInset() : contentPadding()) + (!floating() && !railShown() ? insets().left : 0)}
          paddingRight={() => (floating() ? contentPadding() - floatingInset() : contentPadding()) + (floating() ? 0 : insets().right)}
          paddingTop={() => 24}
          paddingBottom={contentBottom}
          maxWidth={maxWidth}
        />
      </If>

      <If when={statusBarShown()}>
        <SlimStatusBar
          testID="native-status-bar"
          left={() => props.statusLeft}
          right={() => props.statusRight}
          paddingLeft={() => 18 + (floating() || railShown() ? 0 : insets().left)}
          paddingRight={() => 18 + (floating() ? 0 : insets().right)}
          paddingBottom={() => 6 + insets().bottom}
          background={() => (floating() ? {} : { backgroundColor: contentFillFor() })}
        />
      </If>

      <If when={mode() === "mobile"}>
        <>
          <ProgressiveBlur
            testID="native-mobile-ramp"
            rows={() => buildRows({ count: 3, maxBlur: 2, dir: "bottom", mode: blur.rampMode() })}
            style={{ position: "absolute", left: 0, right: 0, bottom: MOBILE_NAV_HEIGHT + insets().bottom, height: MOBILE_RAMP_HEIGHT }}
          />
          <View
            testID="native-mobile-nav"
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: MOBILE_NAV_HEIGHT + insets().bottom,
              paddingBottom: insets().bottom,
              paddingLeft: 8 + (floating() ? 0 : insets().left),
              paddingRight: 8 + (floating() ? 0 : insets().right),
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              ...surfaceStyle(toolbarFill(), BLUR.pane),
              boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 -1px 0 ${token("border")}`,
            }}
          >
            <Each of={mobileTabs()} key={(item) => item.id}>{(item) => mobileTab(item)}</Each>
            <If when={showMore()}>{moreTab()}</If>
          </View>
        </>
      </If>
    </>
  );

  return (
    <View testID="native-shell" style={{ flex: 1, backgroundColor: nativeGlass ? undefined : token("background") }}>
      <View style={{ flex: 1, flexDirection: "column" }}>
        <FloatingChromeLayer
          testID="native-chrome"
          floating={floating}
          nativeGlass={() => nativeGlass}
          explicitNativeGlass={() => props.nativeGlass}
          windowBackdrop={() => props.windowBackdrop}
        />
        {topRow}

        <View style={{ flex: 1, flexDirection: "row", minHeight: 0 }}>
          <If when={railShown()}>{sidebarPanel(() => true)}</If>

          <If when={floating()}>
            <FloatingCard
              testID="native-canvas"
              contentTestID="native-content"
              padding={floatingPadding}
              leading={() => (secondaryShown() ? secondaryPanel() : undefined)}
              body={() => contentBody}
              bottom={panels.bottom}
              right={panels.right}
              bottomHeight={panels.bottomHeight}
              rightWidth={panels.rightWidth}
              bottomTestID="native-panel-bottom"
              rightTestID="native-panel-right"
            />
          </If>

          <If when={!floating()}>
            <If when={secondaryShown()}>{secondaryPanel()}</If>

            <View
              testID="native-content"
              style={{
                flex: 1,
                minWidth: 0,
                ...contentSurface(),
                boxShadow: railShown() && !secondaryShown() ? `inset 1px 0 0 ${token("border")}` : undefined,
              }}
            >
              {contentBody}
            </View>
          </If>
        </View>

        {/* The drawer: the sidebar over the content on a narrow desktop. */}
        <If when={mode() === "drawer" && drawer()}>
          <View style={{ position: "absolute", top: barHeight(), left: 0, right: 0, bottom: 0, flexDirection: "row" }}>
            <View
              testID="native-drawer"
              style={{
                // A landscape notch sits over the drawer's edge: widen the
                // band and pad the content clear of it.
                width: RAIL_DRAWER + insets().left,
                paddingLeft: insets().left,
                paddingBottom: insets().bottom,
                // On native glass the panel inside carries the material, so the
                // wrapper stays clear. On the non-native fallback the wrapper
                // pads the content clear of the safe areas: it paints the same
                // opaque fill as the inner panel so those strips are not raw
                // page content.
                ...(nativeGlass ? {} : { backgroundColor: nativeSidebarTint(true) }),
                boxShadow: `inset -1px 0 0 ${token("sidebar-border")}, 8px 0 30px -16px ${token("glass-shade")}`,
              }}
            >
              <View style={{ flex: 1 }}>{sidebarPanel(() => true, true)}</View>
            </View>
            <View
              onPress={() => drawer.set(false)}
              style={{ flex: 1, backgroundColor: `color-mix(in oklab, ${token("background")} 62%, transparent)` }}
            />
          </View>
        </If>

        {/* The phone's More sheet: the full long nav, grouped, in one scroll. */}
        <If when={mode() === "mobile"}>
          <Sheet
            open={more()}
            onOpenChange={(event) => more.set(event.open)}
            accessibilityLabel={label("allPages")}
            closeOnSwipe
            grabber
            grabberStyle={{ width: "100%", height: 18, alignItems: "center", justifyContent: "center" }}
            grabberContent={<View testID="native-more-grabber" style={{ width: 36, height: 5, ...corners(999), backgroundColor: token("muted-foreground"), opacity: 0.45 }} />}
            popupStyle={{ ...popoverSurface(), padding: 0 }}
            backdropStyle={{ backgroundColor: `color-mix(in oklab, ${token("background")} 62%, transparent)` }}
          >
            <View
              testID="native-more-panel"
              style={{
                width: "100%",
                height: sheetHeight(),
                paddingLeft: 18 + insets().left,
                paddingRight: 18 + insets().right,
                paddingTop: 14,
                paddingBottom: insets().bottom + 14,
                gap: 10,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Text style={{ flex: 1, fontSize: 17, fontWeight: "600", color: token("foreground") }}>{label("allPages")}</Text>
                <Btn kind="ghost" size="sm" icon="x" accessibilityLabel={label("close")} onPress={() => more.set(false)} />
              </View>
              {/* The toolbar drops its meta on a phone; the More sheet keeps the
                  version/runtime chips reachable instead. */}
              <If when={Boolean(props.headerMeta)}>
                <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>{props.headerMeta}</View>
              </If>
              <Scroll style={{ flex: 1 }}>{navList(() => true)}</Scroll>
            </View>
          </Sheet>
        </If>
      </View>
    </View>
  );
}

/** The sheet panel: the thickest glass, with a 22 pt top radius. */
function popoverSurface() {
  return {
    ...surfaceStyle(token("popover"), BLUR.pane),
    ...corners(22),
    boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 -1px 0 ${token("popover-under")}, 0 0 0 1px ${token("popover-edge")}, 0 24px 60px -18px ${token("glass-shade")}`,
  };
}
