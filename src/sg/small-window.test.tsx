// SmallWindow: the public layout contract. Pure helpers (tier, material,
// window attributes, band reserves) are proved without a host; the rendered
// fixtures prove the three variants, the platform chrome (native controls vs
// Windows app-drawn captions vs Mica native captions vs iOS grabber vs web
// simulated close), the fallback and the material styles via `viewStyle`.

import { expect, open, test } from "nsh/test";
import {
  DEFAULT_SMALL_WINDOW_LABELS,
  SMALL_WINDOW_BOTTOM_BAND,
  SMALL_WINDOW_FACE_INSET,
  SMALL_WINDOW_TOP_BAND,
  smallWindowBand,
  smallWindowLabel,
  smallWindowMaterial,
  smallWindowTier,
  smallWindowTint,
  smallWindowWash,
  smallWindowWindow,
} from "./small-window";
import { smallWindowFaceSurface as sgSmallWindowFaceSurface, smallWindowFrameSurface as sgSmallWindowFrameSurface } from "./materials";
import { WINDOW_CAPTION_WIDTH } from "./window";

// The alpha of a viewStyle colour (`#rrggbbaa`): 0.4 is a translucent wash,
// 1 an opaque surface. `viewStyle` resolves color-mix to `#rrggbbaa`.
function alphaOf(color: string | null | undefined): number {
  if (!color) return Number.NaN;
  const hex8 = /^#([0-9a-f]{6})([0-9a-f]{2})$/i.exec(color);
  if (hex8) return parseInt(hex8[2], 16) / 255;
  if (/^#[0-9a-f]{6}$/i.test(color)) return 1;
  const rgba = /^rgba?\([^)]*,\s*([0-9.]+)\)$/i.exec(color);
  return rgba ? Number(rgba[1]) : Number.NaN;
}

// Approximate equality for the composited alpha (quantised to 8 bits).
function closeAlpha(color: string | null | undefined, expected: number): boolean {
  const got = alphaOf(color);
  return Number.isFinite(got) && Math.abs(got - expected) < 0.02;
}

// ---------------------------------------------------------------------------
// Pure helpers: the tier truth table
// ---------------------------------------------------------------------------

test("smallWindowTier: macOS 26+ → mac26, macOS < 26 → macpre (same sidebar material recipe)", () => {
  expect(smallWindowTier({ os: "macos", version: "26.0", desktop: true })).toBe("mac26");
  expect(smallWindowTier({ os: "macos", version: "26.4", desktop: true })).toBe("mac26");
  expect(smallWindowTier({ os: "macos", version: "15.6", desktop: true })).toBe("macpre");
  expect(smallWindowTier({ os: "macos", version: "14.0", desktop: true })).toBe("macpre");
  // An unreadable version falls to the conservative pre-26 path.
  expect(smallWindowTier({ os: "macos", version: "", desktop: true })).toBe("macpre");
  expect(smallWindowTier({ os: "macos", version: "not-a-version", desktop: true })).toBe("macpre");
});

test("smallWindowTier: Windows Acrylic by default, Mica only with windowBackdrop='window'", () => {
  expect(smallWindowTier({ os: "windows", version: "10.0", desktop: true })).toBe("windows-acrylic");
  expect(smallWindowTier({ os: "windows", version: "10.0", desktop: true, windowBackdrop: "blur" })).toBe("windows-acrylic");
  expect(smallWindowTier({ os: "windows", version: "10.0", desktop: true, windowBackdrop: "window" })).toBe("windows-mica");
  // nativeGlass=false forces the opaque fallback even on the Mica request.
  expect(smallWindowTier({ os: "windows", desktop: true, windowBackdrop: "window", nativeGlass: false })).toBe("fallback");
});

test("smallWindowTier: iOS, Android (always opaque fallback), web and the opaque fallbacks", () => {
  expect(smallWindowTier({ os: "ios", version: "18.0" })).toBe("ios");
  // nsh 0.11.1 Android backdrop blur / glassEffect leaks native heap
  // (longbridge/nsh issue 8715): Android is opaque at every API level.
  expect(smallWindowTier({ os: "android", version: "31" })).toBe("fallback");
  expect(smallWindowTier({ os: "android", version: "33" })).toBe("fallback");
  expect(smallWindowTier({ os: "android", version: "35" })).toBe("fallback");
  expect(smallWindowTier({ os: "android", version: "30" })).toBe("fallback");
  expect(smallWindowTier({ os: "android", version: "26" })).toBe("fallback");
  expect(smallWindowTier({ os: "android", version: "" })).toBe("fallback");
  // Web: CSS blur fallback by default; explicit opt-out is the opaque fallback.
  expect(smallWindowTier({ os: "web" })).toBe("web");
  expect(smallWindowTier({ os: "web", webGlass: "css" })).toBe("web");
  expect(smallWindowTier({ os: "web", webGlass: "off" })).toBe("fallback");
  // Linux/GTK, terminals and nativeGlass=false are opaque.
  expect(smallWindowTier({ os: "linux", desktop: true })).toBe("fallback");
  expect(smallWindowTier({ os: "macos", version: "26.0", desktop: true, idiom: "terminal" })).toBe("fallback");
  expect(smallWindowTier({ os: "macos", version: "26.0", desktop: true, nativeGlass: false })).toBe("fallback");
});

