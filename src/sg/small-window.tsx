// SmallWindow: the native-material compact window for login screens, native
// dialogs (confirm, OTP, progress) and modern no-form pages (AI Live).
//
// It is a pure layout on three variants over one material:
//   top    — a 44 pt top glass band carrying the platform's real window
//            controls (macOS traffic lights from the runtime, Windows Acrylic
//            app-drawn `windowControl` views / Mica native captions, iOS
//            app-drawn safe-area + grabber, web simulated close), a solid
//            14 pt face card (inset 4 pt) with body + footer, and the exposed
//            4 pt material frame around the face.
//   bottom — no window controls anywhere at the top: the opaque face card is
//            inset 4 pt top/sides, its 48 pt header row carries brand/title/
//            kind (drag region), and the exposed glass bottom action band
//            (>= 64 pt, grows with wrapped content) carries the footer.
//   whole  — the whole-window material carries the content (no face card);
//            top band like `top`, footer in a 58 pt minimum glass band.
//
// Platform material follows the AppShell floating canvas (`FloatingChromeLayer`
// + `floatingChromeStyle()` in `shell-core.tsx`) — the Owner's reference for
// "native frosted glass" (2026-12-28):
//   macOS      `macos={{ backdrop: { material: "sidebar", blending:
//              "behindWindow" } }}` on the transparent window (NSVisualEffectView
//              sidebar vibrancy, like `FloatingChromeLayer`), no app wash and no
//              per-view blur; every macOS version uses it (the tier stays
//              `mac26`/`macpre` for API compatibility, the recipe is the same
//              — no Liquid Glass `glassEffect`/`glassTintColor`).
//   Windows 11 default Acrylic: transparent frameless window
//              (`backdrop: "popover"`), app-drawn `windowControl` captions,
//              per-view `windows={{ backdrop: { material: "blur" } }}` via
//              `chromeWindowsBlur(false)` and no app wash; optional Mica path
//              (`windowBackdrop="window"`): opaque `backdrop: "window"`
//              window, hidden title bar, nsh's native captions
//              (`titleBar().right` 138), the shared 40% `floatingWindowChrome()`
//              wash and no per-view blur.
//   iOS        `ios={{ backdropMaterial: "regular" }}` + positive
//              `backdropFilter: BLUR.pane` (the system material needs the blur
//              radius), no wash, and an app-drawn safe-area + 36 × 5 grabber
//              row (nsh 0.11.1 has no sheet window kind).
//   Android    opaque `background` fallback at every API level, blur/wash-less:
//              in nsh 0.11.1 a backdrop blur or `glassEffect` there allocates
//              hundreds of MB of native heap and gets the app killed
//              (longbridge/nsh issue 8715); the floating canvas's
//              `floatingChromeStyle()` is opaque on Android too.
//   web        CSS blur + the shared 78% `floatingChrome()` wash + a simulated
//              close (the default; `webGlass: "off"` selects the opaque fallback).
//   Linux/GTK, GPUI, TUI, `nativeGlass={false}`: opaque `background` fallback,
//              no backdropFilter, no fake glass.
//
// The host `<Window>` attributes are described by the pure
// `smallWindowWindow()` helper: spread its result onto the `<Window>` that
// hosts the layout (see INTEGRATION.md).
//
// The layout is slots only:
//   `header?`, `children`, `footer` plus `brand` / `title` / `kindLabel`; no
//   OTP/confirm/progress presets are baked in (Preview specimens only).
// The root is the drag region (`desktop={{ windowDrag: windowDrag() }}`, on by
// default): the whole non-interactive surface — glass bands, material frame,
// face card, header, footer — drags the window like a native frosted panel
// while every input, switch, button or press-handling view stays clickable
// (nsh's `window_drag` walk stops at `Input`, press and touch handlers). The
// Windows caption wrapper opts out (`desktop={{ windowDrag: false }}`) so
// pressing a caption button never drags the window. A host embedding
// `SmallWindow` as in-app content (the Preview specimen) passes
// `windowDrag={false}` so dragging the card never moves the host window.
// The chrome is an app-drawn 44 pt band that consumes the runtime's
// `titleBar().left` (macOS traffic lights; ≈77 pt on macOS 27.2, never a
// hard-coded 80) and `titleBar().right` (Windows Mica captions, 138) as its
// content reserves — it does not nest the native `TitleBar`, whose automatic
// control padding would reserve the same room a second time. Only the Windows
// Acrylic frameless path reserves 138 pt itself (`WINDOW_CAPTION_WIDTH`) for
// its own `windowControl` views.
//
// Rules kept here, for the public layer: colours come from `token()` (no hex),
// surfaces from `materials.ts`, every radius is continuous through `corners()`
// / `concentric()`, and state changes use `motion()` / `MOTION`.

import {
  colorScheme,
  platform,
  safeAreaInsets,
  Text,
  token,
  View,
  type IOSProps,
  type JSX,
  type MacOSProps,
  type OS,
  type ViewStyle,
  type WindowsProps,
} from "nsh";
import { titleBar, windowState } from "nsh/desktop";
import { Icon } from "./Icon";
import { GlassMark } from "./brand";
import { blurStyle, liveBlurBlocked } from "./blur-gate";
import { BLUR, corners, R, smallWindowFaceSurface, smallWindowFrameSurface } from "./materials";
import { concentric, MOTION, motion } from "./motion";
import { WindowCaptionControls, chromeWindowsBlur } from "./shell-core";
import type { ShellBrand, ShellLabels } from "./shell-core";
import { appWindowControls, WINDOW_CAPTION_WIDTH } from "./window";

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------

/** The top glass band / hidden title bar height (44 pt; prototype value). */
export const SMALL_WINDOW_TOP_BAND = 44;

/** The bottom glass action band's minimum height (64 pt; AI content grows it). */
export const SMALL_WINDOW_BOTTOM_BAND = 64;

/** The face card's inset inside the window's 18 pt material frame (4 pt),
 * leaving a 14 pt face card (`concentric(R.floating, 4)`). */
