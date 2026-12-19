// The effects half of the Solid Glass kit: ReactBits' memorable backgrounds
// and text moments, rebuilt on nsh's own primitives.
//
// Inspired by https://www.reactbits.dev/ (MIT + Commons Clause v1.0). No
// React, GSAP, Motion or Three.js source is copied; every effect is a native
// nsh view, Canvas 2D recording or WGSL shader. The design note, the licence
// and the per-platform fallback matrix live in `research/reactbits.md`.
//
// Rules kept here, for every effect:
// - colours come from `token()` (no hex), materials from `../materials`;
// - every radius is a superellipse through `corners()`; a radius nested in a
//   pane goes through `concentric()`;
// - reduced motion lands on a static frame, never a black or empty box;
// - loops, timers and rAF handles are released on unmount;
// - a Canvas 2D layer backs the Aurora shader, so a backend without shaders
//   (a terminal, a build without the shader feature, a GPU that refuses WebGL
//   2) still shows the picture.

import {
  Canvas,
  colorScheme,
  effect,
  reduceMotion,
  Shader,
  shadersAvailable,
  signal,
  Text,
  token,
  View,
  type CanvasRenderingContext2D,
  type JSX,
  type Signal,
  type TextStyle,
  type ViewStyle,
} from "nsh";
import { corners, pane, R } from "../materials";
import { concentric, MOTION, motion } from "../motion";

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

/** Keeps a value inside a range (the kits never trust a caller's number). */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}

/**
 * Advances a phase signal from 0 to 1 once every `seconds`, with rAF. The
 * effect tracks `active`: pausing (or reduced motion) cancels the frame, and
 * resuming restarts from where the phase stopped. The callback writes the
 * signal without reading it, so the effect is not restarted every frame.
 */
function drivePhase(phase: Signal<number>, active: () => boolean, seconds: number) {
  effect(() => {
    if (!active()) return;
    const period = Math.max(0.05, seconds) * 1000;
    let frame = 0;
    let previous: number | undefined;
    const step = (now: number) => {
      if (previous === undefined) previous = now;
      const delta = Math.min(64, Math.max(0, now - previous));
      previous = now;
      phase.update((value) => (value + delta / period) % 1);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };
  });
}

/** A small deterministic generator: the same seed draws the same field. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The overlay layer a Canvas or Shader fills. */
const fill: ViewStyle = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 };

// ---------------------------------------------------------------------------
// Aurora
// ---------------------------------------------------------------------------

/** What `Aurora` takes. */
export type AuroraProps = {
  /** Three light colours. Defaults to the theme's brand, status-done and primary. */
  colors?: readonly string[];
  /** Multiplier on the drift, 1 by default. */
  speed?: number;
  /** How strongly the lights stain the base, 1 by default. */
  intensity?: number;
  /** Holds the picture (the shader clock stops; the Canvas draws one frame). */
  paused?: boolean;
  style?: ViewStyle;
  children?: JSX.Element;
  testID?: string;
};