test("smallWindowMaterial: the floating-canvas recipes (no app wash on native materials)", () => {
  // macOS 26+ keeps the mac26 tier id but draws the same sidebar material as
  // the floating canvas: no app wash, no per-view blur, no Liquid Glass.
  const mac26Light = smallWindowMaterial({ os: "macos", version: "26.0", dark: false });
  expect(mac26Light.tier).toBe("mac26");
  expect(mac26Light.washAlpha).toBe(0);
  expect(mac26Light.tintAlpha).toBe(0);
  expect(mac26Light.glassEffect).toBeUndefined();
  expect(mac26Light.usesGlassEffect).toBe(false);
  expect(mac26Light.blur).toBeUndefined();
  expect(mac26Light.blurRadius).toBe(0);
  expect(mac26Light.opaque).toBe(false);
  expect(smallWindowMaterial({ os: "macos", version: "26.0", dark: true }).washAlpha).toBe(0);

  const macpre = smallWindowMaterial({ os: "macos", version: "15.6", dark: false });
  expect(macpre.tier).toBe("macpre");
  expect(macpre.washAlpha).toBe(0);
  expect(macpre.blur).toBeUndefined();
  expect(macpre.blurRadius).toBe(0);
  expect(macpre.windowsBlur).toBe(false);
  expect(macpre.opaque).toBe(false);

  // Windows Acrylic: the per-view host blur, no app wash.
  const win = smallWindowMaterial({ os: "windows", desktop: true, dark: false });
  expect(win.tier).toBe("windows-acrylic");
  expect(win.washAlpha).toBe(0);
  expect(win.windowsBlur).toBe(true);
  expect(win.blur).toBeUndefined();

  // Mica: the shared 40% floatingWindowChrome() wash over the window's own
  // material; no per-view blur, no host blur.
  const mica = smallWindowMaterial({ os: "windows", desktop: true, windowBackdrop: "window", dark: false });
  expect(mica.tier).toBe("windows-mica");
  expect(Math.abs(mica.washAlpha - 0.4) < 0.005).toBe(true);
  expect(mica.windowsBlur).toBe(false);
  expect(mica.blur).toBeUndefined();

  // iOS: the regular system material with a positive pane blur beside it, no wash.
  const ios = smallWindowMaterial({ os: "ios", dark: false });
  expect(ios.tier).toBe("ios");
  expect(ios.washAlpha).toBe(0);
  expect(ios.blur).toBe("blur(26px) saturate(180%)");
  expect(smallWindowMaterial({ os: "ios", dark: true }).washAlpha).toBe(0);

  // Web: the shared 78% floatingChrome() wash + pane blur. Android is opaque
  // at every API level (nsh 0.11.1 Android blur leaks native heap, nsh#8715).
  const web = smallWindowMaterial({ os: "web", dark: false });
  expect(web.tier).toBe("web");
  expect(Math.abs(web.washAlpha - 0.78) < 0.005).toBe(true);
  expect(web.blur).toBe("blur(26px) saturate(180%)");
  expect(web.windowsBlur).toBe(false);

  const android = smallWindowMaterial({ os: "android", version: "33", dark: false });
  expect(android.tier).toBe("fallback");
  expect(android.opaque).toBe(true);
  expect(android.washAlpha).toBe(1);
  expect(android.blur).toBeUndefined();
  expect(android.glassEffect).toBeUndefined();
  expect(android.usesGlassEffect).toBe(false);

  const fallback = smallWindowMaterial({ os: "linux", desktop: true });
  expect(fallback.tier).toBe("fallback");
  expect(fallback.opaque).toBe(true);
  expect(fallback.washAlpha).toBe(1);
  expect(fallback.blur).toBeUndefined();
  expect(fallback.glassEffect).toBeUndefined();
  // And the helper's option overrides stay pure (no live platform read).
  const explicit = smallWindowMaterial({ os: "macos", version: "26.0", dark: true });
  expect(explicit.tier).toBe("mac26");
});

test("smallWindowWash and smallWindowTint are token-derived (or transparent), never literal hex", () => {
  // Native materials carry their own tint: no app ground wash.
  expect(smallWindowWash({ os: "macos", version: "26.0", dark: false })).toBe("transparent");
  expect(smallWindowWash({ os: "macos", version: "15.6", dark: false })).toBe("transparent");
  expect(smallWindowWash({ os: "windows", desktop: true, dark: false })).toBe("transparent");
  expect(smallWindowWash({ os: "ios", dark: false })).toBe("transparent");
  const mica = smallWindowWash({ os: "windows", desktop: true, windowBackdrop: "window", dark: false });
  expect(mica).toContain("color-mix(in oklab");
  expect(mica).toContain("40%");
  expect(mica).toContain("transparent");
  const web = smallWindowWash({ os: "web", dark: false });
  expect(web).toContain("color-mix(in oklab");
  expect(web).toContain("78%");
  // Android is the opaque fallback at every API level (nsh#8715): no wash mix.
  const android = smallWindowWash({ os: "android", version: "33", dark: false });
  expect(android).not.toContain("transparent");
  const fallback = smallWindowWash({ os: "linux", desktop: true });
  expect(fallback).not.toContain("transparent");
  // The Liquid Glass tint is gone everywere: the API helper stays for
  // compatibility and always returns undefined.
  expect(smallWindowTint({ os: "macos", version: "26.0", dark: false })).toBeUndefined();
  expect(smallWindowTint({ os: "macos", version: "26.0", dark: true })).toBeUndefined();
  expect(smallWindowTint({ os: "windows", desktop: true, dark: false })).toBeUndefined();
});

