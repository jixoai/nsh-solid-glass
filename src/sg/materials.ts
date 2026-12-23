// Solid Glass, as native style objects.
//
// The original is one CSS theme (solid-glass.css, MIT, deeplethe/solid-glass).
// Its four rules carry over unchanged: the finish is at the edge, the pane is
// heavy rather than airy, depth is thickness, and there is one selected state.
// What changes is the delivery: nsh resolves styles natively, so each material
// is a function returning the style a shadcn component would have inherited
// from a selector. Call these inside render — they read theme tokens and follow
// a light/dark switch.

import { colorScheme, platform, token, type IOSProps, type MacOSProps, type OS, type ViewStyle, type WindowsProps } from "nsh";
import { MOTION, concentric, motion } from "./motion";
import { backdropBlurAvailable } from "./progressive-blur";

/** Corner radii, matching the theme's `radius` and `radius-control`. The
 * floating canvas is the shell's own outer pane: slightly larger than a card,
 * still continuous, and concentric with the panels nested inside it. */
export const R = { card: 14, control: 11, pill: 999, floating: 18 };

/** The gap between the full-window chrome and the floating content card, and
 * between the card and its optional panels: 12 pt on a desktop, 8 pt when the
 * window is compact. */
export const FLOATING_INSET = 12;
export const FLOATING_COMPACT_INSET = 8;
export const FLOATING_PANEL_GAP = 10;

/** The trailing gutter a scrollbar occupies, in points: the kit's 10 pt track
 * sits inside it (`right: 2`) and a native `Scroll` indicator (3–4 pt at 2 pt
 * from the edge) stays clear of it. Scroll content reserves this on its
 * trailing edge (`paddingRight`/`paddingEnd`) instead of running under the bar;
 * `ScrollArea` lays its own track out in this gutter beside the viewport. */
export const SCROLLBAR_GUTTER = 12;

/** The corner curve every Solid Glass radius uses: a superellipse whose
 * curvature eases into the edges (nsh draws it on iOS, Android, macOS, Linux
 * and Chromium web; Windows and GPUI fall back to circular corners of the
 * same radius). A pill stays a pill. Pages spread this with a material rather
 * than hard-coding it. */
export const cornerCurve = "continuous" as const;

/** Every rounded style in the app: the radius plus the superellipse curve,
 * in one spreadable object. Components use this in their own style object —
 * no rounded view inherits its curve from a parent. */
export const corners = (radius: number) => ({ borderRadius: radius, borderCurve: cornerCurve });

/** The two blur strengths of the theme. */
export const BLUR = { pane: "blur(26px) saturate(180%)", control: "blur(14px)" };

/** The HUD face's 30 pt backdrop blur: a near-opaque fill over a soft,
 * slightly saturated blur (design decisions and deviations:
 * `openspec/changes/feat-sg-hud-primitives/design.md`). No-blur backends never
 * draw it; they take the opaque fallback instead. */
export const HUD_BLUR = "blur(30px) saturate(168%)";

/** The HUD surface's default radius: the active capsule (26 pt; design in
 * `openspec/changes/feat-sg-hud-primitives/design.md`). A HUD may pass its
 * state's radius. */
const HUD_RADIUS = 26;

/** The shadow margin a HUD window reserves around the surface (12 pt): the
 * outer shadow layers of `hudSurface()` are sized so their conservative 3σ
 * Gaussian reach (`HUD_SHADOW_EXTENT`) fits inside this transparent inset.
 * CSS blur is a Gaussian (σ = blur / 2), so ~99.7% of its mass lies within 3σ;
 * the sub-percent residual tail beyond is clipped at the host window bounds.
 * `hudWindow()` in `window.ts` imports the same constant. */
export const HUD_SHADOW_MARGIN = 12;

