// Corner-shape probe: what does NSH draw for border-radius today, and what
// does borderCurve: "continuous" actually do on each target?
//
// Section 1 — native grid: radii {8,16,28,48} x {circular, continuous},
// each pane over a bright stage so its corner silhouette is legible.
// Section 2 — reference: the same corner drawn three ways on a Canvas —
// circular, nsh's Figma-60% continuous (what Windows/Linux/Android use),
// and a true superellipse (|x|^4+|y|^4 = 1) — overlaid so the difference
// between Apple-continuous, Figma-continuous and a true squircle is visible.
import { Canvas, mount, Text, View } from "nsh";

const RADII = [8, 16, 28, 48];

const STAGE = "#e9ecf2"; // bright backdrop: the pane corner reads against it
const PANE = "#20242c";
const INK = "#f2f4f8";
const MUTED = "#9aa3b2";

type Curve = "circular" | "continuous";

/** One native pane: fixed radius, one borderCurve, over a bright stage. */
function Pane(props: { radius: number; curve: Curve; size?: number; stage?: number }) {
  const size = props.size ?? 104;
  const stage = props.stage ?? 150;
  return (
    <View
      style={{
        width: stage,
        height: stage,
        backgroundColor: STAGE,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          width: size,
          height: size,
          backgroundColor: PANE,
          borderRadius: props.radius,
          borderCurve: props.curve,
          borderWidth: 1.5,
          borderColor: "#5a6472",
        }}
      />
    </View>
  );
}

// --- Canvas reference geometry ---------------------------------------------
// Local corner frame: origin at the box's top-left corner, x right, y down.

/** A circular corner of radius r, sampled as points (top edge -> left edge). */
function circleCorner(r: number, steps = 24): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (Math.PI / 2) * (i / steps); // 0 at the top edge, pi/2 at the left edge
    out.push([r - r * Math.sin(t), r - r * Math.cos(t)]);
  }
  return out;
}

/**
 * A true superellipse corner: |X|^n + |Y|^n = r^n about the corner's center
 * (r, r), so n = 2 is the circle and n = 4 is the classic squircle.
 */
function superellipseCorner(r: number, n: number, steps = 64): [number, number][] {
  const out: [number, number][] = [];
  const p = 2 / n;
  for (let i = 0; i <= steps; i++) {
    const t = (Math.PI / 2) * (i / steps);
    const X = r * Math.pow(Math.cos(t), p);
    const Y = r * Math.pow(Math.sin(t), p);
    out.push([r - X, r - Y]);
  }
  return out;
}

