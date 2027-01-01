// Window and width decisions for the shell, as pure functions.
//
// The shell asks these on every render: the window can be resized, moved
// between displays or entered full screen at any time, so every value is a
// function over the current `windowSize()` / `titleBar()` / `safeAreaInsets()`
// accessors rather than a constant read once. Keeping the arithmetic pure
// makes the breakpoints and bar heights testable without a host.

import { HUD_SHADOW_MARGIN } from "./materials";

/** The app's top row: the bar's own height off the desktops and in the
 * window options on them. */
export const APP_BAR_HEIGHT = 44;

/** One Windows caption button's width (minimize, maximize, close), in points:
 * Windows 11's own caption strip is 3 × 46 pt. */
export const WINDOW_CAPTION_BUTTON = 46;

/** The right-hand room the three caption buttons take: 138 pt. */
export const WINDOW_CAPTION_WIDTH = WINDOW_CAPTION_BUTTON * 3;

/** Whether the shell draws the three Windows caption buttons itself. */
export type WindowControlsDecision = {
  /** Windows desktop (not a terminal), the runtime reports no system caption
   * room (`nativeRight <= 0`), and the window is not full screen. */
  shown: boolean;
  /** The right inset the bar reserves: the system's room when it exists, the
   * app-drawn 138 pt when the app draws the buttons, else 0. */
  right: number;
};

/**
 * Whether a shell must draw the Windows caption buttons (minimize, maximize,
 * close) itself. In nsh 0.11.1 a transparent window (`nsh.json` `"transparent":
 * true`, needed for the glass materials) is frameless on Windows
 * (`Attrs::frameless()`), so nsh draws no caption buttons and `titleBar()`
 * reports zeros. Views marked `desktop={{ windowControl }}` are hit-tested by
 * the system as its own buttons and carry out the real window action, so the
 * shell draws them at the bar's right edge and reserves 138 pt. When the
 * window is framed (e.g. the opaque Mica path) `titleBar().right` is 138 and
 * the runtime's captions are kept; macOS/iOS/web/Linux/terminals draw nothing.
 */
export function appWindowControls(opts: {
  os: string;
  desktop: boolean;
  idiom: string;
  /** `titleBar().right` from `nsh/desktop` (0 off the desktops). */
  nativeRight: number;
  /** `windowState()?.mode === "fullScreen"` (full screen has no caption strip). */
  fullScreen?: boolean;
}): WindowControlsDecision {
  const nativeRight = Number.isFinite(opts.nativeRight) ? Math.max(0, opts.nativeRight) : 0;
  const shown = opts.os === "windows" && opts.desktop && opts.idiom !== "terminal" && nativeRight <= 0 && !opts.fullScreen;
  return { shown, right: shown ? WINDOW_CAPTION_WIDTH : nativeRight };
}

/** The rail at its widest, the icon-only rail, and the drawer's panel. */
export const RAIL_FULL_WIDTH = 232;
export const RAIL_ICON_WIDTH = 64;
export const RAIL_DRAWER_WIDTH = 264;

/** Below this the rail loses its labels; below the drawer threshold it
 * leaves the layout and becomes a drawer behind the menu button. */
export const RAIL_COMPACT_BREAKPOINT = 960;
export const RAIL_DRAWER_BREAKPOINT = 600;

/** The shell's bottom status dock. */
export const DOCK_HEIGHT = 34;

/** The height of the progressive ramp above the dock. */
export const DOCK_RAMP_HEIGHT = 16;

export type SizeClass = "compact" | "regular";
export type RailMode = "full" | "compact" | "drawer";

/**
 * Whether this OS has a system glass material a layout can hand its sidebar
 * to: macOS (`NSVisualEffectView`), Windows (the system's blur behind a
 * transparent window) and iOS (`UIBlurEffect`). Anywhere else — web, Linux/GTK,
 * Android, GPUI and other embedding hosts — no system material would show, so
 * the app must paint its own fill and blur to stay readable.
 *
 * The answer is over the OS name alone. A terminal on macOS still reports
 * `platform.os === "macos"` but draws cells, not a material: the layouts check
 * the terminal idiom before taking the native branch. A GPUI host reports its
 * host OS too, so it is not distinguishable here (the same boundary as
 * `nativeMode()` in `progressive-blur.tsx`).
 */