export const SMALL_WINDOW_FACE_INSET = 4;

/** The bottom-variant face card's header row height (48 pt). */
const BOTTOM_HEADER_HEIGHT = 48;

/** The whole-variant footer band's minimum height (58 pt). */
const WHOLE_FOOTER_BAND = 58;

/** The iOS app-drawn sheet chrome: the safe-area inset plus a 14 pt grabber
 * row below it (9 pt gap + 5 pt pill); the header starts below it. */
const IOS_GRABBER_ROW = 14;

/** The iOS grabber pill: 36 × 5 pt. */
const GRABBER_WIDTH = 36;
const GRABBER_HEIGHT = 5;

/** The web fallback's simulated close button: a 30 pt clear-glass circle. */
const WEB_CLOSE_SIZE = 30;

/** Band horizontal inset (16 pt; prototype `--win-inset`). */
const BAND_INSET = 16;

/** The face card's body horizontal inset (22 pt; prototype `--space-8`). */
const BODY_INSET = 22;

/** The body's vertical rhythm: 20 pt top, 16 pt gap (prototype values). */
const BODY_TOP = 20;
const BODY_GAP = 16;

/** The drag-region grip: a 28 × 2 pt pill at band centre (desktop only). */
const GRIP_WIDTH = 28;
const GRIP_HEIGHT = 2;

// ---------------------------------------------------------------------------
// Platform material tiers
// ---------------------------------------------------------------------------

/** What `SmallWindow` reveals: a top glass band, a bottom action band or the
 * whole pane. Default `"top"`. */
export type SmallWindowVariant = "top" | "bottom" | "whole";

/** The platform material recipe `SmallWindow` renders. */
export type SmallWindowTier = "mac26" | "macpre" | "windows-acrylic" | "windows-mica" | "ios" | "web" | "fallback";

/** Explicit web opt-in: `"css"` is the CSS blur fallback (the default for the
 * prototype's web platform); `"off"` paints the opaque fallback. */
export type SmallWindowWebGlass = "off" | "css";

/** What `smallWindowTier()` / `smallWindowMaterial()` / `smallWindowWindow()`
 * read. Every field is optional: omitted fields read the running `platform`
 * inside render, and pure tests pass explicit values. */
export type SmallWindowTierOptions = {
  /** One of the three variants. */
  variant?: SmallWindowVariant;
  /** Override for the host OS (`platform.os`). */
  os?: OS;
  /** Override for the host OS version (`platform.version`): macOS `"15.0"` /
   * `"26.0"`. */
  version?: string;
  /** Override for `platform.idiom`; `"terminal"` forces the opaque fallback. */
  idiom?: string;
  /** Override for `platform.desktop`. */
  desktop?: boolean;
  /** `false` forces the opaque fallback (the GPUI/embed escape hatch). */
  nativeGlass?: boolean;
  /** Explicit web opt-in; `"off"` forces the opaque fallback on web. */
  webGlass?: SmallWindowWebGlass;
  /** Windows path: `"blur"` (default) is the frameless Acrylic window;
   * `"window"` is the opaque Mica window (`backdrop: "window"`, native
   * captions). */
  windowBackdrop?: "blur" | "window";
};

/** The resolved host facts an option bag describes (live platform merged with
 * explicit overrides; an unreadable host outside an app falls back to web). */
function hostFacts(opts: SmallWindowTierOptions = {}): { os: OS; version: string; idiom: string; desktop: boolean } {
  let live: { os?: OS; version?: string; idiom?: string; desktop?: boolean } = {};
  try {
    live = { os: platform.os, version: platform.version, idiom: platform.idiom, desktop: platform.desktop };
  } catch {
    // outside a mounted host: documented headless defaults below
  }
  return {
    os: opts.os ?? live.os ?? "web",
    version: opts.version ?? live.version ?? "0.0",
    idiom: opts.idiom ?? live.idiom ?? "desktop",
    desktop: opts.desktop ?? live.desktop ?? false,
  };
}

/** The leading numeric part of an OS/API version string, or 0 when unreadable. */
function majorVersion(version: string | undefined): number {
  const major = Number.parseInt((version ?? "").split(".")[0] ?? "", 10);
  return Number.isFinite(major) && major > 0 ? major : 0;
}

/**
 * The truthful platform material tier for a host. The single source of the
 * `SmallWindow` recipe; the render and the pure `smallWindowMaterial()` /
 * `smallWindowWindow()` / `smallWindowBand()` helpers all derive from it.
 *
 * - macOS 26+ → `mac26`, macOS < 26 → `macpre` (both draw the floating canvas's
 *   `sidebar` behindWindow material; the two ids stay for API compatibility).
 * - Windows with `windowBackdrop="window"` and native glass → `windows-mica`
 *   (opaque window material, nsh captions, 40% `floatingWindowChrome()` wash);
 *   otherwise Windows → `windows-acrylic` (frameless transparent Acrylic, per-view
 *   host blur, app-drawn `windowControl` captions). Windows 10 and 11 both report `platform.version`
 *   `"10.0"`, so the host cannot be told apart here: Windows 10 lacks both the
 *   Mica and Acrylic system backdrops (needs Windows 11 22H2), so a Windows 10
 *   caller, a GPUI host or a host without system blur passes
 *   `nativeGlass: false` and gets the opaque fallback content + the framed
 *   native window (same documented-only boundary as the shells and HUD).
 * - iOS → `ios`; Android at every API level → `fallback` (nsh 0.11.1 Android
 *   backdrop blur / `glassEffect` leaks hundreds of MB of native heap,
 *   longbridge/nsh issue 8715).
 * - Web → `web` (CSS blur + 78% `floatingChrome()` wash) unless `webGlass="off"`
 *   → fallback.
 * - Linux/GTK, a terminal, `nativeGlass={false}` → `fallback` (opaque
 *   `background`, no `backdropFilter`).
 */
