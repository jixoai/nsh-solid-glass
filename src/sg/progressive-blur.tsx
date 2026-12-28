// Progressive blur, the nsh 0.11 way: a stack of full-region Views whose
// `backdropFilter` radius doubles toward the strong edge, each masked with a
// `maskImage` linear gradient. The mask follows MagicUI's gradient-blur
// algorithm: N layers, blur `maxBlur / 2 ** (N - 1 - k)` (weakest first,
// strongest to the edge), and layer k wears a four-stop plateau band —
// transparent over its fade-in band, black over its plateau band, then clear
// again — read in the direction's strong-edge orientation. The last layer
// drops the trailing transparent stop (`transparent (N-1)/N, black 100%`), so
// the strongest radius sits on the strong edge. The overlapping bands sum to a
// smooth ramp instead of a set of hard steps. A masked `backdropFilter` draws
// the blur alone, at its exact radius — no system material tint — on iOS and
// macOS; the web and Windows draw the same stack as CSS. Content scrolling
// under a header, a dock or an edge therefore softens gradually instead of at
// a hard line.
//
// Reveal: a host can drive the stack's slide with a pure 0..1 `rampProgress`
// (top: 0 at the top edge → 1 after `height` pt of scroll; bottom: 1 while
// content continues past the viewport → 0 within `height` of the end). The
// stack stays mounted while the content overflows (the host's `rampMounted`
// predicate) and slides along its edge (`translate` + `motion(MOTION.base,
// MOTION.ease, "transform, opacity")`); reduced motion snaps because
// `motion()` zeroes the duration. The stack keeps opacity 1: in Chromium an
// opacity below 1 on an ancestor of a `backdrop-filter` layer turns the
// ancestor into a backdrop root and the blur stops sampling what is behind it
// (measured: a checkerboard behind stayed sharp under opacity 0.5), while a
// translate keeps the blur working.
//
// White haze: a child `backdrop-filter` inside a parent that is both
// translucent and itself backdrop-filtered (a `panel()` pane, `token("sidebar")
// + BLUR.pane`, `token("field")`) composites over the parent's group — the
// parent's pale fill is pulled into every ramp layer's backdrop and compounds
// into a haze. A host whose surface is a token fill plus an in-app blur paints
// its band's opaque base (`rampBaseStyle`) behind the scrolling content, so
// the masked layers blur a flat surface. Native system-material paths (macOS
// sidebar/titlebar material, Windows Mica/per-view blur, iOS material) and
// opaque hosts (the floating card, the classic content column) take no base.
//
// Platforms without a backdrop blur (Linux/GTK, Android at every API level in
// nsh 0.11.1 — backdropFilter there leaks hundreds of MB of native heap and
// gets the app killed, longbridge/nsh issue 8715 — and terminals; GPUI also drops
// `maskImage`) must not pretend: `mode: "fallback"` (or `fallbackRows`) paints
// one opaque `backgroundImage` tint that fades out from the same edge, so text
// over it stays readable. `nativeMode()` picks that fallback for Linux,
// Android and terminals; an embedding host such as GPUI reports its host OS, so
// it passes `mode: "fallback"` itself. The ProgressiveBlur page has a live
// toggle.
//
// Reactivity: the component runs once, so everything that can change — the
// layer list, the direction, the mode, the reveal progress — arrives as an
// accessor read inside a binding (`<Each of={…}>`, style expressions). Each
// layer's id encodes the structural choices, so changing the layer count
// rebuilds the rows instead of trying to unset a style key; changing the radius
// only updates the style in place.

import { platform, token, type JSX, View } from "nsh";
import { liveBlurBlocked } from "./blur-gate";
import { MOTION, motion } from "./motion";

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

/** Whether each sidebar edge ramp is visible now. Pure, so the decision is
 * testable without a renderer. With the scroll-driven reveal the host keeps a
 * ramp mounted while the content overflows (`rampMounted`) and slides it with
 * `rampProgress`; this predicate still answers the boolean "is the edge lit"
 * question (at the top only the bottom edge is, at the end only the top). */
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