// ---------------------------------------------------------------------------
// Pure helpers: host window attributes
// ---------------------------------------------------------------------------

test("smallWindowWindow: top/whole host attributes per platform and tier", () => {
  // macOS: transparent + hidden 44 pt title bar (the runtime's traffic lights).
  const mac = smallWindowWindow({ os: "macos", version: "26.0", variant: "top" });
  expect(mac.transparent).toBe(true);
  expect(mac.titleBar).toEqual({ style: "hidden", height: 44, controls: "system" });
  expect(mac.backdrop).toBeUndefined();
  expect(mac.frame).toBeUndefined();
  // macOS < 26 keeps the same host wiring; the material is the layout's.
  expect(smallWindowWindow({ os: "macos", version: "15.6", variant: "whole" }).transparent).toBe(true);

  // Windows Acrylic: transparent frameless popover backdrop.
  const win = smallWindowWindow({ os: "windows", variant: "top" });
  expect(win.transparent).toBe(true);
  expect(win.backdrop).toBe("popover");
  expect(win.frame).toBe("none");
  expect(win.titleBar?.style).toBe("hidden");
  expect(win.titleBar?.controls).toBe("system");

  // Windows Mica: opaque, backdrop window, hidden title bar + nsh captions.
  const mica = smallWindowWindow({ os: "windows", variant: "top", windowBackdrop: "window" });
  expect(mica.transparent).toBe(false);
  expect(mica.backdrop).toBe("window");
  expect(mica.frame).toBeUndefined();
  expect(mica.titleBar?.style).toBe("hidden");
  expect(mica.titleBar?.controls).toBe("system");

  // iOS / web / Android / Linux carry only real WindowAttributes fields (a
  // hidden 44 pt title bar); the layout derives the iOS grabber and web close
  // from the host OS itself.
  const ios = smallWindowWindow({ os: "ios", variant: "top" });
  expect(ios.transparent).toBeUndefined();
  expect(ios.backdrop).toBeUndefined();
  expect(ios.titleBar?.style).toBe("hidden");
  const web = smallWindowWindow({ os: "web", variant: "top" });
  expect(web.transparent).toBeUndefined();
  expect(web.titleBar?.style).toBe("hidden");
  expect(Object.keys(web).sort()).toEqual(["titleBar"]);
  const android = smallWindowWindow({ os: "android", version: "33", variant: "top" });
  expect(Object.keys(android).sort()).toEqual(["titleBar"]);
  const linux = smallWindowWindow({ os: "linux", variant: "top" });
  expect(linux.transparent).toBeUndefined();
  expect(linux.backdrop).toBeUndefined();
  expect(linux.titleBar?.style).toBe("hidden");
  // Every returned key is a real nsh 0.11.0 WindowAttributes field.
  const WINDOW_ATTRIBUTE_KEYS = new Set(["title", "titleBar", "frame", "minSize", "maxSize", "aspectRatio", "sizeToContent", "resizable", "movable", "minimizable", "maximizable", "closable", "focusable", "activate", "closeOnPress", "closeOnEscape", "closeOnBlur", "level", "taskbar", "workspaces", "pointerEvents", "transparent", "backdrop", "shadow", "progress"]);
  for (const attrs of [
    smallWindowWindow({ os: "macos", variant: "top" }),
    smallWindowWindow({ os: "windows", variant: "top" }),
    smallWindowWindow({ os: "windows", variant: "top", windowBackdrop: "window" }),
    smallWindowWindow({ os: "windows", variant: "top", nativeGlass: false }),
    smallWindowWindow({ os: "ios", variant: "top" }),
    smallWindowWindow({ os: "web", variant: "top" }),
    smallWindowWindow({ os: "macos", variant: "top", nativeGlass: false }),
    smallWindowWindow({ os: "web", variant: "bottom" }),
  ]) {
    for (const key of Object.keys(attrs)) {
      expect(`${key}:${WINDOW_ATTRIBUTE_KEYS.has(key)}`).toBe(`${key}:true`);
    }
  }
});

