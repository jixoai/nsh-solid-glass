import { expect, test } from "nsh/test";
import * as sg from "./index";
import type { AppShellProps, FloatingPanels, IconName, NativeShellProps, NativeShellSecondaryNav, SecondaryNavItem, ShellBrand, ShellItem, UnifiedShellProps } from "./index";

// The barrel is a contract: every symbol below is named by INTEGRATION.md and
// is imported through `./index`. The assertions check values and pure helper
// results, so a missing export, a renamed material or a dropped curve fails.

const iconName: IconName = "check";

test("the barrel exports every UI primitive", () => {
  const primitives = [sg.Pane, sg.Panel, sg.PopoverPane, sg.Btn, sg.Chip, sg.Field, sg.Section, sg.Demo, sg.Divider, sg.Kbd, sg.Dot, sg.Row, sg.Swatch];
  expect(primitives.length).toBe(13);
  for (const primitive of primitives) expect(typeof primitive).toBe("function");
});

test("the barrel exports the material recipes and constants", () => {
  const recipes = [
    sg.pane,
    sg.panel,
    sg.popover,
    sg.control,
    sg.barSurface,
    sg.field,
    sg.primary,
    sg.primaryDown,
    sg.ink,
    sg.well,
    sg.knob,
    sg.selected,
    sg.hovered,
    sg.badge,
  ];
  for (const recipe of recipes) expect(typeof recipe).toBe("function");

  expect(sg.R).toEqual({ card: 14, control: 11, pill: 999, floating: 18 });
  expect(sg.FLOATING_INSET).toBe(12);
  expect(sg.FLOATING_COMPACT_INSET).toBe(8);
  expect(sg.FLOATING_PANEL_GAP).toBe(10);
  expect(sg.concentric(sg.R.floating, sg.FLOATING_PANEL_GAP)).toBe(8);
  const surface = sg.floatingSurface();
  expect(surface.borderRadius).toBe(18);
  expect(surface.borderCurve).toBe("continuous");
  expect(surface.backgroundColor).toBeDefined();
  expect(surface.backdropFilter).toBe(sg.BLUR.pane);
  const chrome = sg.floatingChrome();
  expect(chrome.backgroundColor).toContain("color-mix");
  expect("backdropFilter" in chrome ? chrome.backdropFilter : undefined).toBe(sg.BLUR.pane);
  const opaqueChrome = sg.floatingChrome(true);
  expect(opaqueChrome.backgroundColor).not.toContain("transparent");
  expect("backdropFilter" in opaqueChrome).toBe(false);
  const windowChrome = sg.floatingWindowChrome();
  expect(windowChrome.backgroundColor).toContain("color-mix");
  expect(windowChrome.backgroundColor).toContain("transparent");
  expect(windowChrome.backgroundColor).toContain("40%");
  expect("backdropFilter" in windowChrome).toBe(false);
  const nested = sg.floatingPanel();
  expect(nested.borderRadius).toBe(8);
  expect(nested.borderCurve).toBe("continuous");
  expect(sg.BLUR).toEqual({ pane: "blur(26px) saturate(180%)", control: "blur(14px)" });
  expect(sg.cornerCurve).toBe("continuous");
  expect(sg.corners(8)).toEqual({ borderRadius: 8, borderCurve: "continuous" });
  expect(sg.corners(8).borderCurve).toBe(sg.cornerCurve);
  expect(sg.corners(sg.R.card).borderRadius).toBe(14);

  // `pressed` is a value, `selected` a recipe: both are exported exactly once,
  // from ./materials, and both keep their documented shape.
  expect(sg.pressed).toEqual({ opacity: 0.72 });
  expect(sg.selected).not.toBe(sg.pressed);
  expect(typeof sg.text).toBe("object");
  for (const role of [sg.text.title, sg.text.body, sg.text.muted, sg.text.faint, sg.text.accent]) {
    expect(typeof role).toBe("function");
  }
});

test("the accessible ink helper covers brand and the running status", () => {
  // Brand and running text/marks resolve through the shared OKLab mix instead
  // of the raw token; the contrast gate proves the resulting ratios.
  expect(sg.toneToken("brand")).not.toBe(sg.toneToken("running"));
  expect(sg.toneInk("brand")).toContain("color-mix(in oklab");
  expect(sg.toneInk("running")).toContain("color-mix(in oklab");
  expect(sg.text.accent()).toContain("color-mix(in oklab");
});

test("the barrel exports Icon and the IconName union", () => {
  expect(typeof sg.Icon).toBe("function");
  expect(iconName).toBe("check");
});

