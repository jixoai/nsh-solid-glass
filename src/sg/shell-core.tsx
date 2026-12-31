// The internal shared core of the three public shells.
//
// `AppShell` (Glass Shell), `NativeShell` (Native Vibrancy) and `UnifiedShell`
// (Unified Toolbar) own different chrome and responsive skins, but every piece
// of behaviour they share lives here exactly once: the nav/brand/label
// contract, the selected glass pane, the brand mark, the appearance controls,
// sidebar scroll measurement and edge ramps, the content scroll + `PageStack`
// + ambient light, the floating-canvas chrome/card/panels frame and the status
// area primitives.
//
// This module is internal: it is not exported from `src/sg/index.ts`. The
// public types and the `groupItems` / `DEFAULT_SHELL_LABELS` helpers are
// re-exported through `./layout` so consumers keep one import.
//
// Reactivity matches the shells: helper components read dynamic values through
// accessor props inside JSX expressions, never eagerly in their body, so a
// signal-backed prop (route, labels, blur mode) updates in place.

import { colorScheme, computed, effect, platform, Scroll, setColorScheme, signal, Text, token, untracked, View, windowSize, type JSX } from "nsh";
import { windowState } from "nsh/desktop";
import { GlassMark } from "./brand";
import { Icon, type IconName } from "./Icon";
import { PageStack } from "./page-transition";
import { Btn, Dot } from "./ui";
import { BLUR, barSurface, corners, FLOATING_COMPACT_INSET, FLOATING_INSET, FLOATING_PANEL_GAP, floatingChrome, floatingPanel, floatingSurface, floatingWindowChrome } from "./materials";
import { MOTION, motion } from "./motion";
import { liveBlurBlocked } from "./blur-gate";
import { backdropBlurAvailable, buildRows, clampSidebarBlurHeight, EdgeFade, edgeFadeMaskFor, nativeMode, ProgressiveBlur, rampMounted, rampProgress, sidebarRampFor, type EdgeFadeInput, type PBMode, type PBRow, type SidebarBlur } from "./progressive-blur";
import { DOCK_HEIGHT, DOCK_RAMP_HEIGHT, WINDOW_CAPTION_BUTTON, systemGlassAvailable } from "./window";
import { type GroundLayers } from "./ground";

/** One navigation entry: the id the caller routes on, plus its sidebar/rail row. */
export type ShellItem = {
  id: string;
  title: string;
  icon: IconName;
  group: string;
  detail?: string;
  badge?: string;
  /** A trailing count (a mailbox's unread messages), shown in every shell's
   * sidebar/rail row. */
  count?: number | string;
};

/** The rail and header brand: a name, an optional subtitle, and a mark. With
 * neither `logo` nor `glyph`, the layout renders `GlassMark` (the icon SVG); a
 * `logo` replaces it, and `glyph` keeps the older letter-tile fallback for
 * consumers that still pass one. */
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
  /** The app-drawn Windows caption buttons' names (frameless windows). */
  minimizeWindow: string;
  maximizeWindow: string;
  restoreWindow: string;
  closeWindow: string;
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
  minimizeWindow: "Minimize window",
  maximizeWindow: "Maximize window",
  restoreWindow: "Restore window",
  closeWindow: "Close window",
};

/** The brand default when a consumer passes none. */
export const DEFAULT_BRAND: ShellBrand = { name: "Solid Glass" };

/** How a shell's top header draws its brand: `"none"` draws no brand at all
 * (only the functional controls remain), `"logo"` draws the mark only, and
 * `"full"` (the default) draws the mark with the brand name and subtitle. A
 * narrow/compact bar (`compact`) shrinks `"full"` to the mark only, so the
 * page title keeps its room; `"none"` stays empty. */
export type ShellBrandMode = "none" | "logo" | "full";

/** The brand mode a shell uses when the consumer omits `brandMode`. */
export const DEFAULT_BRAND_MODE: ShellBrandMode = "full";

/** Resolve a shell's brand mode: an absent prop is the default `"full"`. */
export function shellBrandMode(mode?: ShellBrandMode): ShellBrandMode {
  return mode ?? DEFAULT_BRAND_MODE;
}

/** Resolve one shell label against the consumer's partial overrides. */
export function shellLabel(labels: Partial<ShellLabels> | undefined, key: keyof ShellLabels): string {
  return labels?.[key] ?? DEFAULT_SHELL_LABELS[key];
}

/** The status slots both ends of the bar share: `left` and `right`. */
export type ShellStatus = {
  left?: JSX.Element;
  right?: JSX.Element;
};

