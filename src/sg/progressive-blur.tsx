// Progressive blur: a stack of N backdrop-blurred slices whose masks ramp the
// blur from one edge inward, so content scrolling under a header (or a dock,
// or an edge vignette) softens gradually instead of at a hard line.
//
// Every slice is a full-region, absolutely-positioned View. Slice k carries
// `backdropFilter: blur(r_k)` — the radius grows with k — and a `maskImage`
// gradient whose alpha decides how much of that slice draws. The masks overlap
// by roughly one band, so the alpha of the strongest slice is highest at the
// strong edge and gone a band or two in, while the weakest slice still reaches
// across the whole region; summed, they ramp the blur instead of stepping it.
//
// Two renderings, because backends differ:
//   * "mask" — the canonical one: every slice is the full region and a
//     `maskImage` gradient fades its blur in (web CSS; AppKit through the
//     system material with a layer mask, see the fork's maskImage port).
//   * "steps" — mask-free: adjacent bands of uniform blur, strongest at the
//     edge. Works wherever a plain backdrop blur does, and travels with the
//     layer under transforms (no window-space mask).
//   * "band" — the seam-showing fallback for a backend that ignores
//     `maskImage`: each slice is a band anchored at the strong edge, shorter
//     the stronger it is, so the overlap itself ramps the blur.
//
// Reactivity note: the component runs once, like any other, so everything that
// can change — the slice list, the direction, the mode — arrives as an
// accessor read inside a binding (`<Each of={…}>`), and each slice is a
// complete style object whose keys never change for a given `id`; changing the
// structural parameters changes the `id`, which makes `<Each>` build fresh rows
// instead of trying to unset a property.

import { type JSX, View } from "nsh";

export type PBDirection = "top" | "bottom" | "left" | "vignette";
export type PBMode = "mask" | "band" | "steps";

/** One slice of the stack, ready to drop on a View as its style. */
export type PBRow = {
  /** Identity: `<Each>` rebuilds a row when this changes. */
  id: string;
  /** The slice's whole style. */
  style: object;
  /** What the slice is, for a readout. */
  meta: { blur: number; band: number; on: boolean };
};

/** The axis a linear mask runs along, starting at the strong edge. */
function maskAxis(dir: PBDirection) {
  if (dir === "bottom") return "to top";
  if (dir === "left") return "to right";
  return "to bottom";
}

/** The edge a band is anchored to. */
function bandAnchor(dir: PBDirection, band: number): object {
  if (dir === "bottom") return { bottom: 0, left: 0, right: 0, height: band };
  if (dir === "left") return { left: 0, top: 0, bottom: 0, width: band };
  return { top: 0, left: 0, right: 0, height: band };
}

/** Overlap between neighbouring masks, in bands. Above 1 the ramps cross. */
const FEATHER = 1.6;

/** The radial reach of the weakest slice, and how much further the strongest
 * stays out: a fraction of the farthest-corner radius. */
const VIGNETTE_NEAR = 0.3;
const VIGNETTE_FAR = 0.72;

/** Round to a stable precision, so a re-render sends no needless style diff. */
const p2 = (n: number) => Math.round(n * 100) / 100;

export type BuildOptions = {
  count: number;
  maxBlur: number;
  dir: PBDirection;
  mode: PBMode;
  /** How far the ramp reaches from the strong edge, in points (band mode). */
  depth: number;
  /** Bit k set: slice k draws. `-1` is every slice. */
  onMask: number;
};

/**
 * The slice stack for one direction. Slice 0 is the weakest and longest
 * reaching; slice `count-1` is the strongest, confined to the edge band.
 * That ordering is what makes the sum ramp: at the strong edge every slice
 * overlaps, and further in the weaker-only slices take over.
 */
