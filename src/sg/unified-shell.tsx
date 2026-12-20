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
// Reactivity matches the other shells: this body runs once, so `props.activeId`,
// `windowSize()` and tokens are read inside the bindings that use them.

import { colorScheme, effect, horizontalSizeClass, platform, safeAreaInsets, Scroll, setColorScheme, signal, Text, token, View, windowSize, type JSX } from "nsh";
import { TitleBar } from "nsh/base";
import { titleBar } from "nsh/desktop";
import { GlassMark } from "./brand";
import { Icon } from "./Icon";
import { PageStack } from "./page-transition";
import { Btn, Chip } from "./ui";
import { BLUR, corners } from "./materials";
import { backdropBlurAvailable } from "./progressive-blur";
import { DEFAULT_SHELL_LABELS, groupItems, type ShellBrand, type ShellItem, type ShellLabels } from "./layout";
import { APP_BAR_HEIGHT, systemGlassAvailable, windowBarHeight } from "./window";

/** Full sidebar width on a desktop; narrow windows clamp it to leave a sliver. */
const UNIFIED_SIDEBAR_WIDTH = 240;
const UNIFIED_NARROW_BREAKPOINT = 760;

// The sidebar's brand (and optional search) floats over the full-height nav
// Scroll. The brand row and search are fixed heights so the overlay and the
// scroll content's top clearance match: the floating window controls' bar
// inset, the brand row, then the search row when present.
const UNIFIED_BRAND_PAD_TOP = 8;
const UNIFIED_BRAND_PAD_BOTTOM = 10;
const UNIFIED_BRAND_CONTENT = 28;
const UNIFIED_BRAND_HEIGHT = UNIFIED_BRAND_PAD_TOP + UNIFIED_BRAND_CONTENT + UNIFIED_BRAND_PAD_BOTTOM;
const UNIFIED_SEARCH_HEIGHT = 25;
const UNIFIED_SEARCH_MARGIN_BOTTOM = 6;

/** What `UnifiedShell` takes: the nav contract plus the unified-toolbar slots. */
export type UnifiedShellProps = {
  /** Override system material detection (e.g. a GPUI embed reports its host OS
   * but draws no material). Default: platform.idiom !== "terminal" &&
   * systemGlassAvailable(platform.os). */
  nativeGlass?: boolean;
  /** Nav items; groups are derived in first-seen order. */
  items: readonly ShellItem[];
  /** The active item id. Pass a getter (`activeId={route()}`) to follow routes. */
  activeId: string;
  /** Called with an item id when a sidebar row is pressed. */
  onNavigate: (id: string) => void;
  /** Brand name/subtitle/mark. Defaults to the theme's own name and glyph. */
  brand?: ShellBrand;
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
  /** Extra content in the sidebar's floating control row, after the toggle. */
  sidebarHeader?: JSX.Element;
  /** A 25 pt search field under the sidebar brand row. */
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
};

/** A pane of clear glass, used by the selected row. */
const selectedPane = () => ({
  backgroundColor: token("glass-state"),
  backgroundImage: `linear-gradient(${token("glass-state")}, ${token("glass-state")})`,
  boxShadow: `inset 0 1px 0 ${token("glass-state-rim")}, inset 0 0 0 1px ${token("glass-state-edge")}`,
});

/**
 * The unified-toolbar window: a full-height sidebar or main content, with the
 * native controls floating at the top and migrating between the sidebar and
 * main panes as the sidebar opens and closes.
 */