/** The furthest 3σ reach of a `hudSurface()` outer shadow layer beyond the
 * face, in points: the largest `1.5 * blur + spread + |offset|` among the
 * outer layers (see `hudShadowExtent()`). This is a conservative Gaussian tail
 * bound (3σ), not an absolute pixel clip: the faint residual beyond 3σ is
 * clipped by the host at the window bounds. It must stay ≤
 * `HUD_SHADOW_MARGIN`; the contract gate and unit tests pin that. */
export const HUD_SHADOW_EXTENT = 12;

/** What `hudSurface()` and `hudBackdrop()` take: overrides for pure tests and
 * embedders. Omitted fields read the running platform inside render. */
export type HudSurfaceOptions = {
  /** The surface's continuous corner radius; 26 by default. */
  radius?: number;
  /** The host OS (`platform.os`); a GPUI/TUI host passes its own. */
  os?: OS;
  /** The host OS version (`platform.version`): iOS/macOS version or Android
   * API level (Android needs API 31+ for a backdrop blur). Windows reports
   * `"10.0"` on both Windows 10 and 11, so it cannot discriminate Windows 11's
   * per-view blur: a Windows 10 caller, a GPUI host or a host whose system blur
   * is unavailable passes `opaque: true` / `nativeGlass: false`. */
  version?: string;
  /** A terminal draws cells, not glass: forces the opaque fallback. */
  terminal?: boolean;
  /** `false` forces the opaque fallback (the GPUI/embed escape hatch, like
   * the shells' `nativeGlass={false}`). */
  nativeGlass?: boolean;
  /** Render the opaque fallback (reduce-transparency mode and no-blur hosts). */
  opaque?: boolean;
};

/** The host OS without failing outside a mounted app (a unit test reading a
 * material recipe): an unreadable host falls back to `"web"`. */
function hostOs(given?: OS): OS {
  if (given) return given;
  try {
    return platform.os;
  } catch {
    return "web";
  }
}

/** Whether the host is a terminal (cells, no glass): an unreadable host
 * outside a mounted app says no. */
function hostTerminal(given?: boolean): boolean {
  if (given !== undefined) return given;
  try {
    return platform.idiom === "terminal";
  } catch {
    return false;
  }
}

/** The host OS version without failing outside a mounted app; an unreadable
 * host returns `""` (Android then conservatively takes the opaque fallback). */
function hostVersion(given?: string): string {
  if (given !== undefined) return given;
  try {
    return platform.version;
  } catch {
    return "";
  }
}

/** The leading numeric part of an OS/API version string, or 0 when unreadable. */
function majorVersion(version: string | undefined): number {
  const major = Number.parseInt((version ?? "").split(".")[0] ?? "", 10);
  return Number.isFinite(major) && major > 0 ? major : 0;
}

/** Whether the HUD face can draw a backdrop blur: Linux/GTK draws none, a
 * terminal draws cells, Android draws a system blur material only from API 31
 * (Android 12+), and `nativeGlass: false`/`opaque: true` force the readable
 * fallback. The Linux/terminal baseline is shared with
 * `backdropBlurAvailable()` from `progressive-blur.tsx` when the live host is
 * read; explicit `os`/`terminal` options stay pure for tests and embedders.
 * Windows 10/11 both report `"10.0"`, so the Windows 10 case is an explicit
 * caller opt-out (`opaque`/`nativeGlass: false`); GPUI embeds pass
 * `nativeGlass: false` because they draw no filters either. */
function hudBlurAvailable(opts: HudSurfaceOptions, os: OS): boolean {
  if (opts.nativeGlass === false || opts.opaque) return false;
  if (opts.os === undefined && opts.terminal === undefined) {
    // Live host: share the progressive-blur baseline (Linux/GTK and terminals
    // draw no backdrop filter). Pure option overrides stay deterministic.
    try {
      if (!backdropBlurAvailable()) return false;
    } catch {
      // Outside a mounted host: keep the authored geometry.
    }
  } else if (hostTerminal(opts.terminal) || os === "linux") {
    return false;
  }
  // Android needs API 31+ (Android 12+): backdropBlurAvailable() is OS/idiom
  // only and has no version input, so the API level check stays explicit here.
  if (os === "android" && majorVersion(hostVersion(opts.version)) < 31) return false;
  return true;
}