// nsh's continuous corner (crates/nsh-core/src/shape.rs): a circular arc
// between two cubic transitions, Figma's 60% smoothing. Ported here for the
// uniform-radius square corner so the probe can show it beside the others.
// `budget` is how far the corner may spread along an edge (shape.rs: the
// neighbour's shared limit, half the edge for equal radii). Returns the
// corner's boundary as a flattened point list, top edge first.
function figmaContinuousCorner(r: number, budget: number, smoothing = 0.6, steps = 20): [number, number][] {
  const FRAC_PI_2 = Math.PI / 2;
  const sm = Math.max(0, Math.min(smoothing, budget / r - 1));
  const pp = Math.min((1 + sm) * r, budget);
  const arc = FRAC_PI_2 * (1 - sm);
  const arcLen = Math.sin(arc / 2) * r * Math.SQRT2;
  const alpha = (FRAC_PI_2 - arc) / 2;
  const p3p4 = r * Math.tan(alpha / 2);
  const beta = (Math.PI / 4) * sm;
  const c = p3p4 * Math.cos(beta);
  const d = c * Math.tan(beta);
  const b = Math.max(0, (pp - arcLen - c - d) / 3);
  const a = 2 * b;
  // The top-left corner's frame (shape.rs, non-reverse spec index 3):
  // pt(a_coord, b_coord) = (b_coord, -a_coord).
  const pt = (av: number, bv: number): [number, number] => [bv, -av];
  const pts: [number, number][] = [];
  const push = (p: [number, number]) => pts.push(p);
  push(pt(-pp, 0)); // start on the left edge, pp below the corner
  const transitions = a + b + c > 1e-9 * r;
  const cubic = (
    p0: [number, number],
    p1: [number, number],
    p2: [number, number],
    p3: [number, number],
  ) => {
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
      const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
      push([x, y]);
    }
  };
  if (transitions) {
    cubic(pt(-pp, 0), pt(-pp + a, 0), pt(-pp + a + b, 0), pt(-pp + a + b + c, d));
  }
  const k = (4 / 3) * Math.tan(arc / 4) * r;
  const start = -Math.PI / 4 - arc / 2;
  const end = -Math.PI / 4 + arc / 2;
  const on = (phi: number): [number, number] => [-r + r * Math.cos(phi), r + r * Math.sin(phi)];
  const tangent = (phi: number): [number, number] => [-Math.sin(phi), Math.cos(phi)];
  const p0 = on(start);
  const p3 = on(end);
  const t0 = tangent(start);
  const t3 = tangent(end);
  cubic(pt(p0[0], p0[1]), pt(p0[0] + k * t0[0], p0[1] + k * t0[1]), pt(p3[0] - k * t3[0], p3[1] - k * t3[1]), pt(p3[0], p3[1]));
  if (transitions) {
    cubic(pt(0, pp - a - b), pt(0, pp - a), pt(0, pp - a), pt(0, pp));
  }
  // shape.rs visits the corner left-edge-first; reverse to top-edge-first.
  return pts.reverse();
}

/** Trace a corner point list as a path, translated to a cell origin. */
function trace(cx: any, ox: number, oy: number, pts: [number, number][]) {
  pts.forEach(([x, y], i) => {
    if (i === 0) cx.moveTo(ox + x, oy + y);
    else cx.lineTo(ox + x, oy + y);
  });
}

/** Continue an open path through a corner's points (no moveTo). */
function traceTo(cx: any, ox: number, oy: number, pts: [number, number][]) {
  pts.forEach(([x, y]) => cx.lineTo(ox + x, oy + y));
}

const R = 48;
const CELL = 168;
const PAD = 24;
const BUDGET = CELL / 2; // equal radii share the edge: half of it each

function Reference() {
  const circle = circleCorner(R);
  const figma = figmaContinuousCorner(R, BUDGET);
  const squircle = superellipseCorner(R, 4).reverse();
  const cells = [
    { x: PAD, color: "#ff6b6b", pts: circle, name: "circular" },
    { x: PAD + CELL, color: "#4dd0a0", pts: figma, name: "figma 60%" },
    { x: PAD + CELL * 2, color: "#5aa9ff", pts: squircle, name: "superellipse n=4" },
  ];
  const S = 1.25; // overlay zoom
  const OVX = 36;
  const OVY = 16;
  const FILLY = 132;
  return (
    <Canvas
      style={{ width: PAD * 2 + CELL * 3, height: FILLY + CELL }}
      draw={(cx) => {
        // Overlay row: all three boundaries on one shared corner origin, zoomed.
        for (const c of cells) {
          cx.beginPath();
          c.pts.forEach(([x, y], i) => {
            const X = OVX + x * S;
            const Y = OVY + y * S;
            if (i === 0) cx.moveTo(X, Y);
            else cx.lineTo(X, Y);
          });
          cx.strokeStyle = c.color;
          cx.lineWidth = 2;
          cx.stroke();
        }
        // Filled row: a full square with its top-left corner carved, so the
        // silhouette reads. One continuous path (a moveTo mid-path would
        // split the fill into a triangle).
        for (const c of cells) {
          cx.beginPath();
          cx.moveTo(c.x + CELL, FILLY);
          cx.lineTo(c.x + c.pts[0][0], FILLY);
          traceTo(cx, c.x, FILLY, c.pts);
          cx.lineTo(c.x, FILLY + CELL);
          cx.lineTo(c.x + CELL, FILLY + CELL);
          cx.closePath();
          cx.fillStyle = "#e9ecf2";
          cx.fill();
          cx.beginPath();
          trace(cx, c.x, FILLY, c.pts);
          cx.strokeStyle = "#20242c";
          cx.lineWidth = 2;
          cx.stroke();
        }
      }}
    />
  );
}