/** What owns page scrolling, identical in every shell. `"padded"` (default)
 * keeps the scrolling, padded, width-capped page area. `"fill"` gives the page
 * the content region edge-to-edge: no outer `Scroll`, no page padding and no
 * `contentMaxWidth` cap; the page fills the full width and height and owns its
 * own scrolling. */
export type ShellContentMode = "padded" | "fill";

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

/** A pane of clear glass, used by the selected row, the strip item and the
 * phone tab. */
export function selectedPane() {
  return {
    backgroundColor: token("glass-state"),
    backgroundImage: `linear-gradient(${token("glass-state")}, ${token("glass-state")})`,
    boxShadow: `inset 0 1px 0 ${token("glass-state-rim")}, inset 0 0 0 1px ${token("glass-state-edge")}`,
  };
}

/** Resolve the platform material default shared by all three shells. */
export function resolveNativeGlass(nativeGlass?: boolean): boolean {
  return nativeGlass ?? (platform.idiom !== "terminal" && systemGlassAvailable(platform.os));
}

/** The shell's brand mark: the caller's logo, the legacy glyph tile, or the
 * Solid Glass icon. `markTestID` keeps each skin's existing testID. */
export function shellBrandMark(brand: () => ShellBrand, size: number, markTestID: string) {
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
  return <GlassMark size={size} testID={markTestID} />;
}

/** The one brand block every shell's header renders in its left cluster. It
 * draws per `brandMode`: `"none"` draws nothing, `"logo"` the mark only,
 * `"full"` the mark with the brand name and subtitle. A narrow bar (`compact`)
 * shrinks `"full"` to the mark only so the page title keeps its width. The
 * mark keeps the skin's existing testID (`sg-brand-mark` / `native-brand-mark`
 * / `unified-brand-mark`) and the `brand().logo` / `brand().glyph` handling of
 * `shellBrandMark`. `size` is the mark's point side; the name/subtitle follow
 * `nameSize`/`subtitleSize` (defaults 13/10). */
export function ShellBrandBlock(props: {
  brand: () => ShellBrand;
  mode: () => ShellBrandMode;
  compact?: () => boolean;
  markTestID: string;
  size: number;
  nameSize?: number;
  subtitleSize?: number;
  gap?: number;
}) {
  const show = (): "none" | "logo" | "full" => {
    const mode = props.mode();
    if (mode === "none") return "none";
    if (mode === "logo" || props.compact?.()) return "logo";
    return "full";
  };
  return (
    <If when={show() !== "none"}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: props.gap ?? 9, minWidth: 0, flexShrink: 1 }}>
        <View style={{ flexShrink: 0, flexDirection: "row", alignItems: "center" }}>{shellBrandMark(props.brand, props.size, props.markTestID)}</View>
        <If when={show() === "full"}>
          <View style={{ gap: 0, minWidth: 0, flexShrink: 1 }}>
            <Text style={{ fontSize: props.nameSize ?? 13, fontWeight: "700", color: token("foreground"), numberOfLines: 1 }}>{props.brand().name}</Text>
            <If when={Boolean(props.brand().subtitle)}>
              <Text style={{ fontSize: props.subtitleSize ?? 10, color: token("muted-foreground"), numberOfLines: 1 }}>{props.brand().subtitle ?? ""}</Text>
            </If>
          </View>
        </If>
      </View>
    </If>
  );
}

/** Switch light/dark immediately and report the value to the consumer. */
export function shellToggleAppearance(onAppearanceChange?: (scheme: "light" | "dark") => void): void {
  const next = colorScheme() === "dark" ? "light" : "dark";
  setColorScheme(next);
  onAppearanceChange?.(next);
}

/** The built-in sun/moon toggle as a ghost button; `showLabel` decides whether
 * the scheme name joins the icon. */
export function ShellAppearanceButton(props: {
  label: (key: keyof ShellLabels) => string;
  showLabel: () => boolean;
  onPress: () => void;
}) {
  return (
    <Btn
      kind="ghost"
      size="sm"
      icon={colorScheme() === "dark" ? "sun" : "moon"}
      accessibilityLabel={colorScheme() === "dark" ? props.label("switchToLight") : props.label("switchToDark")}
      label={props.showLabel() ? (colorScheme() === "dark" ? props.label("light") : props.label("dark")) : undefined}
      onPress={() => props.onPress()}
    />
  );
}