test("smallWindowWindow: nativeGlass=false keeps the native framed window (no frameless transparent override)", () => {
  // Windows Acrylic default vs nativeGlass=false: the opaque fallback content
  // must not ride a frameless transparent window with zero controls.
  const acrylic = smallWindowWindow({ os: "windows", variant: "top" });
  expect(acrylic.transparent).toBe(true);
  expect(acrylic.frame).toBe("none");
  expect(acrylic.backdrop).toBe("popover");
  expect(smallWindowWindow({ os: "windows", variant: "top", windowBackdrop: "window" }).backdrop).toBe("window");

  const noGlass = smallWindowWindow({ os: "windows", variant: "top", nativeGlass: false });
  expect(noGlass.transparent).toBeUndefined();
  expect(noGlass.backdrop).toBeUndefined();
  expect(noGlass.frame).toBeUndefined();
  expect(noGlass.titleBar).toEqual({ style: "hidden", height: 44, controls: "system" });
  // The same framed window on the Mica request too (no window material).
  const noGlassMica = smallWindowWindow({ os: "windows", variant: "top", windowBackdrop: "window", nativeGlass: false });
  expect(noGlassMica).toEqual({ titleBar: { style: "hidden", height: 44, controls: "system" } });
  // macOS: the content goes opaque, the window keeps its transparent hidden
  // title bar (the runtime's traffic lights).
  const mac = smallWindowWindow({ os: "macos", variant: "top", nativeGlass: false });
  expect(mac.transparent).toBe(true);
  expect(mac.titleBar).toEqual({ style: "hidden", height: 44, controls: "system" });
  // A terminal is the same outlier: hidden title bar only.
  const term = smallWindowWindow({ os: "macos", variant: "top", idiom: "terminal" });
  expect(term.transparent).toBeUndefined();
  expect(term.titleBar?.style).toBe("hidden");
});

test("smallWindowWindow: bottom hides every top control (controls: 'app', no grabber/close)", () => {
  for (const os of ["macos", "windows", "ios", "web", "android", "linux"] as const) {
    const bottom = smallWindowWindow({ os, variant: "bottom" });
    // No window-level material/transparency override, no controls app views,
    // no iOS grabber row and no web simulated close.
    expect(bottom.transparent).toBeUndefined();
    expect(bottom.backdrop).toBeUndefined();
    expect(bottom.frame).toBeUndefined();
    expect(Object.keys(bottom).sort()).toEqual(["titleBar"]);
    expect(bottom.titleBar?.style).toBe("hidden");
    expect(bottom.titleBar?.height).toBe(44);
    expect(bottom.titleBar?.controls).toBe("app");
  }
});

// ---------------------------------------------------------------------------
// Pure helpers: the top band reserves
// ---------------------------------------------------------------------------

test("smallWindowBand: macOS consumes titleBar().left (never a hard-coded 80)", () => {
  const band = smallWindowBand({ os: "macos", desktop: true, nativeLeft: 77, nativeRight: 0, variant: "top" });
  expect(band.left).toBe(77);
  expect(band.right).toBe(16);
  expect(band.captionControls).toBe(false);
  expect(band.simulatedTrafficLights).toBe(false);
  expect(band.webClose).toBe(false);
  expect(band.iosGrabberRow).toBe(false);
  expect(band.dragGrip).toBe(true);
  expect(band.topBandHeight).toBe(SMALL_WINDOW_TOP_BAND);
  // A runtime with a wider reserve gets it; a narrower one falls back to the
  // 16 pt band inset.
  expect(smallWindowBand({ os: "macos", desktop: true, nativeLeft: 92 }).left).toBe(92);
  expect(smallWindowBand({ os: "macos", desktop: true, nativeLeft: 0 }).left).toBe(16);
  // Full screen on macOS: the runtime still owns the lights, the reserve
  // follows the reported room.
  const full = smallWindowBand({ os: "macos", desktop: true, nativeLeft: 0, nativeRight: 0, fullScreen: true });
  expect(full.left).toBe(16);
  expect(full.captionControls).toBe(false);
});

test("smallWindowBand: Windows Acrylic reserves 138 itself, Mica consumes titleBar().right", () => {
  // Frameless Acrylic: titleBar().right is 0 → app draws captions and reserves 138.
  const acrylic = smallWindowBand({ os: "windows", desktop: true, nativeLeft: 0, nativeRight: 0 });
  expect(acrylic.captionControls).toBe(true);
  expect(acrylic.right).toBe(WINDOW_CAPTION_WIDTH);
  expect(acrylic.right).toBe(138);
  expect(acrylic.left).toBe(16);
  // Mica: native captions report 138 → nothing drawn, right stays 138.
  const mica = smallWindowBand({ os: "windows", desktop: true, nativeLeft: 0, nativeRight: 138 });
  expect(mica.captionControls).toBe(false);
  expect(mica.right).toBe(138);
  // Full screen: no caption strip at all, right falls back to the inset.
  const full = smallWindowBand({ os: "windows", desktop: true, nativeLeft: 0, nativeRight: 0, fullScreen: true });
  expect(full.captionControls).toBe(false);
  expect(full.right).toBe(16);
  // nativeGlass=false: no app-drawn captions even on Windows.
  const noGlass = smallWindowBand({ os: "windows", desktop: true, nativeLeft: 0, nativeRight: 0, nativeGlass: false });
  expect(noGlass.captionControls).toBe(false);
  expect(noGlass.right).toBe(16);
});