/** Whether the ramp host keeps its stacks mounted: while the content overflows
 * its viewport, or (`mode: "always"`) while there is content to sit over. A
 * fit, an unmeasured host and `off` stay unmounted, so no work is done for a
 * ramp that could never show. Pure, like `sidebarRampFor`. */
export function rampMounted(input: SidebarRampInput): boolean {
  if (input.mode === "off") return false;
  if (!(input.contentHeight > 0)) return false;
  if (input.mode === "always") return true;
  if (input.viewportHeight <= 0) return false;
  const overflow = input.overflow ?? input.contentHeight > input.viewportHeight + 1;
  return overflow;
}

/** The input for one edge's reveal progress: the sidebar measurement plus the
 * ramp depth and which edge it is. */
export type RampProgressInput = SidebarRampInput & {
  /** The ramp depth in points: the scroll distance that completes a reveal. */
  height: number;
  /** The edge the ramp belongs to. `top`/`left` reveal with the scroll offset
   * from the start; `bottom`/`right` reveal while content continues past the
   * viewport. */
  dir: PBDirection;
};

/** The pure 0..1 reveal progress for one ramp edge, clamped and rounded to
 * 0.001 so a re-render sends no needless style diff:
 * - `top` (and `left`): 0 at the start edge → 1 once `offsetY >= height`;
 * - `bottom` (and `right`): 1 while at least `height` of content remains below
 *   the viewport → 0 at the end; linear in between;
 * - `always` with content: 1; `off`, an unmeasured host, a fit, a non-finite
 *   height or a negative offset: 0. */
export function rampProgress(input: RampProgressInput): number {
  if (input.mode === "off") return 0;
  if (!Number.isFinite(input.height) || input.height <= 0) return 0;
  if (!(input.contentHeight > 0)) return 0;
  if (input.mode === "always") return 1;
  if (!(input.viewportHeight > 0)) return 0;
  const overflow = input.overflow ?? input.contentHeight > input.viewportHeight + 1;
  if (!overflow) return 0;
  const offset = Math.max(0, Number.isFinite(input.offsetY) ? input.offsetY : 0);
  const raw =
    input.dir === "bottom" || input.dir === "right"
      ? (input.contentHeight - (offset + input.viewportHeight)) / input.height
      : offset / input.height;
  return Math.round(Math.min(1, Math.max(0, raw)) * 1000) / 1000;
}

/** The default sidebar ramp depth, and the range a consumer may ask for. */
const SIDEBAR_BLUR_HEIGHT = 18;
const SIDEBAR_BLUR_MIN = 8;
const SIDEBAR_BLUR_MAX = 48;

/** A usable sidebar ramp height: whole points clamped to 8–48, defaulting to
 * 18 for an absent or non-finite value. */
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
 * a terminal draws in cells; Android is blur-less at every API level in
 * nsh 0.11.1 — a backdrop blur there allocates hundreds of MB of native heap
 * and lowmemorykiller kills the app (longbridge/nsh issue 8715), so Solid Glass
 * draws no blur or glass material there until nsh fixes it and the pin moves.
 * GPUI is an embedding host and reports its host OS, so it is not detectable
 * here — pass `mode: "fallback"` there. */