/** The built-in sun/moon toggle as a 31 pt circular glass control. */
export function ShellAppearanceCircle(props: { label: (key: keyof ShellLabels) => string; onPress: () => void }) {
  return (
    <Btn
      kind="secondary"
      size="sm"
      icon={colorScheme() === "dark" ? "sun" : "moon"}
      accessibilityLabel={colorScheme() === "dark" ? props.label("switchToLight") : props.label("switchToDark")}
      onPress={() => props.onPress()}
      style={{ width: 31, height: 31, paddingHorizontal: 0, paddingVertical: 0, ...corners(999) }}
    />
  );
}

/** The effective ramp mode shared by sidebar ramps and dock/phone ramps: an
 * explicit `sidebarBlurMode` wins, otherwise the backend decides. A blur-less
 * live host (Android at every API level in nsh 0.11.1, Linux/GTK, a terminal)
 * always takes the fallback, even when a caller passes `"blur"` — Android
 * backdrop blur allocates hundreds of MB of native heap (longbridge/nsh issue 8715). */
export function rampModeFor(explicit?: PBMode): PBMode {
  if (liveBlurBlocked()) return "fallback";
  return explicit === "fallback" ? "fallback" : explicit === "blur" ? "blur" : nativeMode();
}

/** Whether the host can draw an in-app backdrop blur for a sidebar: the
 * backend must really draw `backdropFilter` (Linux/GTK and Android at every
 * API level in nsh 0.11.1 — backdrop blur there leaks native heap,
 * longbridge/nsh issue 8715 — draw none; a terminal draws cells), and an explicit
 * `nativeGlass={false}` host (a GPUI embed) opts out because it draws no
 * filters either. A drawer/overlay over content never asks: its fallback is
 * an opaque readable fill with no blur. */
export function sidebarBlurCapable(explicitNativeGlass?: boolean): boolean {
  return backdropBlurAvailable() && explicitNativeGlass !== false;
}

/** The opaque sidebar ramp tint: the sidebar fill composited over the page
 * background, so the fallback has no translucent hole text could show through. */
export function sidebarFallbackTintFor(): string {
  return `color-mix(in oklab, ${token("foreground")} ${colorScheme() === "dark" ? 6 : 4}%, ${token("background")})`;
}

/** The sidebar tint native-style skins paint where no system material exists.
 * `opaque` composites it over the page background for blur-less backends. */
export function nativeSidebarTint(opaque: boolean): string {
  return colorScheme() === "dark"
    ? `color-mix(in oklab, ${token("foreground")} 6%, ${opaque ? token("background") : "transparent"})`
    : `color-mix(in oklab, ${token("foreground")} 4%, ${opaque ? token("background") : "transparent"})`;
}

/** The content fill used by the native-style skins. */
export function contentFillFor(): string {
  return colorScheme() === "dark" ? token("background") : `color-mix(in oklab, ${token("background")} 65%, ${token("glass-rim")})`;
}

/** The content surface: on native glass the root is transparent, so paint the
 * opaque background under the light lifted fill so no desktop leaks through. */
export function contentSurfaceFor(nativeGlass: boolean) {
  return nativeGlass && colorScheme() !== "dark"
    ? { backgroundColor: token("background"), backgroundImage: `linear-gradient(${contentFillFor()}, ${contentFillFor()})` }
    : { backgroundColor: contentFillFor() };
}

/** Secondary sidebar ink that stays readable over the sidebar surface. */
export function sidebarInkFor(): string {
  return colorScheme() === "dark" ? token("muted-foreground") : `color-mix(in oklab, ${token("foreground")} 62%, transparent)`;
}

export type SidebarBlurBindings = {
  setting: () => SidebarBlur;
  height: () => number;
  rampMode: () => PBMode;
  ramps: () => { top: boolean; bottom: boolean };
  /** Whether the ramp stacks stay mounted: the nav overflows (or `always`
   * with content). A fit and `off` stay unmounted. */
  mounted: () => boolean;
  /** The scroll-driven reveal progress for one edge, over the ramp's depth. */
  progress: (dir: "top" | "bottom", height: number) => number;
  rows: (dir: "top" | "bottom") => () => PBRow[];
  fallbackTint: () => string;
  scrollLayout: (measure: boolean) => ((event: { bounds: { size: { height: number } } }) => void) | undefined;
  contentLayout: (measure: boolean) => ((event: { bounds: { size: { height: number } } }) => void) | undefined;
  scrollEvent: (measure: boolean) => ((event: { size: { height: number }; contentSize: { height: number }; offset: { y: number } }) => void) | undefined;
  /** Whether the edge fade mask opt-in is on (`edgeFade`). */
  edgeFade: () => boolean;
  /** The measured nav facts the edge fade mask reads (the same overflow and
   * offset facts as the sidebar ramps). */
  edgeState: () => EdgeFadeInput;
};