test("the barrel exports the progressive-blur helpers", () => {
  for (const helper of [sg.ProgressiveBlur, sg.EdgeFade, sg.buildRows, sg.fallbackRows, sg.nativeMode, sg.backdropBlurAvailable, sg.sidebarRampFor, sg.clampSidebarBlurHeight, sg.rampMounted, sg.rampProgress, sg.edgeFadeMask, sg.edgeFadeMaskFor, sg.edgeFadeViewStyle]) {
    expect(typeof helper).toBe("function");
  }
  const rows = sg.buildRows({ count: 3, maxBlur: 8, dir: "top", mode: "blur", onMask: -1 });
  expect(rows.length).toBe(3);
  expect(rows.map((row) => row.meta.blur)).toEqual([2, 4, 8]);
  expect(rows.map((row) => row.id)).toEqual(["top:blur:3:0", "top:blur:3:1", "top:blur:3:2"]);
  // The band-mask recipe is public: the last layer clips at the strong edge.
  expect((rows[2].style as { maskImage?: string }).maskImage).toBe("linear-gradient(to top, transparent 66.67%, black 100%)");

  // The sidebar decision is public: an overflowed nav at the top shows only
  // the bottom ramp, and the height is clamped to the documented range.
  const blur: sg.SidebarBlur = "auto";
  expect(sg.sidebarRampFor({ mode: blur, offsetY: 0, contentHeight: 1000, viewportHeight: 500 })).toEqual({ top: false, bottom: true });
  expect(sg.clampSidebarBlurHeight(undefined)).toBe(18);
  expect(sg.clampSidebarBlurHeight(200)).toBe(48);
  // The reveal helpers are public: mount predicate and progress.
  expect(sg.rampMounted({ mode: blur, offsetY: 0, contentHeight: 1000, viewportHeight: 500 })).toBe(true);
  expect(sg.rampProgress({ mode: blur, offsetY: 0, contentHeight: 1000, viewportHeight: 500, height: 18, dir: "top" })).toBe(0);
  expect(sg.rampProgress({ mode: blur, offsetY: 0, contentHeight: 1000, viewportHeight: 500, height: 18, dir: "bottom" })).toBe(1);

  // Edge fade: the pure mask recipe and the measured-list variant are public.
  expect(sg.edgeFadeMask({ top: 12, bottom: 18 })).toBe("linear-gradient(to bottom, transparent 0%, black 12%, black 82%, transparent 100%)");
  expect(sg.edgeFadeMask({ top: 0, bottom: 0 })).toBeUndefined();
  expect(sg.edgeFadeMaskFor({ offsetY: 0, contentHeight: 1000, viewportHeight: 500, height: 18 })).toBe("linear-gradient(to bottom, black 0%, black 96.4%, transparent 100%)");
  expect(sg.edgeFadeMaskFor({ offsetY: 0, contentHeight: 500, viewportHeight: 500, height: 18 })).toBeUndefined();
});

test("the barrel exports the public layout", () => {
  expect(typeof sg.AppShell).toBe("function");
  expect(typeof sg.groupItems).toBe("function");

  // The layout contract is typed through the barrel: items, brand and props.
  const item: ShellItem = { id: "start", title: "Start", icon: "sparkles", group: "Start" };
  const brand: ShellBrand = { name: "Solid Glass", subtitle: "Demo", glyph: "S" };
  const mode: import("./index").ShellContentMode = "fill";
  const brandModes: import("./index").ShellBrandMode[] = ["none", "logo", "full"];
  const props: AppShellProps = { items: [item], activeId: item.id, onNavigate: () => {}, brand, brandMode: brandModes[1], onAppearanceChange: () => {}, sidebarBlur: "auto", sidebarBlurHeight: 18, sidebarBlurMode: "blur", defaultCollapsed: false, onCollapsedChange: () => {}, contentMode: mode, showStatusBar: false, statusLeft: undefined, statusRight: undefined, windowBackdrop: "blur", sidebarSearch: undefined, toolbarLeading: undefined };
  expect(props.brandMode).toBe("logo");
  expect(brandModes).toEqual(["none", "logo", "full"]);
  // The brand-mode helpers are public values too (P2-1): the default is
  // "full" and an omitted brandMode resolves to it.
  expect(sg.DEFAULT_BRAND_MODE).toBe("full");
  expect(sg.shellBrandMode(undefined)).toBe("full");
  expect(sg.shellBrandMode("none")).toBe("none");
  expect(sg.shellBrandMode("logo")).toBe("logo");
  const panels: FloatingPanels = { bottomHeight: 200, rightWidth: 300, collapseBelow: 1100 };
  props.floatingCanvas = true;
  props.edgeFade = true;
  props.floatingPanels = panels;
  expect(props.floatingCanvas).toBe(true);
  expect(props.floatingPanels?.collapseBelow).toBe(1100);
  expect(props.contentMode).toBe("fill");
  expect(props.showStatusBar).toBe(false);
  expect(props.items.length).toBe(1);
  expect(sg.groupItems(props.items).map((group) => group.group)).toEqual(["Start"]);
});