export function smallWindowTier(opts: SmallWindowTierOptions = {}): SmallWindowTier {
  const host = hostFacts(opts);
  if (opts.nativeGlass === false || host.idiom === "terminal") return "fallback";
  if (host.os === "macos") return majorVersion(host.version) >= 26 ? "mac26" : "macpre";
  if (host.os === "windows") return opts.windowBackdrop === "window" ? "windows-mica" : "windows-acrylic";
  if (host.os === "ios") return "ios";
  // Android is blur-less at every API level in nsh 0.11.1 (longbridge/nsh issue 8715).
  if (host.os === "android") return "fallback";
  if (host.os === "web") return opts.webGlass === "off" ? "fallback" : "web";
  return "fallback";
}

/** The window material's per-platform recipe (pure, testable). */
export type SmallWindowMaterial = {
  /** The active tier. */
  readonly tier: SmallWindowTier;
  /** The ground wash alpha over the material (0..1), matching the floating
   * canvas: 0 on the native materials that carry their own tint (mac26,
   * macpre, windows-acrylic host blur, ios), 0.4 on windows-mica
   * (`floatingWindowChrome()`), 0.78 on web (`floatingChrome()`), 1 on the
   * opaque fallback (Android at every API level, Linux/GTK, terminals,
   * `nativeGlass={false}`). */
  readonly washAlpha: number;
  /** Always 0/`undefined`/`false` now (kept for API compatibility): the macOS
   * sidebar material replaced the Liquid Glass `glassEffect` tier. */
  readonly tintAlpha: number;
  /** Always `undefined` now (kept for API compatibility). */
  readonly glassEffect: "regular" | undefined;
  /** The backdrop blur the tier draws (`BLUR.pane` on iOS/web; `undefined` on
   * macOS/Windows — their system material or host blur draws it — and on the
   * opaque fallback). */
  readonly blur: string | undefined;
  /** Whether a per-view Windows host blur (`windows={{ backdrop }}`) applies:
   * true on Windows Acrylic; false on the Mica path (the window's material is
   * already behind the surface) and every other tier. */
  readonly windowsBlur: boolean;
  /** Whether the surface paints the opaque `background` fallback instead of a
   * translucent wash (no `backdropFilter`, no glass). */
  readonly opaque: boolean;
  /** The tier's app-drawn blur radius in points: 26 when `blur` is `BLUR.pane`
   * (iOS/web), 0 where the system material or host blur draws it and on the
   * opaque fallback. */
  readonly blurRadius: number;
  /** The saturation of the app-drawn blur (180% when `BLUR.pane` is drawn,
   * 100 otherwise). */
  readonly saturation: number;
  /** Always false now (kept for API compatibility). */
  readonly usesGlassEffect: boolean;
};

/** The `SmallWindowMaterial` for a host tier. Pure: pass `tier` options and
 * `dark` (defaults to the live `colorScheme()`; tests pass `dark`). */
export function smallWindowMaterial(opts: SmallWindowTierOptions & { dark?: boolean } = {}): SmallWindowMaterial {
  const tier = smallWindowTier(opts);
  if (tier === "mac26" || tier === "macpre") {
    // The floating canvas's material (`FloatingChromeLayer`): the macOS
    // `sidebar` NSVisualEffectView behindWindow, with no app wash and no
    // per-view blur — the window must be transparent (`smallWindowWindow()`).
    return { tier, washAlpha: 0, tintAlpha: 0, glassEffect: undefined, blur: undefined, windowsBlur: false, opaque: false, blurRadius: 0, saturation: 100, usesGlassEffect: false };
  }
  if (tier === "windows-acrylic") {
    // Transparent frameless window with `backdrop: "popover"` (Acrylic) and the
    // per-view `windows={{ backdrop: { material: "blur" } }}` host blur; no
    // app wash (matches the shells' default Windows blur path).
    return { tier, washAlpha: 0, tintAlpha: 0, glassEffect: undefined, blur: undefined, windowsBlur: true, opaque: false, blurRadius: 0, saturation: 100, usesGlassEffect: false };
  }
  if (tier === "windows-mica") {
    // Opaque `backdrop: "window"` window: the shared 40% `floatingWindowChrome()`
    // wash over the window's own Mica, no per-view blur.
    return { tier, washAlpha: 0.4, tintAlpha: 0, glassEffect: undefined, blur: undefined, windowsBlur: false, opaque: false, blurRadius: 0, saturation: 100, usesGlassEffect: false };
  }
  if (tier === "ios") {
    // `ios={{ backdropMaterial: "regular" }}` needs a positive `backdropFilter`
    // radius to draw (`BLUR.pane`), with no app wash (matches the floating canvas).
    return { tier, washAlpha: 0, tintAlpha: 0, glassEffect: undefined, blur: BLUR.pane, windowsBlur: false, opaque: false, blurRadius: 26, saturation: 180, usesGlassEffect: false };
  }
  if (tier === "web") {
    // No system material on this path: the shared `floatingChrome()` 78% wash
    // plus the 26 pt pane blur.
    return { tier, washAlpha: 0.78, tintAlpha: 0, glassEffect: undefined, blur: BLUR.pane, windowsBlur: false, opaque: false, blurRadius: 26, saturation: 180, usesGlassEffect: false };
  }
  // Android at every API level, Linux/GTK, terminals, `nativeGlass={false}`:
  // opaque background, no blur, no wash.
  return { tier: "fallback", washAlpha: 1, tintAlpha: 0, glassEffect: undefined, blur: undefined, windowsBlur: false, opaque: true, blurRadius: 0, saturation: 100, usesGlassEffect: false };
}

/** A 0..1 share as a whole percentage for `color-mix`. */
function pct(share: number): number {
  return Math.round(Math.max(0, Math.min(1, share)) * 100);
}

/**
 * The ground wash colour for the tier, built only from tokens:
 * `color-mix(in oklab, <background> <wash>%, transparent)`. Matches the
 * floating canvas: transparent where the native material carries its own tint
 * (macOS sidebar, Windows Acrylic host blur, iOS material), the shared 40%
 * `floatingWindowChrome()` wash on Mica, the shared 78% `floatingChrome()`
 * wash on web, and the solid `background` token on the opaque fallback
 * (Android at every API level, Linux/GTK, terminals, `nativeGlass={false}`).
 */