/** Whether the host has a native HUD material band (macOS `hudWindow`,
 * Windows transparent-window blur, or the iOS material). */
function hudNativeMode(opts: HudSurfaceOptions, os: OS): boolean {
  if (opts.opaque || opts.nativeGlass === false || hostTerminal(opts.terminal)) return false;
  return os === "macos" || os === "windows" || os === "ios";
}

/** The outer shadow layers of `hudSurface()`, as `{ x, y, blur, spread }`
 * tuples: the conservative reach of a layer is `1.5 * blur + spread + |offset|`
 * beyond the face (CSS blur radius 2σ, so 1.5 × blur is its 3σ Gaussian tail
 * bound; `spread` is signed, negative values pull the shadow in). The union of
 * the 3σ reaches stays inside `HUD_SHADOW_MARGIN` (12 pt) for the 12 pt
 * transparent window inset; the sub-0.3% Gaussian mass beyond 3σ is clipped at
 * the host window bounds. The layers are deliberately tighter than
 * `pane()`/`popover()` (and tighter than the prototype's `0 20px 52px -20px`,
 * nominal reach 26 pt and 3σ reach 78 pt) because a floating HUD owns only
 * 12 pt around its face. */
export const HUD_SHADOW_LAYERS = [
  { x: 0, y: 1, blur: 2, spread: 0 },
  { x: 0, y: 2, blur: 10, spread: -5 },
  { x: 0, y: 1, blur: 6, spread: -2 },
] as const;

/** Conservative 3σ reach of one outer shadow layer in points
 * (`1.5 * blur + spread + |offset|`, CSS keeps `spread` signed; CSS blur's
 * Gaussian σ is blur / 2): 99.7% of the blur mass lies within this bound and
 * the faint residual beyond is clipped at the host window bounds, so it is a
 * conservative containment bound rather than an absolute pixel edge. */
export function shadowLayerReach(layer: { x: number; y: number; blur: number; spread: number }): number {
  return Math.max(0, 1.5 * layer.blur + layer.spread + Math.abs(layer.x), 1.5 * layer.blur + layer.spread + Math.abs(layer.y));
}

/** The furthest 3σ reach any `hudSurface()` shadow layer extends beyond the face. */
export function hudShadowExtent(layers: readonly { x: number; y: number; blur: number; spread: number }[] = HUD_SHADOW_LAYERS): number {
  return layers.reduce((max, layer) => Math.max(max, shadowLayerReach(layer)), 0);
}

/** One outer shadow layer as CSS offsets (`0 Ypx Bpx Spx`, the spread omitted
 * when it is zero). */
function shadowLayerStyle(layer: { x: number; y: number; blur: number; spread: number }): string {
  const x = Number.isFinite(layer.x) ? layer.x : 0;
  const y = Number.isFinite(layer.y) ? layer.y : 0;
  const blur = Math.max(0, Number.isFinite(layer.blur) ? layer.blur : 0);
  const spread = Number.isFinite(layer.spread) ? layer.spread : 0;
  return `${x}px ${y}px ${blur}px${spread === 0 ? "" : ` ${spread}px`}`;
}