test("the barrel exports the native-app layout", () => {
  expect(typeof sg.NativeShell).toBe("function");

  const item: ShellItem = { id: "inbox", title: "Inbox", icon: "inbox", group: "Mailbox", count: 12 };
  const section: SecondaryNavItem = { id: "general", title: "General", icon: "settings", disabled: false };
  const secondary: NativeShellSecondaryNav = {
    items: [section],
    activeId: section.id,
    onNavigate: () => {},
    width: 200,
  };
  const props: NativeShellProps = {
    items: [item],
    activeId: item.id,
    onNavigate: () => {},
    mobileNavMax: 4,
    contentMode: "fill",
    secondaryNav: secondary,
    onAppearanceChange: () => {},
    sidebarBlur: "always",
    sidebarBlurHeight: 24,
    sidebarBlurMode: "fallback",
    statusLeft: undefined,
    statusRight: undefined,
    showStatusBar: true,
    onCollapsedChange: () => {},
  };
  expect(props.items[0].count).toBe(12);
  expect(props.contentMode).toBe("fill");
  expect(props.showStatusBar).toBe(true);
  expect(typeof props.onCollapsedChange).toBe("function");
  expect(props.secondaryNav?.items[0].id).toBe("general");
  expect(props.windowBackdrop).toBeUndefined();
  props.floatingCanvas = true;
  props.windowBackdrop = "window";
  expect(props.windowBackdrop).toBe("window");
  expect(sg.groupItems(props.items).map((group) => group.group)).toEqual(["Mailbox"]);
});

test("the barrel exports the unified-toolbar layout", () => {
  expect(typeof sg.UnifiedShell).toBe("function");
  const item: ShellItem = { id: "start", title: "Start", icon: "sparkles", group: "Start" };
  const props: UnifiedShellProps = {
    items: [item],
    activeId: item.id,
    onNavigate: () => {},
    defaultCollapsed: false,
    onCollapsedChange: () => {},
    onAppearanceChange: () => {},
    labels: { collapseSidebar: "Collapse sidebar" },
    contentMode: "padded",
    statusLeft: undefined,
    statusRight: undefined,
    showStatusBar: true,
    sidebarBlur: "off",
    sidebarBlurHeight: 12,
    sidebarBlurMode: "blur",
    floatingCanvas: true,
    windowBackdrop: "window",
    floatingPanels: { collapseBelow: 1100 },
    edgeFade: true,
  };
  expect(props.items.length).toBe(1);
  expect(props.defaultCollapsed).toBe(false);
  expect(props.contentMode).toBe("padded");
  expect(props.sidebarBlur).toBe("off");
  expect(props.floatingCanvas).toBe(true);
  expect(props.edgeFade).toBe(true);
  // The same shared contract types exist on the other two shells.
  const shared: import("./index").ShellContentMode = "fill";
  expect(shared).toBe("fill");
});

