import { expect, test } from "nsh/test";
import { HUD_SHADOW_MARGIN } from "./materials";
import {
  APP_BAR_HEIGHT,
  RAIL_DRAWER_WIDTH,
  RAIL_FULL_WIDTH,
  RAIL_ICON_WIDTH,
  WINDOW_CAPTION_BUTTON,
  WINDOW_CAPTION_WIDTH,
  appWindowControls,
  contentPaddingFor,
  hudWindow,
  insetsLabel,
  nativeToolbarBrandShown,
  shellSidebarBrandForm,
  railModeFor,
  railWidthFor,
  sheetWindowInset,
  systemGlassAvailable,
  titleBarRoom,
  toolbarControlInset,
  windowBarHeight,
} from "./window";

test("the rail keeps a full, compact or drawer mode by width and size class", () => {
  expect(railModeFor(1440, "regular", true)).toBe("full");
  expect(railModeFor(1440, "regular", false)).toBe("compact");
  expect(railModeFor(960, "regular", true)).toBe("full");
  expect(railModeFor(959, "regular", true)).toBe("compact");
  expect(railModeFor(600, "regular", true)).toBe("compact");
  expect(railModeFor(599, "regular", true)).toBe("drawer");
  // A compact size class wins over a width the app did not choose (an iPad
  // in a narrow split view): the rail must not take the room.
  expect(railModeFor(700, "compact", true)).toBe("drawer");
  expect(railModeFor(1440, "compact", true)).toBe("drawer");
});

test("rail widths are fixed per mode and the drawer stays out of the row", () => {
  expect(railWidthFor("full")).toBe(RAIL_FULL_WIDTH);
  expect(railWidthFor("compact")).toBe(RAIL_ICON_WIDTH);
  expect(railWidthFor("drawer")).toBe(0);
  expect(RAIL_FULL_WIDTH).toBeGreaterThan(RAIL_ICON_WIDTH);
  expect(RAIL_DRAWER_WIDTH).toBeGreaterThan(RAIL_FULL_WIDTH);
});

test("the app bar uses the native title bar on the desktops and safe areas elsewhere", () => {
  expect(windowBarHeight(true, 44, 0)).toBe(APP_BAR_HEIGHT);
  expect(windowBarHeight(true, 52, 0)).toBe(52);
  expect(windowBarHeight(true, 0, 0)).toBe(APP_BAR_HEIGHT);
  expect(windowBarHeight(false, 0, 47)).toBe(APP_BAR_HEIGHT + 47);
  expect(windowBarHeight(false, 0, 0)).toBe(APP_BAR_HEIGHT);
});

test("title-bar room reports system control insets only on the desktops", () => {
  expect(titleBarRoom(true, { height: 44, left: 78, right: 0 }, 0)).toEqual({ height: 44, left: 78, right: 0 });
  expect(titleBarRoom(true, { height: 44, left: 0, right: 138 }, 0)).toEqual({ height: 44, left: 0, right: 138 });
  expect(titleBarRoom(false, { height: 0, left: 0, right: 0 }, 47)).toEqual({ height: APP_BAR_HEIGHT + 47, left: 0, right: 0 });
});

