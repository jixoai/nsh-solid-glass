// Liquid Glass controls on nsh, with an honest Solid Glass fallback.
//
// nsh 0.11.1 exposes the platform's own Liquid Glass material through
// `glassEffect` / `glassTintColor` on iOS 26+ and macOS 26+. On Android the
// material is never used in nsh 0.11.1: a glass material or backdrop blur
// there allocates hundreds of MB of native heap and lowmemorykiller kills the
// app (longbridge/nsh issue 8715), so Android stays on the Solid Glass fallback at
// every API level. It reports no availability accessor, so the only truthful
// gate is `platform.os` + `platform.version` plus an explicit opt-out for
// embedding hosts (`glass: "off"`, the same escape hatch as
// `nativeGlass={false}`).
//
// Tiers, in the order `liquidTier()` returns them:
//
//   interactive — the native material plus the platform's press swell
//                 (iOS 26+, macOS 27+);
//   material    — the native material without press interaction (macOS 26);
//   css         — the opt-in web surface: backdrop blur + a Canvas rim,
//                 with no refraction;
//   shader      — reserved for a measured web `ShaderEffect` probe; never
//                 returned until that probe is enabled (see `liquidTier`);
//   fallback    — Windows, Linux/GTK, Android (every API level in nsh 0.11.1),
//                 GPUI, TUI, older OS versions, web without an opt-in, or
//                 `glass: "off"`.
//
// On a fallback tier the components return the existing Solid Glass controls
// (`Button`, `DropdownMenu`) unchanged: never a fake glass, never a shader on
// Windows or Linux. Native material tiers add no Canvas or shader imitation;
// the platform owns the optics and this module supplies the calibrated tint,
// the blur fallback and the focus ring.
//
// nsh#9376 (the design guide "Liquid Glass and macOS-style interfaces", merged
// 2026-12-31) calibrates the native material:
//   - the colour is the tint: a native surface keeps `backgroundColor` transparent
//     and `borderWidth: 0`; its colour lives in `glassTintColor`;
//   - tints start from the guide's table (`LIQUID_TINT_TABLE`, light / dark); at
//     most 0.8; only a small main action goes to 0.88 (cap 0.9);
//   - `"regular"` under text; `clear` stays an explicit opt-in for controlled
//     backdrops (macOS draws clear as opaque dark grey with Reduce Transparency);
//   - `"regular interactive"` sits on the pressable view itself and only while
//     enabled; a disabled control is plain `"regular"`;
//   - a glass surface draws its own edge: one 0.5 px hairline and one soft
//     shadow, the light line an `inset` in dark mode (`liquidEdgeShadow`). The
//     guide's own edge is the only shadow a glass surface carries: interactive
//     controls must never be smothered by an app-heavy shadow, a solid border,
//     an opaque fill or a glass-on-glass stack (the guide's "never smother
//     interactive Liquid Glass controls"); liquidControl therefore pairs
//     `"regular interactive"` with the guide's own `liquidEdgeShadow(dark)`
//     and no other border, fill or drop shadow;
//   - the web blur tier uses the guide's blur fill (0.78) and the same edge; the
//     Solid Glass `fallback` tier keeps its token fill, blur, rim and shadows
//     unchanged.
// A window that must show the desktop keeps ONE system material (macOS
// `backdrop: "sidebar"`, Windows `"popover"` Acrylic): SG's AppShell floating
// canvas, NativeShell and SmallWindow keep that documented exception (the
// per-frame cost of a window-sized/pane-sized glass — about 55 vs 115 fps on a
// 120 Hz M3 MacBook in the guide's measurement — is unmeasured here).
// The tint literals in `LIQUID_TINT_TABLE` / `liquidEdgeShadow` are the guide's
// white / black / dark-surface colours: SG ships one neutral black-and-white
// light/dark theme and no custom accent themes (Owner 2026-12-31). Everything
// else (ink, fallbacks, rings, corners) stays token-driven.
//
// The design vocabulary also comes from two public references, studied only (no
// code, shader or asset copied): Liquid Glass UI
// (liquidglass.onemorethink.dev) and Glass-HQ (glassapp.dev/liquid-glass).
// The native menu has no neck/morph; `LiquidMenu` scales/translates from the
// trigger's edge instead and documents that limit.

import {
  Canvas,
  colorScheme,
  platform,
  reduceMotion,
  shadersAvailable,
  Text,
  token,
  View,
  type CanvasRenderingContext2D,
  type JSX,
  type OS,
  type ViewStyle,
} from "nsh";
import { Button as BaseButton, Menu as BaseMenu, MenuItem, MenuSeparator } from "nsh/base";
import { Icon } from "../Icon";
import { glassTooltipBubble } from "../tooltip-bubble";
import { Button, Spinner, type ButtonProps, type ButtonVariant, type ControlSize } from "./base";
import { buttonContentHeight, buttonEndPadding, buttonLeftEnd, buttonRightEnd, hasButtonSlot, IconSlot, type ButtonIcon, type ButtonShape } from "../button-slots";
import { DropdownMenu, type MenuAction, type OverlayAlign, type OverlayPlacement } from "./overlays";
import { liveBlurBlocked, surfaceStyle } from "../blur-gate";
import { BLUR, corners, R, toneInk, toneToken } from "../materials";
import { concentric, MOTION, motion, POPUP_EXIT, POPUP_START, popupMotion } from "../motion";