test("the barrel exports the HUD primitives and surface helpers", () => {
  for (const component of [sg.Waveform, sg.LiveTranscript, sg.InlineConfirm, sg.RingMeter]) expect(typeof component).toBe("function");
  expect(sg.RING_METER_TICKS).toBe(60);
  expect(sg.RING_METER_SIZES).toEqual([96, 196]);
  expect(sg.RING_METER_MARK_ALPHA).toBe(1);
  expect(sg.ringMeterTicks().length).toBe(60);
  expect(typeof sg.AudioLevel.rms).toBe("function");
  expect(typeof sg.AudioLevel.level).toBe("function");
  expect(typeof sg.AudioLevel.bars).toBe("function");
  expect(sg.isForbiddenConfirmKey("enter")).toBe(true);
  expect(sg.isForbiddenConfirmKey("escape")).toBe(true);
  expect(sg.isForbiddenConfirmKey("shift+tab")).toBe(true);
  expect(sg.isForbiddenConfirmKey("mod+y")).toBe(false);
  expect(typeof sg.hudSurface).toBe("function");
  expect(typeof sg.hudBackdrop).toBe("function");
  expect(typeof sg.hudWindow).toBe("function");
  expect(sg.HUD_SHADOW_MARGIN).toBe(12);
  expect(sg.HUD_BLUR).toBe("blur(30px) saturate(168%)");
  expect(sg.HUD_SHADOW_EXTENT).toBe(sg.hudShadowExtent());
  expect(sg.HUD_SHADOW_EXTENT <= sg.HUD_SHADOW_MARGIN).toBe(true);
  expect(sg.WAVEFORM_BAR_ALPHA).toBe(1);

  // macOS: hudWindow vibrancy behind the near-opaque face, 26 pt corners,
  // hud-fill/hud-edge tokens and the 30 pt HUD blur.
  const macos = sg.hudSurface({ os: "macos" });
  expect(macos.borderRadius).toBe(26);
  expect(macos.borderCurve).toBe("continuous");
  expect(macos.backdropFilter).toBe(sg.HUD_BLUR);
  expect(String(macos.boxShadow)).toContain("inset");
  const macBand = sg.hudBackdrop({ os: "macos" });
  expect(macBand.macos?.backdrop?.material).toBe("hudWindow");
  expect(macBand.macos?.backdrop?.blending).toBe("behindWindow");
  expect(macBand.windows).toBeUndefined();
  expect(macBand.ios).toBeUndefined();

  // Windows: transparent-window per-view blur, never the window-level Mica.
  const winBand = sg.hudBackdrop({ os: "windows" });
  expect(winBand.windows?.backdrop?.material).toBe("blur");
  expect(winBand.macos).toBeUndefined();
  expect(JSON.stringify(winBand).includes('"window"')).toBe(false);

  // iOS pairs the material with the positive blur radius already on the face.
  const iosBand = sg.hudBackdrop({ os: "ios" });
  expect(iosBand.ios?.backdropMaterial).toBe("regular");
  expect(sg.hudSurface({ os: "ios" }).backdropFilter).toBe(sg.HUD_BLUR);

  // Linux, Android (every API level: nsh 0.11.1 backdrop blur / glassEffect
  // there leaks native heap, longbridge/nsh issue 8715), terminal, nativeGlass:false
  // and opaque:true take the opaque fallback: no backdropFilter, a background
  // fill plus the hud-fill face.
  for (const opts of [
    { os: "linux" as const },
    { os: "macos" as const, terminal: true },
    { os: "windows" as const, nativeGlass: false },
    { os: "macos" as const, opaque: true },
    { os: "android" as const, version: "30" },
    { os: "android" as const, version: "26" },
    { os: "android" as const, version: "" },
    { os: "android" as const, version: "not-a-version" },
    { os: "android" as const, version: "31" },
    { os: "android" as const, version: "33" },
    { os: "android" as const, version: "35" },
    { os: "android" as const },
    { os: "windows" as const, version: "10.0", opaque: true },
  ]) {
    const face = sg.hudSurface(opts);
    expect("backdropFilter" in face && face.backdropFilter !== undefined).toBe(false);
    expect(face.backgroundColor).toBeDefined();
    expect(String(face.backgroundImage)).toContain("linear-gradient");
    expect(sg.hudBackdrop(opts)).toEqual({});
  }
  // Windows 10/11 both report platform.version "10.0": the Windows 10 no-blur
  // host is an explicit opt-out (opaque / nativeGlass:false); a GPUI embed
  // passes nativeGlass:false. Passing both leaves the HUD face readable.
  const win10 = sg.hudSurface({ os: "windows", version: "10.0", opaque: true });
  expect("backdropFilter" in win10 && win10.backdropFilter !== undefined).toBe(false);
  expect(sg.hudBackdrop({ os: "windows", version: "10.0", opaque: true })).toEqual({});
  const gpui = sg.hudSurface({ os: "macos", version: "15.0", nativeGlass: false });
  expect("backdropFilter" in gpui && gpui.backdropFilter !== undefined).toBe(false);
  expect(sg.hudBackdrop({ os: "macos", version: "15.0", nativeGlass: false })).toEqual({});

  // A custom radius stays continuous; concentric helpers still work.
  expect(sg.hudSurface({ os: "macos", radius: sg.concentric(26, 4) }).borderRadius).toBe(22);

  // The outer shadow layers of hudSurface() stay within the reserved margin
  // by the conservative 3σ Gaussian bound (1.5 * blur + spread + |offset|).
  const face = sg.hudSurface({ os: "macos" });
  const shadow = String(face.boxShadow);
  expect(shadow).toContain("2px 10px -5px");
  expect(shadow).toContain("1px 6px -2px");
  expect(shadow).toContain("0px 1px 2px");
  for (const layer of sg.HUD_SHADOW_LAYERS) {
    expect(sg.shadowLayerReach(layer) <= sg.HUD_SHADOW_MARGIN).toBe(true);
  }
  expect(sg.shadowLayerReach({ x: 0, y: 20, blur: 52, spread: -20 }) > sg.HUD_SHADOW_MARGIN).toBe(true);

  // The pure anchor helper is exported through the barrel too, with nsh's
  // Bounds shape ({ origin, size }) or a flat rect.
  const win = sg.hudWindow({ size: { width: 520, height: 154 }, visibleBounds: { x: 0, y: 0, width: 1440, height: 900 } });
  expect(win.bounds.width).toBe(544);
  expect(win.clamped).toBe(false);
  const nshWin = sg.hudWindow({ size: { width: 520, height: 154 }, visibleBounds: { origin: { x: 0, y: 0 }, size: { width: 1440, height: 900 } } });
  expect(Number.isFinite(nshWin.bounds.x)).toBe(true);
  expect(nshWin.bounds).toEqual(win.bounds);
  expect(nshWin.surface).toEqual(win.surface);
});

