import { colorScheme, effect, horizontalSizeClass, platform, safeAreaInsets, Scroll, setColorScheme, signal, Text, token, View, windowSize } from "nsh";
import { TitleBar } from "nsh/base";
import { titleBar } from "nsh/desktop";
import { Icon, type IconName } from "../sg/Icon";
import { Btn, Chip, Kbd } from "../sg/ui";
import { BLUR, barSurface, corners } from "../sg/materials";
import { buildRows, ProgressiveBlur } from "../sg/progressive-blur";
import {
  APP_BAR_HEIGHT,
  DOCK_HEIGHT,
  DOCK_RAMP_HEIGHT,
  RAIL_DRAWER_WIDTH,
  contentPaddingFor,
  railModeFor,
  railWidthFor,
  windowBarHeight,
} from "../sg/window";
import { nav } from "../pages/registry";

/**
 * The native window: a hidden system title bar (nsh.json), the app's top row
 * drawn with `nsh/base` `TitleBar`, a rail that collapses to icons or a
 * drawer, one scrolling content region, and a glass dock the content passes
 * under. The platform material is applied per view; where a backend has none
 * the Solid Glass surfaces stay opaque and readable.
 */
export function AppShell() {
  const pinned = signal(true);
  const drawer = signal(false);
  const page = () => nav.page();
  type ScrollHandle = { scrollTo(options: { x?: number; y?: number; animated?: boolean }): void };
  let contentScroll: ScrollHandle | null = null;

  // A new page starts at its top: the content scroll belongs to the shell,
  // so it would otherwise keep the previous page's offset. The reset runs
  // after the new page is laid out, which is what clamps a stale offset.
  effect(() => {
    page().id;
    setTimeout(() => contentScroll?.scrollTo({ y: 0, animated: false }), 0);
  });

  const mode = () => railModeFor(windowSize().width, horizontalSizeClass(), pinned());
  const isDrawer = () => mode() === "drawer";
  const fullRail = () => mode() === "full";
  const insets = safeAreaInsets();
  const barHeight = () =>
    platform.idiom === "terminal" ? APP_BAR_HEIGHT : windowBarHeight(platform.desktop, titleBar().height, insets().top);
  const go = (id: string) => {
    nav.go(id);
    drawer.set(false);
  };
  const toggleRail = () => {
    if (isDrawer()) drawer.set(!drawer());
    else pinned.set(!pinned());
  };

  const navItem = (item: { id: string; title: string; icon: IconName }, full: () => boolean) => {
    const active = () => page().id === item.id;
    return (
      <Btn
        kind="ghost"
        selected={active()}
        onPress={() => go(item.id)}
        accessibilityLabel={item.title}
        style={{
          width: "100%",
          justifyContent: full() ? "flex-start" : "center",
          gap: 9,
          paddingHorizontal: full() ? 9 : 0,
          paddingVertical: 7,
          ...corners(8),
        }}
      >
        <Icon name={item.icon} size={15} tint={active() ? token("foreground") : token("muted-foreground")} />
        <If when={full()}>
          <Text style={{ fontSize: 13, fontWeight: active() ? "600" : "450", color: active() ? token("foreground") : token("muted-foreground") }}>
            {item.title}
          </Text>
        </If>
      </Btn>
    );
  };

  const navList = (full: () => boolean) => (
    <View style={{ gap: 14, paddingBottom: 12 }}>
      <Each of={nav.groupList()}>
        {(group) => (
          <View style={{ gap: 2 }}>
            <If when={full()}>
              <Text style={{ fontSize: 10, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground"), paddingHorizontal: 9, paddingBottom: 4 }}>
                {group().toUpperCase()}
              </Text>
            </If>
            <Each of={nav.itemsOf(group())}>{(item) => navItem(item(), full)}</Each>
          </View>
        )}
      </Each>
    </View>
  );

  const brand = (full: () => boolean) => (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: full() ? "flex-start" : "center", gap: 9, paddingHorizontal: full() ? 7 : 0, paddingTop: 6, paddingBottom: 12 }}>
      <View
        style={{
          width: 26,
          height: 26,
          ...corners(8),
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: token("primary"),
          boxShadow: `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}`,
        }}
      >
        <Text style={{ fontSize: 13, fontWeight: "800", color: token("primary-foreground") }}>S</Text>
      </View>
      <If when={full()}>
        <View style={{ gap: 0 }}>
          <Text style={{ fontSize: 13, fontWeight: "700", color: token("foreground") }}>Solid Glass</Text>
          <Text style={{ fontSize: 10, color: token("muted-foreground") }}>NSH · Theme demo</Text>
        </View>
      </If>
    </View>
  );

  const appearance = () => (
    <Btn
      kind="ghost"
      size="sm"
      icon={colorScheme() === "dark" ? "sun" : "moon"}
      accessibilityLabel={colorScheme() === "dark" ? "Switch to light appearance" : "Switch to dark appearance"}
      label={fullRail() ? (colorScheme() === "dark" ? "Light" : "Dark") : undefined}
      onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")}
    />
  );

  const railFooter = (full: () => boolean, inDrawer: boolean) => (
    <View
      style={{
        flexDirection: full() ? "row" : "column",
        alignItems: "center",
        gap: 6,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: token("border"),
      }}
    >
      <If when={!inDrawer}>
        <Btn
          kind="ghost"
          size="sm"
          icon="panel-left"
          accessibilityLabel={isDrawer() ? "Open menu" : full() ? "Collapse sidebar" : "Expand sidebar"}
          selected={!full()}
          onPress={toggleRail}
          style={full() ? undefined : { width: "100%" }}
        />
      </If>
      <If when={full()}>
        {appearance()}
      </If>
      <If when={!full()}>
        <View style={{ width: "100%", alignItems: "center" }}>{appearance()}</View>
      </If>
    </View>
  );

  const railPanel = (full: () => boolean, inDrawer = false) => (
    <View
      macos={{ backdrop: { material: "sidebar", blending: "withinWindow" } }}
      windows={{ backdrop: { material: "blur" } }}
      ios={{ backdropMaterial: "regular" }}
      style={{
        width: inDrawer ? RAIL_DRAWER_WIDTH : railWidthFor(mode()),
        ...(inDrawer ? { flex: 1 } : {}),
        padding: full() ? 12 : 8,
        gap: 4,
        backgroundColor: token("sidebar"),
        backdropFilter: BLUR.pane,
        boxShadow: `inset -1px 0 0 ${token("sidebar-border")}, inset 0 1px 0 ${token("glass-inner")}`,
      }}
    >
      {brand(full)}
      <Scroll style={{ flex: 1 }}>{navList(full)}</Scroll>
      {railFooter(full, inDrawer)}
    </View>
  );

  const barContent = (
    <View
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingLeft: 12,
        paddingRight: 12,
        paddingTop: platform.idiom === "terminal" ? 0 : insets().top,
      }}
    >
      <Btn
        kind="ghost"
        size="sm"
        icon="panel-left"
        selected={drawer()}
        accessibilityLabel={isDrawer() ? (drawer() ? "Close menu" : "Open menu") : pinned() ? "Collapse sidebar" : "Expand sidebar"}
        onPress={toggleRail}
      />
      <View
        style={{
          width: 24,
          height: 24,
          ...corners(7),
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: token("primary"),
          boxShadow: `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}`,
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: "800", color: token("primary-foreground") }}>S</Text>
      </View>
      <If when={!isDrawer()}>
        <Text style={{ fontSize: 13, fontWeight: "700", color: token("foreground") }}>Solid Glass</Text>
      </If>
      <View style={{ width: 1, height: 18, backgroundColor: token("border"), marginHorizontal: 2 }} />
      <View style={{ flex: 1, gap: 1, minWidth: 0 }}>
        <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground"), numberOfLines: 1 }}>
          {page().title}
        </Text>
        <If when={!isDrawer()}>
          <Text style={{ fontSize: 10.5, color: token("muted-foreground"), numberOfLines: 1 }} >
            {page().detail}
          </Text>
        </If>
      </View>
      <If when={fullRail()}>
        <Chip label="NSH 0.10.0" tone="outline" />
        <Chip label={colorScheme()} tone="secondary" />
        <Kbd label="⌘K" />
      </If>
      <Btn
        kind="ghost"
        size="sm"
        icon={colorScheme() === "dark" ? "sun" : "moon"}
        accessibilityLabel={colorScheme() === "dark" ? "Switch to light appearance" : "Switch to dark appearance"}
        onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")}
      />
    </View>
  );

  const barStyle = () => ({
    height: barHeight(),
    backgroundColor: barSurface("bottom").backgroundColor,
    backdropFilter: BLUR.pane,
    boxShadow: barSurface("bottom").boxShadow,
  });

  return (
    <View style={{ flex: 1, backgroundColor: token("background") }}>
      {/* Ambient light: three radial pools, as the theme's body paints. */}
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 8% 0%, ${token("light-1")}, transparent 62%)` }} />
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 96% 2%, ${token("light-2")}, transparent 60%)` }} />
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 52% 100%, ${token("light-3")}, transparent 62%)` }} />

      <View style={{ flex: 1, flexDirection: "column" }}>
        {platform.idiom === "terminal" ? (
          <View style={barStyle()}>{barContent}</View>
        ) : (
          <TitleBar
            style={barStyle()}
            macos={{ backdrop: { material: "titlebar", blending: "withinWindow" } }}
            windows={{ backdrop: { material: "blur" } }}
            ios={{ backdropMaterial: "thick" }}
          >
            {barContent}
          </TitleBar>
        )}

        <View style={{ flex: 1, flexDirection: "row", minHeight: 0 }}>
          <If when={!isDrawer()}>{railPanel(fullRail)}</If>

          <View style={{ flex: 1, minWidth: 0 }}>
            <Scroll ref={(node) => { contentScroll = node as unknown as ScrollHandle; }} style={{ flex: 1 }}>
              <View
                style={{
                  paddingHorizontal: contentPaddingFor(mode()),
                  paddingTop: 22,
                  paddingBottom: DOCK_HEIGHT + DOCK_RAMP_HEIGHT + insets().bottom,
                  alignItems: "center",
                }}
              >
                <View style={{ width: "100%", maxWidth: 1120 }}>{page().render()}</View>
              </View>
            </Scroll>

            {/* Content scrolls under the glass dock; the ramp softens the seam. */}
            <ProgressiveBlur
              rows={() => buildRows({ count: 5, maxBlur: 18, dir: "bottom" })}
              style={{ position: "absolute", left: 0, right: 0, bottom: DOCK_HEIGHT + insets().bottom, height: DOCK_RAMP_HEIGHT }}
            />
            <View
              macos={{ backdrop: { material: "hudWindow", blending: "withinWindow" } }}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: DOCK_HEIGHT + insets().bottom,
                paddingBottom: insets().bottom,
                paddingHorizontal: 14,
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                ...barSurface("top"),
              }}
            >
              <View style={{ width: 6, height: 6, ...corners(999), backgroundColor: token("success") }} />
              <Text style={{ fontSize: 10.5, color: token("muted-foreground"), numberOfLines: 1 }}>nsh 0.10.0 · live</Text>
              <View style={{ flex: 1 }} />
              <Text style={{ fontSize: 10.5, color: token("muted-foreground"), numberOfLines: 1 }} >
                {page().title}
              </Text>
              <View style={{ width: 1, height: 14, backgroundColor: token("border") }} />
              <Text style={{ fontSize: 10.5, color: token("muted-foreground"), numberOfLines: 1 }}>{mode()}</Text>
            </View>
          </View>
        </View>

        {/* The drawer: the same rail, over the content, with a press-away scrim. */}
        <If when={isDrawer() && drawer()}>
          <View style={{ position: "absolute", top: barHeight(), left: 0, right: 0, bottom: 0, flexDirection: "row" }}>
            <View
              style={{
                width: RAIL_DRAWER_WIDTH,
                paddingBottom: insets().bottom,
                backgroundColor: token("sidebar"),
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