/**
 * The HUD face: a near-opaque `hud-fill` pane with the Solid Glass finish at
 * the edge (`hud-edge` 1px outline, glass rim/inner/contact/shade/lift), 26 pt
 * continuous corners by default, and a 30 pt backdrop blur. The 99% light /
 * 92% dark fill keeps text ≥ 4.5:1 and marks ≥ 3:1 on the theme surfaces and
 * over the worst-case black/white desktop endpoints the contrast gate probes;
 * no translucent face can guarantee every possible wallpaper image, and the
 * opaque fallback covers no-blur/opaque hosts. The edge and soft shade still
 * read as a thick pane of glass.
 *
 * On a backend that draws no blur (Linux/GTK, a terminal, Android below API
 * 31, a Windows 10 host or a GPUI embed that passes `nativeGlass: false`, or
 * `opaque: true` for reduce-transparency) the face paints the opaque
 * `background` with `hud-fill` layered over it and no `backdropFilter`;
 * nothing pretends a blur exists there. Spread `hudBackdrop()` beside this
 * style for the platform material band.
 *
 * The outer shadow layers are sized so their conservative 3σ Gaussian reach
 * (`HUD_SHADOW_EXTENT` 12 pt) fits the 12 pt transparent margin
 * `hudWindow()` reserves; the faint <0.3% tail beyond 3σ is clipped at the
 * host window bounds.
 */
export const hudSurface = (opts: HudSurfaceOptions = {}): ViewStyle => {
  const os = hostOs(opts.os);
  const blur = hudBlurAvailable(opts, os);
  const radius = Number.isFinite(opts.radius) ? Math.max(0, opts.radius as number) : HUD_RADIUS;
  const [contact, shade, lift] = HUD_SHADOW_LAYERS;
  return {
    backgroundColor: token("hud-fill"),
    ...(blur
      ? { backdropFilter: HUD_BLUR }
      : { backgroundColor: token("background"), backgroundImage: `linear-gradient(${token("hud-fill")}, ${token("hud-fill")})` }),
    ...corners(radius),
    boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 0 0 1px ${token("glass-inner")}, 0 0 0 1px ${token("hud-edge")}, ${shadowLayerStyle(contact)} ${token("glass-contact")}, ${shadowLayerStyle(shade)} ${token("glass-shade")}, ${shadowLayerStyle(lift)} ${token("glass-lift")}`,
    ...motion(MOTION.hudMorph, MOTION.ease, "backgroundColor, boxShadow"),
  } as ViewStyle;
};

/**
 * The platform material band for a HUD surface: spread it onto the same View
 * as `hudSurface()`. macOS gets `hudWindow` vibrancy with `behindWindow`
 * blending (the transparent window lets the desktop material show through the
 * near-opaque face); Windows gets the transparent window's per-view `blur`
 * (never the window-level Mica backdrop — that is opaque and belongs to full
 * windows, not a floating HUD); iOS gets the regular system material paired
 * with the positive blur radius `hudSurface()` sets. Linux, terminals,
 * `nativeGlass: false` and `opaque: true` get no host props: only the opaque
 * fallback face is drawn. Android has no host HUD material band in any API
 * level (its backdrop blur from API 31 is the surface's `backdropFilter`).
 */
export const hudBackdrop = (opts: HudSurfaceOptions = {}): { macos?: MacOSProps; windows?: WindowsProps; ios?: IOSProps } => {
  const os = hostOs(opts.os);
  if (!hudNativeMode(opts, os)) return {};
  if (os === "macos") return { macos: { backdrop: { material: "hudWindow", blending: "behindWindow" } } };
  if (os === "windows") return { windows: { backdrop: { material: "blur" } } };
  return { ios: { backdropMaterial: "regular" } };
};

/** A card: the rim on top, the hairline all round, the shadow below. */
export const pane = () => ({
  backgroundColor: token("card"),
  backdropFilter: BLUR.pane,
  ...corners(R.card),
  boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 0 0 1px ${token("glass-inner")}, 0 0 0 1px ${token("glass-edge")}, 0 1px 2px ${token("glass-contact")}, 0 12px 32px -14px ${token("glass-shade")}`,
  ...motion(MOTION.slow, MOTION.ease, "backgroundColor, boxShadow"),
});

/** The thinnest pane: a column a page is laid out in. */
export const panel = () => ({
  backgroundColor: token("panel"),
  backdropFilter: BLUR.pane,
  ...corners(R.card),
  boxShadow: `inset 0 1px 0 ${token("glass-rim")}, 0 0 0 1px ${token("glass-edge")}, 0 1px 2px ${token("glass-contact")}`,
  ...motion(MOTION.slow, MOTION.ease, "backgroundColor, boxShadow"),
});