test("hudSurface shadow 3σ reach fits the margin; prototype recipe is noted as a deviation", () => {
  const margin = sg.HUD_SHADOW_MARGIN;
  const extent = sg.hudShadowExtent();
  expect(extent).toBe(sg.HUD_SHADOW_EXTENT);
  expect(extent).toBe(12);
  expect(extent <= margin).toBe(true);
  // The helper's 3σ formula is 1.5 * blur + signed spread + |offset|: the old
  // prototype 0 20px 52px -20px reaches 78 pt at 3σ (26 pt nominal), far past
  // the 12 pt transparent margin; the kit's shrunk stack fits at 3σ.
  expect(sg.shadowLayerReach({ x: 0, y: 20, blur: 52, spread: -20 })).toBe(78);
  expect(sg.shadowLayerReach({ x: 0, y: 1, blur: 2, spread: 0 })).toBe(4);
  expect(sg.shadowLayerReach({ x: 0, y: 2, blur: 10, spread: -5 })).toBe(12);
  expect(sg.shadowLayerReach({ x: 0, y: 1, blur: 6, spread: -2 })).toBe(8);
});

test("the barrel exports the window helpers", () => {
  expect(sg.APP_BAR_HEIGHT).toBe(44);
  expect(sg.RAIL_COMPACT_BREAKPOINT).toBe(960);
  expect(sg.RAIL_DRAWER_BREAKPOINT).toBe(600);
  expect(sg.railModeFor(1440, "regular", true)).toBe("full");
  expect(sg.railModeFor(599, "regular", true)).toBe("drawer");
  expect(sg.windowBarHeight(false, 0, 47)).toBe(91);
  expect(sg.insetsLabel({ top: 47, right: 0, bottom: 34, left: 0 })).toBe("47 / 0 / 34 / 0 pt");
  expect(typeof sg.contentPaddingFor).toBe("function");
  expect(typeof sg.titleBarRoom).toBe("function");
  expect(sg.WINDOW_CAPTION_BUTTON).toBe(46);
  expect(sg.WINDOW_CAPTION_WIDTH).toBe(138);
  expect(typeof sg.appWindowControls).toBe("function");
  expect(sg.appWindowControls({ os: "windows", desktop: true, idiom: "desktop", nativeRight: 0 })).toEqual({ shown: true, right: 138 });
  expect(typeof sg.toolbarControlInset).toBe("function");
  expect(sg.toolbarControlInset({ left: 0, right: 138 }, true).right).toBe(138);
  expect(typeof sg.railWidthFor).toBe("function");
  // The sidebar material decision: native glass only on macOS/Windows/iOS.
  expect(typeof sg.systemGlassAvailable).toBe("function");
  expect(sg.systemGlassAvailable("macos")).toBe(true);
  expect(sg.systemGlassAvailable("windows")).toBe(true);
  expect(sg.systemGlassAvailable("ios")).toBe(true);
  expect(sg.systemGlassAvailable("web")).toBe(false);
  expect(sg.systemGlassAvailable("linux")).toBe(false);
  // The sidebar-pane brand fitting helper (rule (ac)) is public through the barrel.
  expect(sg.shellSidebarBrandForm({ mode: "full", narrow: false, paneWidth: 192, toggleWidth: 31, pad: 16, leftInset: 0, slot: false })).toBe("full");
  expect(sg.shellSidebarBrandForm({ mode: "full", narrow: false, paneWidth: 192, toggleWidth: 31, pad: 16, leftInset: 77, slot: false })).toBe("logo");
});

