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

/** A token colour with an explicit alpha byte (Canvas gradients need CSS
 * colours). `token()` returns `#rrggbbaa` (and callers may pass #rgb/#rgba/
 * #rrggbb); replace any existing alpha so the falloff actually varies. */
function withAlpha(color: string, alpha: number) {
  const a = Math.round(clamp(alpha, 0, 1) * 255)
    .toString(16)
    .padStart(2, "0");
  if (/^#[0-9a-fA-F]{8}$/.test(color)) return `${color.slice(0, 7)}${a}`;
  if (/^#[0-9a-fA-F]{6}$/.test(color)) return `${color}${a}`;
  if (/^#[0-9a-fA-F]{4}$/.test(color)) return `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}${a}`;
  if (/^#[0-9a-fA-F]{3}$/.test(color)) return `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}${a}`;
  return color;
}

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
  /** Softness of the beam's trailing falloff (0–6, default 3). */
  trail?: number;
  /** Holds the beam at a fixed point on the frame. */
  paused?: boolean;
  style?: ViewStyle;
  children?: JSX.Element;
  testID?: string;
};

/** A light that runs around a rounded frame: a rotating conic gradient
 * strokes the rounded rect in one continuous pass, so its falloff has no
 * dashed seams or stepped tails (orbiting-edge AI shimmer). Canvas 2D;
 * reduced motion parks the light instead of leaving an empty box. */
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
    const color = props.color ?? token("brand");
    const light = colorScheme() !== "dark";
    const trail = clamp(props.trail ?? 3, 0, 6);
    const at = reduceMotion() || props.paused ? 0.25 : phase();
    // A conic gradient rotates its beam around the frame's centre; both passes
    // stroke the same rounded rect, so the glow and core are perfectly aligned
    // and every frame is continuous around corners.
    const angle = at * Math.PI * 2;
    const beam = cx.createConicGradient(angle, width / 2, height / 2);
    const soft = 0.62 + trail * 0.05;
    beam.addColorStop(0, withAlpha(color, 0));
    beam.addColorStop(0.24, withAlpha(color, 0.015));
    beam.addColorStop(0.46, withAlpha(color, 0.10));
    beam.addColorStop(0.64, withAlpha(color, 0.34));
    beam.addColorStop(0.77, withAlpha(color, soft));
    beam.addColorStop(0.84, withAlpha(color, 0.86));
    beam.addColorStop(0.89, withAlpha(color, 0.42));
    beam.addColorStop(0.95, withAlpha(color, 0.08));
    beam.addColorStop(1, withAlpha(color, 0));

    cx.save();
    cx.lineWidth = 1;
    cx.strokeStyle = token("glass-edge");
    cx.beginPath();
    cx.roundRect(inset, inset, boxWidth, boxHeight, radius);
    cx.stroke();
    cx.restore();

    // Soft halo.
    cx.save();
    cx.lineWidth = stroke * 3.4;
    cx.lineCap = "round";
    cx.strokeStyle = beam;
    cx.shadowColor = color;
    cx.shadowBlur = stroke * (light ? 8 : 7);
    cx.globalAlpha = light ? 0.5 : 0.56;
    cx.beginPath();
    cx.roundRect(inset, inset, boxWidth, boxHeight, radius);
    cx.stroke();
    cx.restore();

    // Bright core.
    cx.save();
    cx.lineWidth = stroke;
    cx.lineCap = "round";
    cx.strokeStyle = beam;
    cx.shadowColor = color;
    cx.shadowBlur = stroke * (light ? 4 : 3);
    cx.globalAlpha = 0.96;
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
 * Splits copy into reveal units while preserving the exact characters: Latin
 * words keep their trailing whitespace (so the paragraph can wrap there), and
 * each CJK character stands alone.
 */
function segmentsOf(text: string): string[] {
  const parts: string[] = [];
  let current = "";
  const flush = () => {
    if (current.length > 0) {
      parts.push(current);
      current = "";
    }
  };
  for (const char of Array.from(text)) {
    if (CJK.test(char)) {
      flush();
      parts.push(char);
      continue;
    }
    current += char;
    if (/\s/u.test(char)) flush();
  }
  flush();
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
 * Each unit is an inline View inside one Text paragraph, so the copy wraps,
 * spaces and baseline stay those of a single paragraph while the View carries
 * the blur/fade/travel transition (nested Text spans only style glyphs). Each
 * unit is triggered once by its own timer — no double transition delay — and
 * replay snaps the units to hidden before re-running the timers. Reduced
 * motion shows every unit at once. */
export function BlurText(props: BlurTextProps) {
  const visible = signal(0);
  const animate = signal(false);

  effect(() => {
    const text = props.text;
    const replay = props.replayKey;
    const delay = Math.max(0, props.delay ?? 0);
    const step = Math.max(0, props.step ?? 40);
    void replay;
    const parts = segmentsOf(text);
    // Snap every unit to its blurred starting look without animating back,
    // then enable transitions after the first hidden frame paints.
    animate.set(false);
    visible.set(0);
    if (parts.length === 0) return;
    if (reduceMotion()) {
      visible.set(parts.length);
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const frame = requestAnimationFrame(() => {
      animate.set(true);
      timers.push(setTimeout(() => visible.set(1), delay + 16));
      for (let index = 1; index < parts.length; index++) {
        timers.push(setTimeout(() => visible.set(index + 1), delay + 16 + index * step));
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      for (const timer of timers) clearTimeout(timer);
    };
  });

  const align = (): "left" | "center" | "right" => (props.align === "center" ? "center" : props.align === "right" ? "right" : "left");
  const unitStyle = (index: number): ViewStyle => {
    const shown = index < visible();
    const timing = animate() ? motion(props.duration ?? MOTION.slow, MOTION.float, "opacity, filter, transform") : {};
    return {
      opacity: shown ? 1 : 0,
      filter: shown ? "blur(0px)" : `blur(${Math.max(0, props.blur ?? 8)}px)`,
      translate: [0, shown ? 0 : Math.max(0, props.distance ?? 10)],
      ...timing,
    };
  };

  return (
    <View
      testID={props.testID}
      accessible
      accessibilityLabel={props.text}
      style={{
        width: "100%",
        alignItems: align() === "center" ? "center" : align() === "right" ? "flex-end" : "flex-start",
        ...(props.style ?? {}),
      }}
    >
      <Text
        style={{
          fontSize: 15,
          lineHeight: 22,
          color: token("foreground"),
          textAlign: align(),
          ...(props.textStyle ?? {}),
        }}
      >
        <Each of={segmentsOf(props.text)} key={(part, index) => `${index}-${part}`}>
          {(part, index) => (
            <View
              testID={props.testID ? `${props.testID}-${index()}` : undefined}
              style={{ flexDirection: "row", alignItems: "baseline", verticalAlign: "baseline", ...unitStyle(index()) }}
            >
              <Text>{part()}</Text>
            </View>
          )}
        </Each>
      </Text>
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

/** A glass card with a radial light that follows the pointer. The light
 * eases toward the pointer at a speed that grows with the distance to it and
 * glides/fades out on release, instead of snapping between positions. With
 * reduced motion (or a platform with no pointer) it rests at the centre. */
export function SpotlightCard(props: SpotlightCardProps) {
  const light = signal({ x: 0.5, y: 0.5, amount: 1 });
  const size = signal({ width: 0, height: 0 });
  const corner = () => Math.max(0, props.cornerRadius ?? R.card);
  let target = { x: 0.5, y: 0.5 };
  let hovering = false;
  let frame = 0;
  let previous = 0;

  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };
  const tick = (now: number) => {
    frame = 0;
    const dt = Math.min(0.05, Math.max(0.001, (previous > 0 ? now - previous : 16.7) / 1000));
    previous = now;
    const current = light();
    let { x, y, amount } = current;
    const dx = target.x - x;
    const dy = target.y - y;
    const distance = Math.hypot(dx, dy);
    if (hovering) {
      // The farther the pointer, the faster the light chases it — always an
      // eased approach, never a single-frame jump.
      const rate = Math.min(15, 2.5 + distance * 40);
      const follow = 1 - Math.exp(-rate * dt);
      x += dx * follow;
      y += dy * follow;
      amount += (1 - amount) * (1 - Math.exp(-12 * dt));
    } else {
      // Release: finish gliding toward the last pointer spot while fading out.
      if (distance > 0.0005) {
        const follow = 1 - Math.exp(-Math.min(26, 6 + distance * 96) * dt);
        x += dx * follow;
        y += dy * follow;
      }
      amount += (0 - amount) * (1 - Math.exp(-4.6 * dt));
    }
    const settling = hovering ? distance > 0.0008 || amount < 0.995 : amount > 0.004 || distance > 0.001;
    if (settling) {
      light.set({ x, y, amount });
      frame = requestAnimationFrame(tick);
    } else {
      light.set({ x: hovering ? target.x : x, y: hovering ? target.y : y, amount: hovering ? 1 : 0 });
    }
  };
  const wake = () => {
    if (frame) return;
    previous = 0;
    frame = requestAnimationFrame(tick);
  };
  effect(() => {
    return () => stop();
  });

  const lightStyle = (): ViewStyle => {
    const color = props.color ?? token("brand");
    const strength = clamp(props.intensity ?? 0.9, 0, 1);
    const radius = Math.max(40, props.radius ?? 220);
    const state = reduceMotion() ? { x: 0.5, y: 0.5, amount: 1 } : light();
    const stopAt = clamp((radius / 220) * 68, 20, 100);
    return {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      ...corners(concentric(props.cornerRadius ?? R.card, 1)),
      pointerEvents: "none",
      opacity: clamp((colorScheme() === "dark" ? 0.36 : 0.5) * strength * state.amount, 0, 1),
      backgroundImage: `radial-gradient(circle at ${(state.x * 100).toFixed(1)}% ${(state.y * 100).toFixed(1)}%, ${color}, transparent ${stopAt.toFixed(0)}%)`,
    };
  };

  const move = (px: number, py: number) => {
    if (reduceMotion()) return;
    const box = size();
    const nx = box.width > 0 ? clamp(px / box.width, 0, 1) : 0.5;
    const ny = box.height > 0 ? clamp(py / box.height, 0, 1) : 0.5;
    target = { x: nx, y: ny };
    hovering = true;
    wake();
  };

  return (
    <View
      testID={props.testID}
      onMouseMove={(event) => move(event.position.x, event.position.y)}
      onMouseLeave={() => {
        if (reduceMotion()) return;
        hovering = false;
        wake();
      }}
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
      <View testID={props.testID ? `${props.testID}-light` : undefined} style={lightStyle()} />
      <View style={{ position: "relative", gap: 8 }}>{props.children}</View>
    </View>
  );
}