/** The SmallWindow root pane's finish: the Solid Glass edge recipe at the
 * 18 pt continuous window radius (rim, inner hairline, under-rim, outer edge,
 * contact, shade/lift) and the shared colour/shadow transition. The platform
 * ground fill (wash/blur/glassEffect or the opaque fallback) stays with the
 * caller (`smallWindowWash()`/`smallWindowTint()` in `small-window.tsx`). */
export const smallWindowFrameSurface = () => ({
  ...corners(R.floating),
  boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 0 0 1px ${token("glass-inner")}, inset 0 -1px 0 ${token("popover-under")}, 0 0 0 1px ${token("popover-edge")}, 0 1px 2px ${token("glass-contact")}, 0 24px 60px -18px ${token("glass-shade")}, 0 6px 16px -6px ${token("glass-lift")}`,
  ...motion(MOTION.slow, MOTION.ease, "backgroundColor, boxShadow"),
});

/** The SmallWindow face card's finish: the opaque lifted face (`background`,
 * lifted toward `glass-rim` in light; plain `background` in dark) at the
 * radius concentric with the window frame (`concentric(R.floating, inset)`),
 * with rim/inner/edge/contact at the edge. `inset` is the gap between the
 * window frame and the face card (4 pt); `dark` overrides the live scheme. */
export const smallWindowFaceSurface = (inset = 4, dark?: boolean) => {
  let isDark = dark;
  if (isDark === undefined) {
    try {
      isDark = colorScheme() === "dark";
    } catch {
      isDark = false;
    }
  }
  const lift = `color-mix(in oklab, ${token("background")} 65%, ${token("glass-rim")})`;
  return {
    backgroundColor: token("background"),
    backgroundImage: isDark ? undefined : `linear-gradient(${lift}, ${lift})`,
    ...corners(concentric(R.floating, inset)),
    boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 0 0 1px ${token("glass-inner")}, 0 0 0 1px ${token("glass-edge")}, 0 1px 2px ${token("glass-contact")}`,
    ...motion(MOTION.slow, MOTION.ease, "backgroundColor, boxShadow"),
  };
};

/** The thickest pane: menus, popovers and dialogs, lifted further off the page. */
export const popover = () => ({
  backgroundColor: token("popover"),
  backdropFilter: BLUR.pane,
  ...corners(R.card),
  boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 -1px 0 ${token("popover-under")}, 0 0 0 1px ${token("popover-edge")}, 0 24px 60px -18px ${token("glass-shade")}, 0 6px 16px -6px ${token("glass-lift")}`,
  ...motion(MOTION.slow, MOTION.ease, "backgroundColor, boxShadow"),
});

/** The floating content face: one large card inset from the chrome. It is
 * deliberately heavier than a `pane` — the opaque theme background sits under
 * the card tint, so a page stays readable while the corners, edge light and
 * soft shade read as a thick pane of glass lifted off the window. */
export const floatingSurface = () => ({
  backgroundColor: token("background"),
  backgroundImage: `linear-gradient(${token("card")}, ${token("card")})`,
  backdropFilter: BLUR.pane,
  ...corners(R.floating),
  boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 0 0 1px ${token("glass-inner")}, 0 0 0 1px ${token("glass-edge")}, 0 2px 4px ${token("glass-contact")}, 0 24px 60px -18px ${token("glass-shade")}, 0 8px 24px -10px ${token("glass-lift")}`,
  ...motion(MOTION.slow, MOTION.ease, "backgroundColor, boxShadow"),
});

/** The full-window chrome behind the floating card. On a backend with no
 * system material this is a token tint (about 78% background) plus the pane
 * blur; `opaque` paints the background solid instead, for Linux/GTK, GPUI and
 * a terminal, where a transparent window or backdrop blur would be a lie. */