test("smallWindowBand: iOS grabber row, web close, bottom has no controls", () => {
  // iOS top: safe-area + 14 pt grabber row above the 44 pt band.
  const ios = smallWindowBand({ os: "ios", desktop: false, safeTop: 47 });
  expect(ios.iosGrabberRow).toBe(true);
  expect(ios.dragGrip).toBe(false);
  expect(ios.topBandHeight).toBe(SMALL_WINDOW_TOP_BAND + 47 + 14);
  expect(ios.webClose).toBe(false);
  expect(ios.left).toBe(16);
  expect(ios.right).toBe(16);
  // Web top: the simulated close reserves 16 + 30 + 6 = 52.
  const web = smallWindowBand({ os: "web", desktop: false });
  expect(web.webClose).toBe(true);
  expect(web.right).toBe(52);
  expect(web.iosGrabberRow).toBe(false);
  // bottom: no controls anywhere at the top, 48 pt header row, inset both sides.
  for (const os of ["macos", "windows", "ios", "web"] as const) {
    const bottom = smallWindowBand({ os, desktop: os === "macos" || os === "windows", nativeLeft: 77, nativeRight: 0, variant: "bottom", safeTop: 47 });
    expect(bottom.captionControls).toBe(false);
    expect(bottom.webClose).toBe(false);
    expect(bottom.iosGrabberRow).toBe(false);
    expect(bottom.dragGrip).toBe(false);
    expect(bottom.left).toBe(16);
    expect(bottom.right).toBe(16);
    expect(bottom.topBandHeight).toBe(48);
  }
});

test("smallWindowLabels: defaults are English and partial overrides resolve", () => {
  expect(DEFAULT_SMALL_WINDOW_LABELS.minimizeWindow).toBe("Minimize window");
  expect(DEFAULT_SMALL_WINDOW_LABELS.maximizeWindow).toBe("Maximize window");
  expect(DEFAULT_SMALL_WINDOW_LABELS.restoreWindow).toBe("Restore window");
  expect(DEFAULT_SMALL_WINDOW_LABELS.closeWindow).toBe("Close window");
  expect(DEFAULT_SMALL_WINDOW_LABELS.close).toBe("Close");
  expect(DEFAULT_SMALL_WINDOW_LABELS.windowGrabber).toBe("Window drag handle");
  expect(smallWindowLabel(undefined, "closeWindow")).toBe("Close window");
  expect(smallWindowLabel({ close: "关闭" }, "close")).toBe("关闭");
  expect(smallWindowLabel({ closeWindow: "关闭窗口" }, "windowGrabber")).toBe("Window drag handle");
});

// ---------------------------------------------------------------------------
// Rendered fixtures
// ---------------------------------------------------------------------------

test("top variant: the 44 pt band, face card and footer render the default header row", async () => {
  const app = await open("./small-window.fixture.tsx", { width: 420, height: 360, platform: "macos" });
  expect(app.shows("id:sw")).toBe(true);
  // Default header row: brand mark, title and kind label.
  expect(app.shows("id:small-window-brand-mark")).toBe(true);
  expect(app.texts()).toContain("Solid Glass");
  expect(app.texts()).toContain("Sign in");
  expect(app.shows("id:small-window-copy")).toBe(true);
  expect(app.shows("id:sw-submit")).toBe(true);

  // Band height 44, face card inset 4 on sides/bottom (concentric 14), body
  // and footer inside the face card.
  const top = app.layout("id:small-window-top");
  expect(top?.height).toBe(44);
  const face = app.layout("id:small-window-face");
  expect(face?.x).toBe(4);
  expect(face?.width).toBe(412);
  expect((face?.y ?? 0)).toBe(44);
  expect((face?.y ?? 0) + (face?.height ?? 0)).toBe(360 - 4);
  expect(app.viewStyle("id:small-window-face")?.cornerRadii).toEqual([14, 14, 14, 14]);
  expect(app.viewStyle("id:sw")?.cornerRadii).toEqual([18, 18, 18, 18]);
  // The footer sits inside the face card above its bottom edge.
  const footer = app.layout("id:small-window-footer");
  expect(footer?.y ?? 0).toBeGreaterThan(face?.y ?? 0);
  expect((footer?.y ?? 0) + (footer?.height ?? 0)).toBeLessThanOrEqual((face?.y ?? 0) + (face?.height ?? 0) + 0.5);
});

test("top variant on macOS reserves the runtime titleBar().left and draws no simulated controls", async () => {
  const app = await open("./small-window.fixture.tsx", {
    width: 420,
    height: 360,
    platform: "macos",
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 77, right: 0 } } } as any,
  });
  expect(app.shows("id:small-window-controls")).toBe(false);
  expect(app.shows("id:small-window-web-close")).toBe(false);
  expect(app.shows("id:small-window-ios-bar")).toBe(false);
  // The header text starts past the runtime's 77 pt traffic-light room.
  const title = app.layout("id:small-window-title");
  expect(title?.x).toBeGreaterThanOrEqual(77);
  const mark = app.layout("id:small-window-brand-mark");
  expect(mark?.x).toBe(77);
});