test("the sheet's window inset clears the desktop title-bar band and keeps the safe top off the desktops", () => {
  // Desktops: the title bar's 44 pt band (or a taller native bar) at the top edge.
  expect(sheetWindowInset({ desktop: true, titleBarHeight: 44, safeTop: 0, topEdge: true })).toEqual({ top: 44 });
  expect(sheetWindowInset({ desktop: true, titleBarHeight: 52, safeTop: 0, topEdge: true })).toEqual({ top: 52 });
  // A desktop that reports no native height still reserves APP_BAR_HEIGHT.
  expect(sheetWindowInset({ desktop: true, titleBarHeight: 0, safeTop: 0, topEdge: true })).toEqual({ top: APP_BAR_HEIGHT });
  // Off the desktops: no band, only the safe-area top (notch/status bar).
  expect(sheetWindowInset({ desktop: false, titleBarHeight: 0, safeTop: 47, topEdge: true })).toEqual({ top: 47 });
  expect(sheetWindowInset({ desktop: false, titleBarHeight: 0, safeTop: 0, topEdge: true })).toEqual({ top: 0 });
  // A side or bottom panel keeps its own edge.
  expect(sheetWindowInset({ desktop: true, titleBarHeight: 44, safeTop: 0, topEdge: false })).toEqual({ top: 0 });
  expect(sheetWindowInset({ desktop: false, titleBarHeight: 0, safeTop: 47, topEdge: false })).toEqual({ top: 0 });
  // Non-finite measurements fall back to 0 instead of poisoning the layout.
  expect(sheetWindowInset({ desktop: true, titleBarHeight: Number.NaN, safeTop: Number.NaN, topEdge: true })).toEqual({ top: APP_BAR_HEIGHT });
  expect(sheetWindowInset({ desktop: false, titleBarHeight: 0, safeTop: Number.NaN, topEdge: true })).toEqual({ top: 0 });
});

test("the toolbar pane keeps its right room and takes the left only without a sidebar", () => {
  // Windows: caption buttons right; expanded sidebar pane owns the left edge.
  expect(toolbarControlInset({ left: 0, right: 138 }, false)).toEqual({ left: 0, right: 138 });
  // macOS collapsed: the toolbar pane owns the traffic-light edge.
  expect(toolbarControlInset({ left: 78, right: 0 }, false)).toEqual({ left: 78, right: 0 });
  // macOS expanded: the sidebar pane owns the left; the toolbar starts past it.
  expect(toolbarControlInset({ left: 78, right: 0 }, true)).toEqual({ left: 0, right: 0 });
  // A desktop with right controls and a sidebar keeps the right room.
  expect(toolbarControlInset({ left: 0, right: 138 }, true)).toEqual({ left: 0, right: 138 });
});

test("system glass exists only where the platform draws a material", () => {
  // macOS (NSVisualEffectView), Windows (system blur) and iOS (UIBlurEffect)
  // hand the sidebar to the platform.
  expect(systemGlassAvailable("macos")).toBe(true);
  expect(systemGlassAvailable("windows")).toBe(true);
  expect(systemGlassAvailable("ios")).toBe(true);

  // Everywhere else the layout must paint its own fill and blur. Android has
  // no backdrop prop in these layouts; a host that reports another name has no
  // system material either.
  for (const os of ["web", "linux", "android", "miniprogram", "gpui", "tui", ""]) {
    expect(systemGlassAvailable(os)).toBe(false);
  }

  // The answer is the OS name, exactly: no case folding or prefix matching.
  expect(systemGlassAvailable("macOS")).toBe(false);
  expect(systemGlassAvailable("macos ")).toBe(false);
});

test("readouts and content padding follow the mode", () => {
  expect(insetsLabel({ top: 47, right: 0, bottom: 34, left: 0 })).toBe("47 / 0 / 34 / 0 pt");
  expect(contentPaddingFor("drawer")).toBeLessThan(contentPaddingFor("compact"));
  expect(contentPaddingFor("compact")).toBeLessThan(contentPaddingFor("full"));
});

test("the toolbar carries the brand whenever the sidebar TitleBar pane does not", () => {
  // Only the expanded sidebar has its own TitleBar pane to carry the brand;
  // collapsed, drawer (open or closed — its overlay is search-only) and the
  // phone layout all put the brand block in the toolbar. Narrow bars shrink
  // it to the mark in the shell skin, not here.
  expect(nativeToolbarBrandShown("full", false, false)).toBe(false);
  expect(nativeToolbarBrandShown("collapsed", false, false)).toBe(true);
  expect(nativeToolbarBrandShown("drawer", false, false)).toBe(true);
  expect(nativeToolbarBrandShown("drawer", false, true)).toBe(true);
  expect(nativeToolbarBrandShown("drawer", true, false)).toBe(true);
  expect(nativeToolbarBrandShown("mobile", false, false)).toBe(true);
  expect(nativeToolbarBrandShown("mobile", true, true)).toBe(true);
});

