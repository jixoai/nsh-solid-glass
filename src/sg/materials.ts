// Solid Glass, as native style objects.
//
// The original is one CSS theme (solid-glass.css, MIT, deeplethe/solid-glass).
// Its four rules carry over unchanged: the finish is at the edge, the pane is
// heavy rather than airy, depth is thickness, and there is one selected state.
// What changes is the delivery: nsh resolves styles natively, so each material
// is a function returning the style a shadcn component would have inherited
// from a selector. Call these inside render — they read theme tokens and follow
// a light/dark switch.

import { token } from "nsh";
import { MOTION, concentric, motion } from "./motion";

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

/** The semantic tones whose raw token is an ink on a same-hue tint: success,
 * warning (`status-interrupted`), failure, brand and the running status. */
const TONE_TOKEN = {
  success: "success",
  warning: "status-interrupted",
  destructive: "destructive",
  brand: "brand",
  running: "status-running",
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