export const floatingChrome = (opaque = false) =>
  opaque
    ? {
        backgroundColor: token("background"),
        ...motion(MOTION.slow, MOTION.ease, "backgroundColor"),
      }
    : {
        backgroundColor: `color-mix(in oklab, ${token("background")} 78%, transparent)`,
        backdropFilter: BLUR.pane,
        ...motion(MOTION.slow, MOTION.ease, "backgroundColor"),
      };

/** The full-window chrome over a window's own system backdrop — Windows 11
 * Mica, where `nsh.json.window` sets `"backdrop": "window"` with
 * `"transparent": false` and the system paints the material behind the whole
 * client area. A 40% `background` wash keeps text readable while the material
 * still tints the chrome; no per-view host-backdrop blur is added, so the
 * window material is not replaced by a see-through blur. The floating card
 * keeps its opaque `floatingSurface()` fill for the page. */
export const floatingWindowChrome = () => ({
  backgroundColor: `color-mix(in oklab, ${token("background")} 40%, transparent)`,
  ...motion(MOTION.slow, MOTION.ease, "backgroundColor"),
});

/** An optional panel inside the floating card: the panel fill, a border
 * hairline and a radius concentric with the card it sits in. */
export const floatingPanel = () => ({
  ...panel(),
  ...corners(concentric(R.floating, FLOATING_PANEL_GAP)),
  boxShadow: `inset 0 1px 0 ${token("glass-rim")}, 0 0 0 1px ${token("border")}`,
});

/** A small thing made of clear glass: a glass button, a message bubble. */
export const control = () => ({
  backgroundColor: token("glass-control"),
  backdropFilter: BLUR.control,
  ...corners(R.control),
  boxShadow: `inset 0 1px 0 ${token("glass-rim")}, 0 0 0 1px ${token("glass-edge")}, 0 1px 2px ${token("glass-contact")}`,
  ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
});

/** A bar that content scrolls under: enough surface to stay legible, enough
 * blur to read as glass. `panel`'s 4.5% dark fill lets the blurred text
 * through and the bar looks flat; this is the bar's own thickness. */
export const barSurface = (edge: "bottom" | "top" = "bottom") => ({
  backgroundColor: `color-mix(in oklab, ${token("background")} 84%, transparent)`,
  backdropFilter: BLUR.pane,
  boxShadow:
    edge === "bottom"
      ? `inset 0 1px 0 ${token("glass-rim")}, inset 0 -1px 0 ${token("border")}`
      : `inset 0 -1px 0 ${token("glass-rim")}, inset 0 1px 0 ${token("border")}`,
  ...motion(MOTION.slow, MOTION.ease, "backgroundColor, boxShadow"),
});

