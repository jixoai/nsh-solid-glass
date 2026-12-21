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
// Reactivity matches `AppShell`: this body runs once, so `props.activeId`,
// `windowSize()` and tokens are read inside the bindings that use them. A
// consumer passes getters (`activeId={route()}`) to follow its own state.

import { colorScheme, effect, horizontalSizeClass, platform, safeAreaInsets, Scroll, setColorScheme, signal, Text, token, View, windowSize, type JSX } from "nsh";
import { Popover, Sheet, TitleBar } from "nsh/base";
import { titleBar } from "nsh/desktop";
import { Icon, type IconName } from "./Icon";
import { GlassMark } from "./brand";
import { PageStack } from "./page-transition";
import { Btn, Chip } from "./ui";
import { BLUR, corners, FLOATING_COMPACT_INSET, FLOATING_INSET, FLOATING_PANEL_GAP, floatingChrome, floatingPanel, floatingSurface, floatingWindowChrome } from "./materials";
import { backdropBlurAvailable, buildRows, clampSidebarBlurHeight, nativeMode, ProgressiveBlur, sidebarRampFor, type PBMode, type SidebarBlur } from "./progressive-blur";
import { DEFAULT_SHELL_LABELS, groupItems, type FloatingPanels, type ShellBrand, type ShellItem, type ShellLabels } from "./layout";
import { APP_BAR_HEIGHT, RAIL_COMPACT_BREAKPOINT, nativeToolbarBrandShown, systemGlassAvailable, toolbarControlInset, windowBarHeight } from "./window";

/** The expanded sidebar (fig2), the drawer, and the phone bottom bar. */
const RAIL_FULL = 192;
const RAIL_DRAWER = 280;
const MOBILE_NAV_HEIGHT = 54;
const MOBILE_NAV_MAX = 4;
const MOBILE_RAMP_HEIGHT = 16;

// The sidebar's brand (and optional search) floats over the nav Scroll, which
// starts at the panel's top edge. Fixed heights keep the overlay and the scroll
// content's top clearance equal: panel top padding, the brand row, the gap the
// panel used to put before the nav, and the search row when shown.
const NATIVE_BRAND_PAD_TOP = 4;
const NATIVE_BRAND_PAD_BOTTOM = 8;
const NATIVE_BRAND_FULL_CONTENT = 28;
const NATIVE_BRAND_COMPACT_CONTENT = 24;
const NATIVE_HEADER_GAP = 4;
const NATIVE_SEARCH_HEIGHT = 25;
const NATIVE_SEARCH_GAP = 4;
const NATIVE_SEARCH_MARGIN_BOTTOM = 4;
const nativePanelPadding = (full: boolean) => (full ? 8 : 6);
const nativeBrandHeight = (full: boolean) => NATIVE_BRAND_PAD_TOP + (full ? NATIVE_BRAND_FULL_CONTENT : NATIVE_BRAND_COMPACT_CONTENT) + NATIVE_BRAND_PAD_BOTTOM;
const nativeHeaderHeight = (full: boolean, withSearch: boolean) =>
  nativePanelPadding(full) + nativeBrandHeight(full) + (withSearch ? NATIVE_SEARCH_GAP + NATIVE_SEARCH_HEIGHT + NATIVE_SEARCH_MARGIN_BOTTOM : 0) + NATIVE_HEADER_GAP;