/** Sidebar edge-blur measurements and ramp decisions shared by every shell.
 * `resetKey` identifies the sidebar instance (mode/drawer/overlay) and whether
 * the nav Scroll is measuring (`measure`: `sidebarBlur !== "off" || edgeFade`);
 * when it changes the scroll offset resets to zero so a new Scroll cannot light
 * a stale top ramp or edge fade mask before it reports. `edgeFade` opts the
 * same measured nav into the edge fade mask; the measurement is wired even
 * while `sidebarBlur="off"` so the mask still follows the overflow. */
export function useSidebarBlur(opts: {
  sidebarBlur: () => SidebarBlur | undefined;
  sidebarBlurHeight: () => number | undefined;
  sidebarBlurMode: () => PBMode | undefined;
  resetKey: () => string;
  edgeFade?: () => boolean;
}): SidebarBlurBindings {
  const viewportHeight = signal(0);
  const contentHeight = signal(0);
  const offsetY = signal(0);
  const setting = (): SidebarBlur => opts.sidebarBlur() ?? "auto";
  const height = () => clampSidebarBlurHeight(opts.sidebarBlurHeight());
  const rampMode = (): PBMode => rampModeFor(opts.sidebarBlurMode());
  const state = (): { mode: SidebarBlur; offsetY: number; contentHeight: number; viewportHeight: number } => ({
    mode: setting(),
    offsetY: offsetY(),
    contentHeight: contentHeight(),
    viewportHeight: viewportHeight(),
  });
  const edgeFade = (): boolean => opts.edgeFade?.() === true;
  const edgeState = (): EdgeFadeInput => ({ offsetY: offsetY(), contentHeight: contentHeight(), viewportHeight: viewportHeight(), height: height() });
  const ramps = () => sidebarRampFor(state());
  const mounted = () => rampMounted(state());
  const progress = (dir: "top" | "bottom", edgeHeight: number) => rampProgress({ ...state(), height: edgeHeight, dir });
  const fallbackTint = () => sidebarFallbackTintFor();
  // Three layers, matching the tightened dock and phone ramps.
  const rows = (dir: "top" | "bottom") => () =>
    buildRows({ count: 3, maxBlur: Math.min(2, Math.max(1, height() / 9)), dir, mode: rampMode(), tint: fallbackTint() });
  let sidebarKey = "";
  effect(() => {
    const next = opts.resetKey();
    if (next === sidebarKey) return;
    sidebarKey = next;
    offsetY.set(0);
  });
  // The measured Scroll is mounted while `measuring()` holds: `sidebarBlur`
  // not off, or `edgeFade` on while blur is off. When that boolean flips
  // false->true the measured Scroll mounts/remounts (an unmeasured Scroll
  // reports no offsets and its replacement starts at the top), so the stale
  // offset must not leak into `state()` — otherwise turning edgeFade off then
  // on with blur off would light a top fade / ramp from a remembered offset.
  // A `computed` memo only notifies when the boolean itself changes, so
  // same-while-measuring toggles (blur auto<->always<->off with edgeFade on,
  // or auto->always->auto with edgeFade off) never reset a mid-scroll offset.
  const measuring = computed(() => setting() !== "off" || edgeFade());
  effect(() => {
    if (measuring() && untracked(() => offsetY()) !== 0) offsetY.set(0);
  });
  const scrollLayout = (measure: boolean) =>
    measure
      ? (event: { bounds: { size: { height: number } } }) => {
          const height = event.bounds.size.height;
          if (height !== viewportHeight()) viewportHeight.set(height);
        }
      : undefined;
  const contentLayout = (measure: boolean) =>
    measure
      ? (event: { bounds: { size: { height: number } } }) => {
          const height = event.bounds.size.height;
          if (height !== contentHeight()) contentHeight.set(height);
        }
      : undefined;
  const scrollEvent = (measure: boolean) =>
    measure
      ? (event: { size: { height: number }; contentSize: { height: number }; offset: { y: number } }) => {
          if (event.size.height !== viewportHeight()) viewportHeight.set(event.size.height);
          if (event.contentSize.height !== contentHeight()) contentHeight.set(event.contentSize.height);
          const offset = Math.max(0, event.offset.y);
          if (offset !== offsetY()) offsetY.set(offset);
        }
      : undefined;
  return { setting, height, rampMode, ramps, mounted, progress, rows, fallbackTint, scrollLayout, contentLayout, scrollEvent, edgeFade, edgeState };
}

