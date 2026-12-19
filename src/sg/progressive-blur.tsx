// Progressive blur, the nsh 0.10 way: a stack of full-region Views whose
// `backdropFilter` radius doubles toward the strong edge, each masked in with a
// `maskImage` linear gradient (the official five-layer recipe from the nsh
// styling guide). A masked `backdropFilter` draws the blur alone, at its exact
// radius — no system material tint — on iOS and macOS; the web and Windows
// draw the same stack as CSS. Content scrolling under a header, a dock or an
// edge therefore softens gradually instead of at a hard line.
//
// Layers are ordered weakest first, strongest last. Layer k carries
// `blur(maxBlur / 2 ** (count - 1 - k))`; its mask is opaque from
// `(k + 1) / count` of the region to the strong edge, so the weakest layer
// reaches furthest in and the strongest stays on the edge. The overlapping
// alpha ramps add up to a smooth ramp.
//
// Platforms without a backdrop blur (Linux/GTK and GPUI; GPUI also drops
// `maskImage`) must not pretend: `mode: "fallback"` (or `fallbackRows`) paints
// one opaque `backgroundImage` tint that fades out from the same edge, so text
// over it stays readable. `nativeMode()` picks that fallback for Linux and
// terminals; an embedding host such as GPUI reports its host OS, so it passes
// `mode: "fallback"` itself. The ProgressiveBlur page has a live toggle.
//
// Reactivity: the component runs once, so everything that can change — the
// layer list, the direction, the mode — arrives as an accessor read inside a
// binding (`<Each of={…}>`). Each layer's id encodes the structural choices,
// so changing the layer count rebuilds the rows instead of trying to unset a
// style key; changing the radius only updates the style in place.

import { platform, token, type JSX, View } from "nsh";

/** The four linear edges. The blur is strongest on `top`, `bottom`, `left` or
 * `right` and clears toward the opposite edge. */
export type PBDirection = "top" | "bottom" | "left" | "right";

/** Native masked backdrop blur, or the opaque tint for platforms without one. */
export type PBMode = "blur" | "fallback";

/** How a layout's sidebar edge blur behaves: automatically only while the nav
 * overflows, always on, or not at all. */
export type SidebarBlur = "auto" | "always" | "off";

/** The measured state a sidebar edge decision reads. */
export type SidebarRampInput = {
  /** `auto` follows the overflow and scroll position; `always` shows both
   * ramps while there is content; `off` shows none. */
  mode: SidebarBlur;
  /** Whether the nav content overflows its viewport. Omitted: derived from
   * `contentHeight > viewportHeight + 1`, the 1 pt hysteresis. */
  overflow?: boolean;
  /** The nav's vertical scroll offset in points, clamped at zero. */
  offsetY: number;
  /** The measured height of the nav content. */
  contentHeight: number;
  /** The measured height of the nav viewport. */
  viewportHeight: number;
};

/** Which sidebar edge ramps are visible. Pure, so the decision is testable
 * without a renderer. */
export function sidebarRampFor(input: SidebarRampInput): { top: boolean; bottom: boolean } {
  if (input.mode === "off") return { top: false, bottom: false };
  // `always` is the consumer's explicit "draw the chrome" choice: no overflow
  // or scroll position required, only content to sit over.
  if (input.mode === "always") {
    const on = input.contentHeight > 0;
    return { top: on, bottom: on };
  }
  // Until both sides of the scroll are measured, the nav is treated as fitting
  // so no ramp flashes on the first frame.
  if (input.contentHeight <= 0 || input.viewportHeight <= 0) return { top: false, bottom: false };
  // 1 pt of slack: a nav exactly one point taller than its viewport fits.
  const overflow = input.overflow ?? input.contentHeight > input.viewportHeight + 1;
  if (!overflow) return { top: false, bottom: false };
  const offset = Math.max(0, input.offsetY);
  // The top ramp appears only after the content has left the top edge; the
  // bottom ramp stays until the content reaches the bottom edge. Both use the
  // same 1 pt slack so a critical scroll cannot flicker.
  const atTop = offset <= 1;
  const atEnd = offset + input.viewportHeight >= input.contentHeight - 1;
  return { top: !atTop, bottom: !atEnd };
}

/** The default sidebar ramp depth, and the range a consumer may ask for. */
const SIDEBAR_BLUR_HEIGHT = 18;
const SIDEBAR_BLUR_MIN = 8;
const SIDEBAR_BLUR_MAX = 48;

/** A usable sidebar ramp height: whole points from 8 to 48, defaulting to 18
 * for an absent, non-finite or out-of-range value. */
export function clampSidebarBlurHeight(value?: number): number {
  if (value === undefined || !Number.isFinite(value)) return SIDEBAR_BLUR_HEIGHT;
  return Math.min(SIDEBAR_BLUR_MAX, Math.max(SIDEBAR_BLUR_MIN, Math.round(value)));
}

/** One layer of the stack, ready to drop on a View as its style. */
export type PBRow = {
  /** Identity: `<Each>` rebuilds a row when this changes. */
  id: string;
  /** The layer's whole style. */
  style: object;
  /** What the layer is, for a readout. */
  meta: {
    /** 1-based position, weakest first. */
    layer: number;
    /** Backdrop blur radius in points; 0 in the fallback. */
    blur: number;
    /** How deep the layer's mask reaches from the strong edge, in percent. */
    reach: number;
    /** Whether the layer draws (the page's per-layer toggles). */
    on: boolean;
    /** True for the opaque fallback tint. */
    fallback: boolean;
  };
};