test("the barrel exports the motion tokens and helpers", () => {
  expect(sg.MOTION.none).toBe(0);
  expect(sg.MOTION.fast).toBe(120);
  expect(sg.MOTION.base).toBe(150);
  expect(sg.MOTION.medium).toBe(200);
  expect(sg.MOTION.slow).toBe(240);
  expect(sg.MOTION.flow).toBe(300);
  expect(sg.MOTION.page).toBe(240);
  expect(sg.MOTION.ease).toBe("ease-out");
  expect(sg.MOTION.easeInOut).toBe("ease-in-out");
  expect(sg.MOTION.float).toBe("cubic-bezier(0.22, 1, 0.36, 1)");
  expect(sg.MOTION.spring).toEqual({ type: "spring", stiffness: 380, damping: 32 });
  // HUD motion constants (issue #108; design decisions and deviations:
  // openspec/changes/feat-sg-hud-primitives/design.md).
  expect(sg.MOTION.hud).toBe(220);
  expect(sg.MOTION.hudMorph).toBe(280);
  expect(sg.MOTION.hudPanel).toBe(260);
  expect(sg.MOTION.breath).toBe(4800);
  expect(sg.motion(sg.MOTION.hud).transitionDuration).toBe(220);

  // Outside an app the reduced-motion accessor is unavailable: the authored
  // timing stands, so the helper is testable without a mounted runtime.
  const base = sg.motion();
  expect(base.transitionProperty).toBe("all");
  expect(base.transitionDuration).toBe(150);
  expect(base.transitionTimingFunction).toBe("ease-out");
  const custom = sg.motion(sg.MOTION.medium, "ease-in-out", "opacity, transform");
  expect(custom.transitionDuration).toBe(200);
  expect(custom.transitionProperty).toBe("opacity, transform");

  // The concentric rule: inner = outer - inset, never negative.
  expect(sg.concentric(10, 3)).toBe(7);
  expect(sg.concentric(11, 3)).toBe(8);
  expect(sg.concentric(4, 10)).toBe(0);
  expect(sg.concentric(9, 5)).toBe(4);
});

test("the barrel exports popup and blur-reveal motion", () => {
  expect(sg.POPUP_START).toEqual({ opacity: 0, scale: 0.95, translate: [0, 4] });
  expect(sg.POPUP_END).toEqual({ opacity: 1, scale: 1, translate: [0, 0] });
  expect(sg.POPUP_EXIT).toEqual({ opacity: 0, scale: 0.97, translate: [0, 2] });
  const popup = sg.popupMotion();
  expect(popup.transitionDuration).toBe(200);
  expect(popup.transitionProperty).toBe("opacity, transform");
  expect(sg.blurReveal(false).filter).toBe("blur(14px)");
  expect(sg.blurReveal(true).filter).toBe("blur(0px)");
  expect(sg.blurReveal(false).scale).toBe(0.992);
});

test("the barrel exports the brand mark and the normalized controls", () => {
  for (const component of [
    sg.GlassMark,
    sg.GlassSwitch,
    sg.GlassCheckbox,
    sg.GlassRadio,
    sg.GlassRadioGroup,
    sg.GlassField,
    sg.GlassNumberInput,
    sg.GlassOtpInput,
    sg.GlassProgress,
    sg.GlassSlider,
  ]) {
    expect(typeof component).toBe("function");
  }
  expect(typeof sg.glassFieldStyle).toBe("function");
  expect(sg.glassFieldStyle({ focused: true }).borderRadius).toBe(11);
});

test("the barrel exports the page transition", () => {
  expect(typeof sg.PageStack).toBe("function");
  expect(sg.PAGE_MOTION_MS).toBe(280);
  expect(sg.PAGE_EXIT_MS).toBe(280);
  expect(sg.PAGE_TRAVEL).toBe(14);
  expect(sg.PAGE_BLUR).toBe(14);
  expect(sg.nextDirection("down")).toBe("up");
  expect(sg.nextDirection("up")).toBe("down");
  expect(sg.pageMotion("down", "rest").opacity).toBe(1);
  expect(sg.pageMotion("down", "enter").translate).toEqual([0, -14]);
  expect(sg.pageMotion("down", "exit").translate).toEqual([0, 14]);
  expect(sg.pageMotion("up", "enter").translate).toEqual([0, 14]);
  expect(sg.pageMotion("up", "exit").translate).toEqual([0, -14]);
  expect(sg.pageMotion("down", "enter").filter).toBe("blur(14px)");
  // BlurIn and BlurOut share one duration, curve and property list.
  const enter = sg.pageMotion("down", "enter") as any;
  const exit = sg.pageMotion("down", "exit") as any;
  expect(enter.transitionDuration).toBe(280);
  expect(exit.transitionDuration).toBe(280);
  expect(enter.transitionTimingFunction).toBe(exit.transitionTimingFunction);
  expect(exit.filter).toBe("blur(14px)");
  expect(exit.opacity).toBe(0);
  // The outgoing clone offset anchors to the leaving outer scroll offset, and
  // the reduced-motion settle rule alternates direction once per route change.
  expect(sg.cloneTop(0)).toBe(0);
  expect(sg.cloneTop(320)).toBe(-320);
  expect(sg.cloneTop(-40)).toBe(0);
  expect(sg.settleSelection("b", "a", "up")).toEqual({ last: "b", direction: "down", changed: true });
  expect(sg.settleSelection("a", "a", "up")).toEqual({ last: "a", direction: "up", changed: false });
  expect(Object.keys(sg.pageMotion("down", "rest"))).toEqual(["opacity", "filter", "translate", "scale", "transitionProperty", "transitionDuration", "transitionTimingFunction"]);
});