/** The top and bottom edge ramps of a sidebar's scrolling nav. `headerHeight`
 * is the overlaid header's height the top ramp must cover; a shell without an
 * overlaid header passes `() => 0` so the top ramp stays `sidebarBlurHeight`
 * deep. Both ramps stay mounted while the nav overflows (or `always`) and
 * slide in and out with the scroll-driven reveal (`progress` + `translate`);
 * a fit and `off` stay unmounted. */
export function SidebarBlurRamps(props: { idPrefix: string; blur: SidebarBlurBindings; headerHeight?: () => number }) {
  const topHeight = (): number => Math.max(props.blur.height(), props.headerHeight?.() ?? 0);
  return (
    <If when={props.blur.mounted()}>
      <ProgressiveBlur
        testID={`${props.idPrefix}-sidebar-blur-top`}
        rows={props.blur.rows("top")}
        dir="top"
        reveal={() => props.blur.progress("top", topHeight())}
        style={{ top: 0, left: 0, right: 0, height: topHeight() }}
      />
      <ProgressiveBlur
        testID={`${props.idPrefix}-sidebar-blur-bottom`}
        rows={props.blur.rows("bottom")}
        dir="bottom"
        reveal={() => props.blur.progress("bottom", props.blur.height())}
        style={{ bottom: 0, left: 0, right: 0, height: props.blur.height() }}
      />
    </If>
  );
}

export type ShellScrollHandle = { scrollTo(options: { x?: number; y?: number; animated?: boolean }): void };

export type ContentScrollBindings = {
  offset: () => number;
  attach: (node: unknown) => void;
  onScroll: (event: { offset: { y: number } }) => void;
};

/** The content scroll's vertical offset, read by PageStack when a navigation
 * starts so the outgoing clone stays anchored where the page sat, plus the
 * reset-on-route effect. A new page starts at its top: the content scroll
 * belongs to the shell, so it would otherwise keep the previous page's offset. */
export function useContentScroll(activeId: () => string): ContentScrollBindings {
  const contentOffsetY = signal(0);
  let contentScroll: ShellScrollHandle | null = null;
  effect(() => {
    activeId();
    setTimeout(() => contentScroll?.scrollTo({ y: 0, animated: false }), 0);
  });
  return {
    offset: contentOffsetY,
    attach: (node: unknown) => {
      contentScroll = node as unknown as ShellScrollHandle;
    },
    onScroll: (event: { offset: { y: number } }) => contentOffsetY.set(Math.max(0, event.offset.y)),
  };
}

/** The three radial light pools behind the layout. */
export function AmbientLight(props: { on: () => boolean }) {
  return (
    <If when={props.on()}>
      <>
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 8% 0%, ${token("light-1")}, transparent 62%)` }} />
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 96% 2%, ${token("light-2")}, transparent 60%)` }} />
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundImage: `radial-gradient(circle at 52% 100%, ${token("light-3")}, transparent 62%)` }} />
      </>
    </If>
  );
}

/** The padded page area: one outer Scroll, the padded and width-capped page
 * column and the PageStack wired with the scroll offset (`scrollY`). */
export function PagedContent(props: {
  testID: string;
  scroll: ContentScrollBindings;
  activeId: () => string;
  renderPage: () => ((id: string) => JSX.Element) | undefined;
  body: () => JSX.Element | undefined;
  paddingLeft: () => number;
  paddingRight: () => number;
  paddingTop: () => number;
  paddingBottom: () => number;
  maxWidth: () => number;
  /** The layers painted behind the page content (the floating card's fill), so
   * page-scoped panes can ground their own surface over the opaque background. */
  ground?: GroundLayers;
}) {
  return (
    <Scroll testID={props.testID} ref={props.scroll.attach} onScroll={props.scroll.onScroll} style={{ flex: 1 }}>
      <View
        style={{
          paddingLeft: props.paddingLeft(),
          paddingRight: props.paddingRight(),
          paddingTop: props.paddingTop(),
          paddingBottom: props.paddingBottom(),
          alignItems: "center",
        }}
      >
        <View style={{ width: "100%", maxWidth: props.maxWidth() }}>
          <PageStack activeId={props.activeId()} renderPage={props.renderPage()} scrollY={props.scroll.offset()} ground={props.ground ?? (() => [])}>
            {props.body()}
          </PageStack>
        </View>
      </View>
    </Scroll>
  );
}

/** The fill page area: no outer Scroll, no page padding or cap; PageStack fills
 * the remaining height so the page can own its scrolling columns. */