/** A field: a pane of clear glass to type on. */
export const field = () => ({
  backgroundColor: token("field"),
  backdropFilter: BLUR.control,
  ...corners(R.control),
  boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("field-edge")}, 0 1px 2px ${token("glass-contact")}`,
  ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
});

/** The button that asks to be pressed: a solid pane the colour of the ink. */
export const primary = () => ({
  backgroundColor: token("primary").slice(0, 7) + "e0",
  backdropFilter: BLUR.control,
  ...corners(R.control),
  boxShadow: `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}, inset 0 0 0 1px ${token("primary-inner")}, 0 1px 2px ${token("glass-contact")}, 0 8px 18px -9px ${token("glass-shade")}`,
  ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
});

/** A pressed pane sits down on the page: the shadow under it goes. */
export const primaryDown = () => ({
  boxShadow: `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}, inset 0 0 0 1px ${token("primary-inner")}, 0 1px 1px ${token("glass-contact")}`,
  ...motion(MOTION.base, MOTION.ease, "boxShadow"),
});

/** A small tile of ink: a switch that is on, a filled progress bar, a ticked box. */
export const ink = () => ({
  backgroundColor: token("primary").slice(0, 7) + "e0",
  boxShadow: `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}`,
  ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
});

/** A groove a knob runs in: shaded under its upper lip, lit along its lower one. */
export const well = () => ({
  backgroundColor: token("field"),
  boxShadow: `inset 0 1px 2px ${token("well-shade")}, 0 1px 0 ${token("well-rim")}`,
  ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
});

/** The knob — a switch's thumb, a slider's: the brightest pane there is. */
export const knob = () => ({
  backgroundColor: token("knob"),
  boxShadow: `0 1px 2px ${token("knob-shade")}`,
  ...motion(MOTION.base, MOTION.float, "transform, boxShadow"),
});

/** The one selected state: the same small pane of clear glass everywhere. */
export const selected = () => ({
  backgroundColor: `color-mix(in oklab, ${token("glass-state")} 94%, ${token("foreground")} 6%)`,
  boxShadow: `inset 0 1px 0 ${token("glass-state-rim")}, inset 0 0 0 1px color-mix(in oklab, ${token("foreground")} 16%, transparent), 0 1px 2px ${token("glass-contact")}`,
  ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
});

/** The fill under the pointer. */
export const hovered = () => ({ backgroundColor: token("hover"), ...motion(MOTION.base, MOTION.ease, "backgroundColor") });

/** A press that only dims, for text and icon buttons. */
export const pressed = { opacity: 0.72 };

/** The tones whose raw token is an ink on a same-hue tint: success, warning
 * (`status-interrupted`), failure, brand, the running status and the HUD
 * signal (a 3:1 mark colour, mixed toward the foreground like the others so it
 * can carry text too). */
const TONE_TOKEN = {
  success: "success",
  warning: "status-interrupted",
  destructive: "destructive",
  brand: "brand",
  running: "status-running",
  signal: "signal",
} as const;

export type SemanticTone = keyof typeof TONE_TOKEN;

/** The theme token behind a semantic tone. */
export const toneToken = (tone: SemanticTone) => token(TONE_TOKEN[tone]);

/** How much of a tone survives in readable ink; the rest is foreground. The
 * 40/60 mix keeps the hue recognisable while clearing WCAG AA in both colour
 * schemes (verified by scripts/check-contrast.mjs). */
const TONE_INK_SHARE = 40;

/** Readable ink for a tone on its tint: 60% foreground pulls the tone toward
 * the theme's text colour, so light/dark follow the theme automatically. The
 * same recipe gives brand and running marks their hue while clearing WCAG AA. */
export const toneInk = (tone: SemanticTone) =>
  `color-mix(in oklab, ${toneToken(tone)} ${TONE_INK_SHARE}%, ${token("foreground")} ${100 - TONE_INK_SHARE}%)`;

/** A badge: ink (default), clear glass (secondary) or an empty frame (outline). */
export const badge = (tone: "default" | "secondary" | "outline" | "destructive" = "secondary") => {
  const base = { ...corners(R.pill), paddingHorizontal: 10, paddingVertical: 3, ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow") };
  if (tone === "default") return { ...base, ...ink() };
  if (tone === "outline") return { ...base, boxShadow: `inset 0 1px 0 ${token("glass-control-rim")}, inset 0 0 0 1px ${token("border")}` };
  if (tone === "destructive")
    return {
      ...base,
      backgroundColor: `color-mix(in oklch, ${token("destructive")} 12%, transparent)`,
      boxShadow: `inset 0 1px 0 color-mix(in oklch, ${token("destructive")} 28%, transparent), inset 0 0 0 1px color-mix(in oklch, ${token("destructive")} 16%, transparent)`,
    };
  return { ...base, backgroundColor: token("secondary"), boxShadow: `inset 0 1px 0 ${token("glass-control-rim")}, inset 0 0 0 1px ${token("glass-edge")}` };
};

/** Text roles, so pages never hard-code a colour. */
export const text = {
  title: () => token("foreground"),
  body: () => token("foreground"),
  muted: () => token("muted-foreground"),
  faint: () => token("muted-foreground"),
  accent: () => toneInk("brand"),
};