test("shellSidebarBrandForm: the sidebar pane's brand shrinks to the mark when the runtime left inset takes the room", () => {
  // NativeShell sidebar pane: 192 pt, 31 pt toggle, 10 right pad + 6 gap, no slot.
  const native = { mode: "full" as const, narrow: false, paneWidth: 192, toggleWidth: 31, pad: 16, slot: false };
  // Headless / Linux / Windows (left inset 0, no runtime padding): 192-31-16-4
  // = 141 >= 104, so the full block (mark + name + subtitle) fits.
  expect(shellSidebarBrandForm({ ...native, leftInset: 0 })).toBe("full");
  // Real macOS host: traffic lights take titleBar().left 77 pt (title_bar_insets
  // in nsh-base adds it as padding at the window's left edge, and the pane is
  // 192 pt): 192-77-31-16-4 = 64 < 104, so the pane keeps the mark only
  // (the full block's name/subtitle would ellipsis-clip).
  expect(shellSidebarBrandForm({ ...native, leftInset: 77 })).toBe("logo");
  // A sidebarHeader slot takes room too: even at left 0 the full block no
  // longer fits (192-31-16-48-4 = 93 < 104).
  expect(shellSidebarBrandForm({ ...native, leftInset: 0, slot: true })).toBe("logo");
  // UnifiedShell sidebar control row: 240 pt, 34 pt toggle, 30 pt pad + gaps.
  const unified = { mode: "full" as const, narrow: false, paneWidth: 240, toggleWidth: 34, pad: 30, slot: false, fullWidth: 117 };
  // No inset: 240-34-30-4 = 172 >= 117, full block (117 pt on a real host).
  expect(shellSidebarBrandForm({ ...unified, leftInset: 0 })).toBe("full");
  // macOS left 77: 240-77-34-30-4 = 95 < 117, mark only.
  expect(shellSidebarBrandForm({ ...unified, leftInset: 77 })).toBe("logo");
  // A slot at left 0: 240-34-30-48-4 = 124 >= 117 still fits; with the inset too
  // it does not (95-48 < 117).
  expect(shellSidebarBrandForm({ ...unified, leftInset: 0, slot: true })).toBe("full");
  expect(shellSidebarBrandForm({ ...unified, leftInset: 77, slot: true })).toBe("logo");
});

test("shellSidebarBrandForm: mode none stays none, logo stays logo, narrow always mark-only, non-finite left inset treated as 0", () => {
  const base = { paneWidth: 192, toggleWidth: 31, pad: 16, slot: false };
  expect(shellSidebarBrandForm({ ...base, mode: "none", narrow: false, leftInset: 0 })).toBe("none");
  expect(shellSidebarBrandForm({ ...base, mode: "none", narrow: true, leftInset: 77 })).toBe("none");
  expect(shellSidebarBrandForm({ ...base, mode: "logo", narrow: false, leftInset: 0 })).toBe("logo");
  expect(shellSidebarBrandForm({ ...base, mode: "full", narrow: true, leftInset: 0 })).toBe("logo");
  // A non-finite measurement is treated as 0 (never shrinks the brand by accident).
  expect(shellSidebarBrandForm({ ...base, mode: "full", narrow: false, leftInset: Number.NaN })).toBe("full");
  expect(shellSidebarBrandForm({ ...base, paneWidth: Number.NaN, mode: "full", narrow: false, leftInset: 0 })).toBe("logo");
});

