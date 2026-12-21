// Motion, one source for the whole layer.
//
// Upstream solid-glass.css animates colour and shadow at 150ms ease-out and
// floats a panel in over 220ms on cubic-bezier(0.22, 1, 0.36, 1); shadcn/ui's
// menus and popovers run 200ms. This module names those numbers once so pages,
// materials and controls speak the same timing, and gives the two helpers
// every rounded/inset pair and every popup needs.
//
// `motion()` follows the user's reduced-motion setting: with it on, the
// duration is 0, so a style transition lands at once (nsh applies transitions
// as written, unlike a Motion, which follows the setting itself).

import { reduceMotion, type ViewStyle } from "nsh";

/** The shared timings, in ms, and the curves they run on. */
export const MOTION = {
  /** No transition: a value placed at once. */
  none: 0,
  /** A state that only confirms a press: 120ms. */
  fast: 120,
  /** The upstream colour/shadow transition: 150ms ease-out. */
  base: 150,
  /** Menus, popovers, the focus edge: 200ms. */
  medium: 200,
  /** A page or a large pane: 240ms. */
  slow: 240,
  /** A rolling digit or a long counter (SmoothUI's NumberFlow): 300ms. */
  flow: 300,
  /** A route change's focus-in: 240ms (the page transition adds a little travel). */
  page: 240,
  /** HUD state entry/content-in: 220ms. */
  hud: 220,
  /** HUD geometry morph (capsule ↔ confirm card ↔ error bar): 280ms. */
  hudMorph: 280,
  /** HUD secondary panel entrance: 260ms. Exported vocabulary for a consumer's
   * HUD secondary panel; no P0 HUD primitive mounts such a panel yet. */
  hudPanel: 260,
  /** HUD idle presence: one breath cycle in ms (4.8s). Waveform's idle
   * envelope and bar cadence derive 2π / 4.8 s ≈ 1.309 rad/s from it. */
  breath: 4800,
  /** CSS's ease-out. */
  ease: "ease-out",
  /** CSS's ease-in-out. */
  easeInOut: "ease-in-out",
  /** SmoothUI's moving ease-in-out: slow to leave, quick through, slow to land. */
  move: "cubic-bezier(0.645, 0.045, 0.355, 1)",
  /** solid-glass's float-in curve (ease-out quint): the default for travel. */
  float: "cubic-bezier(0.22, 1, 0.36, 1)",
  /** A spring phase for `sharedTransition` / `animateLayout` (stiffness 380, damping 32). */
  spring: { type: "spring", stiffness: 380, damping: 32 } as const,
} as const;

/** A curve, as the style prop takes it. */
export type MotionEasing = NonNullable<ViewStyle["transitionTimingFunction"]>;

/** Whether nsh reports the user's reduced-motion setting in this realm. */
function lessMotion(): boolean {
  try {
    return reduceMotion();
  } catch {
    // Outside an app (a unit test or a module read): keep the authored timing.
    return false;
  }
}

/**
 * The transition fields of a style, over one duration, curve and property list.
 *
 * `property` is a CSS-shaped list: `"all"`, `"colors"`, `"opacity"`,
 * `"transform"`, `"boxShadow"`, `"filter"`, or several separated by commas.
 * nsh animates colours, opacity, transforms, shadows, the corner radius,
 * filters and clip/mask paths; layout properties change at once.
 *
 * ```ts
 * const style = { ...corners(R.control), ...control(), ...motion(MOTION.base) };
 * ```
 */
export function motion(duration: number = MOTION.base, easing: MotionEasing = MOTION.ease, property = "all") {
  return {
    transitionProperty: property,
    transitionDuration: lessMotion() ? 0 : duration,
    transitionTimingFunction: easing,
  };
}

/**
 * A nested corner radius concentric with its container: the inner radius is
 * the outer one less the inset between them, never negative.
 *
 * A 20 pt track with 3 pt padding holds a 14 pt thumb whose ring is 7:
 * `concentric(20 / 2, 3) === 7`. Use it anywhere a pane sits inside a pane.
 */
export function concentric(outerRadius: number, inset: number): number {
  return Math.max(0, outerRadius - inset);
}

/** The starting look of a popup: transparent, 95% and 4 pt down. */
export const POPUP_START = { opacity: 0, scale: 0.95, translate: [0, 4] as [number, number] };

/** The resting look of a popup. */
export const POPUP_END = { opacity: 1, scale: 1, translate: [0, 0] as [number, number] };

/** The exiting look of a popup: transparent, 97% and slightly up. */
export const POPUP_EXIT = { opacity: 0, scale: 0.97, translate: [0, 2] as [number, number] };

/**
 * The transition fields for an overlay's popup surface. Spread them into the
 * surface's `popupStyle`; pass `POPUP_START` as `popupStartingStyle` and
 * `POPUP_EXIT` as `popupEndingStyle` (or the matching `*Class` utilities).
 * nsh animates between them over 200ms on ease-out quint.
 *
 * ```tsx
 * <Popover
 *   popupStyle={{ ...popover(), ...popupMotion() }}
 *   popupStartingStyle={POPUP_START}
 *   popupEndingStyle={POPUP_EXIT}
 * />
 * ```
 */
export function popupMotion() {
  return motion(MOTION.medium, MOTION.float, "opacity, transform");
}

/**
 * The BlurIn/BlurOut style a pane uses when it appears or leaves: opacity,
 * a 14 pt blur and 14 pt of vertical travel with a 0.992 scale, resolved over
 * the page timing. `visible=false` is the starting (or ending) look.
 *
 * The page transition uses the same recipe in both directions; a sweep agent
 * can use it for a card or an inline panel that should resolve the same way.
 */
export function blurReveal(visible: boolean, distance = 14, duration = MOTION.page) {
  return {
    opacity: visible ? 1 : 0,
    filter: visible ? "blur(0px)" : `blur(${distance}px)`,
    translate: [0, visible ? 0 : distance] as [number, number],
    scale: visible ? 1 : 0.992,
    ...motion(duration, MOTION.float, "opacity, filter, transform"),
  };
}