/** Where a linear mask's strong edge is, as a CSS gradient axis. */
const STRONG_EDGE: Record<PBDirection, string> = {
  top: "to top",
  bottom: "to bottom",
  left: "to left",
  right: "to right",
};

/** The same edge read from the strong side, for the fallback tint. */
const FADE_AXIS: Record<PBDirection, string> = {
  top: "to bottom",
  bottom: "to top",
  left: "to right",
  right: "to left",
};

/** Round to a stable precision, so a re-render sends no needless style diff. */
const p2 = (n: number) => Math.round(n * 100) / 100;

/** Whether this backend draws a `backdropFilter` at all. Linux/GTK draws none;
 * a terminal draws in cells. GPUI is an embedding host and reports its host
 * OS, so it is not detectable here — pass `mode: "fallback"` there. */
export function backdropBlurAvailable(): boolean {
  return platform.os !== "linux" && platform.idiom !== "terminal";
}

/** The truthful mode for this backend. Callers on GPUI pass `"fallback"`
 * explicitly; everything else can let this choose. */
export function nativeMode(): PBMode {
  return backdropBlurAvailable() ? "blur" : "fallback";
}

/** The opaque fallback: one full-region View painted with a tint that fades
 * from the strong edge toward the far one. `tint` defaults to the theme's
 * background, so text stays readable where the chrome sits. */
export function fallbackRows(opts: { dir: PBDirection; tint?: string }): PBRow[] {
  const tint = opts.tint ?? token("background");
  return [
    {
      id: `fallback:${opts.dir}`,
      style: {
        position: "absolute" as const,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        // Fully opaque on the edge (the chrome's own surface), 82% at 38% of
        // the depth, then clear: readable without a blur behind it.
        backgroundImage: `linear-gradient(${FADE_AXIS[opts.dir]}, ${tint} 0%, color-mix(in oklab, ${tint} 82%, transparent) 38%, transparent 100%)`,
      },
      meta: { layer: 1, blur: 0, reach: 100, on: true, fallback: true },
    },
  ];
}

export type BuildOptions = {
  /** Number of layers; the radius doubles toward the strong edge. */
  count: number;
  /** The strongest layer's blur radius, in points. */
  maxBlur: number;
  /** The edge the blur is strongest on. */
  dir: PBDirection;
  /** Native masked blur or the opaque fallback. Defaults to `nativeMode()`. */
  mode?: PBMode;
  /** Bit k set: layer k draws. Omit or `-1` for every layer. */
  onMask?: number;
  /** The fallback tint; defaults to the theme background. */
  tint?: string;
};

/**
 * The layer stack for one direction. Layer 1 is the weakest and reaches
 * furthest; the last layer is the strongest and is confined to the edge band.
 */
export function buildRows(opts: BuildOptions): PBRow[] {
  const mode = opts.mode ?? nativeMode();
  if (mode === "fallback") return fallbackRows({ dir: opts.dir, tint: opts.tint });

  const count = Math.min(16, Math.max(1, Math.round(opts.count)));
  const maxBlur = Math.max(0.5, opts.maxBlur);
  const onMask = opts.onMask ?? -1;
  const onOf = (k: number) => ((onMask >> k) & 1) === 1;
  const axis = STRONG_EDGE[opts.dir];
  const band = 100 / count;
  const rows: PBRow[] = [];

  for (let k = 0; k < count; k++) {
    const on = onOf(k);
    // Weakest first: 2 ** (count - 1 - k) is 16 at count 5, down to 1 last.
    const blur = p2(maxBlur / 2 ** (count - 1 - k));
    const start = p2(k * band);
    const end = p2((k + 1) * band);
    // Opaque from `end` to the strong edge, fading in from `start`: the
    // strongest layer's ramp lies wholly on the edge, the weakest reaches in.
    const mask = `linear-gradient(${axis}, transparent ${start}%, black ${end}%)`;
    rows.push({
      id: `${opts.dir}:blur:${count}:${k}`,
      style: {
        position: "absolute" as const,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        // An off layer stays in the tree as a no-op, so the stack's shape
        // never changes; it draws nothing on any backend.
        backdropFilter: on ? `blur(${blur}px)` : "blur(0px)",
        maskImage: mask,
      },
      meta: { layer: k + 1, blur, reach: p2(100 - start), on, fallback: false },
    });
  }
  return rows;
}

/**
 * The stack. `rows` is read inside `<Each>`, so a caller may pass a plain
 * function over its own signals and the stack follows them. The box the
 * component is given is the ramp's extent: size it to the edge depth.
 */
export function ProgressiveBlur(props: { rows: () => PBRow[]; style?: object; testID?: string }) {
  return (
    <View testID={props.testID} style={{ position: "absolute", overflow: "hidden", pointerEvents: "none", ...(props.style ?? {}) }}>
      <Each of={props.rows()} key={(row) => (row as PBRow).id}>
        {(row) => <View style={row().style} />}
      </Each>
    </View>
  );
}