export function smallWindowWash(opts: SmallWindowTierOptions & { dark?: boolean } = {}): string {
  const material = smallWindowMaterial(opts);
  if (material.opaque) return token("background");
  if (material.washAlpha <= 0) return "transparent";
  return `color-mix(in oklab, ${token("background")} ${pct(material.washAlpha)}%, transparent)`;
}

/** Kept for API compatibility: the macOS sidebar material replaced the Liquid
 * Glass `glassEffect`/`glassTintColor` tier, so no tint exists any more —
 * always `undefined`. */
export function smallWindowTint(_opts: SmallWindowTierOptions & { dark?: boolean } = {}): string | undefined {
  return undefined;
}

// ---------------------------------------------------------------------------
// Host `<Window>` attributes
// ---------------------------------------------------------------------------

/** The host `<Window>` attributes `SmallWindow` expects: a subset of nsh's
 * `WindowAttributes`. `title`, `defaultSize`, `minSize` stay the app's. */
export type SmallWindowWindowAttributes = {
  /** A transparent window (the material edges let the desktop through). */
  transparent?: boolean;
  /** The window's system backdrop: `"popover"` Acrylic on Windows,
   * `"window"` Mica on the opaque Windows Mica path. */
  backdrop?: "none" | "window" | "sidebar" | "popover" | "hud";
  /** The system frame: `"none"` on the frameless Windows Acrylic path. */
  frame?: "default" | "none";
  /** The hidden title bar: style, height (44 pt; 0 is not representable in
   * nsh 0.11.1) and who draws the buttons. `bottom` sets `controls: "app"` so
   * no traffic lights or caption buttons appear at the top. */
  titleBar?: {
    style?: "default" | "hidden";
    height?: number | null;
    controlsOffset?: { x: number; y: number } | null;
    controls?: "system" | "app";
  };
};

/**
 * The host `<Window>` wiring for a `SmallWindow` (pure, testable): spread the
 * attributes onto the `<Window>` that hosts it. The result only carries real
 * nsh 0.11.1 `WindowAttributes` fields (`transparent`, `backdrop`, `frame`,
 * `titleBar`); `title`, `defaultSize`, `minSize` stay the app's. The layout
 * itself derives the iOS grabber row and the web simulated close from the host
 * OS, never from this helper. The decisions:
 *
 * - `top` / `whole`, macOS: `transparent: true` + hidden 44 pt title bar
 *   (the runtime centers AppKit's traffic lights in it; `controlsOffset` is
 *   left unset because the layout reserves `titleBar().left` itself).
 * - `top` / `whole`, Windows default (Acrylic): `transparent: true`,
 *   `backdrop: "popover"` (DWMSBT_ACRYLIC), `frame: "none"` — a frameless
 *   transparent window where the layout draws its three `windowControl`
 *   captions and reserves 138 pt (`titleBar().right` is 0 there).
 * - `top` / `whole`, Windows Mica (`windowBackdrop="window"`):
 *   `transparent: false`, `backdrop: "window"` (Mica; use `"sidebar"` for
 *   Mica Alt), hidden 44 pt title bar with system captions
 *   (`titleBar().right` 138).
 * - `top` / `whole`, iOS / web / Android / Linux: a hidden 44 pt title bar
 *   only (`titleBar` is inert off the desktops; the layout draws the iOS
 *   grabber row and web simulated close itself).
 * - `nativeGlass={false}` (or a terminal): the opaque content fallback must
 *   not ride a frameless transparent window without controls. `nativeGlass`
 *   only changes the content material to opaque; the window chrome stays the
 *   platform's for the variant. macOS keeps `transparent: true` + the hidden
 *   44 pt title bar (the runtime's traffic lights). On Windows that means NO
 *   `transparent`, `backdrop` or `frame: "none"` override — the default framed
 *   window keeps nsh's native captions (`titleBar().right` 138) inside the
 *   hidden 44 pt title bar. Other platforms get the hidden title bar only.
 * - `bottom` (every platform, `nativeGlass` either way): no window controls
 *   at the top — `titleBar: { style: "hidden", height: 44, controls: "app" }`
 *   hides macOS's traffic lights and draws no Windows/GTK caption strip
 *   (`titleBar()` reports left/right 0; a `titleBar` height of 0 is not
 *   representable in nsh 0.11.1, so the platform's height is kept). No
 *   `transparent`/`backdrop` override: the host's window defaults carry the
 *   exposed bottom band material.
 */
export function smallWindowWindow(opts: SmallWindowTierOptions = {}): SmallWindowWindowAttributes {
  const variant = opts.variant ?? "top";
  if (variant === "bottom") {
    return { titleBar: { style: "hidden", height: SMALL_WINDOW_TOP_BAND, controls: "app" } };
  }
  const tier = smallWindowTier(opts);
  const host = hostFacts(opts);
  const titleBar = { style: "hidden" as const, height: SMALL_WINDOW_TOP_BAND, controls: "system" as const };
  // nativeGlass=false or a terminal: the content goes to the opaque fallback,
  // while the window chrome stays the platform's for the variant. macOS keeps
  // its transparent hidden-title-bar window (the runtime's traffic lights);
  // Windows does NOT take the frameless transparent Acrylic override (that
  // would leave a frameless window with no app-drawn controls) — the default
  // framed window keeps nsh's native captions inside the hidden 44 pt bar.
  if (host.idiom === "terminal") {
    return { titleBar };
  }
  if (opts.nativeGlass === false) {
    return host.os === "macos" ? { transparent: true, titleBar } : { titleBar };
  }
  if (host.os === "macos") {
    return { transparent: true, titleBar };
  }
  if (host.os === "windows") {
    if (tier === "windows-mica") {
      return { transparent: false, backdrop: "window", titleBar };
    }
    return { transparent: true, backdrop: "popover", frame: "none", titleBar };
  }
  return { titleBar };
}