test("the HUD window anchors the surface with its shadow margin inside the display", () => {
  expect(HUD_SHADOW_MARGIN).toBe(12);
  const screen = { x: 0, y: 0, width: 1440, height: 900 };
  const layout = hudWindow({ size: { width: 520, height: 154 }, visibleBounds: screen });
  expect(layout.clamped).toBe(false);
  // Window = surface + 2 × 12 pt margin; the surface's bottom is 24 pt above
  // the visible bottom and the window still fits inside the screen.
  expect(layout.bounds.width).toBe(544);
  expect(layout.bounds.height).toBe(178);
  expect(layout.bounds.x).toBe(Math.round((1440 - 544) / 2));
  // The window ends one margin above the visible bottom (the surface ends
  // `inset` above it; the margin below the surface stays inside the window).
  expect(layout.bounds.y + layout.bounds.height).toBe(900 - 24 + 12);
  expect(layout.surface.x).toBe(layout.bounds.x + 12);
  expect(layout.surface.y).toBe(layout.bounds.y + 12);
  expect(layout.surface.y + layout.surface.height).toBe(900 - 24);
  expect(layout.surfaceFrame).toEqual({ x: 12, y: 12, width: 520, height: 154 });
  // The shadow margin never escapes the window bounds.
  expect(layout.surface.x >= layout.bounds.x).toBe(true);
  expect(layout.surface.y >= layout.bounds.y).toBe(true);
  expect(layout.surface.x + layout.surface.width <= layout.bounds.x + layout.bounds.width).toBe(true);
  expect(layout.surface.y + layout.surface.height <= layout.bounds.y + layout.bounds.height).toBe(true);

  // bottom-right keeps the surface's right edge and bottom inset from the
  // visible edge; a custom inset and zero margin are honoured.
  const right = hudWindow({ size: { width: 332, height: 54 }, visibleBounds: screen, anchor: "bottom-right", inset: 52, shadowMargin: 12 });
  expect(right.bounds.width).toBe(356);
  expect(right.bounds.x + right.bounds.width).toBe(1440 - 52 + 12);
  expect(right.surface.x + right.surface.width).toBe(1440 - 52);
  expect(right.surface.y + right.surface.height).toBe(900 - 52);
  expect(right.clamped).toBe(false);
  const bare = hudWindow({ size: { width: 100, height: 40 }, visibleBounds: { x: 10, y: 20, width: 300, height: 200 }, shadowMargin: 0, inset: 0, anchor: "bottom-right" });
  expect(bare.bounds).toEqual({ x: 210, y: 180, width: 100, height: 40 });
  expect(bare.surfaceFrame).toEqual({ x: 0, y: 0, width: 100, height: 40 });

  // An offset secondary display keeps its screen coordinates.
  const secondary = hudWindow({ size: { width: 520, height: 154 }, visibleBounds: { x: -1280, y: 40, width: 1280, height: 720 }, anchor: "bottom-center" });
  expect(secondary.bounds.x + secondary.bounds.width / 2).toBe(-640);
  expect(secondary.bounds.y + secondary.bounds.height).toBe(760 - 24 + 12);
  expect(secondary.clamped).toBe(false);

  // A display too small for the surface shrinks the window to the visible
  // bounds and reports clamped; the shadow margin stays inside the frame.
  const tiny = hudWindow({ size: { width: 520, height: 154 }, visibleBounds: { x: 0, y: 0, width: 320, height: 120 } });
  expect(tiny.clamped).toBe(true);
  expect(tiny.bounds.width).toBe(320);
  expect(tiny.bounds.height).toBe(120);
  expect(tiny.bounds.x).toBe(0);
  expect(tiny.bounds.y).toBe(0);
  expect(tiny.surface.x).toBe(12);
  expect(tiny.surface.width).toBe(296);
  expect(tiny.surface.y + tiny.surface.height <= tiny.bounds.y + tiny.bounds.height).toBe(true);
  expect(tiny.surfaceFrame.x).toBe(12);
  expect(tiny.surfaceFrame.width).toBe(296);

  // An anchored frame that would start past the top edge is clamped there.
  const tall = hudWindow({ size: { width: 200, height: 300 }, visibleBounds: { x: 0, y: 0, width: 400, height: 250 }, inset: 40 });
  expect(tall.clamped).toBe(true);
  expect(tall.bounds.y >= 0).toBe(true);
  expect(tall.bounds.y + tall.bounds.height <= 250).toBe(true);
  // NaN/invalid numbers fall back to the documented defaults rather than NaN.
  const safe = hudWindow({ size: { width: 100, height: 40 }, visibleBounds: { x: 0, y: 0, width: 400, height: 300 }, inset: Number.NaN, shadowMargin: Number.NaN });
  expect(Number.isFinite(safe.bounds.x)).toBe(true);
  expect(safe.bounds.width).toBe(124);
  expect(safe.bounds.height).toBe(64);

  // nsh's Display.visibleBounds is a Bounds ({ origin, size }), not a flat
  // rect: the helper accepts both shapes and gives identical geometry.
  const bounds = { origin: { x: 0, y: 0 }, size: { width: 1440, height: 900 } };
  const fromBounds = hudWindow({ size: { width: 520, height: 154 }, visibleBounds: bounds });
  expect(Number.isFinite(fromBounds.bounds.x)).toBe(true);
  expect(Number.isFinite(fromBounds.bounds.y)).toBe(true);
  expect(fromBounds.clamped).toBe(false);
  expect(fromBounds.bounds).toEqual(layout.bounds);
  expect(fromBounds.surface).toEqual(layout.surface);
  expect(fromBounds.surfaceFrame).toEqual(layout.surfaceFrame);
  // A secondary display's Bounds keeps its offset origin; bottom-right works
  // with a Bounds screen too.
  const offBounds = hudWindow({
    size: { width: 332, height: 54 },
    visibleBounds: { origin: { x: -1280, y: 40 }, size: { width: 1280, height: 720 } },
    anchor: "bottom-right",
    inset: 52,
  });
  expect(offBounds.surface.x + offBounds.surface.width).toBe(-52);
  expect(offBounds.surface.y + offBounds.surface.height).toBe(760 - 52);
  expect(offBounds.clamped).toBe(false);
  // Invalid/absent origin or size numbers cannot produce NaN.
  const broken = hudWindow({ size: { width: 100, height: 40 }, visibleBounds: { origin: { x: Number.NaN, y: 10 }, size: { width: 400, height: Number.NaN } } });
  expect(Number.isFinite(broken.bounds.x)).toBe(true);
  expect(Number.isFinite(broken.bounds.y)).toBe(true);
  expect(Number.isFinite(broken.bounds.width)).toBe(true);
  expect(Number.isFinite(broken.bounds.height)).toBe(true);
});