export function backdropBlurAvailable(): boolean {
  if (platform.os === "linux" || platform.os === "android" || platform.idiom === "terminal") return false;
  return true;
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

/** The opaque base under a ramp band: `layers` painted over the page
 * background in CSS order (first is topmost), each as a flat gradient. The
 * host passes its own surface tokens (`token("panel")`, `token("card")`,
 * `token("sidebar")`, `token("field")`, …) so the band reads as the host
 * surface composited to opaque instead of a nested `backdrop-filter` pulling
 * the host group's translucent fill into the blur. Returns a style to spread
 * on a View that sits behind the scrolling content inside the band. */
export function rampBaseStyle(layers: readonly string[]): { backgroundColor: string; backgroundImage?: string } {
  return {
    backgroundColor: token("background"),
    ...(layers.length > 0 ? { backgroundImage: layers.map((layer) => `linear-gradient(${layer}, ${layer})`).join(", ") } : {}),
  };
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
 * Layer k (0-based of `count`) wears the MagicUI band mask: clear over
 * `k/N..(k+1)/N` fading to black, black over `(k+1)/N..(k+2)/N`, then clear
 * over `(k+2)/N..(k+3)/N`; the last layer stops at the strong edge
 * (`transparent (N-1)/N, black 100%`). Positions read in the strong-edge
 * orientation (`STRONG_EDGE[dir]`), so the last layer sits on the edge.
 */
export function buildRows(opts: BuildOptions): PBRow[] {
  // Android (and every other blur-less live host) never gets blur rows, even
  // when a caller passes `mode: "blur"`: the style would allocate native heap
  // on Android 0.11.1 (longbridge/nsh issue 8715).
  const mode: PBMode = liveBlurBlocked() ? "fallback" : (opts.mode ?? nativeMode());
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
    // Weakest first: 2 ** (count - 1 - k) is 128 at count 8, down to 1 last.
    const blur = p2(maxBlur / 2 ** (count - 1 - k));
    const start = p2(k * band);
    // The four-stop plateau; the last layer clips at the strong edge. A stop
    // past 100% is clamped by CSS, so every lower layer fades out into the
    // band where a stronger layer is already opaque.
    const mask =
      k === count - 1
        ? `linear-gradient(${axis}, transparent ${start}%, black 100%)`
        : `linear-gradient(${axis}, transparent ${start}%, black ${p2((k + 1) * band)}%, black ${p2((k + 2) * band)}%, transparent ${p2((k + 3) * band)}%)`;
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

/** The box the stack slides inside, per edge: at progress 0 it sits one full
 * box outside its edge, at progress 1 it rests in place. Percentages are of
 * the stack's own box, which nsh lowers to CSS translate. */
function revealTranslate(dir: PBDirection, progress: number): string {
  const off = Math.round((1 - progress) * 1000) / 10;
  if (dir === "top") return `0 ${-off}%`;
  if (dir === "bottom") return `0 ${off}%`;
  if (dir === "left") return `${-off}% 0`;
  return `${off}% 0`;
}

export type ProgressiveBlurProps = {
  /** The layer stack; read inside `<Each>`, so a caller may pass a plain
   * function over its own signals and the stack follows them. */
  rows: () => PBRow[];
  /** The box the component is given: size it to the edge depth. */
  style?: object;
  testID?: string;
  /** Scroll-driven reveal: a 0..1 progress accessor. The stack slides along
   * `dir` from outside its box (0) to rest (1) with `motion(MOTION.base,
   * MOTION.ease, "transform, opacity")`. Omitted: static at rest (no
   * transition), as before. The root opacity stays 1 — an opacity below 1
   * would stop nested masked backdrop blurs sampling what is behind them. */
  reveal?: () => number;
  /** The edge the stack slides in from for the reveal (default `"top"`). */
  dir?: PBDirection;
};

/**
 * The stack. `rows` is read inside `<Each>`, so a caller may pass a plain
 * function over its own signals and the stack follows them. The box the
 * component is given is the ramp's extent: size it to the edge depth.
 *
 * The root carries the reveal progress as `accessibilityValue.text` (`0.00` ..
 * `1.00`): headless `app.layout` frames are pre-transform and `app.viewStyle`
 * has no `translate`, so that text is how a test reads the reveal state. The
 * root has no role, so a screen reader does not announce it.
 */
export function ProgressiveBlur(props: ProgressiveBlurProps): JSX.Element {
  const progress = (): number => {
    if (!props.reveal) return 1;
    const raw = Number(props.reveal());
    if (!Number.isFinite(raw)) return 1;
    return Math.min(1, Math.max(0, raw));
  };
  const dir = (): PBDirection => props.dir ?? "top";
  return (
    <View
      testID={props.testID}
      accessibilityValue={props.reveal ? { text: progress().toFixed(2) } : undefined}
      style={{ position: "absolute", overflow: "hidden", pointerEvents: "none", ...(props.style ?? {}) }}
    >
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          ...(props.reveal
            ? {
                translate: revealTranslate(dir(), progress()),
                ...motion(MOTION.base, MOTION.ease, "transform, opacity"),
              }
            : {}),
        }}
      >
        <Each of={props.rows()} key={(row) => (row as PBRow).id}>
          {(row) => <View style={row().style} />}
        </Each>
      </View>
    </View>
  );
}