// ---------------------------------------------------------------------------
// Band geometry (native window controls)
// ---------------------------------------------------------------------------

/** The top band's reserve and control decisions, as a pure helper for tests
 * and readouts. */
export type SmallWindowBand = {
  /** The header's left content reserve: the runtime's `titleBar().left`
   * (macOS traffic lights; ≈77 pt on macOS 27.2; never a hard-coded 80), at
   * least the 16 pt band inset. */
  readonly left: number;
  /** The header's right content reserve: 138 pt on Windows Acrylic
   * (app-drawn captions), the runtime's `titleBar().right` on Windows Mica
   * (138), 52 pt when the web simulated close is drawn, else 16 pt. */
  readonly right: number;
  /** Whether the layout draws the three Windows caption buttons (minimize,
   * maximize/restore, close) itself as `desktop={{ windowControl }}` views. */
  readonly captionControls: boolean;
  /** Never true: macOS traffic lights are the runtime's own (room reserved
   * from `titleBar().left`); the layout simulates none. */
  readonly simulatedTrafficLights: false;
  /** Whether the iOS app-drawn sheet row (safe-area + 36 × 5 grabber) is
   * drawn: top/whole on iOS only. */
  readonly iosGrabberRow: boolean;
  /** Whether the web simulated close is drawn: top/whole on web only. */
  readonly webClose: boolean;
  /** Whether the quiet drag-region grip sits at the band's centre: top/whole
   * on non-iOS/terminal modes (hidden on `bottom`, which has no top band and
   * no controls). */
  readonly dragGrip: boolean;
  /** The top band's height: 44 pt, plus the iOS safe-area + grabber row on
   * iOS, 48 pt for the `bottom` variant's face-card header row. */
  readonly topBandHeight: number;
};

/** What `smallWindowBand()` reads. */
export type SmallWindowBandOptions = SmallWindowTierOptions & {
  /** `titleBar().left` (macOS traffic lights; 0 off the desktops). */
  nativeLeft?: number;
  /** `titleBar().right` (Windows Mica 138; 0 on the frameless Acrylic path
   * and off the desktops). */
  nativeRight?: number;
  /** `windowState()?.mode === "fullScreen"` (no caption strip). */
  fullScreen?: boolean;
  /** `safeAreaInsets().top` (iOS notch/status bar). */
  safeTop?: number;
};

/** A finite non-negative number, or 0. */
function roomOf(value: number | undefined): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : 0;
}

/**
 * The top band's reserves and control decisions, as a pure helper. Only the
 * Windows Acrylic frameless path reserves `WINDOW_CAPTION_WIDTH` (138 pt)
 * itself; macOS and Windows Mica consume the runtime's `titleBar().left` /
 * `titleBar().right`. `bottom` has no window controls at the top in every
 * platform mode.
 */
export function smallWindowBand(opts: SmallWindowBandOptions = {}): SmallWindowBand {
  const variant = opts.variant ?? "top";
  const host = hostFacts(opts);
  const nativeGlass = opts.nativeGlass !== false;
  const nativeLeft = roomOf(opts.nativeLeft);
  const nativeRight = roomOf(opts.nativeRight);
  const safeTop = roomOf(opts.safeTop);
  const isBottom = variant === "bottom";
  const isIos = host.os === "ios";
  const isWeb = host.os === "web";
  const caption =
    isBottom || !nativeGlass
      ? { shown: false, right: isBottom ? 0 : nativeRight }
      : appWindowControls({ os: host.os, desktop: host.desktop, idiom: host.idiom, nativeRight, fullScreen: opts.fullScreen });
  const webClose = !isBottom && isWeb;
  const iosGrabberRow = !isBottom && isIos;
  const left = isBottom ? BAND_INSET : Math.max(BAND_INSET, nativeLeft);
  const right = isBottom
    ? BAND_INSET
    : caption.shown
      ? caption.right || WINDOW_CAPTION_WIDTH
      : webClose
        ? 16 + WEB_CLOSE_SIZE + 6
        : Math.max(BAND_INSET, caption.right);
  const topBandHeight = isBottom ? BOTTOM_HEADER_HEIGHT : SMALL_WINDOW_TOP_BAND + (iosGrabberRow ? safeTop + IOS_GRABBER_ROW : 0);
  return {
    left,
    right,
    captionControls: caption.shown,
    simulatedTrafficLights: false,
    iosGrabberRow,
    webClose,
    dragGrip: !isBottom && !isIos && host.idiom !== "terminal",
    topBandHeight,
  };
}

// ---------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------

/** The labels `SmallWindow` reads: the window-control subset of `ShellLabels`
 * (the four caption names plus `close` for the web simulated close) and the
 * iOS grabber row's accessible name. Defaults are English; a localized app
 * passes its translations through `labels`. */
export type SmallWindowLabels = Pick<ShellLabels, "minimizeWindow" | "maximizeWindow" | "restoreWindow" | "closeWindow" | "close"> & {
  /** The iOS app-drawn grabber row's name. */
  windowGrabber?: string;
};

/** The English defaults for `SmallWindowLabels`. */
export const DEFAULT_SMALL_WINDOW_LABELS: Record<keyof SmallWindowLabels, string> = {
  minimizeWindow: "Minimize window",
  maximizeWindow: "Maximize window",
  restoreWindow: "Restore window",
  closeWindow: "Close window",
  close: "Close",
  windowGrabber: "Window drag handle",
};