test("top variant on Windows Acrylic draws the three windowControl captions and reserves 138", async () => {
  const app = await open("./small-window.fixture.tsx", { width: 420, height: 360, platform: "windows" });
  const controls = app.layout("id:small-window-controls");
  expect(controls).toBeTruthy();
  expect(controls?.width).toBe(138);
  expect(controls?.height).toBe(44);
  expect(app.layout("id:window-minimize")?.x).toBe(controls!.x);
  expect(app.layout("id:window-maximize")?.x).toBe(controls!.x + 46);
  expect(app.layout("id:window-close")?.x).toBe(controls!.x + 92);
  expect(app.accessibility("id:window-minimize")?.label).toBe("Minimize window");
  expect(app.accessibility("id:window-maximize")?.label).toBe("Maximize window");
  expect(app.accessibility("id:window-close")?.label).toBe("Close window");
  // The header row stays clear of the caption strip.
  const kind = app.layout("id:small-window-kind");
  expect((kind?.x ?? 0) + (kind?.width ?? 0)).toBeLessThanOrEqual(controls!.x);
  // Close hover: destructive fill + foreground glyph at rest.
  await app.hover("id:window-close");
  expect(app.viewStyle("id:window-close")?.backgroundColor).toBeDefined();
});

test("top variant on Windows Acrylic shows the Restore window label when maximized", async () => {
  // Close hover: restore label when maximized.
  const maximized = await open("./small-window.fixture.tsx", {
    width: 420,
    height: 360,
    platform: "windows",
    modules: { "nsh/desktop": { windowState: { mode: "maximized", minimized: false, focused: true } } } as any,
  });
  expect(maximized.accessibility("id:window-maximize")?.label).toBe("Restore window");
});

test("top variant on Windows Mica keeps native captions: no app-drawn controls, right stays 138", async () => {
  const app = await open("./small-window-mica.fixture.tsx", {
    width: 420,
    height: 360,
    platform: "windows",
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 0, right: 138 } } } as any,
  });
  expect(app.shows("id:small-window-controls")).toBe(false);
  const kind = app.layout("id:small-window-kind");
  // The kind label stops at least 138 pt from the right edge (native room).
  expect((kind?.x ?? 0) + (kind?.width ?? 0)).toBeLessThanOrEqual(420 - 138);
  // The shared 40% floatingWindowChrome() wash on the root; no per-view host blur.
  const root = app.viewStyle("id:sw");
  expect(root?.backgroundColor).toBeDefined();
  expect(closeAlpha(root?.backgroundColor, 0.4)).toBe(true);
});

test("top variant on iOS draws the app-drawn safe-area + grabber row and no window buttons", async () => {
  const app = await open("./small-window.fixture.tsx", {
    width: 420,
    height: 360,
    platform: "ios",
    safeArea: { top: 47, left: 0, right: 0, bottom: 21 },
  });
  expect(app.shows("id:small-window-ios-bar")).toBe(true);
  expect(app.shows("id:small-window-controls")).toBe(false);
  expect(app.shows("id:small-window-web-close")).toBe(false);
  // Grabber row = safe area 47 + 14 pt row; the band adds it above the header.
  const bar = app.layout("id:small-window-ios-bar");
  expect(bar?.height).toBe(47 + 14);
  const top = app.layout("id:small-window-top");
  expect(top?.height).toBe(44 + 47 + 14);
  const title = app.layout("id:small-window-title");
  expect((title?.y ?? 0)).toBeGreaterThanOrEqual(47 + 14);
});

test("top variant on web draws the simulated close and calls onClose", async () => {
  const app = await open("./small-window-slots.fixture.tsx", { width: 420, height: 360, platform: "web" });
  expect(app.shows("id:small-window-web-close")).toBe(true);
  expect(app.shows("id:small-window-controls")).toBe(false);
  expect(app.shows("id:small-window-ios-bar")).toBe(false);
  expect(app.texts().includes("Closed: 0")).toBe(true);
  await app.press("id:small-window-web-close");
  expect(app.texts().some((line) => line.includes("Closed: 1"))).toBe(true);
  // The header's right reserve (52 pt) keeps the kind label clear of the close.
  const close = app.layout("id:small-window-web-close");
  expect(close?.width).toBe(30);
  expect(close?.height).toBe(30);

  // The web default root paints the shared 78% wash and the CSS pane blur.
  const webRoot = app.viewStyle("id:sw");
  expect(closeAlpha(webRoot?.backgroundColor, 0.78)).toBe(true);
  // The web default material recipe asks for a blur.
  expect(smallWindowMaterial({ os: "web", dark: false }).blur).toBe("blur(26px) saturate(180%)");
});

test("webGlass='off' is the opaque fallback on the web", async () => {
  // webGlass="off" is the opaque fallback (no blur) and the rendered root
  // paints the solid background.
  expect(smallWindowMaterial({ os: "web", webGlass: "off", dark: false }).opaque).toBe(true);
  expect(smallWindowMaterial({ os: "web", webGlass: "off", dark: false }).blur).toBeUndefined();
  const off = await open("./small-window-web-off.fixture.tsx", { width: 420, height: 360, platform: "web" });
  const offRoot = off.viewStyle("id:sw");
  expect(offRoot?.backgroundColor).toBeDefined();
  expect(closeAlpha(offRoot?.backgroundColor, 1)).toBe(true);
  expect(offRoot?.cornerRadii).toEqual([18, 18, 18, 18]);
  expect(off.shows("id:small-window-web-close")).toBe(true);
});