export function buildRows(opts: BuildOptions): PBRow[] {
  const { count, maxBlur, dir, mode, depth, onMask } = opts;
  const rows: PBRow[] = [];
  const band = 100 / count;

  const onOf = (k: number) => ((onMask >> k) & 1) === 1;
  // A slice that is off stays in the tree as a no-op (`blur(0)`) so the stack
  // never changes shape; it draws nothing on any backend.
  const blurOf = (k: number, on: boolean) => {
    const r = Math.max(1, Math.round((maxBlur * (k + 1)) / count));
    return { r, css: on ? `blur(${r}px)` : "blur(0px)" };
  };

  if (dir === "vignette") {
    for (let k = 0; k < count; k++) {
      const on = onOf(k);
      const { r, css } = blurOf(k, on);
      // Blur reaches in to `near%` of the farthest-corner radius for the
      // weakest slice, and only to `far%` for the strongest: opaque at the
      // rim, transparent in the middle.
      const t = count === 1 ? 1 : k / (count - 1);
      const reach = (VIGNETTE_NEAR + (VIGNETTE_FAR - VIGNETTE_NEAR) * t) * 100;
      const mask = `radial-gradient(ellipse at 50% 50%, transparent 0%, transparent ${p2(Math.max(6, reach - 12))}%, black ${p2(reach)}%)`;
      const style =
        mode === "band"
          ? { position: "absolute" as const, top: 0, left: 0, right: 0, bottom: 0, backdropFilter: css, maskImage: mask }
          : { position: "absolute" as const, top: 0, left: 0, right: 0, bottom: 0, backdropFilter: css, maskImage: mask };
      rows.push({ id: `v:${mode}:${count}:${k}`, style, meta: { blur: r, band: depth, on } });
    }
    return rows;
  }

  if (mode === "steps") {
    // Mask-free ramp: `count` adjacent bands (no maskImage), each with a
    // uniform blur that grows toward the strong edge. Blur radii step by
    // `maxBlur / count`, which the eye reads as a ramp; unlike a mask, it does
    // not depend on the backdrop's window coordinates (so it holds up under
    // scrolling and transforms).
    for (let k = 0; k < count; k++) {
      const on = onOf(k);
      // Strongest at the strong edge (k = 0), weakest at the far end.
      const r = Math.max(1, Math.round((maxBlur * (count - k)) / count));
      const css = on ? `blur(${r}px)` : "blur(0px)";
      const band = 100 / count;
      const start = p2(k * band);
      const anchor =
        dir === "bottom"
          ? { bottom: `${start}%`, left: 0, right: 0, height: `${band}%` }
          : dir === "left"
            ? { left: `${start}%`, top: 0, bottom: 0, width: `${band}%` }
            : { top: `${start}%`, left: 0, right: 0, height: `${band}%` };
      rows.push({
        id: `${dir}:steps:${count}:${k}`,
        style: { position: "absolute" as const, ...anchor, backdropFilter: css },
        meta: { blur: r, band: Math.round((depth * (count - k)) / count), on },
      });
    }
    return rows;
  }

  const axis = maskAxis(dir);
  for (let k = 0; k < count; k++) {
    const on = onOf(k);
    const { r, css } = blurOf(k, on);
    // Alpha 1 from the strong edge to `start`, easing to 0 at `end`. `end`
    // shrinks with k, so the strongest slice reaches least far in.
    const end = ((count - k) / count) * 100;
    const start = Math.max(0, end - band * FEATHER);
    const mask = `linear-gradient(${axis}, black 0%, black ${p2(start)}%, transparent ${p2(end)}%)`;
    const reach = Math.round(Math.max(6, (depth * (count - k)) / count));
    const style =
      mode === "band"
        ? { position: "absolute" as const, ...bandAnchor(dir, reach), backdropFilter: css, maskImage: mask }
        : { position: "absolute" as const, top: 0, left: 0, right: 0, bottom: 0, backdropFilter: css, maskImage: mask };
    rows.push({ id: `${dir}:${mode}:${count}:${k}`, style, meta: { blur: r, band: reach, on } });
  }
  return rows;
}

/**
 * The stack. `rows` is read inside `<Each>`, so a caller may pass a plain
 * function over its own signals and the stack follows them.
 */
export function ProgressiveBlur(props: { rows: () => PBRow[]; style?: object }) {
  return (
    <View style={{ position: "absolute", overflow: "hidden", pointerEvents: "none", ...(props.style ?? {}) }}>
      <Each of={props.rows()} key={(row) => (row as PBRow).id}>
        {(row) => <View style={row().style} />}
      </Each>
    </View>
  );
}