export function FilledContent(props: {
  testID: string;
  style: () => object;
  activeId: () => string;
  renderPage: () => ((id: string) => JSX.Element) | undefined;
  body: () => JSX.Element | undefined;
  /** The layers painted behind the page content (the floating card's fill). */
  ground?: GroundLayers;
}) {
  return (
    <View testID={props.testID} style={{ flex: 1, minHeight: 0, ...props.style() }}>
      <PageStack fill activeId={props.activeId()} renderPage={props.renderPage()} ground={props.ground ?? (() => [])}>
        {props.body()}
      </PageStack>
    </View>
  );
}

/** The optional floating card panels' state: shown only on a desktop at or
 * above `collapseBelow` while the floating canvas is on; absent otherwise. */
export function useFloatingPanels(floating: () => boolean, panels: () => FloatingPanels | undefined) {
  const shown = () => floating() && platform.desktop && windowSize().width >= (panels()?.collapseBelow ?? 1100);
  return {
    bottom: () => (shown() ? panels()?.bottom : undefined),
    right: () => (shown() ? panels()?.right : undefined),
    bottomHeight: () => panels()?.bottomHeight ?? 200,
    rightWidth: () => panels()?.rightWidth ?? 300,
  };
}

/** The floating card's gap from the window edge: compact (8 pt) when the
 * shell's narrow/compact condition holds, otherwise the 12 pt desktop inset. */
export function floatingInsetFor(compact: boolean): number {
  return compact ? FLOATING_COMPACT_INSET : FLOATING_INSET;
}

/** The padded frame around the floating card: inset on every side, plus an
 * optional top extra (UnifiedShell clears its floating control row), a left
 * safe-area extra when no docked sidebar owns that edge, and the right safe
 * area. The bottom stays the inset because the content/status bar owns the
 * bottom safe area. */
export function floatingPaddingFor(inset: number, opts: { topExtra?: number; leftExtra?: number; rightInset?: number } = {}) {
  return {
    paddingTop: inset + (opts.topExtra ?? 0),
    paddingBottom: inset,
    paddingLeft: inset + (opts.leftExtra ?? 0),
    paddingRight: inset + (opts.rightInset ?? 0),
  };
}

/** Whether the window's own system backdrop (Windows 11 Mica) is the source
 * of the window material: the shell is on Windows native glass (`nativeGlass`)
 * and the app declared its window opaque with `"backdrop": "window"` and passes
 * `windowBackdrop="window"`. Over the window-level material no per-view
 * `windows={{ backdrop: { material: "blur" } }}` host blur may paint, and every
 * navigation/chrome surface paints the 40% `floatingWindowChrome()` wash
 * instead of a token fill or blur, so the window's Mica shows through. Off
 * Windows, with `nativeGlass={false}` or with the default `"blur"` the answer
 * is false and every existing branch is unchanged. */
export function micaWindow(nativeGlass: boolean, windowBackdrop?: "blur" | "window", os: string = platform.os): boolean {
  return nativeGlass && os === "windows" && (windowBackdrop ?? "blur") === "window";
}

/** Whether the floating chrome layer uses the Mica wash: `micaWindow` while
 * the floating canvas is on. */
export function micaChrome(floating: boolean, nativeGlass: boolean, windowBackdrop?: "blur" | "window"): boolean {
  return floating && micaWindow(nativeGlass, windowBackdrop);
}

/** The floating chrome layer's background/blur style shared by every shell. */
export function floatingChromeStyle(opts: {
  floating: boolean;
  nativeGlass: boolean;
  explicitNativeGlass?: boolean;
  windowBackdrop?: "blur" | "window";
}): object {
  if (micaChrome(opts.floating, opts.nativeGlass, opts.windowBackdrop)) return floatingWindowChrome();
  if (opts.nativeGlass) return platform.os === "ios" && !liveBlurBlocked() ? { backdropFilter: BLUR.pane } : {};
  if (opts.explicitNativeGlass === false || platform.idiom === "terminal" || !backdropBlurAvailable()) return floatingChrome(true);
  return floatingChrome();
}

/** The per-view Windows host blur for a chrome/navigation surface: `"blur"`
 * (a transparent window's host backdrop) normally, and `undefined` on the
 * Mica path where the window's own material is already behind the surface. */
export function chromeWindowsBlur(mica: boolean): { backdrop: { material: "blur" } } | undefined {
  return mica ? undefined : { backdrop: { material: "blur" } };
}

/** One full-window chrome layer carrying the platform material and optional
 * `windowBackdrop` wash. Only mounted while the floating canvas is on. */