test("the barrel exports the language switch and shell labels", () => {
  expect(typeof sg.LanguageSwitcher).toBe("function");
  expect(typeof sg.applyLocalePreference).toBe("function");
  expect(sg.localePreference()).toBe("system");
  expect(sg.DEFAULT_SHELL_LABELS.collapseSidebar).toBe("Collapse sidebar");
  expect(sg.DEFAULT_SHELL_LABELS.more).toBe("More");
  expect(sg.DEFAULT_SHELL_LABELS.closeWindow).toBe("Close window");
  const labels: Partial<sg.ShellLabels> = { closeMenu: "关闭菜单" };
  expect(labels.closeMenu).toBe("关闭菜单");
});

test("the barrel exports the complete component kit", () => {
  const components = [
    // actions / display / forms (kit/base)
    "Button", "IconButton", "Link", "Toggle", "ToggleGroup",
    "Badge", "Card", "CardHeader", "CardTitle", "CardDescription", "CardContent", "CardFooter",
    "Separator", "Kbd", "Avatar", "AvatarGroup", "Skeleton", "Spinner", "Alert", "Empty",
    "Table", "TableHeader", "TableBody", "TableFooter", "TableRow", "TableHead", "TableCell", "TableCaption",
    "Label", "FormField", "Input", "Textarea", "Select", "Combobox",
    "Switch", "Checkbox", "Radio", "RadioGroup", "NumberInput", "OtpInput", "Slider", "Progress",
    // navigation
    "Tabs", "Tab", "NavIcon", "Segmented", "Accordion", "Collapsible", "Breadcrumb", "Pagination",
    "ScrollArea", "ResizablePanelGroup", "ResizablePanel",
    // overlays
    "Popover", "Dialog", "ConfirmDialog", "AlertDialog", "DropdownMenu", "ContextMenu", "Sheet",
    "HoverCard", "Tooltip", "Command", "ToastCard", "Toast", "ToastViewport", "ToastStack",
    // smoothui-inspired motion
    "NumberFlow", "BlurReveal", "FluidHighlight", "MorphSwitch",
  ];
  for (const name of components) {
    expect(typeof (sg as Record<string, unknown>)[name]).toBe("function");
  }
});

test("the barrel exports the Liquid Glass controls and helpers", () => {
  // The nsh#9376 exports are public through the barrel: components, the pure
  // helpers and the calibration table / caps.
  for (const fn of [sg.LiquidButton, sg.LiquidMenu, sg.liquidTier, sg.liquidControl, sg.liquidPopover, sg.liquidMenuOrigin, sg.liquidTint, sg.liquidTintFor, sg.liquidEdgeShadow, sg.liquidButtonControl, sg.liquidGlassEffect]) {
    expect(typeof fn).toBe("function");
  }
  expect(sg.LIQUID_TINT_TABLE.quiet).toEqual({ light: 0.56, dark: 0.08 });
  expect(sg.LIQUID_GLASS_TINT_MAX).toBe(0.8);
  expect(sg.LIQUID_GLASS_TINT_MAIN_MAX).toBe(0.9);
  expect(sg.liquidTintFor("menu", false)).toContain("rgba(255, 255, 255, 0.34)");
  expect(sg.liquidEdgeShadow(true)).toContain("inset 0 0 0 0.5px");
  const surface = sg.liquidButtonControl({ tier: "interactive", disabled: true });
  expect(surface.backgroundColor).toBe("transparent");
  expect(surface.glassEffect).toBe("regular");
  const enabled = sg.liquidButtonControl({ tier: "interactive" });
  expect(enabled.glassEffect).toBe("regular interactive");
});