/** A WGSL aurora: three soft lights drifting over the theme's background. */
const AURORA_WGSL = /* wgsl */ `
struct Uniforms {
  colors: array<vec4f, 3>,
  base: vec4f,
  speed: f32,
  intensity: f32,
  night: f32,
}

fn hash(p: vec2f) -> f32 {
  let q = bitcast<vec2u>(vec2i(floor(p)));
  var h = (q.x * 1597334677u) ^ (q.y * 3812015801u);
  h = h * 1664525u + 1013904223u;
  h = (h ^ (h >> 16u)) * 2246822519u;
  h = h ^ (h >> 13u);
  return f32(h >> 8u) / 16777216.0;
}

fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2f(1.0, 0.0)), u.x),
             mix(hash(i + vec2f(0.0, 1.0)), hash(i + vec2f(1.0, 1.0)), u.x), u.y);
}

fn orb(p: vec2f, c: vec2f, size: f32) -> f32 {
  let d = p - c;
  return exp(-dot(d, d) / max(size * size, 0.0001));
}

fn shade(uv: vec2f) -> vec4f {
  let aspect = vec2f(nsh.size.x / max(nsh.size.y, 1.0), 1.0);
  let p = uv * aspect;
  let t = nsh.time * max(uniforms.speed, 0.05) * 0.32;

  var light = vec3f(0.0);
  light += uniforms.colors[0].rgb * orb(p, vec2f(0.24 + 0.10 * sin(t), 0.22 + 0.10 * cos(t * 0.8)) * aspect, 0.46) * 0.95;
  light += uniforms.colors[1].rgb * orb(p, vec2f(0.78 + 0.10 * cos(t * 0.7), 0.64 + 0.12 * sin(t * 0.9)) * aspect, 0.52) * 0.80;
  light += uniforms.colors[2].rgb * orb(p, vec2f(0.46 + 0.16 * sin(t * 0.6 + 1.7), 0.84 + 0.08 * cos(t * 0.5)) * aspect, 0.40) * 0.55;

  let grain = (noise(uv * nsh.size * 0.5 + vec2f(t, t * 0.7)) - 0.5) * 0.035;
  let glow = vec3f(1.0) - exp(-light * (0.9 + uniforms.intensity * 0.9));
  let dark_rgb = uniforms.base.rgb + glow * 0.9;
  let peak = max(max(glow.r, glow.g), max(glow.b, 0.0001));
  let tint = glow / peak;
  let amount = clamp(peak * 0.95, 0.0, 1.0);
  let light_rgb = mix(uniforms.base.rgb, uniforms.base.rgb * mix(vec3f(1.0), tint, 0.88), amount);
  let rgb = mix(light_rgb, dark_rgb, uniforms.night);
  return vec4f(rgb + vec3f(grain), 1.0);
}`;

/** An animated aurora background. The shader draws it where nsh has one; a
 * Canvas 2D recording underneath is the picture on every other backend, and
 * the only picture under reduced motion. */