test("nativeGlass=false paints the opaque background fallback with no glass", async () => {
  const app = await open("./small-window-fallback.fixture.tsx", { width: 420, height: 360, platform: "macos" });
  const root = app.viewStyle("id:sw");
  expect(root?.backgroundColor).toBeDefined();
  expect(closeAlpha(root?.backgroundColor, 1)).toBe(true);
  expect(root?.cornerRadii).toEqual([18, 18, 18, 18]);
  expect(app.shows("id:small-window-copy")).toBe(true);
});

test("Linux paints the opaque background fallback with no glass", async () => {
  const linux = await open("./small-window.fixture.tsx", { width: 420, height: 360, platform: "linux" });
  const linuxRoot = linux.viewStyle("id:sw");
  expect(linuxRoot?.backgroundColor).toBeDefined();
  expect(closeAlpha(linuxRoot?.backgroundColor, 1)).toBe(true);
  expect(linux.shows("id:small-window-controls")).toBe(false);
  expect(linux.shows("id:small-window-web-close")).toBe(false);
});

test("bottom variant on Windows: face card inset 4 pt top/sides, >= 64 pt band, no close or window controls", async () => {
  const app = await open("./small-window-bottom.fixture.tsx", { width: 420, height: 360, platform: "windows" });
  expect(app.shows("id:small-window-web-close")).toBe(false);
  expect(app.shows("id:small-window-controls")).toBe(false);
  expect(app.shows("id:small-window-ios-bar")).toBe(false);
  expect(app.shows("id:small-window-top")).toBe(false);
  // Face card inset 4 pt top and sides, sharing the bottom point with the band.
  const face = app.layout("id:small-window-face");
  expect(face?.x).toBe(4);
  expect(face?.width).toBe(412);
  expect(face?.y).toBe(4);
  // No 44 pt top band: the 48 pt header row lives inside the face card.
  const header = app.layout("id:small-window-header");
  expect(header?.height).toBe(48);
  // Exposed bottom glass band: at least 64 pt, full width, footer inside.
  const band = app.layout("id:small-window-bottom-band");
  expect(band?.height ?? 0).toBeGreaterThanOrEqual(SMALL_WINDOW_BOTTOM_BAND);
  expect(band?.width).toBe(420);
  expect((band?.y ?? 0) + (band?.height ?? 0)).toBe(360);
  expect(app.shows("id:sw-cancel")).toBe(true);
  expect(app.shows("id:sw-confirm")).toBe(true);
  const footer = app.layout("id:small-window-footer-band");
  expect(footer?.y ?? 0).toBeGreaterThanOrEqual(band?.y ?? 0);
  // The face card ends where the bottom band starts.
  expect((face?.y ?? 0) + (face?.height ?? 0)).toBeLessThanOrEqual((band?.y ?? 0) + 0.5);
  // The face card radius is concentric(18, 4) = 14.
  expect(app.viewStyle("id:small-window-face")?.cornerRadii).toEqual([14, 14, 14, 14]);
});

test("bottom variant on macOS keeps the face card and header body inset, no top controls", async () => {
  // No top window-controls state even on macOS with a native reserve stub.
  const mac = await open("./small-window-bottom.fixture.tsx", {
    width: 420,
    height: 360,
    platform: "macos",
    modules: { "nsh/desktop": { titleBar: { height: 44, left: 77, right: 0 } } } as any,
  });
  expect(mac.shows("id:small-window-controls")).toBe(false);
  expect(mac.shows("id:small-window-web-close")).toBe(false);
  // The header text starts at the face body inset (22), unaffected by native room.
  expect(mac.layout("id:small-window-brand-mark")?.x).toBe(4 + 22);
});

test("whole variant on macOS: content on the material (no face card), top band and 58 pt footer band", async () => {
  const app = await open("./small-window-whole.fixture.tsx", { width: 420, height: 360, platform: "macos" });
  expect(app.shows("id:small-window-face")).toBe(false);
  expect(app.shows("id:small-window-top")).toBe(true);
  expect(app.layout("id:small-window-top")?.height).toBe(44);
  expect(app.shows("id:small-window-copy")).toBe(true);
  // Whole-glass root over the macOS sidebar material: no app wash (no
  // background fill; the material shows through the transparent window).
  const root = app.viewStyle("id:sw");
  expect(root?.backgroundColor).toBeUndefined();
  expect(root?.cornerRadii).toEqual([18, 18, 18, 18]);
  const footerBand = app.layout("id:small-window-footer-band");
  expect(footerBand?.height ?? 0).toBeGreaterThanOrEqual(58);
  // The footer band sits above the bottom edge with 14 pt padding.
  expect((footerBand?.y ?? 0) + (footerBand?.height ?? 0)).toBeLessThanOrEqual(360 - 14);
});