test("the barrel exports the public preview panel and its catalog helpers", () => {
  expect(typeof sg.PreviewPanel).toBe("function");
  expect(sg.PREVIEW_STATES.join(",")).toBe("default,hover,focus,disabled,loading,empty,error");
  expect(sg.DEFAULT_PREVIEW_PANEL_LABELS.count(2, 6)).toBe("2 of 6");
  expect(sg.resolvePreviewPanelLabels({ search: "Find" }).search).toBe("Find");
  expect(sg.resolvePreviewPanelLabels({ search: "Find" }).tags).toBe(sg.DEFAULT_PREVIEW_PANEL_LABELS.tags);
  const entry = {
    id: "Widget",
    name: "Widget",
    category: "misc",
    variants: [{ id: "full", label: "Full" }],
    states: ["default"] as const,
    explanations: { error: "No error." },
  };
  expect(sg.previewResolveEntry([entry], "Nope")?.id).toBe("Widget");
  expect(sg.previewResolveEntry([], "Widget")).toBe(undefined);
  expect(sg.previewResolveVariant(entry, "nope")?.id).toBe("full");
  expect(sg.previewResolveState(entry, "error")).toBe("error");
  expect(sg.previewIsStateSupported(entry, "default")).toBe(true);
  expect(sg.previewIsStateSupported(entry, "empty")).toBe(false);
  expect(sg.previewSupportFor(entry, "error").supported).toBe(false);
  expect(sg.previewStateOptions(entry).length).toBe(7);
  expect(sg.previewExplanationFor(entry, "error")).toBe("error · No error.");
  expect(sg.previewFilterEntries([entry], "wid").length).toBe(1);
  expect(sg.previewGroupEntries([entry], [{ id: "misc", label: "Misc" }])[0].entries.length).toBe(1);
  expect(sg.previewParseSelection([entry], "?entry=Widget&state=error&theme=dark")?.scheme).toBe("dark");
  expect(sg.previewVariantState({ id: "loading", label: "Loading", props: { previewState: "loading" } })).toBe("loading");
  expect(sg.previewVariantState({ id: "plain", label: "Plain" })).toBe(undefined);
  expect(sg.PREVIEW_OTHER_CATEGORY.id).toBe("__other");
});
test("the barrel exports the AI Elements kit and effects", () => {
  const names = [
    "TraceIcon",
    "TraceTitle",
    "TraceDescription",
    "BubbleReactions",
    "Bubble",
    "BubbleContent",
    "Message",
    "MessageAvatar",
    "MessageContent",
    "MessageHeader",
    "MessageFooter",
    "MessageScroller",
    "MessageScrollerViewport",
    "MessageScrollerContent",
    "MessageScrollerItem",
    "MessageScrollerButton",
    "Attachment",
    "AttachmentMedia",
    "AttachmentContent",
    "AttachmentTitle",
    "AttachmentDescription",
    "AttachmentActions",
    "AttachmentAction",
    "InputGroup",
    "InputGroupInput",
    "InputGroupTextarea",
    "InputGroupAddon",
    "InputGroupButton",
    "InputGroupText",
    "CodeBlock",
    "CodeBlockHeader",
    "CodeBlockTitle",
    "CodeBlockActions",
    "CodeBlockCopyButton",
    "CodeBlockLine",
    "CodeBlockContent",
    "CodeBlockFooter",
    "TraceCollapsibleTrigger",
    "TraceCollapsible",
    "TraceCollapsibleContent",
    "TraceLine",
    "Trace",
    "Marker",
    "Reasoning",
    "Tool",
    "ChainOfThought",
    "Plan",
    "Task",
    "Queue",
    "Sources",
    "InlineCitation",
    "Context",
    "Confirmation",
    "ModelSelector",
    "Checkpoint",
    "Suggestion",
    "StackTrace",
    "Subagent",
    "Terminal",
    "TestResults",
    "FileTree",
    "PromptInput",
    "Chat",
    "BubbleGroup",
    "MessageGroup",
    "AttachmentGroup",
    "AttachmentTrigger",
    "MarkerIcon",
    "MarkerContent",
    "Composer",
    "ComposerFooter",
    "ComposerFooterEnd",
    "ComposerPick",
    "StatusGlyph",
    "RollingNumber",
    "TurnStatus",
    "OutputBlock",
    "StepRow",
    "StepList",
    "StepGroup",
    "AskCard",
    "ContextRing",
    "TaskNotice",
    "DotLoader",
    "Tag",
    "DiffStats",
    "DiffView",
    "AgentPanel",
    "PanelRow",
    "Questionnaire",
    "QuestionnaireProgress",
    "QuestionnaireItem",
    "QuestionnaireTitle",
    "QuestionnaireDescription",
    "QuestionnaireChoices",
    "QuestionnaireChoice",
    "QuestionnaireChoiceDescription",
    "QuestionnaireInput",
    "QuestionnaireError",
    "QuestionnaireActions",
    "QuestionnairePrevious",
    "QuestionnaireSkip",
    "QuestionnaireNext",
    "QuestionnaireSubmit",
    "Aurora",
    "Particles",
    "BorderBeam",
    "CountUp",
    "BlurText",
    "SpotlightCard",
  ] as const;
  for (const name of names) {
    expect((sg as Record<string, unknown>)[name]).toBeDefined();
  }
  expect(names.length).toBe(110);
});