/** Resolve one label against the caller's partial overrides. */
export function smallWindowLabel(labels: Partial<SmallWindowLabels> | undefined, key: keyof SmallWindowLabels): string {
  return labels?.[key] ?? DEFAULT_SMALL_WINDOW_LABELS[key];
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

/** What `SmallWindow` takes. Slots only: `header?`, `children`, `footer` plus
 * `brand` / `title` / `kindLabel`; no baked-in OTP/confirm/progress presets. */
export type SmallWindowProps = {
  /** How much of the native material is exposed: `"top"` (44 pt glass band
   * with the platform's window controls + face card), `"bottom"` (face card
   * inset 4 pt top/sides + >= 64 pt glass action band, no window controls at
   * the top) or `"whole"` (whole-window material, no face card). Default
   * `"top"`. */
  variant?: SmallWindowVariant;
  /** Replaces the default brand/title/kind header row. When omitted the
   * default row renders `brand` / `title` / `kindLabel`. */
  header?: JSX.Element;
  /** The window body (form, transcript, image, ...). */
  children?: JSX.Element;
  /** The action area: inside the face card (`top` / `whole`) or in the
   * exposed bottom glass band (`bottom`). */
  footer?: JSX.Element;
  /** Brand name/subtitle/mark. Defaults to `GlassMark` + "Solid Glass". */
  brand?: ShellBrand;
  /** The window title (header row, taskbar, assistive technology). Defaults
   * to `brand.name`. */
  title?: string;
  /** A short kind label trailing the header row (e.g. "Sign in", "Confirm"). */
  kindLabel?: string;
  /** Localized labels for the window controls, web simulated close and iOS
   * grabber row. Defaults are English. */
  labels?: Partial<SmallWindowLabels>;
  /** Override system-material detection (a GPUI embed passes `false`).
   * Default: the tier is not a fallback. */
  nativeGlass?: boolean;
  /** Explicit web opt-in: `"css"` (default) draws the CSS blur fallback and
   * the simulated close; `"off"` paints the opaque fallback. */
  webGlass?: SmallWindowWebGlass;
  /** Windows path: `"blur"` (default) is the frameless Acrylic window with
   * app-drawn captions; `"window"` is the opaque Mica window whose material is
   * behind the surface (`smallWindowWindow()` returns `backdrop: "window"`). */
  windowBackdrop?: "blur" | "window";
  /** Whether the whole non-interactive window surface drags the window
   * (`desktop={{ windowDrag: windowDrag() }}`, default `true`): the material
   * frame, glass bands, face card and header drag like a native frosted panel
   * while inputs, switches, buttons and press-handling views stay clickable
   * (nsh's `window_drag` stops at press/touch handlers and inputs). The
   * Windows caption wrapper opts out (`desktop={{ windowDrag: false }}`). An
   * in-app host embedding `SmallWindow` as content (the Preview specimen)
   * passes `false` so dragging the card never moves the host window. */
  windowDrag?: boolean;
  /** Called when the web simulated close button is pressed (a no-op when
   * omitted). */
  onClose?: () => void;
  /** Passed to the root View for layout/styling. */
  style?: ViewStyle;
  /** Test hook on the root View. */
  testID?: string;
  /** Accessible name of the window surface. */
  accessibilityLabel?: string;
};

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

/** The root window pane: the Solid Glass edge finish at the 18 pt continuous
 * window radius (rim, inner hairline and under-rim only — inset; the host
 * window owns its outer shadow, and a masked outer drop shadow is re-blurred
 * by macOS for every move frame; see `smallWindowFrameSurface()` in
 * `materials.ts`) plus the floating-canvas ground material (see
 * `smallWindowMaterial()`): no fill on the native macOS sidebar, Windows
 * Acrylic host blur and iOS material, the shared 40% Mica wash, the shared
 * 78% web wash + blur, or the opaque fallback (Android, Linux/GTK, terminals,
 * `nativeGlass={false}`). The blur/glassEffect gate goes through `blurStyle`
 * and `liveBlurBlocked()` so blur-less hosts (Android at every API level in
 * nsh 0.11.1) never draw a filter. */
function windowFrameStyle(opts: { tier: SmallWindowTierOptions; dark: boolean }): ViewStyle {
  const material = smallWindowMaterial({ ...opts.tier, dark: opts.dark });
  const style: ViewStyle = {
    position: "relative",
    flex: 1,
    flexDirection: "column",
    overflow: "hidden",
    ...smallWindowFrameSurface(),
  };
  if (material.opaque) {
    style.backgroundColor = token("background");
  } else {
    if (material.washAlpha > 0) style.backgroundColor = smallWindowWash({ ...opts.tier, dark: opts.dark });
    Object.assign(style, blurStyle(material.blur));
    if (material.usesGlassEffect && !liveBlurBlocked()) {
      style.glassEffect = material.glassEffect;
    }
  }
  return style;
}

/** The face card: 14 pt (concentric: R.floating 18 − 4 pt inset), the opaque
 * lifted face (`background`, lifted toward `glass-rim` in light) with the
 * rim/inner/edge/contact finish. */
function faceCardStyle(inset: { top: number; horizontal: number; bottom: number }, dark: boolean): ViewStyle {
  return {
    position: "relative",
    marginTop: inset.top,
    marginLeft: inset.horizontal,
    marginRight: inset.horizontal,
    marginBottom: inset.bottom,
    ...smallWindowFaceSurface(SMALL_WINDOW_FACE_INSET, dark),
  };
}

// ---------------------------------------------------------------------------
// Chrome pieces
// ---------------------------------------------------------------------------

/** The drag-region grip: the quiet 28 × 2 pt pill at the top band's centre
 * (prototype `.win-drag-grip`, desktop non-iOS top/whole only). Decorative
 * and hidden from assistive technology; the band itself is the drag region. */
function DragGrip() {
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      style={{
        position: "absolute",
        top: 3,
        left: "50%",
        width: GRIP_WIDTH,
        height: GRIP_HEIGHT,
        marginLeft: -GRIP_WIDTH / 2,
        ...corners(R.pill),
        backgroundColor: token("glass-edge"),
        opacity: 0.55,
        pointerEvents: "none",
      }}
    />
  );
}

/** The iOS app-drawn sheet chrome: the safe-area inset plus a centered
 * 36 × 5 pt grabber pill below it (14 pt row). nsh 0.11.1 has no sheet window
 * kind and no window-level system grabber API, so this row is app-drawn and
 * the header starts below it. */