export function UnifiedShell(props: UnifiedShellProps) {
  const collapsedAtMount = () =>
    windowSize().width < UNIFIED_NARROW_BREAKPOINT || horizontalSizeClass() === "compact";
  const pinned = signal(!(props.defaultCollapsed ?? collapsedAtMount()));
  type ScrollHandle = { scrollTo(options: { x?: number; y?: number; animated?: boolean }): void };
  let contentScroll: ScrollHandle | null = null;

  effect(() => {
    props.activeId;
    setTimeout(() => contentScroll?.scrollTo({ y: 0, animated: false }), 0);
  });

  const insets = safeAreaInsets();
  const nativeGlass = props.nativeGlass ?? (platform.idiom !== "terminal" && systemGlassAvailable(platform.os));
  const narrow = () => windowSize().width < UNIFIED_NARROW_BREAKPOINT || horizontalSizeClass() === "compact";
  const sidebarShown = () => pinned();
  const overlay = () => sidebarShown() && narrow();
  const sidebarWidth = () => Math.min(UNIFIED_SIDEBAR_WIDTH, Math.max(160, windowSize().width - 48)) + insets().left;
  const barHeight = () =>
    platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, insets().top);

  // The sidebar's fallback is translucent + blurred only where the backend can
  // actually draw the backdrop; on Linux/GTK, a terminal, a GPUI embed
  // (`nativeGlass={false}`) and any host without backdrop blur it becomes an
  // opaque composite tint, so the overlay sidebar never lets the page show
  // through its text.
  const sidebarCanBlur = () => platform.idiom !== "terminal" && backdropBlurAvailable() && props.nativeGlass !== false;
  const sidebarFill = (opaque: boolean) =>
    colorScheme() === "dark"
      ? `color-mix(in oklab, ${token("foreground")} 6%, ${opaque ? token("background") : "transparent"})`
      : `color-mix(in oklab, ${token("foreground")} 4%, ${opaque ? token("background") : "transparent"})`;
  const contentFill = () =>
    colorScheme() === "dark" ? token("background") : `color-mix(in oklab, ${token("background")} 65%, ${token("glass-rim")})`;
  // On native glass the root is transparent; paint the opaque background under
  // the light lifted fill so no desktop leaks through in light mode.
  const contentSurface = () =>
    nativeGlass && colorScheme() !== "dark"
      ? { backgroundColor: token("background"), backgroundImage: `linear-gradient(${contentFill()}, ${contentFill()})` }
      : { backgroundColor: contentFill() };
  const sidebarInk = () =>
    colorScheme() === "dark" ? token("muted-foreground") : `color-mix(in oklab, ${token("foreground")} 62%, transparent)`;

  const items = () => props.items;
  const label = <K extends keyof ShellLabels>(key: K): string => props.labels?.[key] ?? DEFAULT_SHELL_LABELS[key];
  const brand = (): ShellBrand => props.brand ?? { name: "Solid Glass" };
  const activeItem = () => items().find((item) => item.id === props.activeId);
  const title = () => props.title ?? activeItem()?.title ?? "";
  const subtitle = () => props.subtitle ?? activeItem()?.detail ?? "";
  const appearanceOn = () => props.appearanceToggle ?? true;
  const ambientOn = () => props.ambientLight ?? true;
  const maxWidth = () => props.contentMaxWidth ?? 1120;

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
    return <GlassMark size={size} testID="unified-brand-mark" />;
  };

  const toggleButton = () => (
    <Btn
      kind="ghost"
      size="sm"
      icon="panel-left"
      accessibilityLabel={pinned() ? label("collapseSidebar") : label("expandSidebar")}
      onPress={toggleSidebar}
    />
  );

  const appearanceButton = () => (
    <Btn
      kind="ghost"
      size="sm"
      icon={colorScheme() === "dark" ? "sun" : "moon"}
      accessibilityLabel={colorScheme() === "dark" ? label("switchToLight") : label("switchToDark")}
      label={colorScheme() === "dark" ? label("light") : label("dark")}
      onPress={toggleAppearance}
    />
  );

  const appearanceCircle = () => (
    <Btn
      kind="secondary"
      size="sm"
      icon={colorScheme() === "dark" ? "sun" : "moon"}
      accessibilityLabel={colorScheme() === "dark" ? label("switchToLight") : label("switchToDark")}
      onPress={toggleAppearance}
      style={{ width: 31, height: 31, paddingHorizontal: 0, paddingVertical: 0, ...corners(999) }}
    />
  );

  const brandRow = () => (
    <View
      style={{
        height: UNIFIED_BRAND_HEIGHT,
        boxSizing: "border-box",
        flexDirection: "row",
        alignItems: "center",
        gap: 9,
        paddingHorizontal: 10,
        paddingTop: UNIFIED_BRAND_PAD_TOP,
        paddingBottom: UNIFIED_BRAND_PAD_BOTTOM,
      }}
    >
      {brandMark(24)}
      <View style={{ flex: 1, gap: 0, minWidth: 0 }}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: token("foreground"), numberOfLines: 1 }}>{brand().name}</Text>
        <If when={Boolean(brand().subtitle)}>
          <Text style={{ fontSize: 10, color: token("muted-foreground"), numberOfLines: 1 }}>{brand().subtitle ?? ""}</Text>
        </If>
      </View>
    </View>
  );

  const navRow = (item: () => ShellItem) => {
    const active = () => props.activeId === item().id;
    return (
      <Btn
        kind="ghost"
        selected={active()}
        onPress={() => go(item().id)}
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
    <View testID="unified-sidebar-footer" style={{ gap: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: token("border"), paddingHorizontal: 8, paddingBottom: 4 }}>
      {props.railFooter}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, width: "100%" }}>
        <If when={appearanceOn()}>{appearanceButton()}</If>
      </View>
    </View>
  );

  const sidebarHeaderHeight = () =>
    barHeight() + UNIFIED_BRAND_HEIGHT + (props.sidebarSearch ? UNIFIED_SEARCH_HEIGHT + UNIFIED_SEARCH_MARGIN_BOTTOM : 0);

  // The brand and search float over the full-height nav Scroll, anchored at
  // the panel's top edge (the floating controls sit above them).
  const sidebarHeaderOverlay = () => (
    <View
      testID="unified-sidebar-header"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1,
        paddingTop: barHeight(),
      }}
    >
      {brandRow()}
      <If when={Boolean(props.sidebarSearch)}>
        <View
          testID="unified-sidebar-search"
          style={{
            height: UNIFIED_SEARCH_HEIGHT,
            justifyContent: "center",
            ...corners(7),
            backgroundColor: token("glass-control"),
            boxShadow: `inset 0 0 0 1px ${token("glass-edge")}`,
            paddingHorizontal: 7,
            marginBottom: UNIFIED_SEARCH_MARGIN_BOTTOM,
          }}
        >
          {props.sidebarSearch}
        </View>
      </If>
    </View>
  );

  const sidebarPanel = () => (
    <View
      testID="unified-sidebar"
      macos={nativeGlass ? { backdrop: { material: "sidebar", blending: overlay() ? "withinWindow" : "behindWindow" } } : undefined}
      windows={nativeGlass ? { backdrop: { material: "blur" } } : undefined}
      ios={nativeGlass ? { backdropMaterial: "regular" } : undefined}
      style={{
        ...(overlay()
          ? { position: "absolute", top: 0, bottom: 0, left: 0, width: sidebarWidth() }
          : { width: sidebarWidth(), flexShrink: 0 }),
        paddingLeft: 8 + insets().left,
        paddingRight: 8,
        paddingBottom: insets().bottom,
        gap: 0,
        flexDirection: "column",
        // Native materials draw the sidebar; on a backend that really paints
        // backdrop blur the token tint + blur keep it readable. Without blur
        // (Linux/GTK, terminal, GPUI embed, `nativeGlass={false}`) the sidebar
        // gets an opaque fill and no backdropFilter. iOS needs the positive
        // blur radius beside the backdrop material.
        ...(nativeGlass
          ? platform.os === "ios"
            ? { backdropFilter: BLUR.pane }
            : {}
          : sidebarCanBlur()
            ? { backgroundColor: sidebarFill(false), backdropFilter: BLUR.pane }
            : { backgroundColor: sidebarFill(true) }),
        boxShadow: overlay()
          ? `inset -1px 0 0 ${token("sidebar-border")}, 8px 0 30px -16px ${token("glass-shade")}`
          : `inset -1px 0 0 ${token("sidebar-border")}`,
      }}
    >
      <View style={{ flex: 1, minHeight: 0, position: "relative" }}>
        <Scroll testID="unified-sidebar-scroll" style={{ flex: 1 }}>
          <View style={{ paddingTop: sidebarHeaderHeight() }}>{navList()}</View>
        </Scroll>
        {sidebarHeaderOverlay()}
      </View>
      {sidebarFooter()}
    </View>
  );

  const mainPanel = () => (
    <View
      testID="unified-main"
      style={{
        flex: 1,
        minWidth: 0,
        flexDirection: "column",
        ...contentSurface(),
        paddingTop: barHeight(),
        paddingLeft: sidebarShown() && !narrow() ? 0 : insets().left,
        paddingRight: insets().right,
        paddingBottom: insets().bottom,
      }}
    >
      <If when={ambientOn()}>
        <>
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 8% 0%, ${token("light-1")}, transparent 62%)` }} />
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 96% 2%, ${token("light-2")}, transparent 60%)` }} />
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 52% 100%, ${token("light-3")}, transparent 62%)` }} />
        </>
      </If>
      <Scroll testID="unified-main-scroll" ref={(node) => { contentScroll = node as unknown as ScrollHandle; }} style={{ flex: 1 }}>
        <View
          style={{
            paddingLeft: narrow() ? 16 : 24,
            paddingRight: narrow() ? 16 : 24,
            paddingTop: 20,
            paddingBottom: 28,
            alignItems: "center",
          }}
        >
          <View style={{ width: "100%", maxWidth: maxWidth() }}>
            <PageStack activeId={props.activeId} renderPage={props.renderPage}>{props.children}</PageStack>
          </View>
        </View>
      </Scroll>
    </View>
  );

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
      <View testID="unified-sidebar-toggle">{toggleButton()}</View>
      <If when={Boolean(props.sidebarHeader)}>{props.sidebarHeader}</If>
    </View>
  );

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
        paddingRight: 12 + insets().right,
        paddingTop: platform.idiom === "terminal" ? 0 : insets().top,
      }}
    >
      <If when={!sidebarShown()}>
        <View testID="unified-main-toggle">{toggleButton()}</View>
      </If>
      <If when={!sidebarShown()}>{brandMark(20)}</If>
      <If when={Boolean(props.toolbarLeading)}>{props.toolbarLeading}</If>
      <View style={{ flex: 1, minWidth: 0, gap: 0 }}>
        <Text testID="unified-title" role="header" style={{ fontSize: 14, fontWeight: "600", color: token("foreground"), numberOfLines: 1 }}>
          {title()}
        </Text>
        <If when={!narrow() && Boolean(subtitle())}>
          <Text testID="unified-subtitle" style={{ fontSize: 11, color: token("muted-foreground"), numberOfLines: 1 }}>
            {subtitle() ?? ""}
          </Text>
        </If>
      </View>
      <If when={!narrow() && Boolean(props.headerMeta)}>{props.headerMeta}</If>
      {props.headerActions}
      <If when={Boolean(props.languageControl)}>{props.languageControl}</If>
      <If when={appearanceOn() && !sidebarShown()}>{appearanceCircle()}</If>
    </View>
  );

  const barFrame = (testID: string, style: object, content: JSX.Element) =>
    platform.idiom === "terminal" ? (
      <View testID={testID} style={style}>{content}</View>
    ) : (
      <TitleBar testID={testID} style={style}>{content}</TitleBar>
    );

  return (
    <View testID="unified-shell" style={{ flex: 1, backgroundColor: nativeGlass ? undefined : token("background") }}>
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
          {barFrame("unified-sidebar-bar", { width: sidebarWidth(), height: barHeight() }, sidebarBar())}
        </If>
        {barFrame("unified-main-bar", { flex: 1, height: barHeight() }, mainBar())}
      </View>
    </View>
  );
}