test("whole variant on Windows Acrylic keeps the top captions", async () => {
  // On Windows Acrylic whole keeps the top captions.
  const win = await open("./small-window-whole.fixture.tsx", { width: 420, height: 360, platform: "windows" });
  expect(win.shows("id:small-window-controls")).toBe(true);
  expect(win.viewStyle("id:sw")?.cornerRadii).toEqual([18, 18, 18, 18]);
});

test("macOS 26+ light root draws the floating-canvas sidebar material with no app wash", async () => {
  // Light scheme (fixture switches the scheme at mount).
  const light = await open("./small-window-light.fixture.tsx", {
    width: 420,
    height: 360,
    platform: "macos",
    modules: { nsh: { platform: { name: "macos", os: "macos", version: "26.0", idiom: "desktop", desktop: true, catalyst: false } } } as any,
  });
  const root = light.viewStyle("id:sw");
  expect(root?.backgroundColor).toBeUndefined();
  expect(light.shows("id:small-window-copy")).toBe(true);
});

test("macOS 26+ dark root draws the floating-canvas sidebar material with no app wash", async () => {
  // Dark macOS 26 (headless default): same — the sidebar material carries the tint.
  const dark = await open("./small-window.fixture.tsx", {
    width: 420,
    height: 360,
    platform: "macos",
    modules: { nsh: { platform: { name: "macos", os: "macos", version: "26.0", idiom: "desktop", desktop: true, catalyst: false } } } as any,
  });
  expect(dark.viewStyle("id:sw")?.backgroundColor).toBeUndefined();
});

test("macOS 26+ inactive root keeps the same material with no opaque swap", async () => {
  // Inactive window (windowState().focused false): same material, no opaque swap.
  const inactive = await open("./small-window.fixture.tsx", {
    width: 420,
    height: 360,
    platform: "macos",
    modules: {
      nsh: { platform: { name: "macos", os: "macos", version: "26.0", idiom: "desktop", desktop: true, catalyst: false } },
      "nsh/desktop": { windowState: { mode: "normal", minimized: false, visible: true, focused: false } },
    } as any,
  });
  expect(inactive.viewStyle("id:sw")?.backgroundColor).toBeUndefined();
});

test("macOS 15 root draws the floating-canvas sidebar material with no app wash", async () => {
  // macOS 15: the same sidebar material (no underWindowBackground/wash tier).
  const pre = await open("./small-window.fixture.tsx", {
    width: 420,
    height: 360,
    platform: "macos",
    modules: { nsh: { platform: { name: "macos", os: "macos", version: "15.6", idiom: "desktop", desktop: true, catalyst: false } } } as any,
  });
  const preRoot = pre.viewStyle("id:sw");
  expect(preRoot?.backgroundColor).toBeUndefined();
  expect(preRoot?.cornerRadii).toEqual([18, 18, 18, 18]);
});

test("custom header slot replaces the default row and the footer stays live", async () => {
  const app = await open("./small-window-slots.fixture.tsx", { width: 420, height: 360, platform: "macos" });
  expect(app.shows("id:sw-custom-header")).toBe(true);
  expect(app.shows("id:sw-custom-title")).toBe(true);
  expect(app.shows("id:small-window-brand-mark")).toBe(false);
  expect(app.shows("id:small-window-kind")).toBe(false);
  expect(app.texts().includes("Presses: 0")).toBe(true);
  await app.press("id:sw-action");
  expect(app.texts().some((line) => line.includes("Presses: 1"))).toBe(true);
});

test("smallWindow face card and root keep continuous corners and the 4 pt inset", async () => {
  // The root 18, face 14 (concentric 18 − 4), web close 30 (pill 999).
  const app = await open("./small-window.fixture.tsx", { width: 420, height: 360, platform: "web" });
  // The root frame finish is inset-only: no wide outer drop shade/lift layers
  // (nsh moves a view's outside drawing to a child container; the full-window
  // root's outer shadow would sit at the host window bounds, so it is dropped).
  const layers = app.viewStyle("id:sw")?.boxShadow ?? [];
  expect(layers.length).toBe(3);
  expect(layers.every((layer) => layer.inset)).toBe(true);
  expect(layers.every((layer) => layer.blur === 0)).toBe(true);
  expect(app.viewStyle("id:sw")?.cornerRadii).toEqual([18, 18, 18, 18]);
  expect(app.viewStyle("id:small-window-face")?.cornerRadii).toEqual([14, 14, 14, 14]);
  expect(app.viewStyle("id:small-window-web-close")?.cornerRadii).toEqual([999, 999, 999, 999]);
  expect(SMALL_WINDOW_FACE_INSET).toBe(4);
  // The moved materials recipes keep the same continuous corners.
  expect(sgSmallWindowFrameSurface().borderRadius).toBe(18);
  expect(sgSmallWindowFrameSurface().borderCurve).toBe("continuous");
  expect(sgSmallWindowFaceSurface(4, false).borderRadius).toBe(14);
  expect(sgSmallWindowFaceSurface(4, false).borderCurve).toBe("continuous");
});