// ---------------------------------------------------------------------------
// Tiers and helpers
// ---------------------------------------------------------------------------

/** The platform's two glass materials. `regular` is tinted and readable over
 * arbitrary content; `clear` keeps the rim and hairline over its glass tint
 * and is meant for a controlled backdrop (nsh exposes no adaptive luma
 * sampler). */
export type LiquidMaterial = "regular" | "clear";

/** The web opt-in. Off by default; `"shader"` is reserved for a measured
 * probe and currently resolves to the honest `"css"` surface. */
export type WebLiquidMode = "off" | "css" | "shader";

/** What this host can truthfully draw. */
export type LiquidTier = "interactive" | "material" | "shader" | "css" | "fallback";

/** How `liquidTier()` reads a host. Every field is optional: the defaults come
 * from `platform` and `shadersAvailable()`. `terminal` and `glass` are the
 * escape hatches a GPUI or terminal host passes. */
export type LiquidTierOptions = {
  os?: OS;
  /** iOS/macOS OS version (`"26.1"`), or `"0.0"`. */
  version?: string;
  webGlass?: WebLiquidMode;
  /** `shadersAvailable()`; pass it explicitly in a pure test. */
  shaders?: boolean;
  /** A measured web shader probe has passed. Never set by the public
   * components in v1.5.0: `"shader"` falls back to `"css"` until then. */
  shaderReady?: boolean;
  /** A terminal draws character cells, not glass. */
  terminal?: boolean;
  /** `"off"` forces the Solid Glass fallback (the GPUI escape hatch). */
  glass?: "auto" | "off";
};

/** `shadersAvailable()` outside a mounted app: a host without a renderer says
 * no rather than throwing. */
function shadersHere(): boolean {
  try {
    return shadersAvailable();
  } catch {
    return false;
  }
}

/** The user's reduced-motion setting outside a mounted app: keep the authored
 * motion rather than throwing. */
function lessMotion(): boolean {
  try {
    return reduceMotion();
  } catch {
    return false;
  }
}

/** The major version of an OS/API version string, or 0 when unreadable. */
function majorVersion(version: string | undefined): number {
  const major = Number.parseInt((version ?? "").split(".")[0] ?? "", 10);
  return Number.isFinite(major) && major > 0 ? major : 0;
}

/** Whether this OS/version pair draws the native material at all. */
function nativeMaterialTier(os: OS, version: string): LiquidTier | null {
  if (os === "ios") {
    const major = majorVersion(version);
    if (major >= 26) return "interactive";
    return null;
  }
  if (os === "macos") {
    const major = majorVersion(version);
    if (major >= 27) return "interactive";
    if (major >= 26) return "material";
    return null;
  }
  // Android is blur-less and glass-less in nsh 0.11.1: a backdrop blur or
  // `glassEffect` there allocates hundreds of MB of native heap and gets the
  // app killed (longbridge/nsh issue 8715), so every API level stays on the fallback.
  return null;
}

/**
 * The truthful tier for a host. Native material tiers are gated on the OS and
 * its version; web is Solid Glass unless `webGlass` opts in; `"shader"` stays
 * on the `"css"` surface until a measured probe sets `shaderReady`; Windows,
 * Linux, Android (every API level in nsh 0.11.1), a terminal, `glass: "off"`
 * and older versions are `"fallback"`.
 */
export function liquidTier(opts: LiquidTierOptions = {}): LiquidTier {
  if (opts.glass === "off" || opts.terminal) return "fallback";
  const os = opts.os ?? platform.os;
  const version = opts.version ?? platform.version;
  const shaders = opts.shaders ?? shadersHere();
  if (os === "web") {
    const mode = opts.webGlass ?? "off";
    if (mode === "off") return "fallback";
    if (mode === "shader") return shaders && opts.shaderReady ? "shader" : "css";
    return "css";
  }
  return nativeMaterialTier(os, version) ?? "fallback";
}

/** Whether a tier draws the native `glassEffect` material. */
export function liquidNative(tier: LiquidTier): boolean {
  return tier === "interactive" || tier === "material";
}

/** Whether a tier should carry the Canvas rim (the web opt-in only; native
 * material owns its own optics and gets no imitation layer). */
export function liquidRimmed(tier: LiquidTier): boolean {
  return tier === "css" || tier === "shader";
}

/** The `glassEffect` string for a tier and material, or `undefined` where the
 * platform has no material. `interactive` is only used on an interactive tier,
 * when the caller leaves interaction on and the control is not disabled: a
 * disabled control is plain `"regular"` so it never swells under the finger
 * (nsh#9376). */