/** How the shell is arranged at this width and platform. */
type ShellMode = "full" | "collapsed" | "drawer" | "mobile" | "horizontal";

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
   * toolbar/sidebar/content regions. Default false: the classic structure,
   * fills and testIDs stay exactly as they were. */
  floatingCanvas?: boolean;
  /** How the floating canvas's chrome gets its window material. `"blur"`
   * (default) draws the per-view `windows={{ backdrop: { material: "blur" } }}`
   * host-blur behind the chrome, as before. `"window"` uses the window's own
   * system backdrop instead (Windows 11 Mica: `nsh.json.window` with
   * `"backdrop": "window"`, `"transparent": false`, hidden title bar): the
   * chrome paints `floatingWindowChrome()` over the material and no per-view
   * blur is mounted, while the floating card keeps its opaque readable fill.
   * Windows only; other platforms keep their existing material. Requires
   * `floatingCanvas`. */
  windowBackdrop?: "blur" | "window";
  /** Optional right column and bottom row inside the floating card. They only
   * mount on a desktop at or above their `collapseBelow`; absent by default. */
  floatingPanels?: FloatingPanels;
  /** Nav items; groups are derived in first-seen order, counts shown when full. */
  items: readonly ShellItem[];
  /** The active item id. Pass a getter (`activeId={route()}`) to follow routes. */
  activeId: string;
  /** Called with an item id when a row, strip item or phone tab is pressed. */
  onNavigate: (id: string) => void;
  /** Brand name/subtitle/mark. Defaults to the theme's own name and glyph. */
  brand?: ShellBrand;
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
  /** "scroll" (default): one padded, max-width-capped scrolling page area.
   * "fill": no outer `Scroll` and no page padding or width cap; children fill
   * the content column's remaining height (below the toolbar, above
   * `statusBar` / the phone nav) so the consumer can render independent
   * scrolling columns. */
  contentMode?: "scroll" | "fill";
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
  /** Extra content in the sidebar's top band, before the toggle. */
  sidebarHeader?: JSX.Element;
  /** A 25 pt search field under the sidebar brand; hidden when collapsed. */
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
  /** A slim status row under the content (desktop); hidden on phones. */
  statusBar?: JSX.Element;
  /** Bottom navigation on phones and narrow non-desktop windows. Default true. */
  mobileNav?: boolean;
  /** How many items the bottom bar shows before More. Default 4. */
  mobileNavMax?: number;
  /** Draw the phone shell on any platform, for a preview or a tablet app. */
  forceMobile?: boolean;
  /** Start with the sidebar collapsed. Default false. */
  defaultCollapsed?: boolean;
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
};

/** A pane of clear glass, used by the selected row and the phone tab. */
const selectedPane = () => ({
  backgroundColor: token("glass-state"),
  backgroundImage: `linear-gradient(${token("glass-state")}, ${token("glass-state")})`,
  boxShadow: `inset 0 1px 0 ${token("glass-state-rim")}, inset 0 0 0 1px ${token("glass-state-edge")}`,
});

/**
 * The native window: one `TitleBar` across the window with a vibrancy sidebar
 * band and a toolbar band, a grouped sidebar that hides when collapsed, and a
 * phone bottom bar with a More sheet.
 */