export function systemGlassAvailable(os: string): boolean {
  return os === "macos" || os === "windows" || os === "ios";
}

/**
 * How the rail is laid out at `width`. A compact size class means the
 * platform itself says there is little room, so it wins over the width
 * (an iPad in a narrow split view reports compact before 600 pt). Between
 * the two thresholds the rail keeps icons so every page stays one press
 * away; the user's pin only widens a rail the window has room for.
 */
export function railModeFor(width: number, sizeClass: SizeClass, pinned: boolean): RailMode {
  if (width < RAIL_DRAWER_BREAKPOINT || sizeClass === "compact") return "drawer";
  if (width < RAIL_COMPACT_BREAKPOINT) return "compact";
  return pinned ? "full" : "compact";
}

/** The rail's width in the layout; a drawer is not in the row at all. */
export function railWidthFor(mode: RailMode): number {
  if (mode === "full") return RAIL_FULL_WIDTH;
  if (mode === "compact") return RAIL_ICON_WIDTH;
  return 0;
}

/**
 * The app bar's height. On the desktops the native title bar reports its
 * own height (the `nsh.json` window's 44 pt, raised by the platform when
 * its controls need more); off them `TitleBar` is inert, so the app's
 * constant carries the bar and the safe-area top is added above it.
 */
export function windowBarHeight(desktop: boolean, nativeHeight: number, safeTop: number): number {
  if (desktop) return Math.max(APP_BAR_HEIGHT, nativeHeight);
  return APP_BAR_HEIGHT + Math.max(0, safeTop);
}

/** The room a sheet pane keeps clear at the window's top: when the panel
 * starts at the window's top edge (`topEdge`: fullscreen, top, left or right
 * — not a bottom panel, which sits at the bottom edge), the desktop title-bar
 * band (`windowBarHeight`: the runtime's `titleBar().height`, at least
 * `APP_BAR_HEIGHT`) because the platform's title-bar controls sit at y=0 over
 * the window layer and `safeAreaInsets()` reports 0 on macOS/Windows; off the
 * desktops the safe-area top (notch/status bar) and no band. The caller
 * passes `desktop: true` only for a real desktop OS (macOS, Windows, Linux;
 * web and terminals report `platform.desktop` true but have no native title
 * bar, so they pass `false`). A bottom panel or any panel whose top edge is
 * not at y=0 returns 0. `Sheet` adds the top to its body's own 20 pt padding. */
export function sheetWindowInset(opts: {
  desktop: boolean;
  /** `titleBar().height` from `nsh/desktop` (0 for web, terminals). */
  titleBarHeight: number;
  /** `safeAreaInsets().top`. */
  safeTop: number;
  /** The panel starts at the window's top edge: fullscreen, top, left or
   * right (`fullscreen || side !== "bottom"`). A bottom panel sits at the
   * bottom edge and keeps its own edge (0). */
  topEdge: boolean;
}): { top: number } {
  if (!opts.topEdge) return { top: 0 };
  const safe = Number.isFinite(opts.safeTop) ? Math.max(0, opts.safeTop) : 0;
  const native = Number.isFinite(opts.titleBarHeight) ? opts.titleBarHeight : 0;
  const desktopBand = opts.desktop ? windowBarHeight(true, native, 0) : 0;
  return { top: desktopBand + safe };
}

/** Where the system window controls sit, for readouts and manual insets:
 * `left` is macOS's traffic lights, `right` Windows/GTK buttons. */
export function titleBarRoom(
  desktop: boolean,
  native: { height: number; left: number; right: number },
  safeTop: number,
): { height: number; left: number; right: number } {
  if (!desktop) return { height: windowBarHeight(false, 0, safeTop), left: 0, right: 0 };
  return { height: windowBarHeight(true, native.height, 0), left: native.left, right: native.right };
}

/** The system-control room a toolbar pane reserves: the toolbar always ends at
 * the window's right edge, so it keeps the right room; it takes the left room
 * only when no sidebar pane owns the traffic lights. A bar pane that starts
 * past the left controls needs no left inset (the native `TitleBar` computes
 * this from where it is; this helper states the contract for tests and for
 * readouts). */