export function liquidGlassEffect(
  tier: LiquidTier,
  material: LiquidMaterial = "regular",
  interactive = true,
  disabled = false,
): ViewStyle["glassEffect"] | undefined {
  if (!liquidNative(tier)) return undefined;
  return tier === "interactive" && interactive && !disabled ? (`${material} interactive` as const) : material;
}

/**
 * The design guide's starting `glassTintColor` alpha table for the native
 * material, light / dark apart (nsh#9376 "Tinting, curves, interactive pills,
 * and overlays"). `composerTyping` is the composer/bar tint while typing; the
 * rest are the resting alphas. Above about 0.8 a surface's glass is a flat fill
 * again, so only `main` (a small main action, pure black in light / white in
 * dark) goes higher; its cap is 0.9 and its value 0.88.
 */
export const LIQUID_TINT_TABLE = {
  menu: { light: 0.34, dark: 0.42 },
  composer: { light: 0.32, dark: 0.58 },
  composerTyping: { light: 0.5, dark: 0.64 },
  quiet: { light: 0.56, dark: 0.08 },
  tone: { light: 0.2, dark: 0.26 },
  pill: { light: 0.78, dark: 0.72 },
  main: { light: 0.88, dark: 0.88 },
} as const;

/** One calibrated glass surface: a menu, a composer/bar, a quiet button, a
 * coloured button whose label is in that colour, a coloured pill with a white
 * label, or a small main action. */
export type LiquidTintSurface = keyof typeof LIQUID_TINT_TABLE;

/** The tint cap for every native glass surface except the main action: at or
 * above it the glass is a flat fill again (nsh#9376). */
export const LIQUID_GLASS_TINT_MAX = 0.8;

/** The cap for the single main action's tint (LiquidButton tone="primary"). */
export const LIQUID_GLASS_TINT_MAIN_MAX = 0.9;

const WHITE_RGB = "255, 255, 255";
const BLACK_RGB = "0, 0, 0";

/** The live appearance without failing outside a mounted app (a unit test
 * reading a recipe); `dark` overrides it. */
function liquidDark(dark?: boolean): boolean {
  if (dark !== undefined) return dark;
  try {
    return colorScheme() === "dark";
  } catch {
    return false;
  }
}

/**
 * The calibrated native `glassTintColor` for one surface in one appearance.
 * The colour goes on `glassTintColor` and the glass stays transparent: a fill
 * over native glass flattens it (nsh#9376 "The color is the tint"). Menu and
 * composer surfaces tint white in light and the dark surface colour
 * (`token("background")`) in dark; the quiet button tints white in both; the
 * coloured tone/pill surfaces tint the destructive token (SG's coloured tone);
 * the main action is pure black in light and white in dark. `typing` selects
 * the composer's while-typing alpha.
 */
export function liquidTintFor(surface: LiquidTintSurface, dark: boolean, typing = false): string {
  const row = typing && surface === "composer" ? LIQUID_TINT_TABLE.composerTyping : LIQUID_TINT_TABLE[surface];
  const alpha = dark ? row.dark : row.light;
  if (surface === "tone" || surface === "pill") {
    return `color-mix(in oklab, ${token("destructive")} ${Math.round(alpha * 100)}%, transparent)`;
  }
  if (surface === "main") return `rgba(${dark ? WHITE_RGB : BLACK_RGB}, ${alpha})`;
  if (dark && (surface === "menu" || surface === "composer")) {
    return `color-mix(in oklab, ${token("background")} ${Math.round(alpha * 100)}%, transparent)`;
  }
  return `rgba(${WHITE_RGB}, ${alpha})`;
}

/**
 * A native glass surface's own edge (nsh#9376 "Give a glass surface its own
 * edge"): one 0.5 px hairline and one soft shadow (`0 6px 20px`, about 0.10 in
 * light and 0.42 in dark). In dark mode the light line is an `inset`: outside
 * the edge the glass refracts it into bright smears inside the surface.
 */
export function liquidEdgeShadow(dark: boolean): string {
  return dark
    ? `0 0 0 0.5px rgba(0,0,0,0.48), 0 6px 20px rgba(0,0,0,0.42), inset 0 0 0 0.5px rgba(255,255,255,0.14)`
    : `0 0 0 0.5px rgba(0,0,0,0.16), 0 6px 20px rgba(0,0,0,0.10)`;
}

/** The native `glassTintColor` for a liquid button tone: `glass` is the quiet
 * button, `primary` the main action (0.88) and `destructive` the coloured
 * button whose label is in that colour. `tint` overrides it; `dark` overrides
 * the live appearance for pure tests. */
export function liquidTint(
  tone: "glass" | "primary" | "destructive" = "glass",
  tint?: string,
  dark?: boolean,
): string {
  if (tint) return tint;
  const isDark = liquidDark(dark);
  if (tone === "primary") return liquidTintFor("main", isDark);
  if (tone === "destructive") return liquidTintFor("tone", isDark);
  return liquidTintFor("quiet", isDark);
}