export function NativeShell(props: NativeShellProps) {
  const pinned = signal(!(props.defaultCollapsed ?? false));
  const drawer = signal(false);
  const more = signal(false);
  // Sidebar nav measurements shared by the docked sidebar and the drawer.
  const sidebarViewport = signal(0);
  const sidebarContent = signal(0);
  const sidebarOffset = signal(0);
  // The content Scroll's vertical offset, read by PageStack when a navigation
  // starts so the outgoing clone stays anchored where the page sat.
  const contentOffsetY = signal(0);
  type ScrollHandle = { scrollTo(options: { x?: number; y?: number; animated?: boolean }): void };
  let contentScroll: ScrollHandle | null = null;

  effect(() => {
    props.activeId;
    setTimeout(() => contentScroll?.scrollTo({ y: 0, animated: false }), 0);
  });

  const insets = safeAreaInsets();
  // The sidebar is the platform's material on macOS/Windows/iOS: the app fill
  // and blur only exist where no system material would draw (web, Linux,
  // Android, a terminal — which reports the machine's OS but draws cells; a
  // GPUI embed reports its host OS and is a documented boundary there).
  const nativeGlass = props.nativeGlass ?? (platform.idiom !== "terminal" && systemGlassAvailable(platform.os));
  const isMobile = () =>
    (props.mobileNav ?? true) &&
    (props.forceMobile ?? (!platform.desktop && platform.idiom !== "terminal" && (windowSize().width < 600 || horizontalSizeClass() === "compact")));
  const mode = (): ShellMode => {
    if (isMobile()) return "mobile";
    if (platform.os === "windows") return "horizontal";
    const width = windowSize().width;
    if (width < 760 || horizontalSizeClass() === "compact") return "drawer";
    return pinned() ? "full" : "collapsed";
  };
  const railShown = () => mode() === "full";
  const railWidth = () => (mode() === "full" ? RAIL_FULL : 0);
  // The native TitleBar reserves these from its own place; the split bars make
  // the sidebar pane own the left controls and the toolbar pane own the right.
  const controlsInset = () =>
    toolbarControlInset(
      { left: platform.desktop ? titleBar().left : 0, right: platform.desktop ? titleBar().right : 0 },
      railShown(),
    );
  const barHeight = () =>
    platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, insets().top);

  // The floating canvas: one chrome layer owns the window material, the bar
  // panes and sidebar draw no fill over it, and one card carries the page.
  // The classic branch below stays untouched when the prop is absent/false.
  const floating = () => props.floatingCanvas === true;
  const floatingInset = () =>
    windowSize().width < RAIL_COMPACT_BREAKPOINT || horizontalSizeClass() === "compact" ? FLOATING_COMPACT_INSET : FLOATING_INSET;
  // The card clears the chrome by the inset on top/left/right; the
  // content/status/phone bar already reserve `insets().bottom`, so bottom
  // padding stays the floating inset without double-counting the safe area.
  const floatingPadding = () => ({
    paddingTop: floatingInset(),
    paddingBottom: floatingInset(),
    paddingLeft: floatingInset() + (railShown() ? 0 : insets().left),
    paddingRight: floatingInset() + insets().right,
  });
  const panels = () => props.floatingPanels;
  const panelsShown = () => floating() && platform.desktop && windowSize().width >= (panels()?.collapseBelow ?? 1100);
  const bottomPanel = () => (panelsShown() ? panels()?.bottom : undefined);
  const rightPanel = () => (panelsShown() ? panels()?.right : undefined);
  const bottomHeight = () => panels()?.bottomHeight ?? 200;
  const rightWidth = () => panels()?.rightWidth ?? 300;
  // Over a window-level system backdrop (Windows 11 Mica) the client area
  // already shows the material; a theme wash keeps text readable and no
  // per-view host blur is mounted (see `windowBackdrop`). Only the floating
  // canvas has a chrome layer to paint.
  const windowBackdrop = () => props.windowBackdrop ?? "blur";
  const micaChrome = () => floating() && nativeGlass && platform.os === "windows" && windowBackdrop() === "window";
  const chromeStyle = () => {
    if (micaChrome()) return floatingWindowChrome();
    if (nativeGlass) return platform.os === "ios" ? { backdropFilter: BLUR.pane } : {};
    if (props.nativeGlass === false || platform.idiom === "terminal" || !backdropBlurAvailable()) return floatingChrome(true);
    return floatingChrome();
  };

  // The three native surfaces. Dark: toolbar lighter than sidebar, both above
  // the content; light: content brightest, sidebar deepest. All are derived
  // from the theme tokens, so a brand override or light/dark switch follows.
  const sidebarFill = () =>
    colorScheme() === "dark"
      ? `color-mix(in oklab, ${token("foreground")} 6%, transparent)`
      : `color-mix(in oklab, ${token("foreground")} 4%, transparent)`;
  const toolbarFill = () =>
    colorScheme() === "dark"
      ? `color-mix(in oklab, ${token("foreground")} 9%, ${token("background")})`
      : `color-mix(in oklab, ${token("background")} 88%, ${token("glass-rim")})`;
  const contentFill = () =>
    colorScheme() === "dark" ? token("background") : `color-mix(in oklab, ${token("background")} 65%, ${token("glass-rim")})`;
  // On native glass the root is transparent; paint the opaque background
  // under the light lifted fill so no desktop leaks through the content in
  // light mode (the fill alone is ~96.5% opaque because glass-rim is alpha).
  const contentSurface = () =>
    nativeGlass && colorScheme() !== "dark"
      ? { backgroundColor: token("background"), backgroundImage: `linear-gradient(${contentFill()}, ${contentFill()})` }
      : { backgroundColor: contentFill() };
  const sidebarInk = () =>
    colorScheme() === "dark" ? token("muted-foreground") : `color-mix(in oklab, ${token("foreground")} 62%, transparent)`;

  const items = () => props.items;
  const label = <K extends keyof ShellLabels>(key: K): string => props.labels?.[key] ?? DEFAULT_SHELL_LABELS[key];
  const brand = () => props.brand ?? { name: "Solid Glass" };
  const activeItem = () => items().find((item) => item.id === props.activeId);
  const title = () => props.title ?? activeItem()?.title ?? "";
  const subtitle = () => props.subtitle ?? activeItem()?.detail ?? "";
  const appearanceOn = () => props.appearanceToggle ?? true;
  const ambientOn = () => props.ambientLight ?? true;
  const maxWidth = () => props.contentMaxWidth ?? 1120;
  const fillContent = () => props.contentMode === "fill";
  const secondary = () => props.secondaryNav;

  // Sidebar edge blur, shared by the docked sidebar and the drawer.
  const sidebarBlurSetting = () => props.sidebarBlur ?? "auto";
  const sidebarBlurHeight = () => clampSidebarBlurHeight(props.sidebarBlurHeight);
  // The effective ramp mode is shared by the sidebar ramps and the phone
  // bottom-bar edge ramp: an explicit `sidebarBlurMode` wins, otherwise the
  // backend decides.
  const rampMode = (): PBMode =>
    props.sidebarBlurMode === "fallback" ? "fallback" : props.sidebarBlurMode === "blur" ? "blur" : nativeMode();
  const sidebarRamps = () =>
    sidebarRampFor({
      mode: sidebarBlurSetting(),
      offsetY: sidebarOffset(),
      contentHeight: sidebarContent(),
      viewportHeight: sidebarViewport(),
    });
  // The opaque fallback equals the sidebar fill composited over the page
  // background: the same tint at the edge, without a translucent hole text
  // could show through where no blur is drawn.
  const sidebarFallbackTint = () =>
    `color-mix(in oklab, ${token("foreground")} ${colorScheme() === "dark" ? 6 : 4}%, ${token("background")})`;
  const sidebarRampRows = (dir: "top" | "bottom") => () =>
    buildRows({ count: 3, maxBlur: Math.min(2, Math.max(1, sidebarBlurHeight() / 9)), dir, mode: rampMode(), tint: sidebarFallbackTint() });
  // A new mode or a drawer opening starts at the top of its own scroll; clear
  // the stale offset so the new sidebar cannot light a top ramp before its
  // Scroll reports. The measured heights are replaced by the new onLayout.
  let sidebarKey = "";
  effect(() => {
    const next = `${mode()}:${drawer()}`;
    if (next === sidebarKey) return;
    sidebarKey = next;
    sidebarOffset.set(0);
  });
  // The second column is desktop chrome: the phone layout drops it rather than
  // squeezing the content column. It stays when the primary rail is collapsed
  // (or replaced by the Windows strip) because it is independent of the rail.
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
    else pinned.set(!pinned());
  };
  // The built-in toggle keeps its behavior — the scheme switches immediately —
  // and then hands the new value to the consumer so it can persist it.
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
    return <GlassMark size={size} testID="native-brand-mark" />;
  };

  const circleButton = (icon: IconName, label: string, onPress: () => void, selected = false) => (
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
        backdropFilter: BLUR.control,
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
        backdropFilter: BLUR.control,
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
  // sits beside the content on every desktop mode, including a collapsed rail
  // or the Windows horizontal strip; the phone layout does not render it.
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
  const sidebarNavScroll = (full: () => boolean, inDrawer: boolean, measure: boolean) => (
    <Scroll
      testID={inDrawer ? "native-drawer-sidebar-nav" : "native-sidebar-nav"}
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
          paddingTop: nativeHeaderHeight(full(), full() && Boolean(props.sidebarSearch)),
          // The panel has no padding of its own, so the nav content carries
          // it and the edge ramps span the panel's true left/right edges.
          paddingLeft: nativePanelPadding(full()) + (inDrawer ? 0 : insets().left),
          paddingRight: nativePanelPadding(full()),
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
        height: nativeBrandHeight(full()),
        boxSizing: "border-box",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: full() ? "flex-start" : "center",
        gap: 9,
        paddingHorizontal: full() ? 8 : 0,
        paddingTop: NATIVE_BRAND_PAD_TOP,
        paddingBottom: NATIVE_BRAND_PAD_BOTTOM,
        pointerEvents: "none",
      }}
    >
      {brandMark(24)}
      <If when={full()}>
        <View style={{ flex: 1, gap: 0, minWidth: 0 }}>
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

  const appearanceCircle = () =>
    circleButton(
      colorScheme() === "dark" ? "sun" : "moon",
      colorScheme() === "dark" ? label("switchToLight") : label("switchToDark"),
      toggleAppearance,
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

  // The brand and search float over the full-height nav Scroll, anchored at
  // the panel's top edge so scrolled rows pass beneath them and the top ramp.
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
        // pad the panel used to carry so the brand/search sit where they did.
        paddingLeft: nativePanelPadding(full()) + (inDrawer ? 0 : insets().left),
        paddingRight: nativePanelPadding(full()),
        paddingBottom: NATIVE_HEADER_GAP,
        gap: NATIVE_SEARCH_GAP,
      }}
    >
      {brandRow(full)}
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
      windows={floating() && !inDrawer ? undefined : { backdrop: { material: "blur" } }}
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
          : nativeGlass
            ? platform.os === "ios"
              ? { backdropFilter: BLUR.pane }
              : {}
            : { backgroundColor: sidebarFill(), backdropFilter: BLUR.pane }),
        boxShadow: floating() && !inDrawer ? undefined : `inset -1px 0 0 ${token("sidebar-border")}, inset 0 1px 0 ${token("glass-inner")}`,
      }}
    >
      <View style={{ flex: 1, minHeight: 0, position: "relative" }}>
        {sidebarHeaderOverlay(full, inDrawer)}
        <If when={sidebarBlurSetting() === "off"}>{sidebarNavScroll(full, inDrawer, false)}</If>
        <If when={sidebarBlurSetting() !== "off"}>{sidebarNavScroll(full, inDrawer, true)}</If>
        <If when={sidebarRamps().top}>
          <ProgressiveBlur
            testID="native-sidebar-blur-top"
            rows={sidebarRampRows("top")}
            style={{ top: 0, left: 0, right: 0, height: Math.max(sidebarBlurHeight(), nativeHeaderHeight(full(), full() && Boolean(props.sidebarSearch))) }}
          />
        </If>
        <If when={sidebarRamps().bottom}>
          <ProgressiveBlur
            testID="native-sidebar-blur-bottom"
            rows={sidebarRampRows("bottom")}
            style={{ bottom: 0, left: 0, right: 0, height: sidebarBlurHeight() }}
          />
        </If>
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
        paddingRight: 12 + insets().right,
        paddingTop: platform.idiom === "terminal" ? 0 : insets().top,
        // On the floating canvas the full-window chrome owns the material;
        // the classic layout keeps its own toolbar fill, blur and hairline.
        ...(floating()
          ? {}
          : {
              backgroundColor: toolbarFill(),
              backdropFilter: BLUR.pane,
              boxShadow: `inset 0 -1px 0 ${token("border")}`,
            }),
      }}
    >
      <If when={!railShown() && mode() !== "mobile" && mode() !== "horizontal"}>
        {circleButton("panel-left", mode() === "drawer" ? (drawer() ? label("closeMenu") : label("openMenu")) : label("expandSidebar"), toggleSidebar, drawer())}
      </If>
      <If when={nativeToolbarBrandShown(mode(), compactToolbar(), drawer())}>
        <View testID="native-toolbar-brand">{brandMark(24)}</View>
      </If>
      <If when={!compactToolbar() && Boolean(props.toolbarLeading)}>{capsule(props.toolbarLeading)}</If>
      <View style={{ flex: 1, minWidth: 0, gap: 0 }}>
        <Text testID="native-shell-title" role="header" style={{ fontSize: 14, fontWeight: "600", color: token("foreground"), numberOfLines: 1 }}>
          {title()}
        </Text>
        <If when={!compactToolbar() && Boolean(subtitle())}>
          <Text testID="native-shell-subtitle" style={{ fontSize: 11, color: token("muted-foreground"), numberOfLines: 1 }}>
            {subtitle()}
          </Text>
        </If>
      </View>
      <If when={!compactToolbar() && mode() !== "mobile"}>{props.headerMeta}</If>
      <If when={!compactToolbar() && mode() !== "mobile" && Boolean(props.toolbarActions)}>{capsule(props.toolbarActions)}</If>
      {props.headerActions}
      <If when={Boolean(props.languageControl)}>{props.languageControl}</If>
      <If when={!railShown() && appearanceOn()}>{appearanceCircle()}</If>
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
    </View>
  );

  const sidebarHeaderBar = (
    <View
      testID="native-sidebar-header"
      style={{
        flex: 1,
        height: "100%",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: 6,
        paddingRight: 10,
        paddingTop: platform.idiom === "terminal" ? 0 : insets().top,
      }}
    >
      {props.sidebarHeader}
      {circleButton("panel-left", label("collapseSidebar"), toggleSidebar)}
    </View>
  );

  // A split title bar: the sidebar pane owns the traffic-light edge and the
  // toolbar pane ends at the caption-button edge, so each native TitleBar
  // reserves exactly the system room for the pane it covers. `controlsInset`
  // states that contract for tests and aligns the Windows nav strip below.
  // The sidebar top band uses the sidebar material so its vibrancy matches
  // the sidebar below; the toolbar band keeps the titlebar material over its fill.
  const barFrame = (style: object, content: JSX.Element, sidebar = false) =>
    platform.idiom === "terminal" ? (
      <View style={style}>{content}</View>
    ) : (
      <TitleBar
        style={style}
        macos={floating() ? undefined : { backdrop: { material: sidebar ? "sidebar" : "titlebar", blending: "behindWindow" } }}
        windows={floating() ? undefined : { backdrop: { material: "blur" } }}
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
      : nativeGlass
        ? platform.os === "ios"
          ? { backdropFilter: BLUR.pane }
          : {}
        : { backgroundColor: sidebarFill(), backdropFilter: BLUR.pane }),
    boxShadow: floating() ? undefined : `inset -1px 0 0 ${token("sidebar-border")}`,
  });

  const toolbarBarStyle = () => ({
    flex: 1,
    height: barHeight(),
    ...(floating()
      ? {}
      : {
          backgroundColor: toolbarFill(),
          backdropFilter: BLUR.pane,
          boxShadow: `inset 0 -1px 0 ${token("border")}`,
        }),
  });

  const topRow = (
    <View style={{ flexDirection: "row", minWidth: 0 }}>
      <If when={railShown()}>{barFrame(sidebarBarStyle(), sidebarHeaderBar, true)}</If>
      {barFrame(toolbarBarStyle(), toolbar)}
    </View>
  );

  const stripButton = (item: () => ShellItem) => {
    const active = () => props.activeId === item().id;
    return (
      <Btn
        kind="ghost"
        size="sm"
        selected={active()}
        accessibilityLabel={item().title}
        onPress={() => go(item().id)}
        style={{ gap: 6, paddingHorizontal: 9, paddingVertical: 4, ...corners(7), ...(active() ? selectedPane() : {}) }}
      >
        <Icon name={item().icon} size={14} tint={active() ? token("foreground") : token("muted-foreground")} />
        <Text style={{ fontSize: 12, fontWeight: active() ? "600" : "450", color: active() ? token("foreground") : token("muted-foreground") }}>{item().title}</Text>
      </Btn>
    );
  };

  const navStrip = (
    <View
      testID="native-nav-strip"
      style={{
        height: 42,
        flexDirection: "row",
        alignItems: "center",
        paddingLeft: 10 + insets().left,
        paddingRight: 10 + controlsInset().right + insets().right,
        // The floating chrome owns the fill and has no divider line; the
        // classic strip keeps its fill and bottom rule.
        ...(floating() ? {} : { backgroundColor: toolbarFill() }),
        borderBottomWidth: floating() ? 0 : 1,
        borderBottomColor: token("border"),
      }}
    >
      <Scroll horizontal style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
          <Each of={items()} key={(item) => item.id}>{(item) => stripButton(item)}</Each>
        </View>
      </Scroll>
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
  const statusBarShown = () => mode() !== "mobile" && Boolean(props.statusBar);
  const contentBottom = () => (mode() === "mobile" ? MOBILE_NAV_HEIGHT + insets().bottom + 14 : 24 + (statusBarShown() ? 0 : insets().bottom));

  // The page area shared by both branches: ambient light, the scroll or fill
  // body, the status bar and the phone nav. The classic branch wraps it in the
  // opaque content column; the floating branch puts it inside the card.
  const contentBody = (
    <>
      {/* The page column gets the theme's light pools over its own fill. */}
      <If when={ambientOn()}>
        <>
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 8% 0%, ${token("light-1")}, transparent 62%)` }} />
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 96% 2%, ${token("light-2")}, transparent 60%)` }} />
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 52% 100%, ${token("light-3")}, transparent 62%)` }} />
        </>
      </If>
      {/* Scroll mode: the layout owns one padded, width-capped page area.
          Fill mode: the page fills the column and owns its own scrolling,
          with the safe-area sides/bottom and the phone nav kept clear. */}
      <If when={fillContent()}>
        <View
          testID="native-shell-fill"
          style={{
            flex: 1,
            minHeight: 0,
            paddingLeft: floating() || railShown() ? 0 : insets().left,
            paddingRight: floating() ? 0 : insets().right,
            paddingBottom: mode() === "mobile" ? MOBILE_NAV_HEIGHT + insets().bottom : statusBarShown() ? 0 : insets().bottom,
          }}
        >
          <PageStack fill activeId={props.activeId} renderPage={props.renderPage}>{props.children}</PageStack>
        </View>
      </If>
      <If when={!fillContent()}>
        <Scroll
          testID="native-shell-scroll"
          ref={(node) => { contentScroll = node as unknown as ScrollHandle; }}
          onScroll={(event) => contentOffsetY.set(Math.max(0, event.offset.y))}
          style={{ flex: 1 }}
        >
          <View
            style={{
              // The floating card's outer inset already respects the safe
              // areas; reduce the inner padding by it so the page grid and
              // phone width match the classic layout.
              paddingLeft: (floating() ? contentPadding() - floatingInset() : contentPadding()) + (!floating() && !railShown() ? insets().left : 0),
              paddingRight: (floating() ? contentPadding() - floatingInset() : contentPadding()) + (floating() ? 0 : insets().right),
              paddingTop: 24,
              paddingBottom: contentBottom(),
              alignItems: "center",
            }}
          >
            <View style={{ width: "100%", maxWidth: maxWidth() }}>
              <PageStack activeId={props.activeId} renderPage={props.renderPage} scrollY={contentOffsetY()}>{props.children}</PageStack>
            </View>
          </View>
        </Scroll>
      </If>

      <If when={statusBarShown()}>
        <View
          testID="native-status-bar"
          style={{
            paddingLeft: 18 + (floating() || railShown() ? 0 : insets().left),
            paddingRight: 18 + (floating() ? 0 : insets().right),
            paddingTop: 6,
            paddingBottom: 6 + insets().bottom,
            borderTopWidth: 1,
            borderTopColor: token("border"),
            ...(floating() ? {} : { backgroundColor: contentFill() }),
          }}
        >
          {props.statusBar}
        </View>
      </If>

      <If when={mode() === "mobile"}>
        <>
          <ProgressiveBlur
            testID="native-mobile-ramp"
            rows={() => buildRows({ count: 3, maxBlur: 2, dir: "bottom", mode: rampMode() })}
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
              backgroundColor: toolbarFill(),
              backdropFilter: BLUR.pane,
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
        <If when={floating()}>
          <View
            testID="native-chrome"
            style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none", ...chromeStyle() }}
            macos={nativeGlass ? { backdrop: { material: "sidebar", blending: "behindWindow" } } : undefined}
            windows={nativeGlass && !micaChrome() ? { backdrop: { material: "blur" } } : undefined}
            ios={nativeGlass ? { backdropMaterial: "regular" } : undefined}
          />
        </If>
        {topRow}

        <If when={mode() === "horizontal"}>{navStrip}</If>

        <View style={{ flex: 1, flexDirection: "row", minHeight: 0 }}>
          <If when={railShown()}>{sidebarPanel(() => true)}</If>

          <If when={floating()}>
            <View style={{ flex: 1, minWidth: 0, ...floatingPadding() }}>
              <View
                testID="native-canvas"
                style={{ flex: 1, minHeight: 0, flexDirection: "row", overflow: "hidden", ...floatingSurface() }}
              >
                <If when={secondaryShown()}>{secondaryPanel()}</If>

                <View testID="native-content" style={{ flex: 1, minWidth: 0, flexDirection: "column" }}>
                  <View style={{ flex: 1, minHeight: 0 }}>{contentBody}</View>
                  <If when={Boolean(bottomPanel())}>
                    <View
                      testID="native-panel-bottom"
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
                    testID="native-panel-right"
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
                // The panel inside carries the material; on native platforms
                // this wrapper stays clear so no app tint covers it.
                ...(nativeGlass ? {} : { backgroundColor: sidebarFill() }),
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
    backgroundColor: token("popover"),
    backdropFilter: BLUR.pane,
    ...corners(22),
    boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 -1px 0 ${token("popover-under")}, 0 0 0 1px ${token("popover-edge")}, 0 24px 60px -18px ${token("glass-shade")}`,
  };
}