export function toolbarControlInset(
  room: { left: number; right: number },
  sidebarShown: boolean,
): { left: number; right: number } {
  return { left: sidebarShown ? 0 : Math.max(0, room.left), right: Math.max(0, room.right) };
}

/** Whether the native shell's toolbar carries the brand block. Since
 * `feat-sg-native-topbar-brand` (issue #214) the brand always lives in the
 * main toolbar row — every desktop sidebar mode (`full` included; the sidebar
 * `TitleBar` pane keeps only the collapse toggle and the `sidebarHeader` slot)
 * and the phone layout too — so the answer is `true` for every mode. The
 * signature and its legacy flags stay for existing callers and tests; they no
 * longer change the answer (a narrow bar shrinks the brand to the mark in the
 * skin, not here). */
export function nativeToolbarBrandShown(
  mode: "full" | "collapsed" | "drawer" | "mobile",
  _compactToolbar = false,
  _drawerOpen = false,
): boolean {
  return true; // every mode: the main toolbar row always carries the brand (mode kept in the signature)
}

/** The header brand block's full form: the natural width of mark + gap +
 * name/subtitle for the UnifiedShell sidebar control row (about 91 pt
 * headless, ~117 on a real host) — the only caller of the sidebar-pane fitting
 * since `feat-sg-native-topbar-brand` moved NativeShell's brand into the main
 * toolbar (the helper's default budget is that row's ~104 pt; UnifiedShell
 * passes `fullWidth: 117`). The fitting budget compares the pane's leftover
 * room against this. */
const SHELL_BRAND_FULL_WIDTH = 104;
/** The nominal room a `sidebarHeader` slot reserves beside the brand when
 * deciding whether the full block fits (its own control plus the row gap).
 * The slot container is shrinkable and clips its single line, so a slot wider
 * than this is ellipsized inside the pane's leftover room rather than painting
 * over the mark (`ShellBrandBlock` keeps the mark in a `flexShrink: 0` holder
 * and the sidebar brand wrapper stays shrinkable with the mark's width as
 * `minWidth`, while the slot container is `flexGrow: 1, flexShrink: 1,
 * flexBasis: "auto", minWidth: 0, overflow: "hidden"` — UnifiedShell's row;
 * NativeShell's sidebar pane no longer carries a brand or the fitting). */
const SHELL_BRAND_SLOT_WIDTH = 48;
/** The slack the fitting check keeps between the full block and the leftover. */
const SHELL_BRAND_FIT_SLACK = 4;

/**
 * How the sidebar pane's brand renders given the room the pane really has.
 * Used by UnifiedShell's sidebar control row (its own layout); NativeShell no
 * longer calls it since `feat-sg-native-topbar-brand` moved its brand into the
 * main toolbar (the sidebar `TitleBar` pane carries only the collapse toggle
 * and the `sidebarHeader` slot).
 *
 * On a real host the native `nsh/base` `TitleBar` adds automatic horizontal
 * padding equal to the part of the bar that overlaps the system window
 * controls (`title_bar_insets` in nsh-base: `max(area.left - left, 0)` at the
 * left edge): on macOS the traffic lights take `titleBar().left` (≈77 pt on
 * macOS 27.2) whenever the bar sits at the window's left edge. A 240 pt
 * UnifiedShell sidebar pane therefore loses that room before the app's own
 * content starts — after the toggle, padding and any `sidebarHeader` slot the
 * full brand block (mark + name + subtitle) no longer fits and its
 * name/subtitle would ellipsis-clip. Headless runs report `titleBar().left` 0
 * and add no such padding, so the same branch is driven through this pure
 * helper (tests pass `leftInset` 77 or 0 directly) and through the shell
 * fixtures' `nsh/desktop` stand-in.
 *
 * The answer is `"full"` when the pane's width minus the runtime's left inset,
 * the toggle, the pane's own padding/gaps and the nominal slot room can hold
 * `fullWidth` + slack; otherwise `"logo"` — the mark alone (20 pt
 * UnifiedShell), whose `ShellBrandBlock` holder is non-shrinking so it
 * always renders at full width while the toggle shrinks nothing, the brand
 * wrapper stays shrinkable so a long name ellipsizes inside the pane, and the
 * slot container takes the leftover room and clips it. A `"none"` brand mode
 * stays `"none"` and a narrow bar always shrinks to `"logo"`. Non-finite
 * measurements are treated as 0. This helper only chooses the form; the row's
 * shrink wiring is what keeps a long name inside the pane and a wide slot from
 * overlapping the mark or overflowing the pane.
 */