/** The Solid Glass token fill a blur/fallback tier keeps under the blur gate
 * (the web opt-in `css` surface and the fallback tier), never a native glass
 * surface. Every value stays at or below the 0.8 blur-fill cap (nsh#9376). */
function liquidBlurTint(tone: "glass" | "primary" | "destructive", tint?: string): string {
  if (tint) return tint;
  if (tone === "primary") return `color-mix(in oklab, ${token("primary")} 78%, transparent)`;
  if (tone === "destructive") return `color-mix(in oklab, ${token("destructive")} 24%, transparent)`;
  return token("glass-control");
}

/** The blur tier's popover fill: the popover token mixed down to the guide's
 * 0.8 cap (0.96 × 0.78 ≈ 0.75) so the blur material stays a tint, not a fill. */
function liquidBlurPopoverFill(): string {
  return `color-mix(in oklab, ${token("popover")} 78%, transparent)`;
}

/** The readable ink on a liquid tone. `primary` is an ink surface; a
 * destructive tint keeps the semantic ink; glass keeps the theme foreground. */
export function liquidInk(tone: "glass" | "primary" | "destructive" = "glass"): string {
  if (tone === "primary") return token("primary-foreground");
  if (tone === "destructive") return toneInk("destructive");
  return token("foreground");
}

/** A liquid button's rounded shape: a capsule (the default) or the theme's
 * control radius. */
export type LiquidShape = "capsule" | "rounded";

function liquidRadius(shape: LiquidShape): number {
  return shape === "capsule" ? R.pill : R.control;
}

/**
 * The surface of a Liquid Glass control (nsh#9376).
 *
 * Native tiers (`interactive`/`material`): the colour is the tint — a
 * transparent `backgroundColor`, `borderWidth: 0`, the calibrated
 * `glassTintColor` (≤ 0.8; the main action `tone="primary"` 0.88) and the
 * surface's own edge (`liquidEdgeShadow`). `"regular interactive"` sits on the
 * pressable view itself and only while enabled; a disabled control is plain
 * `"regular"`.
 *
 * The web opt-in (`css`/`shader`) keeps a blur fill at or below 0.8 with
 * `backdropFilter` and the same edge. A `fallback` tier keeps the Solid Glass
 * token fill, blur, rim and shadows unchanged (and composites opaque where the
 * host draws no blur). No Canvas or shader is stacked on a native tier.
 */
export function liquidControl(opts: {
  tier: LiquidTier;
  material?: LiquidMaterial;
  shape?: LiquidShape;
  tone?: "glass" | "primary" | "destructive";
  tint?: string;
  interactive?: boolean;
  disabled?: boolean;
  selected?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}): ViewStyle {
  const tone = opts.tone ?? "glass";
  const radius = liquidRadius(opts.shape ?? "capsule");
  const dark = liquidDark(opts.dark);
  const effect = liquidGlassEffect(opts.tier, opts.material, opts.interactive, opts.disabled);
  const blocked = liveBlurBlocked();
  if (effect && !blocked) {
    // Native material: transparent background, no border, calibrated tint, own edge.
    return {
      backgroundColor: "transparent",
      borderWidth: 0,
      ...corners(radius),
      boxShadow: liquidEdgeShadow(dark),
      glassEffect: effect,
      glassTintColor: opts.selected ? token("glass-state") : (opts.tint ?? liquidTint(tone, undefined, dark)),
      ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity, transform"),
      ...(opts.style ?? {}),
    };
  }
  const blurTier = opts.tier === "css" || opts.tier === "shader";
  if (blurTier) {
    // Web blur opt-in: a ≤0.8 fill over backdropFilter and the guide's own edge.
    const fill = opts.selected ? token("glass-state") : liquidBlurTint(tone, opts.tint);
    return {
      ...surfaceStyle(fill, BLUR.pane),
      ...corners(radius),
      boxShadow: liquidEdgeShadow(dark),
      ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity, transform"),
      ...(opts.style ?? {}),
    };
  }
  // Fallback tier: the Solid Glass control recipe, unchanged.
  const tint = opts.selected ? token("glass-state") : liquidTintFallback(tone, opts.tint);
  const base: ViewStyle = {
    ...surfaceStyle(tint, BLUR.pane),
    ...corners(radius),
    boxShadow: opts.selected
      ? `inset 0 1px 0 ${token("glass-state-rim")}, inset 0 0 0 1px color-mix(in oklab, ${token("foreground")} 16%, transparent), 0 1px 2px ${token("glass-contact")}`
      : tone === "primary"
        ? `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}, inset 0 0 0 1px ${token("primary-inner")}, 0 1px 2px ${token("glass-contact")}, 0 8px 18px -9px ${token("glass-shade")}`
        : `inset 0 1px 0 ${token("glass-rim")}, inset 0 0 0 1px ${token("glass-inner")}, 0 0 0 1px ${token("glass-edge")}, 0 1px 2px ${token("glass-contact")}, 0 10px 22px -12px ${token("glass-shade")}`,
    ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity, transform"),
    ...(opts.style ?? {}),
  };
  return base;
}