export function FloatingChromeLayer(props: {
  testID: string;
  floating: () => boolean;
  nativeGlass: () => boolean;
  explicitNativeGlass: () => boolean | undefined;
  windowBackdrop: () => "blur" | "window" | undefined;
}) {
  return (
    <If when={props.floating()}>
      <View
        testID={props.testID}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          pointerEvents: "none",
          ...floatingChromeStyle({
            floating: props.floating(),
            nativeGlass: props.nativeGlass(),
            explicitNativeGlass: props.explicitNativeGlass(),
            windowBackdrop: props.windowBackdrop(),
          }),
        }}
        macos={props.nativeGlass() ? { backdrop: { material: "sidebar", blending: "behindWindow" } } : undefined}
        windows={props.nativeGlass() ? chromeWindowsBlur(micaChrome(props.floating(), props.nativeGlass(), props.windowBackdrop())) : undefined}
        ios={props.nativeGlass() ? { backdropMaterial: "regular" } : undefined}
      />
    </If>
  );
}

/** The one inset floating content card with its optional right/bottom panels.
 * `leading` mounts an extra column inside the card before the content (native
 * secondary nav); `contentTestID` keeps the content column's existing testID. */
export function FloatingCard(props: {
  testID: string;
  contentTestID?: string;
  padding: () => object;
  leading?: () => JSX.Element | undefined;
  body: () => JSX.Element | undefined;
  bottom?: () => JSX.Element | undefined;
  right?: () => JSX.Element | undefined;
  bottomHeight: () => number;
  rightWidth: () => number;
  bottomTestID: string;
  rightTestID: string;
}) {
  return (
    <View style={{ flex: 1, minWidth: 0, ...props.padding() }}>
      <View testID={props.testID} style={{ flex: 1, minHeight: 0, flexDirection: "row", overflow: "hidden", ...floatingSurface() }}>
        <If when={Boolean(props.leading?.())}>{props.leading?.()}</If>
        <View testID={props.contentTestID} style={{ flex: 1, minWidth: 0, flexDirection: "column" }}>
          <View style={{ flex: 1, minHeight: 0 }}>{props.body()}</View>
          <If when={Boolean(props.bottom?.())}>
            <View
              testID={props.bottomTestID}
              style={{ height: props.bottomHeight(), flexShrink: 0, margin: FLOATING_PANEL_GAP, overflow: "hidden", ...floatingPanel() }}
            >
              <Scroll style={{ flex: 1 }}>
                <View style={{ padding: 12 }}>{props.bottom?.()}</View>
              </Scroll>
            </View>
          </If>
        </View>
        <If when={Boolean(props.right?.())}>
          <View
            testID={props.rightTestID}
            style={{ width: props.rightWidth(), flexShrink: 0, margin: FLOATING_PANEL_GAP, overflow: "hidden", ...floatingPanel() }}
          >
            <Scroll style={{ flex: 1 }}>
              <View style={{ padding: 12 }}>{props.right?.()}</View>
            </Scroll>
          </View>
        </If>
      </View>
    </View>
  );
}

/** The Glass Shell's 34 pt status dock and its progressive ramp: content
 * scrolls under it, the default left side is the status dot + page title, and
 * the rail-mode readout follows the right slot. */
export function StatusDock(props: {
  left?: () => JSX.Element | undefined;
  right?: () => JSX.Element | undefined;
  title: () => string;
  readout: () => string;
  bottomInset: () => number;
  paddingLeft: () => number;
  paddingRight: () => number;
  rows: () => PBRow[];
}) {
  return (
    <>
      <ProgressiveBlur
        testID="sg-shell-dock-ramp"
        rows={props.rows}
        style={{ position: "absolute", left: 0, right: 0, bottom: DOCK_HEIGHT + props.bottomInset(), height: DOCK_RAMP_HEIGHT }}
      />
      <View
        testID="sg-shell-dock"
        macos={{ backdrop: { material: "hudWindow", blending: "withinWindow" } }}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: DOCK_HEIGHT + props.bottomInset(),
          paddingBottom: props.bottomInset(),
          paddingLeft: props.paddingLeft(),
          paddingRight: props.paddingRight(),
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          ...barSurface("top"),
        }}
      >
        {props.left?.() ?? (
          <>
            <Dot tone="ok" />
            <Text style={{ fontSize: 10.5, color: token("muted-foreground"), numberOfLines: 1 }}>{props.title()}</Text>
          </>
        )}
        <View style={{ flex: 1 }} />
        {props.right?.()}
        <If when={Boolean(props.right?.())}>
          <View style={{ width: 1, height: 14, backgroundColor: token("border") }} />
        </If>
        <Text style={{ fontSize: 10.5, color: token("muted-foreground"), numberOfLines: 1 }}>{props.readout()}</Text>
      </View>
    </>
  );
}

/** The slim status row under the content used by NativeShell (desktop) and
 * UnifiedShell: left and right slots with a flex spacer, top hairline, and the
 * caller's padding/background (the bottom safe area is part of paddingBottom). */