export function shellSidebarBrandForm(opts: {
  mode: "none" | "logo" | "full";
  narrow: boolean;
  paneWidth: number;
  toggleWidth: number;
  pad: number;
  leftInset: number;
  slot: boolean;
  fullWidth?: number;
}): "none" | "logo" | "full" {
  if (opts.mode === "none") return "none";
  if (opts.mode === "logo" || opts.narrow) return "logo";
  const width = Number.isFinite(opts.paneWidth) ? Math.max(0, opts.paneWidth) : 0;
  const toggle = Number.isFinite(opts.toggleWidth) ? Math.max(0, opts.toggleWidth) : 0;
  const pad = Number.isFinite(opts.pad) ? Math.max(0, opts.pad) : 0;
  const inset = Number.isFinite(opts.leftInset) ? Math.max(0, opts.leftInset) : 0;
  const slot = opts.slot ? SHELL_BRAND_SLOT_WIDTH : 0;
  const full = opts.fullWidth ?? SHELL_BRAND_FULL_WIDTH;
  const leftover = width - inset - toggle - pad - slot - SHELL_BRAND_FIT_SLACK;
  return leftover >= full ? "full" : "logo";
}

/** `top / right / bottom / left`, for the Layout page's readout. */
export function insetsLabel(insets: { top: number; right: number; bottom: number; left: number }): string {
  const n = (v: number) => `${Math.round(v)}`;
  return `${n(insets.top)} / ${n(insets.right)} / ${n(insets.bottom)} / ${n(insets.left)} pt`;
}

/** How much horizontal room page content gets at a rail mode. */
export function contentPaddingFor(mode: RailMode): number {
  return mode === "drawer" ? 16 : mode === "compact" ? 20 : 26;
}

/** Where a floating HUD anchors on its display. */
export type HudWindowAnchor = "bottom-center" | "bottom-right";

/** A rectangle in screen points. */
export type HudWindowRect = { x: number; y: number; width: number; height: number };

/** The display's usable area, either nsh's `Bounds` shape (`{ origin: { x, y },
 * size: { width, height } }`, as `Display.visibleBounds` reports it) or a flat
 * `{ x, y, width, height }` rectangle. */
export type HudWindowBounds = { origin: { x: number; y: number }; size: { width: number; height: number } } | HudWindowRect;

/** What `hudWindow()` lays out. All lengths are in points. */
export type HudWindowInput = {
  /** The surface's content size (e.g. 520 × 154 for the consent card). */
  size: { width: number; height: number };
  /** The display's usable area in screen coordinates: nsh `Display.visibleBounds`
   * (`Bounds` = `{ origin, size }`) or a flat `HudWindowRect`. */
  visibleBounds: HudWindowBounds;
  anchor?: HudWindowAnchor;
  /** Gap from the display's visible bottom edge to the surface, 24 by default
   * (a product may pass 44 on macOS / 52 on Windows). */
  inset?: number;
  /** Transparent margin around the surface reserved for its drop shadow, 12
   * by default (`HUD_SHADOW_MARGIN` imported from `materials.ts`).
   * `hudSurface()` sizes its outer shadow layers so their conservative 3σ
   * Gaussian reach (`HUD_SHADOW_EXTENT`) fits inside this margin; the faint
   * residual tail beyond 3σ is clipped at the window bounds. The window frame
   * includes the margin on all sides. */
  shadowMargin?: number;
};

/** Normalise nsh's `Bounds` (`origin`/`size`) or a flat rect to a rect, with
 * non-finite numbers falling back to 0 so a missing host value cannot turn the
 * whole layout into NaN. */
function boundsRect(bounds: HudWindowBounds): HudWindowRect {
  const b = bounds as {
    origin?: { x?: number; y?: number };
    size?: { width?: number; height?: number };
    x?: number;
    y?: number;
    width?: number;
    height?: number;
  };
  const pick = (value: number | undefined) => (Number.isFinite(value) ? (value as number) : 0);
  if (b && b.origin && b.size) return { x: pick(b.origin.x), y: pick(b.origin.y), width: pick(b.size.width), height: pick(b.size.height) };
  return { x: pick(b?.x), y: pick(b?.y), width: pick(b?.width), height: pick(b?.height) };
}