/** The legacy Solid Glass token tint (`glass-control`) for a fallback tier:
 * the fallback look stays exactly what it was before nsh#9376. */
function liquidTintFallback(tone: "glass" | "primary" | "destructive", tint?: string): string {
  if (tint) return tint;
  if (tone === "primary") return `color-mix(in oklab, ${token("primary")} 82%, transparent)`;
  if (tone === "destructive") return `color-mix(in oklab, ${toneToken("destructive")} 24%, transparent)`;
  return token("glass-control");
}

/**
 * The popup surface of a Liquid Glass menu: the thickest pane, with the
 * native material on a native tier, the popup motion and continuous corners.
 * A native tier keeps the glass transparent with the guide's menu tint (0.34
 * white / 0.42 dark surface) and the surface's own edge (`liquidEdgeShadow`);
 * `regular` is the material under text (`clear` only as an explicit opt-in).
 * The web blur tier keeps a ≤0.8 popover fill over `backdropFilter`; the
 * fallback tier keeps the Solid Glass `popover()` recipe unchanged.
 */
export function liquidPopover(opts: {
  tier: LiquidTier;
  material?: LiquidMaterial;
  tint?: string;
  dark?: boolean;
  style?: ViewStyle;
}): ViewStyle {
  const dark = liquidDark(opts.dark);
  const effect = liquidGlassEffect(opts.tier, opts.material, false);
  const blocked = liveBlurBlocked();
  if (effect && !blocked) {
    return {
      backgroundColor: "transparent",
      borderWidth: 0,
      ...corners(R.card),
      boxShadow: liquidEdgeShadow(dark),
      glassEffect: effect,
      glassTintColor: opts.tint ?? liquidTintFor("menu", dark),
      ...popupMotion(),
      ...(opts.style ?? {}),
    };
  }
  if (opts.tier === "css" || opts.tier === "shader") {
    return {
      ...surfaceStyle(liquidBlurPopoverFill(), BLUR.pane),
      ...corners(R.card),
      boxShadow: liquidEdgeShadow(dark),
      ...popupMotion(),
      ...(opts.style ?? {}),
    };
  }
  const base: ViewStyle = {
    ...surfaceStyle(token("popover"), BLUR.pane),
    ...corners(R.card),
    boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 -1px 0 ${token("popover-under")}, 0 0 0 1px ${token("popover-edge")}, 0 24px 60px -18px ${token("glass-shade")}, 0 6px 16px -6px ${token("glass-lift")}`,
    ...popupMotion(),
    ...(opts.style ?? {}),
  };
  return base;
}

/**
 * The `transformOrigin` that makes a menu grow from its trigger's edge.
 * `placement` is the side the popup goes on, so `bottom` starts at the top of
 * the popup (the trigger's bottom edge). This is an expansion, not a morph:
 * nsh's native menu has no neck.
 */
export function liquidMenuOrigin(placement: OverlayPlacement = "bottom", align: OverlayAlign = "start"): string {
  const horizontal = align === "start" ? "left" : align === "end" ? "right" : "center";
  const vertical = align === "start" ? "top" : align === "end" ? "bottom" : "center";
  if (placement === "bottom") return `top ${horizontal}`;
  if (placement === "top") return `bottom ${horizontal}`;
  if (placement === "left") return `${vertical} right`;
  return `${vertical} left`;
}

/** The popup's first and last frames: no travel under reduced motion. */
function liquidPopupFrames(): { start: ViewStyle; end: ViewStyle } {
  // Reduced motion: no travel and no hidden first frame; the popup lands
  // visible at once (a zero-duration transition can keep a starting opacity).
  if (lessMotion()) return { start: { opacity: 1 }, end: { opacity: 0 } };
  return { start: POPUP_START as ViewStyle, end: POPUP_EXIT as ViewStyle };
}

// ---------------------------------------------------------------------------
// The button
// ---------------------------------------------------------------------------

/** A button size, matching the kit's 28 / 34 / 40 pt heights. */
const LIQUID_METRICS: Record<ControlSize, { height: number; paddingHorizontal: number; gap: number; fontSize: number; icon: number }> = {
  sm: { height: 28, paddingHorizontal: 10, gap: 5, fontSize: 12.5, icon: 14 },
  md: { height: 34, paddingHorizontal: 14, gap: 7, fontSize: 14, icon: 16 },
  lg: { height: 40, paddingHorizontal: 18, gap: 8, fontSize: 15, icon: 18 },
};

/** The press a non-interactive tier draws itself; reduced motion keeps the dim
 * and drops the scale. An interactive native tier lets the platform swell. */
function liquidPress(): ViewStyle {
  if (lessMotion()) return { opacity: 0.86, ...motion(MOTION.fast, MOTION.float, "opacity") };
  return { opacity: 0.82, scale: 0.985, ...motion(MOTION.fast, MOTION.float, "opacity, transform") };
}

/** The keyboard ring: an outline, so it never replaces the glass shadow. */
function liquidFocusRing(): ViewStyle {
  return { outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: 1 };
}

/** The decorative Canvas that draws the web rim. It takes no presses and is
 * hidden from assistive technology; the real content stays a native button. */
function LiquidRim(props: { radius: number; tone: "glass" | "primary" | "destructive" }) {
  const draw = (cx: CanvasRenderingContext2D, size: { width: number; height: number }) => {
    cx.clearRect(0, 0, size.width, size.height);
    if (size.width <= 1 || size.height <= 1) return;
    const radius = Math.min(props.radius, size.width / 2, size.height / 2);
    // The outer hairline sits just inside the edge and the specular stroke
    // follows the rim edge: the finish is at the edge, never across the face.
    cx.lineWidth = 1;
    cx.strokeStyle = props.tone === "primary" ? token("primary-edge") : token("glass-edge");
    cx.beginPath();
    cx.roundRect(0.5, 0.5, size.width - 1, size.height - 1, radius);
    cx.stroke();
    cx.strokeStyle = props.tone === "primary" ? token("primary-rim") : token("glass-rim");
    cx.beginPath();
    cx.roundRect(0.5, 0.5, size.width - 1, size.height - 1, radius);
    cx.stroke();
  };
  return (
    <Canvas
      draw={draw}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none" }}
    />
  );
}

/** The Solid Glass variant a liquid tone falls back to. */
function fallbackVariant(tone: "glass" | "primary" | "destructive"): ButtonVariant {
  if (tone === "primary") return "primary";
  if (tone === "destructive") return "destructive";
  return "secondary";
}

/**
 * The `liquidControl()` recipe a `LiquidButton` renders: the single pure seam
 * between the component and its surface. `LiquidButton` calls it with its own
 * props, so the disabled/interactive wiring is testable without a renderer:
 * `disabled` drops the press swell (plain `"regular"`), `interactive` defaults
 * on for an interactive tier (pass `false` for the plain material), `selected`
 * uses the glass-state tint and `tint` overrides the tone. `dark` overrides the
 * live appearance for pure tests.
 */
export function liquidButtonControl(opts: {
  tier: LiquidTier;
  material?: LiquidMaterial;
  shape?: LiquidShape;
  tone?: "glass" | "primary" | "destructive";
  tint?: string;
  interactive?: boolean;
  disabled?: boolean;
  selected?: boolean;
  dark?: boolean;
}): ViewStyle {
  return liquidControl({
    tier: opts.tier,
    material: opts.material,
    shape: opts.shape,
    tone: opts.tone,
    tint: opts.tint,
    interactive: opts.interactive,
    disabled: Boolean(opts.disabled),
    selected: opts.selected,
    dark: opts.dark,
  });
}

export interface LiquidButtonProps extends Omit<ButtonProps, "variant" | "shape"> {
  /** The surface's semantic tone. `glass` (default) is the tinted neutral
   * material; `primary` an ink pane; `destructive` a tint of failure. */
  tone?: "glass" | "primary" | "destructive";
  /** Used only on the fallback path; defaults from `tone`. */
  variant?: ButtonVariant;
  /** The platform material; `regular` (default) or `clear` (controlled
   * backdrop only). */
  material?: LiquidMaterial;
  /** A capsule (default, `R.pill`) or the theme's control radius. */
  shape?: LiquidShape;
  /** Overrides the tone's tint colour; accepts a token value. */
  tint?: string;
  /** Lets the native material react to presses (default true). Ignored by a
   * material tier that has no interactive glass. */
  interactive?: boolean;
  /** `"off"` forces the Solid Glass fallback regardless of the host (GPUI and
   * other embedding hosts pass it). */
  glass?: "auto" | "off";
  /** Web only; `"off"` by default. Native material tiers never read it. */
  webGlass?: WebLiquidMode;
}

/**
 * A Liquid Glass button: the platform's native material on iOS 26+ / macOS
 * 26+ (with the native press swell on iOS 26 and macOS 27+), and the existing
 * Solid Glass `Button` everywhere else — including Android at every API level
 * in nsh 0.11.1 (longbridge/nsh issue 8715) — and when `glass="off"`. Labels, icons, loading, disabled, selected, tooltip,
 * accessibility and press behaviour match `Button`.
 *
 * An icon-only button needs `accessibilityLabel` (or `label`); the icon is
 * decorative otherwise.
 *
 * @example
 * <LiquidButton label="Share" icon="share-2" onPress={share} />
 * <LiquidButton icon="ellipsis" accessibilityLabel="More" glass="off" />
 */
export function LiquidButton(props: LiquidButtonProps) {
  const size = props.size ?? "md";
  const tone = props.tone ?? "glass";
  const material = props.material ?? "regular";
  const shape = props.shape ?? "capsule";
  const tier = liquidTier({
    webGlass: props.webGlass,
    glass: props.glass,
    terminal: platform.idiom === "terminal",
  });
  if (tier === "fallback") {
    return (
      <Button
        label={props.label}
        children={props.children}
        leading={props.leading}
        icon={props.icon}
        iconRight={props.iconRight}
        trailing={props.trailing}
        tooltip={props.tooltip}
        variant={props.variant ?? fallbackVariant(tone)}
        size={size}
        shape={shape === "capsule" ? "pill" : "control"}
        loading={props.loading}
        disabled={props.disabled}
        selected={props.selected}
        fullWidth={props.fullWidth}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityHint={props.accessibilityHint}
        onPress={props.onPress}
        style={props.style}
        testID={props.testID}
      />
    );
  }

  const metrics = LIQUID_METRICS[size];
  const ink = () => (props.selected ? token("foreground") : liquidInk(tone));
  const isBusy = () => Boolean(props.loading);
  // The same per-end optical padding as `Button`: a capsule maps to the pill
  // geometry (`height / 2` cap), `rounded` to the control geometry (11 pt).
  const geometryShape = (): ButtonShape => (shape === "capsule" ? "pill" : "control");
  const endPad = () => {
    const content = buttonContentHeight(metrics.fontSize, metrics.icon);
    const left = buttonLeftEnd({
      leading: hasButtonSlot(props.leading),
      icon: hasButtonSlot(props.icon),
      loading: isBusy(),
      label: hasButtonSlot(props.label),
      children: hasButtonSlot(props.children),
    });
    const right = buttonRightEnd({
      trailing: hasButtonSlot(props.trailing),
      iconRight: hasButtonSlot(props.iconRight),
      label: hasButtonSlot(props.label),
      children: hasButtonSlot(props.children),
    });
    return {
      paddingLeft: buttonEndPadding(geometryShape(), left, metrics.height, metrics.paddingHorizontal, content, metrics.icon),
      paddingRight: buttonEndPadding(geometryShape(), right, metrics.height, metrics.paddingHorizontal, content, metrics.icon),
    };
  };
  const iconTestID = (slot: string) => (props.testID ? `${props.testID}-${slot}` : undefined);
  const isInteractive = tier === "interactive" && props.interactive !== false;
  const surface = () =>
    liquidButtonControl({
      tier,
      material,
      shape,
      tone,
      tint: props.tint,
      interactive: props.interactive,
      disabled: Boolean(props.disabled),
      selected: props.selected,
    });
  const hover = (): ViewStyle | undefined => (isInteractive ? undefined : { opacity: 0.94, ...motion(MOTION.base, MOTION.ease, "opacity") });
  const active = (): ViewStyle | undefined => (isInteractive ? undefined : liquidPress());

  return (
    <BaseButton
      testID={props.testID}
      disabled={props.disabled}
      selected={props.selected}
      busy={props.loading}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityHint={props.accessibilityHint}
      tooltip={props.tooltip ? glassTooltipBubble({ content: props.tooltip, accessibilityLabel: props.tooltip }) : undefined}
      onPress={() => {
        if (props.loading) return;
        props.onPress?.();
      }}
      hoverStyle={hover()}
      activeStyle={active()}
      disabledStyle={{ opacity: 0.42 }}
      focusVisibleStyle={liquidFocusRing()}
      style={[
        surface(),
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: metrics.gap,
          height: metrics.height,
          ...endPad(),
          ...(props.fullWidth ? { width: "100%" } : {}),
        },
        props.style ?? {},
      ]}
    >
      <If when={liquidRimmed(tier)}>
        <LiquidRim radius={liquidRadius(shape)} tone={tone} />
      </If>
      {props.leading}
      <If when={isBusy()}>
        <Spinner size={size} tint={ink()} decorative />
      </If>
      <If when={!isBusy() && hasButtonSlot(props.icon)}>
        <IconSlot icon={props.icon as ButtonIcon} size={metrics.icon} tint={ink()} testID={iconTestID("icon")} />
      </If>
      <If when={Boolean(props.label)}>
        <Text style={{ fontSize: metrics.fontSize, fontWeight: "500", color: ink() }}>{props.label ?? ""}</Text>
      </If>
      {props.children}
      <If when={hasButtonSlot(props.iconRight)}>
        <IconSlot icon={props.iconRight as ButtonIcon} size={metrics.icon} tint={ink()} testID={iconTestID("icon-right")} />
      </If>
      {props.trailing}
    </BaseButton>
  );
}

// ---------------------------------------------------------------------------
// The menu
// ---------------------------------------------------------------------------

/** One liquid menu row: the same slots as the dropdown kit's row. */
function LiquidMenuRow(props: { item: MenuAction }) {
  const item = props.item;
  return (
    <>
      <If when={item.separatorBefore}>
        <MenuSeparator style={{ height: 1, marginVertical: 4, marginHorizontal: 4, backgroundColor: token("border") }} />
      </If>
      <MenuItem
        disabled={item.disabled}
        destructive={item.destructive}
        checked={item.checked}
        onSelect={item.onSelect}
        accessibilityLabel={item.label}
        hoverStyle={{ backgroundColor: token("hover"), ...motion(MOTION.base, MOTION.ease, "backgroundColor") }}
        activeStyle={{ opacity: 0.72 }}
        focusStyle={{ backgroundColor: token("hover"), ...motion(MOTION.base, MOTION.ease, "backgroundColor") }}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 9,
          height: 32,
          paddingHorizontal: 8,
          ...corners(concentric(R.card, 5)),
          opacity: item.disabled ? 0.38 : 1,
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
        }}
      >
        <View style={{ width: 16, alignItems: "center", justifyContent: "center" }}>
          <If when={Boolean(item.checked)}>
            <Icon name="check" size={13} stroke={2.6} tint={token("popover-foreground")} />
          </If>
          <If when={!item.checked && Boolean(item.icon)}>
            <Icon name={item.icon ?? "circle-check"} size={15} tint={item.destructive ? toneInk("destructive") : token("muted-foreground")} />
          </If>
        </View>
        <Text style={{ flex: 1, fontSize: 13, color: item.destructive ? toneInk("destructive") : token("popover-foreground") }}>{item.label}</Text>
        <If when={Boolean(item.shortcut)}>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{item.shortcut ?? ""}</Text>
        </If>
      </MenuItem>
    </>
  );
}

export interface LiquidMenuProps {
  /** What opens the menu. It keeps its own role, presses and look. */
  trigger: JSX.Element;
  /** The rows; omit and pass `children` to draw custom `MenuItem`s. */
  items?: MenuAction[];
  children?: JSX.Element;
  /** Controlled open, with `onOpenChange`. Omit both to let the menu own it. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  placement?: OverlayPlacement;
  align?: OverlayAlign;
  /** The gap the popup grows across; 12 by default. */
  offset?: number;
  material?: LiquidMaterial;
  /** Scales/translates the popup from the trigger's edge (default true).
   * `false` keeps the ordinary popup origin. */
  expand?: boolean;
  glass?: "auto" | "off";
  webGlass?: WebLiquidMode;
  /** Extra style for the popup surface. */
  popupStyle?: ViewStyle;
  testID?: string;
}

/**
 * An expandable Liquid Glass menu. It is `nsh/base` `Menu` on a native tier,
 * so placement, dismissal, focus, type-ahead, Home/End, Enter and Escape stay
 * native; `expand` adds only a `transformOrigin` derived from the trigger's
 * edge. It has no neck/morph (nsh has none) and no custom keyboard.
 *
 * On a fallback tier it returns the existing Solid Glass `DropdownMenu` with
 * the same rows. `webGlass` is read on web only; `glass="off"` forces the
 * fallback everywhere.
 *
 * @example
 * <LiquidMenu
 *   trigger={<LiquidButton label="Actions" icon="ellipsis" />}
 *   items={[{ id: "rename", label: "Rename", onSelect: rename }]}
 * />
 */
export function LiquidMenu(props: LiquidMenuProps) {
  const tier = liquidTier({
    webGlass: props.webGlass,
    glass: props.glass,
    terminal: platform.idiom === "terminal",
  });
  if (tier === "fallback") {
    return (
      <DropdownMenu
        trigger={props.trigger}
        items={props.items}
        children={props.children}
        open={props.open}
        defaultOpen={props.defaultOpen}
        onOpenChange={props.onOpenChange}
        placement={props.placement}
        align={props.align}
        offset={props.offset ?? 12}
        popupStyle={props.popupStyle}
        testID={props.testID}
      />
    );
  }

  const expand = props.expand !== false;
  const frames = liquidPopupFrames();
  const popup = liquidPopover({
    tier,
    material: props.material,
    style: {
      minWidth: 232,
      padding: 5,
      ...(expand ? { transformOrigin: liquidMenuOrigin(props.placement, props.align) } : {}),
      ...(props.popupStyle ?? {}),
    },
  });
  return (
    <BaseMenu
      trigger={props.trigger}
      open={props.open ?? null}
      defaultOpen={props.defaultOpen}
      onOpenChange={(event) => props.onOpenChange?.(event.open)}
      placement={props.placement}
      align={props.align}
      offset={props.offset ?? 12}
      testID={props.testID}
      popupStyle={popup}
      popupStartingStyle={frames.start}
      popupEndingStyle={frames.end}
    >
      <If when={Boolean(props.items)}>
        <Each of={props.items ?? []}>{(item) => <LiquidMenuRow item={item()} />}</Each>
      </If>
      {props.children}
    </BaseMenu>
  );
}
