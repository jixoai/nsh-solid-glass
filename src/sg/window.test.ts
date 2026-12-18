import { expect, test } from "nsh/test";
import {
  APP_BAR_HEIGHT,
  RAIL_DRAWER_WIDTH,
  RAIL_FULL_WIDTH,
  RAIL_ICON_WIDTH,
  contentPaddingFor,
  insetsLabel,
  nativeToolbarBrandShown,
  railModeFor,
  railWidthFor,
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

test("the toolbar pane keeps its right room and takes the left only without a sidebar", () => {
  // Windows: caption buttons right; no sidebar pane in horizontal mode.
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

test("the native toolbar carries the brand only when no sidebar or open drawer does", () => {
  // Drawer closed (wide compact-size-class window): the toolbar shows it.
  expect(nativeToolbarBrandShown("drawer", false, false)).toBe(true);
  // Drawer open: the drawer's brand row is the single brand.
  expect(nativeToolbarBrandShown("drawer", false, true)).toBe(false);
  // Compact toolbar at narrow widths never shows the toolbar brand.
  expect(nativeToolbarBrandShown("drawer", true, false)).toBe(false);
  // No sidebar on horizontal or phone layouts: the toolbar owns the mark.
  expect(nativeToolbarBrandShown("horizontal", false, false)).toBe(true);
  expect(nativeToolbarBrandShown("mobile", false, false)).toBe(true);
  // A visible sidebar owns it in full and collapsed modes.
  expect(nativeToolbarBrandShown("full", false, false)).toBe(false);
  expect(nativeToolbarBrandShown("collapsed", false, false)).toBe(false);
});