export function SlimStatusBar(props: {
  testID: string;
  left?: () => JSX.Element | undefined;
  right?: () => JSX.Element | undefined;
  paddingLeft: () => number;
  paddingRight: () => number;
  paddingBottom: () => number;
  background: () => object;
}) {
  return (
    <View
      testID={props.testID}
      style={{
        paddingLeft: props.paddingLeft(),
        paddingRight: props.paddingRight(),
        paddingTop: 6,
        paddingBottom: props.paddingBottom(),
        borderTopWidth: 1,
        borderTopColor: token("border"),
        ...props.background(),
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
      }}
    >
      {props.left?.()}
      <View style={{ flex: 1 }} />
      {props.right?.()}
    </View>
  );
}

/** One Windows caption button (minimize, maximize/restore, close): 46 pt wide,
 * the bar's full height, with the system hit-testing it as the window's own
 * button through `desktop={{ windowControl }}`. The system carries out the
 * action (minimize, maximize/restore, close, snap layouts over maximize); the
 * view only draws Windows 11's hover states — a quiet `token("hover")` fill
 * for minimize/maximize, and for close a `token("destructive")` fill with the
 * glyph switching to `token("primary-foreground")` while hovered. At rest
 * every glyph is `token("foreground")` on the bar: `primary-foreground` at
 * rest would be nearly invisible in dark mode (and low-contrast in light),
 * while foreground clears AA on the bar and primary-foreground clears AA on
 * the destructive hover fill. */
function CaptionButton(props: {
  control: "minimize" | "maximize" | "close";
  icon: IconName;
  label: string;
  height: number;
}) {
  const close = props.control === "close";
  const over = signal(false);
  const glyph = () => (close && over() ? token("primary-foreground") : token("foreground"));
  return (
    <View
      testID={`window-${props.control}`}
      role="button"
      accessibilityLabel={props.label}
      desktop={{ windowControl: props.control }}
      onMouseEnter={() => over.set(true)}
      onMouseLeave={() => over.set(false)}
      hoverStyle={{
        ...(close ? { backgroundColor: token("destructive") } : { backgroundColor: token("hover") }),
        ...motion(MOTION.fast, MOTION.ease, "background-color"),
      }}
      style={{
        width: WINDOW_CAPTION_BUTTON,
        height: props.height,
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name={props.icon} size={close ? 15 : 13} stroke={1.5} tint={glyph()} />
    </View>
  );
}

/** The three caption buttons' controls, icons and label keys, in Windows 11's
 * order (minimize, maximize/restore, close), with the maximize glyph and label
 * switching to restore while the window is maximized. */
export type CaptionButtonSpec = {
  control: "minimize" | "maximize" | "close";
  icon: IconName;
  labelKey: "minimizeWindow" | "maximizeWindow" | "restoreWindow" | "closeWindow";
};

export function captionButtons(maximized: boolean): CaptionButtonSpec[] {
  return [
    { control: "minimize", icon: "minus", labelKey: "minimizeWindow" },
    { control: "maximize", icon: maximized ? "copy" : "square", labelKey: maximized ? "restoreWindow" : "maximizeWindow" },
    { control: "close", icon: "x", labelKey: "closeWindow" },
  ];
}

/** The three app-drawn Windows caption buttons at the bar's right edge, for a
 * frameless Windows window (a transparent window: nsh draws no caption strip
 * and `titleBar()` reports zeros). The shell reserves `WINDOW_CAPTION_WIDTH`
 * (138 pt) to the left of them so its content never runs under them. Each
 * button is a `desktop={{ windowControl }}` view: the system hit-tests it as
 * the window's own button and carries out minimize / maximize-restore / close
 * (snap layouts over maximize), so the view has no press handler of its own. */
export function WindowCaptionControls(props: {
  label: (key: keyof ShellLabels) => string;
  height: () => number;
  testID?: string;
}) {
  const maximized = () => windowState()?.mode === "maximized";
  return (
    <View testID={props.testID ?? "window-controls"} style={{ flexDirection: "row", alignItems: "stretch", flexShrink: 0, height: props.height() }}>
      <CaptionButton control="minimize" icon="minus" label={props.label("minimizeWindow")} height={props.height()} />
      <CaptionButton
        control="maximize"
        icon={maximized() ? "copy" : "square"}
        label={props.label(maximized() ? "restoreWindow" : "maximizeWindow")}
        height={props.height()}
      />
      <CaptionButton control="close" icon="x" label={props.label("closeWindow")} height={props.height()} />
    </View>
  );
}