export function Aurora(props: AuroraProps) {
  const phase = signal(0);
  const shaderFailed = signal(false);

  const palette = (): [string, string, string] => {
    const fallback = [token("brand"), token("status-done"), token("primary")];
    const given = props.colors ?? [];
    return [given[0] ?? fallback[0], given[1] ?? fallback[1], given[2] ?? fallback[2]];
  };
  const intensity = () => clamp(props.intensity ?? 1, 0, 2);
  const shader = () => shadersAvailable() && !shaderFailed();
  const still = () => Boolean(props.paused) || reduceMotion();

  // The Canvas only needs to move while it is the visible layer.
  drivePhase(phase, () => !still() && !shader(), 9 / Math.max(0.05, props.speed ?? 1));

  const draw = (cx: CanvasRenderingContext2D, { width, height }: { width: number; height: number }) => {
    cx.clearRect(0, 0, width, height);
    const t = phase();
    const colors = palette();
    const reach = Math.max(width, height) * 0.78;
    const strength = intensity();
    const light = colorScheme() !== "dark";
    const orbs = [
      { x: 0.24 + 0.12 * Math.sin(t * Math.PI * 2), y: 0.20 + 0.10 * Math.cos(t * Math.PI * 1.6), r: 0.62, a: light ? 0.58 : 0.40 },
      { x: 0.78 + 0.10 * Math.cos(t * Math.PI * 1.4), y: 0.62 + 0.12 * Math.sin(t * Math.PI * 1.8), r: 0.68, a: light ? 0.50 : 0.34 },
      { x: 0.46 + 0.16 * Math.sin(t * Math.PI * 1.2 + 1.7), y: 0.84 + 0.08 * Math.cos(t * Math.PI), r: 0.52, a: light ? 0.38 : 0.24 },
    ];
    for (let i = 0; i < orbs.length; i++) {
      const orb = orbs[i];
      const gradient = cx.createRadialGradient(width * orb.x, height * orb.y, 2, width * orb.x, height * orb.y, reach * orb.r);
      gradient.addColorStop(0, colors[i]);
      gradient.addColorStop(1, "transparent");
      cx.globalAlpha = clamp(orb.a * strength, 0, 1);
      cx.fillStyle = gradient;
      cx.fillRect(0, 0, width, height);
    }
    cx.globalAlpha = 1;
  };

  return (
    <View
      testID={props.testID}
      style={{
        position: "relative",
        overflow: "hidden",
        backgroundColor: token("background"),
        ...(props.style ?? {}),
      }}
    >
      <Canvas draw={draw} style={{ ...fill, pointerEvents: "none" }} />
      <If when={shader()}>
        <Shader
          source={AURORA_WGSL}
          paused={still()}
          uniforms={{
            colors: palette(),
            base: token("background"),
            speed: props.speed ?? 1,
            intensity: intensity(),
            night: colorScheme() === "dark" ? 1 : 0,
          }}
          style={{ ...fill, pointerEvents: "none" }}
          onError={() => shaderFailed.set(true)}
        />
      </If>
      {props.children}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Particles
// ---------------------------------------------------------------------------

type Particle = { x: number; y: number; vx: number; vy: number; size: number; twinkle: number };

/** What `Particles` takes. */
export type ParticlesProps = {
  /** How many dots, 44 by default (capped at 160 so link lines stay cheap). */
  count?: number;
  /** Multiplier on the drift, 1 by default. */
  speed?: number;
  /** The dot and line colour. Defaults to the theme's brand. */
  color?: string;
  /** How far links reach, in points. 0 draws no lines. Default 96. */
  linkDistance?: number;
  /** Whether the pointer pushes nearby dots away. Default true. */
  interactive?: boolean;
  /** Holds the field on its current frame. */
  paused?: boolean;
  /** The seed of the layout; the same seed always draws the same field. Default 11. */
  seed?: number;
  style?: ViewStyle;
  testID?: string;
};

/** A seeded particle field with optional links and pointer repel. Canvas 2D
 * on every backend that draws a canvas (all nsh platforms, in braille in a
 * terminal); reduced motion draws one still frame. */
export function Particles(props: ParticlesProps) {
  const phase = signal(0);
  const pointer = signal<{ x: number; y: number } | null>(null);

  let cacheKey = "";
  let cache: Particle[] = [];
  const particles = (): Particle[] => {
    const count = Math.round(clamp(props.count ?? 44, 0, 160));
    const seed = Math.round(props.seed ?? 11);
    const key = `${count}:${seed}`;
    if (key === cacheKey) return cache;
    const random = seeded(seed);
    cache = Array.from({ length: count }, () => ({
      x: random(),
      y: random(),
      vx: (random() - 0.5) * 0.14,
      vy: (random() - 0.5) * 0.14,
      size: 0.9 + random() * 1.5,
      twinkle: random() * Math.PI * 2,
    }));
    cacheKey = key;
    return cache;
  };

  const live = () => !Boolean(props.paused) && !reduceMotion();
  drivePhase(phase, live, 12 / Math.max(0.05, props.speed ?? 1));

  const interactive = () => props.interactive !== false && live();

  const draw = (cx: CanvasRenderingContext2D, { width, height }: { width: number; height: number }) => {
    cx.clearRect(0, 0, width, height);
    const t = phase();
    const light = colorScheme() !== "dark";
    const color = props.color ?? token("brand");
    const link = Math.max(0, props.linkDistance ?? 96);
    const hand = interactive() ? pointer() : null;
    const dots = particles().map((particle) => {
      let x = (((particle.x + t * particle.vx) % 1) + 1) % 1 * width;
      let y = (((particle.y + t * particle.vy) % 1) + 1) % 1 * height;
      if (hand) {
        const dx = x - hand.x;
        const dy = y - hand.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance > 0.001 && distance < 130) {
          const push = (1 - distance / 130) * 26;
          x += (dx / distance) * push;
          y += (dy / distance) * push;
        }
      }
      return { x, y, size: particle.size, twinkle: particle.twinkle };
    });

    if (link > 0) {
      cx.lineWidth = 1;
      cx.strokeStyle = color;
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const dx = dots[i].x - dots[j].x;
          const dy = dots[i].y - dots[j].y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance >= link) continue;
          cx.globalAlpha = (1 - distance / link) * (light ? 0.48 : 0.26);
          cx.beginPath();
          cx.moveTo(dots[i].x, dots[i].y);
          cx.lineTo(dots[j].x, dots[j].y);
          cx.stroke();
        }
      }
    }

    cx.fillStyle = color;
    for (const dot of dots) {
      const twinkle = 0.55 + 0.45 * Math.sin(t * Math.PI * 4 + dot.twinkle);
      cx.globalAlpha = clamp(twinkle, light ? 0.38 : 0.2, 1);
      cx.beginPath();
      cx.arc(dot.x, dot.y, dot.size, 0, Math.PI * 2);
      cx.fill();
    }
    cx.globalAlpha = 1;
  };

  return (
    <View
      testID={props.testID}
      onMouseMove={(event) => {
        if (interactive()) pointer.set({ x: event.position.x, y: event.position.y });
      }}
      onMouseLeave={() => pointer.set(null)}
      style={{ position: "relative", overflow: "hidden", ...(props.style ?? {}) }}
    >
      <Canvas draw={draw} style={fill} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// BorderBeam
// ---------------------------------------------------------------------------

/** What `BorderBeam` takes. */
export type BorderBeamProps = {
  /** The corner radius of the frame. Default 14. */
  radius?: number;
  /** The beam's stroke width in points. Default 1.5. */
  width?: number;
  /** One trip around the frame, in milliseconds. Default 2400. */
  duration?: number;
  /** The beam and its glow. Defaults to the theme's brand. */
  color?: string;
  /** How many fading tails follow the head. Default 3. */
  trail?: number;
  /** Holds the beam at a fixed point on the frame. */
  paused?: boolean;
  style?: ViewStyle;
  children?: JSX.Element;
  testID?: string;
};

/** A light that runs around a rounded frame. Canvas 2D with a dashed path;
 * reduced motion draws the frame with the light parked, not an empty box. */
export function BorderBeam(props: BorderBeamProps) {
  const phase = signal(0);
  const corner = () => Math.max(0, props.radius ?? R.card);
  drivePhase(phase, () => !Boolean(props.paused) && !reduceMotion(), Math.max(0.2, (props.duration ?? 2400) / 1000));

  const draw = (cx: CanvasRenderingContext2D, { width, height }: { width: number; height: number }) => {
    cx.clearRect(0, 0, width, height);
    const stroke = Math.max(0.5, props.width ?? 1.5);
    const inset = stroke / 2;
    const boxWidth = Math.max(0, width - stroke);
    const boxHeight = Math.max(0, height - stroke);
    const radius = Math.min(corner(), Math.min(boxWidth, boxHeight) / 2);
    const perimeter = Math.max(1, 2 * (boxWidth + boxHeight) - 8 * radius + 2 * Math.PI * radius);
    const color = props.color ?? token("brand");
    const light = colorScheme() !== "dark";
    const trail = Math.max(0, Math.round(props.trail ?? 3));
    const head = reduceMotion() || props.paused ? 0.25 : phase();
    const beam = clamp(perimeter * 0.22, 16, 150);
    const gap = Math.max(1, perimeter - beam);

    cx.save();
    cx.lineWidth = 1;
    cx.strokeStyle = token("glass-edge");
    cx.setLineDash([]);
    cx.beginPath();
    cx.roundRect(inset, inset, boxWidth, boxHeight, radius);
    cx.stroke();
    cx.restore();

    cx.save();
    cx.lineWidth = stroke;
    cx.lineCap = "round";
    cx.strokeStyle = color;
    cx.shadowColor = color;
    cx.shadowBlur = stroke * (light ? 4 : 3);
    for (let tail = trail; tail >= 1; tail--) {
      cx.globalAlpha = (0.10 + 0.06 * (trail - tail + 1)) * (light ? 1.35 : 1);
      cx.setLineDash([beam * (1 - tail * 0.08), gap]);
      cx.lineDashOffset = -(head * perimeter) + tail * beam * 0.42;
      cx.beginPath();
      cx.roundRect(inset, inset, boxWidth, boxHeight, radius);
      cx.stroke();
    }
    cx.globalAlpha = 0.92;
    cx.setLineDash([beam, gap]);
    cx.lineDashOffset = -(head * perimeter);
    cx.beginPath();
    cx.roundRect(inset, inset, boxWidth, boxHeight, radius);
    cx.stroke();
    cx.restore();
  };

  return (
    <View
      testID={props.testID}
      style={{
        position: "relative",
        overflow: "hidden",
        ...corners(corner()),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
      <Canvas draw={draw} style={{ ...fill, pointerEvents: "none" }} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// CountUp
// ---------------------------------------------------------------------------

/** A tween's shape. */
export type CountUpEasing = "linear" | "ease-out" | "ease-in-out" | ((progress: number) => number);

/** What `CountUp` takes. */
export type CountUpProps = {
  /** The number to show. A change tweens from the current value. */
  value: number;
  /** The value the first mount tweens from. Default 0; equal to `value`
   * mounts at rest. */
  from?: number;
  /** The tween in milliseconds. Default `MOTION.flow` (300). Ignored under
   * reduced motion, which lands on the final value at once. */
  duration?: number;
  /** Fixed decimal places. Default 0. */
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** A grouping string between thousands, e.g. `","`; empty by default. */
  separator?: string;
  /** The tween shape. Default `"ease-out"`. */
  easing?: CountUpEasing;
  /** Called when a tween reaches its value (and at once when it is already
   * there or motion is reduced). */
  onComplete?: () => void;
  style?: TextStyle;
  textStyle?: TextStyle;
  testID?: string;
};

/** Groups a fixed-point number without touching its fraction. */
function formatAmount(value: number, decimals: number, separator: string): string {
  const fixed = (Number.isFinite(value) ? value : 0).toFixed(clamp(Math.round(decimals), 0, 6));
  const [whole, fraction] = fixed.split(".");
  let grouped = whole;
  if (separator) {
    const sign = whole.startsWith("-") ? "-" : "";
    const digits = sign ? whole.slice(1) : whole;
    grouped = sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  }
  return fraction ? `${grouped}.${fraction}` : grouped;
}

/** A live number: it tweens from the value it shows to a new one, and lands
 * immediately under reduced motion. */
export function CountUp(props: CountUpProps) {
  const initial = props.from ?? 0;
  const shown = signal(initial);
  let current = initial;
  let target = initial;
  let frame: number | undefined;
  let midTween = false;
  let run = 0;

  const cancelFrame = () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  };

  const animate = (to: number) => {
    cancelFrame();
    const id = ++run;
    midTween = false;
    const duration = reduceMotion() ? 0 : Math.max(0, props.duration ?? MOTION.flow);
    const from = current;
    if (duration === 0 || from === to) {
      current = to;
      shown.set(to);
      if (from !== to) props.onComplete?.();
      return;
    }
    const ease =
      typeof props.easing === "function"
        ? props.easing
        : props.easing === "linear"
          ? (progress: number) => progress
          : props.easing === "ease-in-out"
            ? (progress: number) => (progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2)
            : (progress: number) => 1 - Math.pow(1 - progress, 3);
    let started: number | undefined;
    midTween = true;
    const tick = (now: number) => {
      if (id !== run) return;
      if (started === undefined) started = now;
      const progress = duration === 0 ? 1 : Math.min(1, (now - started) / duration);
      const next = from + (to - from) * ease(progress);
      current = next;
      shown.set(next);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = undefined;
        midTween = false;
        current = to;
        shown.set(to);
        props.onComplete?.();
      }
    };
    frame = requestAnimationFrame(tick);
  };

  effect(() => {
    const next = props.value;
    const duration = props.duration;
    const easing = props.easing;
    const reduced = reduceMotion();
    void duration;
    void easing;
    void reduced;
    if (next !== target) {
      target = next;
      animate(next);
    } else if (midTween) {
      // A dependency changed mid-tween (reduced motion, duration, easing):
      // restart from the current value so the tween still lands.
      animate(target);
    } else if (reduced && current !== target) {
      current = target;
      shown.set(target);
    }
    return () => {
      // Invalidate callbacks but keep `midTween` so the re-run can resume.
      run += 1;
      cancelFrame();
    };
  });

  const display = () =>
    `${props.prefix ?? ""}${formatAmount(shown(), props.decimals ?? 0, props.separator ?? "")}${props.suffix ?? ""}`;

  return (
    <Text
      testID={props.testID}
      accessible
      accessibilityLabel={display()}
      style={{
        fontSize: 28,
        fontWeight: "650",
        color: token("foreground"),
        fontVariant: ["tabular-nums"],
        ...(props.textStyle ?? {}),
        ...(props.style ?? {}),
      }}
    >
      {display()}
    </Text>
  );
}

// ---------------------------------------------------------------------------
// BlurText
// ---------------------------------------------------------------------------

const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/**
 * Splits copy into reveal units: Latin words (with their trailing space),
 * each CJK character, and whitespace. Keeping whitespace with the word means
 * a wrapped row still reads with its spaces.
 */
function segmentsOf(text: string): string[] {
  const parts: string[] = [];
  let current = "";
  for (const char of Array.from(text)) {
    if (/\s/u.test(char)) {
      // A trailing ASCII space in its own Text measure is trimmed; keep the
      // word gap as a non-breaking space so the revealed line reads normally.
      current += "\u00A0";
      parts.push(current);
      current = "";
      continue;
    }
    if (CJK.test(char)) {
      if (current) {
        parts.push(current);
        current = "";
      }
      parts.push(char);
      continue;
    }
    current += char;
  }
  if (current) parts.push(current);
  return parts.filter((part) => part.length > 0);
}

/** What `BlurText` takes. */
export type BlurTextProps = {
  /** The copy to reveal. */
  text: string;
  /** How long before the first unit resolves, in milliseconds. Default 0. */
  delay?: number;
  /** How far apart units start, in milliseconds. Default 40. */
  step?: number;
  /** One unit's resolve, in milliseconds. Default `MOTION.slow` (240). */
  duration?: number;
  /** How far a unit travels, in points. Default 10. */
  distance?: number;
  /** How blurred a unit starts, in points. Default 8. */
  blur?: number;
  /** The row's alignment. Default `"left"`. */
  align?: "left" | "center" | "right";
  /** Change this value to reveal the copy again. */
  replayKey?: string | number | boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  testID?: string;
};

/** Copy that resolves unit by unit from blur, fade and a little travel.
 * Reduced motion shows every unit at once; a replay hides it again. */
export function BlurText(props: BlurTextProps) {
  const visible = signal(0);

  effect(() => {
    const text = props.text;
    const replay = props.replayKey;
    const delay = Math.max(0, props.delay ?? 0);
    const step = Math.max(0, props.step ?? 40);
    void replay;
    const parts = segmentsOf(text);
    visible.set(0);
    if (parts.length === 0) return;
    if (reduceMotion()) {
      visible.set(parts.length);
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let index = 0; index < parts.length; index++) {
      timers.push(setTimeout(() => visible.set(index + 1), delay + 16 + index * step));
    }
    return () => {
      for (const timer of timers) clearTimeout(timer);
    };
  });

  const justify = (): NonNullable<ViewStyle["justifyContent"]> =>
    props.align === "center" ? "center" : props.align === "right" ? "flex-end" : "flex-start";
  const timing = () => motion(props.duration ?? MOTION.slow, MOTION.float, "opacity, filter, transform");
  const styleOf = (index: number): ViewStyle => {
    const shown = index < visible();
    const transition = timing();
    return {
      opacity: shown ? 1 : 0,
      filter: shown ? "blur(0px)" : `blur(${Math.max(0, props.blur ?? 8)}px)`,
      translate: [0, shown ? 0 : Math.max(0, props.distance ?? 10)],
      transitionDelay:
        transition.transitionDuration === 0
          ? 0
          : Math.max(0, props.delay ?? 0) + index * Math.max(0, props.step ?? 40),
      ...transition,
    };
  };

  return (
    <View
      testID={props.testID}
      accessible
      accessibilityLabel={props.text}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "baseline",
        justifyContent: justify(),
        ...(props.style ?? {}),
      }}
    >
      <Each of={segmentsOf(props.text)} key="index">
        {(part, index) => (
          <View
            testID={props.testID ? `${props.testID}-${index()}` : undefined}
            style={styleOf(index())}
          >
            <Text
              style={{
                fontSize: 15,
                lineHeight: 22,
                color: token("foreground"),
                ...(props.textStyle ?? {}),
              }}
            >
              {part()}
            </Text>
          </View>
        )}
      </Each>
    </View>
  );
}

// ---------------------------------------------------------------------------
// SpotlightCard
// ---------------------------------------------------------------------------

/** What `SpotlightCard` takes. */
export type SpotlightCardProps = {
  /** The spotlight's radius in points. Default 220. */
  radius?: number;
  /** The card's corner radius. Default `R.card` (14). */
  cornerRadius?: number;
  /** The light's colour. Defaults to the theme's brand. */
  color?: string;
  /** How much of the colour the light holds, 0..1. Default 0.9. */
  intensity?: number;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
};

/** A glass card with a radial light that follows the pointer. With no pointer
 * (a phone, or reduced motion) the light rests at the centre. */
export function SpotlightCard(props: SpotlightCardProps) {
  const pointer = signal<{ x: number; y: number } | null>(null);
  const size = signal({ width: 0, height: 0 });
  const corner = () => Math.max(0, props.cornerRadius ?? R.card);

  const light = (): ViewStyle => {
    const color = props.color ?? token("brand");
    const strength = clamp(props.intensity ?? 0.9, 0, 1);
    const radius = Math.max(40, props.radius ?? 220);
    const at = reduceMotion() ? null : pointer();
    const box = size();
    // Paint the light as a gradient in the card's own box: a fixed 2r square
    // would extend past a narrow card even when clipped.
    const x = at && box.width > 0 ? (clamp(at.x - 1, 0, box.width) / box.width) * 100 : 50;
    const y = at && box.height > 0 ? (clamp(at.y - 1, 0, box.height) / box.height) * 100 : 50;
    const stop = clamp((radius / 220) * 68, 20, 100);
    return {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      ...corners(concentric(props.cornerRadius ?? R.card, 1)),
      pointerEvents: "none",
      opacity: clamp((colorScheme() === "dark" ? 0.36 : 0.5) * strength, 0, 1),
      backgroundImage: `radial-gradient(circle at ${x.toFixed(1)}% ${y.toFixed(1)}%, ${color}, transparent ${stop.toFixed(0)}%)`,
    };
  };

  return (
    <View
      testID={props.testID}
      onMouseMove={(event) => pointer.set({ x: event.position.x, y: event.position.y })}
      onMouseLeave={() => pointer.set(null)}
      onLayout={({ bounds }) => size.set({ width: bounds.size.width, height: bounds.size.height })}
      style={[
        {
          ...pane(),
          position: "relative",
          overflow: "hidden",
          padding: 18,
          ...corners(corner()),
        },
        props.style ?? {},
      ]}
    >
      <View style={light()} />
      <View style={{ position: "relative", gap: 8 }}>{props.children}</View>
    </View>
  );
}