function IosGrabberRow(props: { safeTop: number; label: string }) {
  return (
    <View
      testID="small-window-ios-bar"
      role="group"
      accessibilityLabel={props.label}
      style={{
        height: props.safeTop + IOS_GRABBER_ROW,
        paddingTop: props.safeTop,
        flexDirection: "row",
        alignItems: "flex-end",
        justifyContent: "center",
        paddingBottom: 9,
        pointerEvents: "none",
      }}
    >
      <View accessible={false} accessibilityElementsHidden style={{ width: GRABBER_WIDTH, height: GRABBER_HEIGHT, ...corners(R.pill), backgroundColor: token("glass-edge"), opacity: 0.78 }} />
    </View>
  );
}

/** The web fallback's simulated close: a small 30 pt clear-glass circle at the
 * top right (explicit web fallback only; top/whole). The only simulated
 * window control anywhere, and only where no real control exists. */
function WebCloseButton(props: { label: string; onPress?: () => void }) {
  return (
    <View
      testID="small-window-web-close"
      role="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      hoverStyle={{
        backgroundColor: token("glass-state"),
        boxShadow: `inset 0 1px 0 ${token("glass-state-rim")}, inset 0 0 0 1px ${token("glass-state-edge")}, 0 1px 2px ${token("glass-contact")}`,
      }}
      activeStyle={{ opacity: 0.86, scale: 0.94 }}
      style={{
        position: "absolute",
        top: SMALL_WINDOW_TOP_BAND / 2 - WEB_CLOSE_SIZE / 2,
        right: 14,
        zIndex: 4,
        width: WEB_CLOSE_SIZE,
        height: WEB_CLOSE_SIZE,
        alignItems: "center",
        justifyContent: "center",
        ...corners(R.pill),
        backgroundColor: token("glass-control"),
        boxShadow: `inset 0 1px 0 ${token("glass-control-rim")}, 0 0 0 1px ${token("glass-edge")}, 0 1px 2px ${token("glass-contact")}`,
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity, transform"),
      }}
    >
      <Icon name="x" size={15} stroke={1.5} tint={token("foreground")} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Header row (brand / title / kind)
// ---------------------------------------------------------------------------

/** The default header: the brand mark (caller `logo` or `GlassMark`), the
 * title name, and the kind label trailing at the right. Shown when no `header`
 * slot is passed (`ShellBrand.name`/`logo` are rendered; `subtitle`/`glyph`
 * are the shell's brand fields and are not drawn here). Readable on both the
 * opaque face (`top`/`bottom`) and the glass band (`whole`): primary ink for
 * the name, the ink-2 mix for the kind. */
function DefaultHeader(props: { brand: () => ShellBrand; title: () => string; kind: () => string; testID: string }) {
  return (
    <View testID={props.testID} style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 8 }}>
      <If when={Boolean(props.brand().logo)}>{props.brand().logo}</If>
      <If when={!props.brand().logo}>
        <GlassMark size={18} testID="small-window-brand-mark" />
      </If>
      <Text
        testID="small-window-title"
        style={{
          flexShrink: 1,
          minWidth: 0,
          fontSize: 13,
          lineHeight: 19,
          fontWeight: "600",
          letterSpacing: 0.13,
          color: token("foreground"),
          numberOfLines: 1,
        }}
      >
        {props.title()}
      </Text>
      <View style={{ flex: 1 }} />
      <If when={props.kind().length > 0}>
        <Text
          testID="small-window-kind"
          style={{
            flexShrink: 0,
            fontSize: 12,
            lineHeight: 18,
            fontWeight: "500",
            letterSpacing: 0.24,
            color: `color-mix(in oklab, ${token("foreground")} 86%, ${token("background")})`,
            numberOfLines: 1,
          }}
        >
          {props.kind()}
        </Text>
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// The component
// ---------------------------------------------------------------------------

/**
 * The compact native-material window: `top`, `bottom` or `whole`.
 *
 * Render it inside the host `<Window>` whose attributes come from
 * `smallWindowWindow()`; the layout is a pure set of slots, and every platform
 * material tier is applied here from the pure `smallWindowTier()` /
 * `smallWindowMaterial()` / `smallWindowBand()` helpers.
 */