function Swatch(props: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: props.color }} />
      <Text style={{ fontSize: 11.5, color: MUTED }}>{props.label}</Text>
    </View>
  );
}

function App() {
  return (
    <View style={{ flex: 1, backgroundColor: "#0f1115", padding: 20, gap: 14, overflow: "hidden" }}>
      <View style={{ gap: 5 }}>
        <Text style={{ fontSize: 24, fontWeight: "800", color: INK }}>NSH corner-shape probe</Text>
        <Text style={{ fontSize: 12.5, lineHeight: 18, color: MUTED, maxWidth: 1080 }}>
          Section 1 (native): each pane is a real NSH View with border-radius and borderCurve. Section 2 (Canvas):
          the same corner drawn as a circle, as nsh's Figma-60% continuous curve (crates/nsh-core/src/shape.rs —
          what Windows / Linux / Android draw), and as a true superellipse |x|^4+|y|^4 = 1.
        </Text>
      </View>

      <View style={{ gap: 10 }}>
        <Text style={{ fontSize: 15, fontWeight: "700", color: INK }}>1 · Native grid — radius × borderCurve</Text>
        <View style={{ flexDirection: "row", gap: 20 }}>
          {(["circular", "continuous"] as Curve[]).map((curve) => (
            <View style={{ gap: 8 }}>
              <Text style={{ fontSize: 12.5, fontWeight: "600", color: INK }}>borderCurve: "{curve}"</Text>
              <View style={{ flexDirection: "row", gap: 12 }}>
                {RADII.map((r) => (
                  <View style={{ gap: 6, alignItems: "center" }}>
                    <Pane radius={r} curve={curve} />
                    <Text style={{ fontSize: 11, color: MUTED }}>r = {r}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 15, fontWeight: "700", color: INK }}>
          2 · Reference corner, r = {R} (top-left)
        </Text>
        <View style={{ flexDirection: "row", gap: 20, alignItems: "flex-start" }}>
          <Reference />
          <View style={{ gap: 8, paddingTop: 30 }}>
            <Swatch color="#ff6b6b" label="circular (border-radius)" />
            <Swatch color="#4dd0a0" label="figma 60% — nsh shape.rs" />
            <Swatch color="#5aa9ff" label="superellipse n=4 (true squircle)" />
            <Text style={{ fontSize: 11, lineHeight: 16, color: MUTED, maxWidth: 210 }}>
              Row 1 overlays the three boundaries on one origin. Row 2 fills each on its own. The area between the
              red circle and the blue squircle is what border-radius leaves empty and a squircle would fill.
            </Text>
          </View>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 15, fontWeight: "700", color: INK }}>
          3 · Large native panes, r = 64 (the difference at scale)
        </Text>
        <View style={{ flexDirection: "row", gap: 16, alignItems: "flex-end" }}>
          {(["circular", "continuous"] as Curve[]).map((curve) => (
            <View style={{ gap: 6, alignItems: "center" }}>
              <Pane radius={64} curve={curve} size={150} stage={186} />
              <Text style={{ fontSize: 12, color: MUTED }}>borderCurve: "{curve}" · r = 64</Text>
            </View>
          ))}
          <Text style={{ fontSize: 11.5, lineHeight: 17, color: MUTED, maxWidth: 360, paddingBottom: 18 }}>
            macOS draws `continuous` with Apple's continuous corner (CALayer cornerCurve) — a squircle-family
            shape, fuller than the circle on the left. Web and Windows draw both as the same circular corner.
          </Text>
        </View>
      </View>
    </View>
  );
}

mount(App);