/** The outer HUD window frame, the surface inside it and whether clamping changed the fit. */
export type HudWindowLayout = {
  /** The window's bounds (surface + shadow margin, clamped inside `visibleBounds`). */
  bounds: HudWindowRect;
  /** The surface's frame in screen coordinates. */
  surface: HudWindowRect;
  /** The surface's frame inside the window (shadow margin offset). */
  surfaceFrame: HudWindowRect;
  /** Whether the frame had to shrink or shift to stay inside `visibleBounds`. */
  clamped: boolean;
};

const HUD_WINDOW_INSET = 24;

/**
 * The floating HUD window geometry, as a pure function: `visibleBounds` is
 * nsh's `Display.visibleBounds` (`Bounds` = `{ origin, size }`) or a flat
 * `HudWindowRect`. The window frame is the surface plus the transparent
 * `shadowMargin` on every side (`HUD_SHADOW_MARGIN`, 12 pt, imported from
 * `materials.ts`); `hudSurface()` sizes its outer shadow layers so their
 * conservative 3σ Gaussian reach fits this margin, and the host clips the faint
 * residual tail beyond 3σ at the window bounds. The surface's bottom edge sits
 * `inset` above the display's visible bottom (`bottom-center` is horizontally
 * centered, `bottom-right` keeps its right edge `inset` from the visible
 * right). When the window is larger than the visible bounds it shrinks to fit
 * (surface included); any position or size adjustment sets `clamped`.
 */
export function hudWindow(input: HudWindowInput): HudWindowLayout {
  const vb = boundsRect(input.visibleBounds);
  const margin = Math.max(0, Number.isFinite(input.shadowMargin ?? HUD_SHADOW_MARGIN) ? (input.shadowMargin ?? HUD_SHADOW_MARGIN) : HUD_SHADOW_MARGIN);
  const inset = Math.max(0, Number.isFinite(input.inset ?? HUD_WINDOW_INSET) ? (input.inset ?? HUD_WINDOW_INSET) : HUD_WINDOW_INSET);
  const rawWidth = Math.max(0, Number.isFinite(input.size.width) ? input.size.width : 0);
  const rawHeight = Math.max(0, Number.isFinite(input.size.height) ? input.size.height : 0);
  const desiredWidth = rawWidth + 2 * margin;
  const desiredHeight = rawHeight + 2 * margin;
  const windowWidth = Math.min(desiredWidth, Math.max(0, vb.width));
  const windowHeight = Math.min(desiredHeight, Math.max(0, vb.height));
  const surfaceWidth = Math.max(0, windowWidth - 2 * margin);
  const surfaceHeight = Math.max(0, windowHeight - 2 * margin);
  let clamped = windowWidth < desiredWidth || windowHeight < desiredHeight;
  // Anchor: the surface's bottom is `inset` above the visible bottom; the
  // window extends `margin` below the surface. The right anchor keeps the
  // surface's right edge `inset` from the visible right.
  const bottomRight = input.anchor === "bottom-right";
  let x = bottomRight
    ? vb.x + vb.width - inset - surfaceWidth - margin
    : vb.x + (vb.width - windowWidth) / 2;
  let y = vb.y + vb.height - inset - surfaceHeight - margin;
  const minX = vb.x;
  const maxX = vb.x + Math.max(0, vb.width - windowWidth);
  const minY = vb.y;
  const maxY = vb.y + Math.max(0, vb.height - windowHeight);
  const clampedX = Math.min(Math.max(x, minX), maxX);
  const clampedY = Math.min(Math.max(y, minY), maxY);
  if (clampedX !== x || clampedY !== y) clamped = true;
  x = clampedX;
  y = clampedY;
  const bounds: HudWindowRect = { x, y, width: windowWidth, height: windowHeight };
  const surface: HudWindowRect = { x: x + margin, y: y + margin, width: surfaceWidth, height: surfaceHeight };
  const surfaceFrame: HudWindowRect = { x: margin, y: margin, width: surfaceWidth, height: surfaceHeight };
  return { bounds, surface, surfaceFrame, clamped };
}