test("the Windows frameless caption decision draws the three buttons only when nsh reports none", () => {
  expect(WINDOW_CAPTION_BUTTON).toBe(46);
  expect(WINDOW_CAPTION_WIDTH).toBe(138);
  const base = { os: "windows", desktop: true, idiom: "desktop", nativeRight: 0, fullScreen: false };

  // A transparent Windows window (frameless): nsh reports titleBar().right 0,
  // so the app draws the three caption buttons and reserves 138 pt.
  expect(appWindowControls(base)).toEqual({ shown: true, right: 138 });
  // A framed hidden-title-bar window (the Mica path) keeps the runtime's
  // captions: right is the runtime's 138 and nothing is drawn.
  expect(appWindowControls({ ...base, nativeRight: 138 })).toEqual({ shown: false, right: 138 });
  // Full screen: no caption strip.
  expect(appWindowControls({ ...base, fullScreen: true })).toEqual({ shown: false, right: 0 });

  // Everywhere else the decision is off and the native room passes through.
  expect(appWindowControls({ ...base, os: "macos", nativeRight: 78 })).toEqual({ shown: false, right: 78 });
  expect(appWindowControls({ ...base, os: "web", desktop: true, nativeRight: 0 })).toEqual({ shown: false, right: 0 });
  expect(appWindowControls({ ...base, os: "linux" })).toEqual({ shown: false, right: 0 });
  expect(appWindowControls({ ...base, idiom: "terminal" })).toEqual({ shown: false, right: 0 });
  expect(appWindowControls({ ...base, desktop: false })).toEqual({ shown: false, right: 0 });
  // A non-finite native measurement is treated as 0, not NaN.
  expect(appWindowControls({ ...base, nativeRight: Number.NaN })).toEqual({ shown: true, right: 138 });
});