export function SmallWindow(props: SmallWindowProps) {
  const insets = safeAreaInsets();
  const variant = (): SmallWindowVariant => props.variant ?? "top";
  const tierOptions = (): SmallWindowTierOptions => ({
    variant: variant(),
    nativeGlass: props.nativeGlass,
    webGlass: props.webGlass,
    windowBackdrop: props.windowBackdrop,
  });
  const material = () => smallWindowMaterial({ ...tierOptions(), dark: colorScheme() === "dark" });
  const band = (): SmallWindowBand => {
    const host = hostFacts({});
    let bar = { left: 0, right: 0 };
    let fullScreen = false;
    try {
      bar = titleBar();
      fullScreen = windowState()?.mode === "fullScreen";
    } catch {
      // outside a host: no native controls
    }
    return smallWindowBand({
      ...tierOptions(),
      os: host.os,
      desktop: host.desktop,
      idiom: host.idiom,
      nativeLeft: bar.left,
      nativeRight: bar.right,
      fullScreen,
      safeTop: insets().top,
    });
  };
  const brand = (): ShellBrand => props.brand ?? { name: "Solid Glass" };
  const title = () => props.title ?? brand().name;
  const kind = () => props.kindLabel ?? "";
  const label = <K extends keyof SmallWindowLabels>(key: K): string => smallWindowLabel(props.labels, key);
  const dark = () => colorScheme() === "dark";
  // The whole non-interactive window surface drags the window; an in-app host
  // (the Preview specimen) opts out with windowDrag={false}. Kept as an
  // accessor so a host can toggle it without re-binding the expression.
  const windowDrag = (): boolean => props.windowDrag !== false;

  const topControls = (
    <>
      <If when={band().dragGrip}>
        <DragGrip />
      </If>
      <If when={band().iosGrabberRow}>
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 4 }}>
          <IosGrabberRow safeTop={insets().top} label={label("windowGrabber")} />
        </View>
      </If>
      <If when={band().webClose}>
        <WebCloseButton label={label("close")} onPress={props.onClose} />
      </If>
      <If when={band().captionControls}>
        <View testID="small-window-controls-wrap" desktop={{ windowDrag: false }} style={{ position: "absolute", top: 0, right: 0, zIndex: 7 }}>
          <WindowCaptionControls
            label={(key) => smallWindowLabel(props.labels, key as keyof SmallWindowLabels)}
            height={() => SMALL_WINDOW_TOP_BAND}
            testID="small-window-controls"
          />
        </View>
      </If>
    </>
  );

  const defaultHeader = (testID: string) => <DefaultHeader brand={brand} title={title} kind={kind} testID={testID} />;

  // The same host material recipe as `FloatingChromeLayer` (the floating
  // canvas reference): macOS sidebar behindWindow vibrancy on every version,
  // the Windows per-view blur (Acrylic path; `chromeWindowsBlur(false)`), and
  // the iOS regular material paired with the positive blur radius. Neither
  // macOS tier passes `state` (active is the host default, as in
  // `floatingChromeStyle()`), and the material follows the window's active
  // state as the system does.
  const hostProps = () => {
    const tier = material().tier;
    const host: { macos?: MacOSProps; windows?: WindowsProps; ios?: IOSProps } = {};
    if (tier === "mac26" || tier === "macpre") host.macos = { backdrop: { material: "sidebar", blending: "behindWindow" } };
    if (tier === "windows-acrylic") host.windows = chromeWindowsBlur(false);
    if (tier === "ios") host.ios = { backdropMaterial: "regular" };
    return host;
  };

  const rootStyle = (): ViewStyle => ({
    ...windowFrameStyle({ tier: tierOptions(), dark: dark() }),
    ...(props.style ?? {}),
  });

  // ---------- bottom: solid face card inset 4 pt top/sides + exposed bottom band
  if (variant() === "bottom") {
    return (
      <View testID={props.testID ?? "small-window"} accessibilityLabel={props.accessibilityLabel} desktop={{ windowDrag: windowDrag() }} style={rootStyle()} {...hostProps()}>
        <View testID="small-window-face" style={{ ...faceCardStyle({ top: SMALL_WINDOW_FACE_INSET, horizontal: SMALL_WINDOW_FACE_INSET, bottom: 0 }, dark()), flex: 1, minHeight: 0 }}>
          <View
            testID="small-window-header"
            style={{ height: BOTTOM_HEADER_HEIGHT, flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: BODY_INSET, paddingRight: BODY_INSET, paddingTop: 2 }}
          >
            {props.header ?? defaultHeader("small-window-header-default")}
          </View>
          <View testID="small-window-body" style={{ flex: 1, minHeight: 0, paddingLeft: BODY_INSET, paddingRight: BODY_INSET, paddingTop: 0, paddingBottom: 18, gap: BODY_GAP }}>
            {props.children}
          </View>
        </View>
        <View testID="small-window-bottom-band" style={{ minHeight: SMALL_WINDOW_BOTTOM_BAND, flexDirection: "row", alignItems: "center", paddingLeft: BAND_INSET, paddingRight: BAND_INSET }}>
          <View testID="small-window-footer-band" style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, rowGap: 6 }}>
            {props.footer}
          </View>
        </View>
      </View>
    );
  }

  // ---------- top / whole: top band (+ controls), face card (top) or material body (whole), footer
  const isWhole = variant() === "whole";
  return (
    <View testID={props.testID ?? "small-window"} accessibilityLabel={props.accessibilityLabel} desktop={{ windowDrag: windowDrag() }} style={rootStyle()} {...hostProps()}>
      {topControls}
      <View
        testID="small-window-top"
        style={{
          height: band().topBandHeight,
          paddingTop: band().iosGrabberRow ? insets().top + IOS_GRABBER_ROW : 0,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingLeft: band().left,
          paddingRight: band().right,
          position: "relative",
          zIndex: 3,
        }}
      >
        <View testID="small-window-header" style={{ flex: 1, minWidth: 0, height: SMALL_WINDOW_TOP_BAND, flexDirection: "row", alignItems: "center", gap: 8 }}>
          {props.header ?? defaultHeader("small-window-header-default")}
        </View>
      </View>
      <If when={!isWhole}>
        <View testID="small-window-face" style={{ ...faceCardStyle({ top: 0, horizontal: SMALL_WINDOW_FACE_INSET, bottom: SMALL_WINDOW_FACE_INSET }, dark()), flex: 1, minHeight: 0 }}>
          <View testID="small-window-body" style={{ flex: 1, minHeight: 0, paddingLeft: BODY_INSET, paddingRight: BODY_INSET, paddingTop: BODY_TOP, paddingBottom: BODY_GAP, gap: BODY_GAP }}>
            {props.children}
          </View>
          <View testID="small-window-footer" style={{ paddingLeft: BODY_INSET, paddingRight: BODY_INSET, paddingBottom: 20 }}>
            <View testID="small-window-footer-band" style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, rowGap: 6 }}>
              {props.footer}
            </View>
          </View>
        </View>
      </If>
      <If when={isWhole}>
        <View testID="small-window-body" style={{ flex: 1, minHeight: 0, paddingLeft: 18, paddingRight: 18, paddingTop: 14, paddingBottom: 8, gap: BODY_GAP }}>
          {props.children}
        </View>
        <View testID="small-window-footer" style={{ paddingLeft: 18, paddingRight: 18, paddingBottom: 14 }}>
          <View
            testID="small-window-footer-band"
            style={{
              minHeight: WHOLE_FOOTER_BAND,
              flexDirection: "row",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 8,
              rowGap: 6,
              paddingLeft: 4,
              paddingRight: 4,
              paddingTop: 4,
              paddingBottom: 4,
              boxShadow: `inset 0 1px 0 ${token("glass-inner")}`,
            }}
          >
            {props.footer}
          </View>
        </View>
      </If>
    </View>
  );
}
