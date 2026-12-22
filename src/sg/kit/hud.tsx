// The HUD primitives: voice waveform, live transcript and inline consent.
//
// They are the shared P0 layer for the voice HUD (issues #104/#105/#106/#107;
// design decisions and deviations:
// openspec/changes/feat-sg-hud-primitives/design.md): a Canvas waveform on the
// signal token, a clamped streaming transcript that never jumps, and a
// default-deny consent bar whose countdown and focus rules are enforced in the
// component rather than left to each consumer.
//
// Rules kept here, for every component:
// - colours come from `token()` (no hex), surfaces from `../materials`;
// - every radius is a superellipse through `corners()`; nested ones through
//   `concentric()`;
// - state changes carry `motion()`/the shared `MOTION` vocabulary;
// - reduced motion lands on a deterministic static frame or still advances a
//   safety countdown, and every loop/timer/key binding is released on unmount;
// - copy and labels arrive as props: no i18n import here.

import {
  Canvas,
  effect,
  keymap,
  reduceMotion,
  signal,
  Text,
  token,
  View,
  type CanvasRenderingContext2D,
  type TextStyle,
  type ViewRef,
  type ViewStyle,
} from "nsh";
import { Button, Kbd } from "./base";
import { Icon, type IconName } from "../Icon";
import { corners, hudBackdrop, hudSurface, R, toneInk, type HudSurfaceOptions } from "../materials";
import { MOTION, motion } from "../motion";

// ---------------------------------------------------------------------------
// AudioLevel and Waveform
// ---------------------------------------------------------------------------

/** The HUD voice states the waveform knows. A superset of the issue's
 * `idle | listening | speaking` draft, matching the voice HUD state table. */
export type WaveformState =
  | "idle"
  | "wake"
  | "listening"
  | "transcribing"
  | "speaking"
  | "permission"
  | "done"
  | "error"
  | "offline";

/** The colour a waveform can take. `signal` is the default brand-cyan voice
 * colour; `permission` defaults to `warning` (the held-back press). */
export type WaveformTone = "signal" | "warning" | "foreground" | "muted" | "success" | "destructive";

/** Per-bar height options for `AudioLevel.bars`. */
export type AudioLevelBarsOptions = {
  /** How many bars to return (16 by default). */
  count?: number;
  /** Explicit per-bar heights, resampled to `count`; wins over the state. */
  bands?: readonly number[];
  /** A real normalised level 0..1; omitted uses the state's envelope. */
  level?: number;
  /** Seconds into the animation; 0 for a static frame. */
  t?: number;
  /** Evaluate the deterministic static frame (design static level, t = 0). */
  still?: boolean;
};

/** The static level of a state (voice HUD `staticLevel`): the level a
 * reduced-motion frame rests at. */
const STATIC_LEVEL: Record<WaveformState, number> = {
  idle: 0.16,
  wake: 0.22,
  listening: 0.72,
  transcribing: 0.34,
  speaking: 0.5,
  permission: 0.16,
  done: 0.24,
  error: 0.06,
  offline: 0.04,
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

/** Idle breath angular rate derived from `MOTION.breath`: one cycle over
 * 4800 ms, 2π / 4.8 ≈ 1.309 rad/s. */
const BREATH_RATE = (2 * Math.PI) / (MOTION.breath / 1000);

/**
 * The pure audio-level helpers beside `Waveform` (issue #104). Nothing here
 * touches a renderer, so consumers can feed real microphone samples and unit
 * test the mapping without mounting a view.
 */
export const AudioLevel = {
  /** Clamp a value into `[min, max]` (0..1 by default). */
  normalize(value: number, min = 0, max = 1): number {
    return clamp(value, min, max);
  },

  /** Root-mean-square of PCM samples, normalised by `fullScale` (32768 for
   * Int16). Empty or silent samples return 0. */
  rms(samples: ArrayLike<number>, fullScale = 32768): number {
    if (!samples || samples.length === 0) return 0;
    const scale = Number.isFinite(fullScale) && fullScale > 0 ? fullScale : 32768;
    let sum = 0;
    for (let i = 0; i < samples.length; i += 1) {
      const value = Number(samples[i]) / scale;
      if (Number.isFinite(value)) sum += value * value;
    }
    return Math.sqrt(sum / samples.length);
  },

  /** The voice HUD RMS-to-level mapping: RMS in dBFS, mapped linearly over
   * `floorDb..ceilingDb` (-50..0 by default) to 0..1. */
  level(samples: ArrayLike<number>, opts: { floorDb?: number; ceilingDb?: number; fullScale?: number } = {}): number {
    const r = AudioLevel.rms(samples, opts.fullScale ?? 32768);
    if (r <= 0) return 0;
    const floor = opts.floorDb ?? -50;
    const ceiling = opts.ceilingDb ?? 0;
    const db = 20 * Math.log10(r);
    return clamp((db - floor) / Math.max(1e-6, ceiling - floor), 0, 1);
  },

  /** One-frame level smoothing: rises with `attack` (0.24) faster than it
   * falls with `release` (0.10), the HUD's asymmetric follower. */
  smooth(previous: number, target: number, attack = 0.24, release = 0.1): number {
    const from = clamp(previous, 0, 1);
    const to = clamp(target, 0, 1);
    const factor = to > from ? attack : release;
    return from + (to - from) * clamp(factor, 0, 1);
  },

  /** The design's static level for a state: the level a deterministic frame
   * (reduced motion, or an un-driven demo) rests at. */
  staticLevel(state: WaveformState = "idle"): number {
    return STATIC_LEVEL[state] ?? STATIC_LEVEL.idle;
  },

  /** The demonstration level envelope at time `t` seconds (the voice HUD
   * prototype's `dynamicLevel`). A real `level` prop bypasses this; it exists
   * so the preview and fixtures animate without claiming a microphone. The
   * idle fallback breathes at the shared `MOTION.breath` cadence. */
  envelope(state: WaveformState = "idle", t = 0): number {
    const at = Number.isFinite(t) ? t : 0;
    if (state === "listening") {
      const gate = 0.52 + 0.48 * Math.max(0, Math.sin(at * 1.75 + 0.5));
      const syllable = 0.66 + 0.34 * Math.sin(at * 11.7 + 0.8);
      return clamp(0.12 + gate * syllable * 0.76, 0.08, 0.94);
    }
    if (state === "transcribing") return 0.24 + 0.11 * Math.abs(Math.sin(at * 2.4));
    if (state === "speaking") return 0.3 + 0.22 * Math.abs(Math.sin(at * 3.5 + 1.1));
    if (state === "wake") return 0.18 + 0.1 * Math.max(0, Math.sin(at * 2.1));
    if (state === "permission") return 0.16 + 0.04 * Math.abs(Math.sin(at * 1.6));
    if (state === "done") return 0.22 + 0.04 * Math.sin(at * 2);
    if (state === "error") return 0.06;
    if (state === "offline") return 0.035;
    return clamp(0.15 + 0.055 * Math.sin(at * BREATH_RATE), 0.02, 1);
  },

  /**
   * Per-bar heights 0..1 for a state (or an explicit `bands` list, resampled
   * to `count`). The shape follows the design's centred envelope: the middle
   * bars rise higher, each state has its own wave rhythm, and a static frame
   * is simply `t = 0` with `staticLevel`.
   */
  bars(state: WaveformState = "idle", opts: AudioLevelBarsOptions = {}): number[] {
    const count = Number.isFinite(opts.count) ? Math.max(1, Math.round(opts.count as number)) : 16;
    const bands = opts.bands;
    if (bands && bands.length > 0) {
      return Array.from({ length: count }, (_, i) => {
        const at = count === 1 ? 0 : Math.round((i * (bands.length - 1)) / (count - 1));
        return clamp(Number(bands[at]), 0.02, 1);
      });
    }
    const still = Boolean(opts.still);
    const t = still ? 0 : Number.isFinite(opts.t) ? (opts.t as number) : 0;
    const level =
      opts.level !== undefined
        ? clamp(opts.level, 0, 1)
        : still
          ? AudioLevel.staticLevel(state)
          : AudioLevel.envelope(state, t);
    const out: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const center = 0.58 + 0.42 * Math.sin((Math.PI * (i + 0.5)) / count);
      let v = 0.04;
      if (state === "listening") {
        const sway = 0.35 + 0.65 * Math.abs(Math.sin(i * 1.07 + t * 4.2 + Math.sin(i * 0.37) * 0.8));
        v = 0.08 + level * (0.55 + 0.45 * sway) * center;
      } else if (state === "transcribing") {
        const crawl = 0.45 + 0.55 * Math.abs(Math.sin(i * 0.72 + t * 1.9));
        v = 0.06 + level * (0.48 + 0.52 * crawl) * center;
      } else if (state === "speaking") {
        const talk = 0.4 + 0.6 * Math.abs(Math.sin(i * 0.89 + t * 2.8 + 0.4));
        v = 0.08 + level * (0.52 + 0.48 * talk) * center;
      } else if (state === "wake") {
        const rise = 0.5 + 0.5 * Math.abs(Math.sin(i * 0.82 + t * 1.5));
        v = 0.08 + level * 1.05 * rise * center;
      } else if (state === "permission") {
        const held = 0.42 + 0.58 * Math.abs(Math.sin(i * 0.67 + t * 1.15 + 0.4));
        v = 0.05 + level * 1.15 * held * center;
      } else if (state === "done") {
        const rest = 0.55 + 0.45 * Math.abs(Math.sin(i * 0.8 + t * 1.4 + 0.2));
        v = 0.06 + level * 0.85 * rest * center;
      } else if (state === "error") {
        v = 0.04 + level * 0.6 * (0.55 + 0.45 * Math.abs(Math.sin(i * 0.5 + t * 0.9))) * center;
      } else if (state === "offline") {
        v = 0.04 + level * 0.45 * center;
      } else {
        const rest = 0.55 + 0.45 * Math.abs(Math.sin(i * 0.74 + t * BREATH_RATE + 0.3));
        v = 0.06 + level * 0.75 * rest * center;
      }
      out.push(clamp(v, 0.02, 1));
    }
    return out;
  },
};

/** The reduced-motion accessor outside a mounted app (a unit test or module
 * read): false rather than throwing. */
function lessMotion(): boolean {
  try {
    return reduceMotion();
  } catch {
    return false;
  }
}

/** The theme colour a waveform tone draws with (mark-level contrast on the
 * HUD face and on the page). */
function waveColor(tone: WaveformTone): string {
  if (tone === "warning") return token("status-interrupted");
  if (tone === "foreground") return token("foreground");
  if (tone === "muted") return token("muted-foreground");
  if (tone === "success") return token("success");
  if (tone === "destructive") return token("destructive");
  return token("signal");
}

/** RingMeter mark ink: the semantic-tone readable ink (`toneInk`), so lit
 * ticks, the core dot and the core icon clear 3:1 over the `signal-soft`
 * core well in both schemes (raw `status-interrupted` on the well is 2.57:1 in
 * light); `foreground`/`muted` tones are already readable inks. */
function ringColor(tone: WaveformTone): string {
  if (tone === "warning") return toneInk("warning");
  if (tone === "success") return toneInk("success");
  if (tone === "destructive") return toneInk("destructive");
  if (tone === "foreground") return token("foreground");
  if (tone === "muted") return token("muted-foreground");
  return toneInk("brand");
}

/** What `Waveform` takes (issue #104 draft plus layout/tone overrides). */
export type WaveformProps = {
  /** A real normalised microphone level 0..1. Omitted animates the design's
   * demonstration envelope so a fixture or preview can show the motion. */
  level?: number;
  /** Explicit per-bar heights 0..1, resampled to `bars`; wins over the state. */
  bands?: readonly number[];
  state?: WaveformState;
  /** How many bars to draw; 16 by default. */
  bars?: number;
  /** Force the deterministic static frame (in addition to the runtime's
   * reduced-motion setting). */
  reducedMotion?: boolean;
  width?: number;
  height?: number;
  /** Bar width and gap in points; 2.5 and 2 by default. */
  barWidth?: number;
  gap?: number;
  /** Defaults to `warning` for `permission` and `signal` otherwise. */
  tone?: WaveformTone;
  /** Holds the current frame (no loop). */
  paused?: boolean;
  accessibilityLabel?: string;
  style?: ViewStyle;
  testID?: string;
};

/** The overlay layer a Canvas fills. */
const canvasFill: ViewStyle = { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 };

/**
 * Opacity applied to every waveform bar: full opacity keeps the effective
 * composited mark contrast at or above 3:1 in both schemes and over the
 * worst-case desktop endpoints. The light warning token is 3.12:1 on `hud-fill`
 * over the theme surfaces and 3.06:1 over a black desktop, so any lower alpha
 * drops it below the mark threshold (the design's `0.5 + value × 0.46` falloff
 * measured about 1.9–2.2:1 in light). Bar heights still carry the shape; this
 * is a recorded deviation from the prototype's per-bar alpha.
 */
export const WAVEFORM_BAR_ALPHA = 1;

/**
 * A live voice waveform drawn on a Canvas from theme tokens (issue #104).
 * Idle breathes at low amplitude, listening/speaking/wake/transcribing/
 * permission follow the design envelope or a real `level` with the 0.24/0.10
 * attack-release follower, `bands` overrides the shape, and reduced motion
 * lands on a deterministic static frame with no animation loop. The rAF loop
 * is released on unmount and while paused/reduced.
 */
export function Waveform(props: WaveformProps) {
  const phase = signal(0);
  // Width and height are the only props read by the root style, so they must
  // be read through accessors inside the JSX binding: a component body runs
  // once, while signal-backed props (e.g. `width={size()}`) only re-layout
  // when the style expression reads them reactively. Every other numeric
  // prop is read inside `draw` (which Canvas re-runs when the signals it
  // reads change) or inside the animation effect. Both accessors keep the
  // round-3 non-finite fallback, so a NaN/Infinity width or height still
  // resolves to the documented default box instead of a blank canvas.
  const frameWidth = () => Math.max(1, Number.isFinite(props.width) ? (props.width as number) : 94);
  const frameHeight = () => Math.max(1, Number.isFinite(props.height) ? (props.height as number) : 28);
  let seconds = 0;
  let smoothed = AudioLevel.normalize(props.level ?? AudioLevel.staticLevel(props.state ?? "idle"), 0, 1);

  const still = () => Boolean(props.reducedMotion) || lessMotion();
  const live = () => !still() && !Boolean(props.paused);

  effect(() => {
    if (!live()) {
      // Paused or reduced motion: the next live run starts from the static
      // level instead of carrying a stale smoothed value across the gap.
      smoothed = AudioLevel.normalize(props.level ?? AudioLevel.staticLevel(props.state ?? "idle"), 0, 1);
      return;
    }
    let frame = 0;
    let previous: number | undefined;
    const step = (now: number) => {
      if (previous !== undefined) {
        const delta = Math.min(64, Math.max(0, now - previous));
        seconds += delta / 1000;
        phase.set(seconds);
        const state = props.state ?? "idle";
        const target = props.level !== undefined ? AudioLevel.normalize(props.level, 0, 1) : AudioLevel.envelope(state, seconds);
        smoothed = AudioLevel.smooth(smoothed, target);
      }
      previous = now;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };
  });

  const draw = (cx: CanvasRenderingContext2D, { width, height }: { width: number; height: number }) => {
    cx.clearRect(0, 0, width, height);
    const state = props.state ?? "idle";
    const count = Number.isFinite(props.bars) ? Math.max(1, Math.round(props.bars as number)) : 16;
    const frozen = still();
    const t = frozen ? 0 : phase();
    const level = frozen
      ? clamp(props.level ?? AudioLevel.staticLevel(state), 0, 1)
      : props.level !== undefined
        ? smoothed
        : AudioLevel.envelope(state, t);
    const heights = AudioLevel.bars(state, {
      count,
      bands: props.bands,
      level,
      t,
      still: frozen,
    });
    const barWidth = Math.max(0.5, Number.isFinite(props.barWidth) ? (props.barWidth as number) : 2.5);
    const gap = Math.max(0, Number.isFinite(props.gap) ? (props.gap as number) : 2);
    const total = count * barWidth + (count - 1) * gap;
    const originX = Math.max(0, (width - total) / 2);
    cx.fillStyle = waveColor(props.tone ?? (state === "permission" ? "warning" : "signal"));
    cx.globalAlpha = WAVEFORM_BAR_ALPHA;
    for (let i = 0; i < count; i += 1) {
      const value = heights[i] ?? 0;
      const barHeight = Math.max(1.5, Math.min(height, value * height));
      const x = originX + i * (barWidth + gap);
      const y = (height - barHeight) / 2;
      cx.beginPath();
      cx.roundRect(x, y, Math.min(barWidth, Math.max(0, width - x)), barHeight, Math.min(barWidth, barHeight) / 2);
      cx.fill();
    }
    cx.globalAlpha = 1;
  };

  return (
    <View
      testID={props.testID}
      accessible={Boolean(props.accessibilityLabel)}
      accessibilityLabel={props.accessibilityLabel}
      role={props.accessibilityLabel ? "image" : undefined}
      style={{ width: frameWidth(), height: frameHeight(), position: "relative", ...(props.style ?? {}) }}
    >
      <Canvas draw={draw} style={{ ...canvasFill, pointerEvents: "none" }} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// LiveTranscript
// ---------------------------------------------------------------------------

/** What `LiveTranscript` takes (issue #106 draft plus expansion/typography
 * props). `aria-live` in the draft is the native `ariaLive` prop here. */
export type LiveTranscriptProps = {
  text: string;
  /** A partial (still streaming) transcript: reports `busy` to screen readers
   * and shows the trailing caret when `caret` is on. */
  partial?: boolean;
  /** The line clamp; 2 by default. */
  maxLines?: number;
  /** The accessible name of the live region. */
  label?: string;
  /** How changes are announced (nsh `accessibilityLiveRegion`); "polite" by
   * default. */
  ariaLive?: "polite" | "assertive" | "off";
  /** Whether an overflowing transcript can expand; true by default. */
  expandable?: boolean;
  /** Controlled expansion; omitted keeps its own state. */
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  expandLabel?: string;
  collapseLabel?: string;
  /** A trailing caret block for a partial transcript; false by default. */
  caret?: boolean;
  /** Typography overrides: 15/21.3/500 by default (HUD transcript). */
  fontSize?: number;
  lineHeight?: number;
  fontWeight?: "400" | "450" | "500" | "600" | number;
  color?: string;
  style?: ViewStyle;
  testID?: string;
};

/**
 * A streaming transcript line: at most `maxLines` lines with an ellipsis,
 * a stable block top as text grows, native CJK/long-word wrapping, an
 * `ariaLive` region (polite by default), and an expand toggle when the full
 * text overflows the clamp. Empty or whitespace-only text renders nothing,
 * so a HUD can mount it unconditionally without reserving space.
 *
 * Overflow is measured with a hidden zero-height copy of the same paragraph:
 * its `onLayout` reports the unclamped height, which is compared with
 * `maxLines × lineHeight`. No timers, no scroll: a HUD never scrolls text.
 */
export function LiveTranscript(props: LiveTranscriptProps) {
  const innerExpanded = signal(Boolean(props.defaultExpanded));
  const fullHeight = signal(0);
  const isExpanded = () => (props.expanded !== undefined ? Boolean(props.expanded) : innerExpanded());
  const fontSize = () => Math.max(1, Number.isFinite(props.fontSize) ? (props.fontSize as number) : 15);
  const lineHeight = () => Math.max(1, Number.isFinite(props.lineHeight) ? (props.lineHeight as number) : Math.round(fontSize() * 1.42 * 10) / 10);
  const maxLines = () => Math.max(1, Math.round(Number.isFinite(props.maxLines) ? (props.maxLines as number) : 2));
  const text = () => (typeof props.text === "string" ? props.text : props.text == null ? "" : String(props.text));
  const empty = () => text().trim().length === 0;
  const overflowing = () => fullHeight() > maxLines() * lineHeight() + 0.5;
  const canExpand = () => props.expandable !== false && overflowing();
  const toggle = () => {
    const next = !isExpanded();
    if (props.expanded === undefined) innerExpanded.set(next);
    props.onExpandedChange?.(next);
  };
  const typography = (): TextStyle => ({
    fontSize: fontSize(),
    lineHeight: lineHeight(),
    fontWeight: props.fontWeight ?? "500",
    color: props.color ?? token("foreground"),
    letterSpacing: -0.075,
  });
  const controlLabel = () =>
    isExpanded() ? (props.collapseLabel ?? "Show less") : (props.expandLabel ?? "Show full transcript");
  return (
    <If when={!empty()}>
      <View testID={props.testID} style={{ width: "100%", gap: 4, ...(props.style ?? {}) }}>
        <View
          testID={props.testID ? `${props.testID}-surface` : undefined}
          accessibilityLiveRegion={props.ariaLive === "off" ? "none" : (props.ariaLive ?? "polite")}
          accessibilityLabel={props.label}
          accessibilityState={{ busy: Boolean(props.partial) }}
          style={{ width: "100%", position: "relative" }}
        >
          <Text
            testID={props.testID ? `${props.testID}-text` : undefined}
            style={{
              ...typography(),
              width: "100%",
              numberOfLines: isExpanded() ? 0 : maxLines(),
              textOverflow: "ellipsis",
            }}
          >
            {text()}
          </Text>
          <If when={Boolean(props.caret) && Boolean(props.partial)}>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                position: "absolute",
                right: 2,
                bottom: 3,
                width: 2,
                height: Math.max(8, Math.round(lineHeight() - 6)),
                ...corners(1),
                backgroundColor: token("signal"),
                opacity: 0.9,
                ...motion(MOTION.hud, MOTION.ease, "opacity"),
              }}
            />
          </If>
          {/* The hidden measure copy: same width and typography, zero-height
              box, hidden from assistive technology and hit testing. */}
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ position: "absolute", left: 0, right: 0, top: 0, height: 0, overflow: "hidden", opacity: 0 }}
          >
            {/* Keyed by the text: nsh runs onLayout when a view mounts or its
                own frame changes, not when only a child text reflows; a new
                key remounts the probe so every text change re-measures. */}
            <Each of={[text()]}>
              {(value) => (
                <Text
                  testID={props.testID ? `${props.testID}-measure` : undefined}
                  style={{ ...typography(), width: "100%" }}
                  onLayout={(event) => fullHeight.set(event.bounds.size.height)}
                >
                  {value()}
                </Text>
              )}
            </Each>
          </View>
        </View>
        <If when={canExpand()}>
          <Button
            testID={props.testID ? `${props.testID}-toggle` : undefined}
            variant="ghost"
            size="sm"
            label={controlLabel()}
            accessibilityLabel={controlLabel()}
            icon={isExpanded() ? "chevron-up" : "chevron-down"}
            onPress={toggle}
            style={{ alignSelf: "flex-start" }}
          />
        </If>
      </View>
    </If>
  );
}

// ---------------------------------------------------------------------------
// InlineConfirm
// ---------------------------------------------------------------------------

/** Why an inline confirmation was denied (timeout and Escape are denies too). */
export type InlineConfirmDenyReason = "deny" | "escape" | "timeout";

/** The outcome of an inline confirmation. */
export type InlineConfirmOutcome = "confirm" | "deny" | "escape" | "timeout";

/** What `InlineConfirm` takes (issue #107 draft plus HUD surface/copy props). */
export type InlineConfirmProps = {
  /** The consent title, e.g. "Waiting for your confirmation". */
  title: string;
  /** The readable summary of what will happen, e.g. who receives what. */
  summary?: string;
  /** The countdown in whole seconds; 10 by default. 0 disables the timer. */
  countdown?: number;
  confirmLabel?: string;
  denyLabel?: string;
  /** Resolves as allow. Called at most once per mounted card. */
  onConfirm: () => void;
  /** Resolves as deny/timeout/Escape. Called at most once per mounted card. */
  onDeny?: (reason?: InlineConfirmDenyReason) => void;
  /** A global shortcut that approves; `null` by default. Enter/Return/Space
   * and Escape/Tab/Shift+Tab are refused and never bound: approval is only an
   * explicit click or activating the focused "confirm" button. */
  confirmKey?: string | null;
  /** The key that denies; "Escape" by default. */
  escapeKey?: string;
  /** Where the initial keyboard focus lands; "deny" by default. */
  initialFocus?: "deny" | "confirm";
  /** A formatter for the countdown copy; `(seconds) => `${seconds} s`` by
   * default. The caller localizes it (e.g. "3 s until it cancels"). */
  countdownLabel?: (seconds: number) => string;
  /** The keycap hint beside the deny button; "esc" by default; `null` hides it. */
  denyKeyHint?: string | null;
  /** Show the held warning waveform in the header; true by default. */
  showWaveform?: boolean;
  /** The HUD corner radius; 24 by default (the consent/thinking state). */
  radius?: number;
  /** Override the `hudSurface()` face (e.g. an opaque reduce-transparency face). */
  surface?: ViewStyle;
  /** The platform material options passed to `hudSurface()`/`hudBackdrop()`. */
  surfaceOptions?: HudSurfaceOptions;
  style?: ViewStyle;
  testID?: string;
};

/** Opacity applied to the InlineConfirm countdown bar fill: full opacity
 * keeps the fill (toneInk("warning")) at 6.80–8.88:1 against its 15%
 * warning-ink track across light/dark and the worst-case black/white desktop
 * endpoints. Light measures 7.98–8.15:1; dark measures 6.80–8.88:1 (the
 * 6.80 floor is a white desktop). A lower alpha drops the light scheme below
 * 3:1. */
const CONFIRM_BAR_ALPHA = 1;

/** Keys that must never be bound as a global approve shortcut: a simulated
 * Enter/Return (or Space) must not approve consent, and Escape/Tab must keep
 * their deny/focus-trap roles. */
const FORBIDDEN_CONFIRM_KEYS = new Set(["enter", "return", "numpadenter", "space", "spacebar", "escape", "esc", "tab"]);

/** Whether a confirmKey value is refused as a global approve shortcut (absent,
 * or Enter/Return/Space/Escape/Tab bare or as the key of a chord). Pure, for
 * tests and gates. */
export function isForbiddenConfirmKey(confirmKey: string | null | undefined): boolean {
  if (!confirmKey) return true;
  const raw = String(confirmKey).trim().toLowerCase();
  const plain = raw.split("+").pop() ?? raw;
  return FORBIDDEN_CONFIRM_KEYS.has(raw) || FORBIDDEN_CONFIRM_KEYS.has(plain);
}

/** Normalise a keystroke for `keymap.bind`, or null when it is absent, not a
 * plain key, or a forbidden approve key. */
function confirmKeystroke(confirmKey: string | null | undefined): string | null {
  if (isForbiddenConfirmKey(confirmKey)) return null;
  const raw = String(confirmKey).trim().toLowerCase();
  if (!/^[a-z0-9+_-]+$/.test(raw)) return null;
  return raw;
}

/** Normalise an escape key name for `keymap.bind`; "Escape"/"esc" -> "escape". */
function escapeKeystroke(escapeKey: string | undefined): string {
  const raw = String(escapeKey ?? "Escape").trim().toLowerCase();
  if (!raw || raw === "esc") return "escape";
  return raw;
}

/**
 * An inline safety confirmation (issue #107): an `alertdialog` that sits in
 * the HUD rather than covering the app. Default deny is enforced here:
 *
 * - the initial focus is the deny button (`initialFocus="deny"`);
 * - one deadline drives both the countdown digit (`ceil(remaining/1000)`)
 *   and the 2 px progress bar (`scaleX(remaining/total)`); when it ends the
 *   card resolves as denied with reason "timeout";
 * - Escape denies, the deny button denies, and the card never emits twice;
 * - Tab and Shift+Tab stay trapped between deny and confirm (and return to
 *   deny when focus was outside the card);
 * - `confirmKey` is `null` by default and Enter/Return/Space/Escape/Tab are
 *   refused as global approval bindings, so approval is only a pointer press
 *   or the focused confirm button's own keyboard activation. A focused deny
 *   button keeps Enter (it denies).
 *
 * Reduced motion stops animations but never the countdown: safety text stays
 * readable and the timer still runs. After the first outcome both buttons are
 * disabled; the caller unmounts the card.
 */
export function InlineConfirm(props: InlineConfirmProps) {
  const totalSeconds = () => (Number.isFinite(props.countdown ?? 10) ? Math.max(0, props.countdown ?? 10) : 10);
  const totalMs = () => Math.round(totalSeconds() * 1000);
  const remaining = signal(totalMs());
  const resolved = signal<InlineConfirmOutcome | null>(null);
  const focusOn = signal<"deny" | "confirm">(props.initialFocus === "confirm" ? "confirm" : "deny");
  let denyRef: ViewRef | null = null;
  let confirmRef: ViewRef | null = null;
  // Plain mirror of `resolved`: timers must not subscribe to the outcome
  // signal (or the countdown would restart when it resolves).
  let finished: InlineConfirmOutcome | null = null;
  let timer: number | undefined;
  // Plain focus mirror: the card tracks whether the keyboard focus is inside
  // it so Tab from outside returns to deny instead of toggling the last button.
  let cardFocused = false;
  let initialFocusApplied = false;

  const done = () => finished !== null;
  const secondsLeft = () => Math.max(0, Math.ceil(remaining() / 1000));
  const ratio = () => (totalMs() <= 0 ? 1 : clamp(remaining() / totalMs(), 0, 1));

  const stopTimer = () => {
    if (timer !== undefined) clearInterval(timer);
    timer = undefined;
  };

  const finish = (outcome: InlineConfirmOutcome) => {
    if (finished !== null) return;
    finished = outcome;
    stopTimer();
    resolved.set(outcome);
    if (outcome === "confirm") props.onConfirm?.();
    else props.onDeny?.(outcome);
  };

  const focusButton = (which: "deny" | "confirm") => {
    focusOn.set(which);
    if (which === "confirm") confirmRef?.focus();
    else denyRef?.focus();
  };

  // Initial focus: the deny button unless the caller asked for confirm. It
  // runs once per mount so a parent re-render cannot steal focus back from a
  // button the user has moved to.
  effect(() => {
    if (initialFocusApplied) return;
    initialFocusApplied = true;
    const target = props.initialFocus === "confirm" ? "confirm" : "deny";
    cardFocused = true;
    focusOn.set(target);
    const node = target === "confirm" ? confirmRef : denyRef;
    node?.focus();
  });

  // One countdown clock: one deadline, 100 ms refresh, shared by the digit
  // and the progress bar. The timer still runs under reduced motion.
  effect(() => {
    const ms = totalMs();
    remaining.set(ms);
    stopTimer();
    if (ms <= 0) return;
    const deadline = Date.now() + ms;
    timer = setInterval(() => {
      if (finished !== null) {
        stopTimer();
        return;
      }
      const left = Math.max(0, deadline - Date.now());
      remaining.set(left);
      if (left <= 0) finish("timeout");
    }, 100);
    return stopTimer;
  });

  // Escape denies; Tab/Shift+Tab stay inside the two buttons; an optional
  // non-Enter confirm shortcut is bound only when it passes the safety check.
  // The bindings are released as soon as the card resolves, so a settled
  // card never keeps Tab or Escape captured.
  effect(() => {
    if (resolved() !== null) return;
    const off: Array<() => void> = [];
    try {
      const esc = escapeKeystroke(props.escapeKey);
      if (esc) off.push(keymap.bind(esc, () => finish("escape")));
    } catch {
      // An invalid escape key simply leaves Escape unbound; default deny holds.
    }
    const trapTab = () => {
      if (done()) return;
      // Focus outside the card (a pointer elsewhere, or a click on another
      // control): Tab returns to the default-deny button first, as the
      // prototype does, instead of toggling from the last tracked focus.
      if (!cardFocused) {
        focusButton("deny");
        return;
      }
      focusButton(focusOn() === "deny" ? "confirm" : "deny");
    };
    try {
      off.push(keymap.bind("tab", trapTab));
      off.push(keymap.bind("shift+tab", trapTab));
      const key = confirmKeystroke(props.confirmKey);
      if (key) off.push(keymap.bind(key, () => finish("confirm")));
    } catch {
      // Invalid/forbidden keystrokes never bind: the card stays default deny.
    }
    return () => {
      for (const stop of off) stop();
    };
  });

  const denyHint = () => (props.denyKeyHint === undefined ? "esc" : props.denyKeyHint);
  const countdownText = () => {
    const label = props.countdownLabel ?? ((seconds: number) => `${seconds} s`);
    return label(secondsLeft());
  };
  const barColor = () => token("status-interrupted");
  // The countdown track/fill use AA warning ink (not the raw status colour):
  // the raw warning token is only ~2.6:1 on its own 15% track in light, while
  // warning ink measures 6.80–8.88:1 at full opacity (contrast gate measured,
  // including the black/white desktop endpoints).
  const barInk = () => toneInk("warning");
  const surfaceStyle = (): ViewStyle => ({
    position: "relative",
    overflow: "hidden",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    gap: 8,
    ...hudSurface({ radius: Number.isFinite(props.radius) ? Math.max(0, props.radius as number) : 24, ...(props.surfaceOptions ?? {}) }),
    ...(props.surface ?? {}),
  });

  return (
    <View
      testID={props.testID}
      role="alertdialog"
      accessibilityLabel={props.title}
      accessibilityDescription={props.summary}
      onFocusIn={() => {
        cardFocused = true;
      }}
      onFocusOut={() => {
        cardFocused = false;
        focusOn.set("deny");
      }}
      style={{ width: "100%", ...(props.style ?? {}) }}
    >
      <View
        testID={props.testID ? `${props.testID}-card` : undefined}
        style={surfaceStyle()}
        {...hudBackdrop(props.surfaceOptions ?? {})}
      >
        {/* Header: warning dot, title, and the held warning waveform. The
            6 pt dot and its 3 pt 16% halo are decorative (dot-to-halo 2.63:1
            in light, 2.58:1 over a black desktop; 4.75–6.14:1 in dark): the
            dot is hidden from assistive technology and the warning-ink title
            and countdown carry the status. The dot itself clears 3.12:1 on
            hud-fill in light and 8.15:1 in dark. */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 9, minWidth: 0 }}>
          <View
            testID={props.testID ? `${props.testID}-dot` : undefined}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              width: 6,
              height: 6,
              ...corners(R.pill),
              backgroundColor: barColor(),
              boxShadow: `0 0 0 3px color-mix(in oklab, ${barColor()} 16%, transparent)`,
              ...motion(MOTION.hud, MOTION.ease, "backgroundColor, boxShadow"),
            }}
          />
          <Text
            testID={props.testID ? `${props.testID}-title` : undefined}
            style={{ flex: 1, minWidth: 0, fontSize: 12, lineHeight: 15, fontWeight: "620", letterSpacing: 0.18, color: toneInk("warning") }}
          >
            {props.title}
          </Text>
          <If when={props.showWaveform !== false}>
            <Waveform
              testID={props.testID ? `${props.testID}-wave` : undefined}
              state="permission"
              tone="warning"
              bars={9}
              width={32}
              height={16}
              barWidth={2}
              gap={1.5}
            />
          </If>
        </View>

        {/* Summary: the readable question/subject from the caller. */}
        <If when={Boolean(props.summary)}>
          <View style={{ paddingLeft: 15, minWidth: 0 }}>
            <Text
              testID={props.testID ? `${props.testID}-summary` : undefined}
              style={{ fontSize: 13, lineHeight: 19, fontWeight: "450", color: token("muted-foreground") }}
            >
              {props.summary ?? ""}
            </Text>
          </View>
        </If>

        {/* Footer: countdown copy on the left, deny + confirm on the right. */}
        <View style={{ paddingLeft: 15, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <If when={totalSeconds() > 0}>
            <Text
              testID={props.testID ? `${props.testID}-countdown` : undefined}
              style={{ fontSize: 12, lineHeight: 16, color: toneInk("warning"), fontFamily: "monospace", fontVariant: ["tabular-nums"] }}
            >
              {countdownText()}
            </Text>
          </If>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginLeft: "auto" }}>
            <View
              onFocusIn={() => {
                cardFocused = true;
                focusOn.set("deny");
              }}
            >
              <Button
                ref={(node) => {
                  denyRef = node;
                }}
                testID={props.testID ? `${props.testID}-deny` : undefined}
                label={props.denyLabel ?? "Cancel"}
                accessibilityLabel={props.denyLabel ?? "Cancel"}
                variant="ghost"
                size="sm"
                disabled={resolved() !== null}
                trailing={denyHint() ? <Kbd label={denyHint() ?? ""} /> : undefined}
                onPress={() => finish("deny")}
              />
            </View>
            <View
              onFocusIn={() => {
                cardFocused = true;
                focusOn.set("confirm");
              }}
            >
              <Button
                ref={(node) => {
                  confirmRef = node;
                }}
                testID={props.testID ? `${props.testID}-confirm` : undefined}
                label={props.confirmLabel ?? "Allow"}
                accessibilityLabel={props.confirmLabel ?? "Allow"}
                variant="primary"
                size="sm"
                disabled={resolved() !== null}
                onPress={() => finish("confirm")}
              />
            </View>
          </View>
        </View>

        {/* 2 px countdown bar: same remaining time as the digit. */}
        <If when={totalSeconds() > 0}>
          <View
            testID={props.testID ? `${props.testID}-bar-track` : undefined}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 2,
              overflow: "hidden",
              backgroundColor: `color-mix(in oklab, ${barInk()} 15%, transparent)`,
            }}
          >
            <View
              testID={props.testID ? `${props.testID}-bar` : undefined}
              style={{
                width: "100%",
                height: 2,
                ...corners(R.pill),
                backgroundColor: barInk(),
                opacity: CONFIRM_BAR_ALPHA,
                transformOrigin: "left center",
                scale: [ratio(), 1],
                ...motion(MOTION.fast, MOTION.ease, "transform"),
              }}
            />
          </View>
        </If>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// RingMeter
// ---------------------------------------------------------------------------

/** The default tick count of the RingMeter (issue #109, direction B). */
export const RING_METER_TICKS = 60;

/** The two design sizes of the RingMeter; the 196 pt ring stays crisp. */
export const RING_METER_SIZES = [96, 196] as const;

/**
 * Opacity applied to the RingMeter's lit ticks: full opacity keeps the lit
 * tick mark (the semantic tone ink from `toneInk()`, brand tone by default)
 * at or above 3:1 over the HUD face and over the `signal-soft` core well in
 * both schemes and over the black/white desktop endpoints. Pending ticks stay
 * the raw translucent `signal-line` layer (a track, not an ink).
 */
export const RING_METER_MARK_ALPHA = 1;

/** Which core content the RingMeter centres: a breathing signal dot, a Lucide
 * icon or the progress count. */
export type RingMeterCore = "dot" | "icon" | "count";

/** One tick's progress state: a completed tick, the partially covered head
 * tick, or a still-pending tick. */
export type RingMeterTickStatus = "done" | "current" | "pending";

/** One tick of the RingMeter: its angle, radial amplitude and progress. */
export type RingMeterTick = {
  index: number;
  /** Canvas angle in radians (0 at 3 o'clock, 12 o'clock at −π/2), clockwise around the dial. */
  angle: number;
  /** Radial amplitude 0..1 from the shared level/waveform source. */
  amplitude: number;
  /** Share of this tick inside `progress`, 0..1. */
  fill: number;
  status: RingMeterTickStatus;
};

/** What `ringMeterTicks` takes: the same state/level/time terms the Canvas
 * draws with, plus `count` and `progress`. */
export type RingMeterTickOptions = {
  count?: number;
  progress?: number;
  level?: number;
  state?: WaveformState;
  t?: number;
  still?: boolean;
};

/**
 * The one source behind `RingMeter`: every tick's angle, radial amplitude
 * (the level/waveform) and progress status come from this pure function.
 *
 * - `amplitude` is `AudioLevel.bars(state, { count, level, t, still })`, so
 *   the ring's waveform and level follow the same envelope/attack-release
 *   vocabulary as `Waveform`/`AudioLevel`; an explicit `level` bypasses the
 *   envelope, and `still` evaluates the deterministic static frame at `t = 0`.
 * - `fill` is the tick's share of `progress × count`: `1` for completed ticks
 *   (`done`), between `0` and `1` for the single head tick (`current`), and
 *   `0` for pending ticks.
 * - Ticks start at 12 o'clock (`angle = -π/2`) and run clockwise.
 *
 * Non-finite numeric inputs fall back to the documented defaults (count 60,
 * progress 0, t 0); out-of-range progress/level clamp to 0..1.
 */
export function ringMeterTicks(opts: RingMeterTickOptions = {}): RingMeterTick[] {
  const state = opts.state ?? "idle";
  const count = Number.isFinite(opts.count) ? Math.max(1, Math.round(opts.count as number)) : RING_METER_TICKS;
  const progress = clamp(Number.isFinite(opts.progress) ? (opts.progress as number) : 0, 0, 1);
  const still = Boolean(opts.still);
  const t = still ? 0 : Number.isFinite(opts.t) ? (opts.t as number) : 0;
  const level =
    opts.level !== undefined
      ? clamp(opts.level, 0, 1)
      : still
        ? AudioLevel.staticLevel(state)
        : AudioLevel.envelope(state, t);
  const amplitudes = AudioLevel.bars(state, { count, level, t, still });
  const covered = progress * count;
  const ticks: RingMeterTick[] = [];
  for (let index = 0; index < count; index += 1) {
    const fill = clamp(covered - index, 0, 1);
    const status: RingMeterTickStatus = fill >= 1 ? "done" : fill > 0 ? "current" : "pending";
    ticks.push({
      index,
      angle: -Math.PI / 2 + (Math.PI * 2 * index) / count,
      amplitude: amplitudes[index] ?? 0,
      fill,
      status,
    });
  }
  return ticks;
}

/** The voice states that animate a RingMeter; idle/done/error/offline are
 * deterministic static frames (no rAF loop). */
function ringActive(state: WaveformState): boolean {
  return state === "wake" || state === "listening" || state === "transcribing" || state === "speaking" || state === "permission";
}

/** What `RingMeter` takes (issue #109 draft plus tone/accessibility overrides). */
export type RingMeterProps = {
  /** The voice state driving the waveform/level envelope and the active look;
   * idle, done, error and offline hold one static frame. */
  state?: WaveformState;
  /** The completed share of the ring, 0..1 (0 by default): lit ticks run from
   * 12 o'clock clockwise to the progress head. */
  progress?: number;
  /** A real normalised level 0..1. Omitted animates the state's design
   * envelope while active; a supplied level uses the 0.24/0.10 attack-release
   * follower. */
  level?: number;
  /** How many ticks the ring draws; 60 by default (`RING_METER_TICKS`). */
  ticks?: number;
  /** The instrument's square box in points; the design sizes are 96 and 196
   * (`RING_METER_SIZES`). Non-finite or below 24 falls back/clamps. */
  size?: number;
  /** The centre content: a breathing dot (default), a Lucide icon or the
   * progress count. */
  core?: RingMeterCore;
  /** The Lucide icon for `core="icon"`; `activity` by default. */
  icon?: IconName;
  /** The ink for lit ticks, the dot and the icon; defaults to `warning` for
   * `permission` and `signal` otherwise (the Waveform mapping), then resolves
   * through `ringColor()`: `toneInk("brand")` for the default/`signal` tone,
   * `toneInk("warning")`/`toneInk("success")`/`toneInk("destructive")` for those
   * tones, `token("foreground")`/`token("muted-foreground")` for `foreground`/`muted`. */
  tone?: WaveformTone;
  /** Formats the count core and the accessible value; `${percent}%` by
   * default. The caller localizes it (e.g. "42 percent"). */
  valueLabel?: (percent: number) => string;
  /** Force the deterministic static frame (in addition to reduced motion). */
  reducedMotion?: boolean;
  /** Holds the current frame (no loop). */
  paused?: boolean;
  /** The accessible name; the value is always exposed as a `progressbar`
   * 0..100 with `valueLabel(percent)` as the text. */
  accessibilityLabel?: string;
  style?: ViewStyle;
  testID?: string;
};

/**
 * A circular 60-tick instrument (issue #109, direction B only). Progress,
 * level and the radial waveform are one source: `ringMeterTicks()` returns
 * the ticks the Canvas draws, with amplitudes from `AudioLevel.bars` and
 * completion from `progress`. Pending ticks draw in `token("signal-line")`,
 * completed/head ticks and the dot/icon in the readable tone ink
 * (`toneInk("brand")` by default, `toneInk("warning")` for permission) at
 * `RING_METER_MARK_ALPHA` 1, and the core well/halo use `token("signal-soft")`
 * — no new theme token and no hex.
 *
 * The core is a dot (breathing while active), a Lucide icon or a tabular
 * count; the root is an accessible `progressbar` (`accessibilityValue`
 * 0..100). Active states (wake, listening, transcribing, speaking,
 * permission) animate at the shared `MOTION.breath` cadence with rAF released
 * on unmount; idle/done/error/offline and reduced motion draw one static
 * frame with no loop. `size` is an accessor read by the root style and core
 * overlays, so a signal-backed 96 → 196 resize re-lays out after mount.
 */
export function RingMeter(props: RingMeterProps) {
  const phase = signal(0);
  const frameSize = () => {
    const size = props.size;
    return Math.max(24, Number.isFinite(size) ? (size as number) : RING_METER_SIZES[0]);
  };
  const core = (): RingMeterCore => (props.core === "icon" || props.core === "count" ? props.core : "dot");
  const progress = () => clamp(Number.isFinite(props.progress) ? (props.progress as number) : 0, 0, 1);
  const percent = () => Math.round(progress() * 100);
  const valueText = () => (props.valueLabel ?? ((value: number) => `${value}%`))(percent());
  const tickCount = () => (Number.isFinite(props.ticks) ? Math.max(1, Math.round(props.ticks as number)) : RING_METER_TICKS);
  const ink = () => ringColor(props.tone ?? ((props.state ?? "idle") === "permission" ? "warning" : "signal"));
  const countFont = () => {
    const base = Math.max(11, Math.round(frameSize() * 0.16));
    const chars = Math.max(1, valueText().length);
    const fit = Math.floor((frameSize() * 0.62) / (chars * 0.62));
    return Math.max(9, Math.min(base, fit));
  };
  const iconSize = () => Math.max(10, Math.round(frameSize() * 0.22));
  let seconds = 0;
  let smoothed = AudioLevel.normalize(props.level ?? AudioLevel.staticLevel(props.state ?? "idle"), 0, 1);

  const still = () => Boolean(props.reducedMotion) || lessMotion();
  const live = () => !still() && !Boolean(props.paused) && ringActive(props.state ?? "idle");

  effect(() => {
    if (!live()) {
      // Paused, reduced or an inactive state: the next live run starts from
      // the static level instead of carrying a stale smoothed value across.
      smoothed = AudioLevel.normalize(props.level ?? AudioLevel.staticLevel(props.state ?? "idle"), 0, 1);
      return;
    }
    let frame = 0;
    let previous: number | undefined;
    const step = (now: number) => {
      if (previous !== undefined) {
        const delta = Math.min(64, Math.max(0, now - previous));
        seconds += delta / 1000;
        phase.set(seconds);
        const state = props.state ?? "idle";
        const target = props.level !== undefined ? AudioLevel.normalize(props.level, 0, 1) : AudioLevel.envelope(state, seconds);
        smoothed = AudioLevel.smooth(smoothed, target);
      }
      previous = now;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };
  });

  const draw = (cx: CanvasRenderingContext2D, { width, height }: { width: number; height: number }) => {
    cx.clearRect(0, 0, width, height);
    const state = props.state ?? "idle";
    const box = Math.min(width, height);
    if (!(box > 0)) return;
    const frozen = still();
    const animated = !frozen && ringActive(state);
    const t = animated ? phase() : 0;
    const level = frozen
      ? clamp(props.level ?? AudioLevel.staticLevel(state), 0, 1)
      : props.level !== undefined
        ? animated
          ? smoothed
          : clamp(props.level, 0, 1)
        : AudioLevel.envelope(state, t);
    // One tick list drives everything on the dial: the radial waveform (level),
    // the lit/progress status and pending track.
    const ticks = ringMeterTicks({ count: tickCount(), progress: progress(), state, level, t, still: frozen });
    const originX = width / 2;
    const originY = height / 2;
    const radius = box / 2 - Math.max(1.5, box * 0.02);
    const band = radius * 0.26;
    const coreRadius = radius * 0.5;
    const inkColor = ringColor(props.tone ?? (state === "permission" ? "warning" : "signal"));
    const breathe = animated ? 0.5 + 0.5 * Math.sin(t * BREATH_RATE) : 0;

    // Core well: a subtle signal-soft disc under the dot/icon/count.
    cx.beginPath();
    cx.arc(originX, originY, coreRadius, 0, Math.PI * 2);
    cx.fillStyle = token("signal-soft");
    cx.fill();

    // Ticks: fixed outer band, amplitude-scaled radial length, round caps.
    cx.lineCap = "round";
    const tickWidth = Math.max(1, box / 64);
    cx.globalAlpha = RING_METER_MARK_ALPHA;
    for (const tick of ticks) {
      const cos = Math.cos(tick.angle);
      const sin = Math.sin(tick.angle);
      const inner = radius - band;
      const outer = inner + band * (0.34 + 0.66 * tick.amplitude);
      cx.strokeStyle = tick.status === "pending" ? token("signal-line") : inkColor;
      cx.lineWidth = tick.status === "current" ? tickWidth * 1.3 : tickWidth;
      cx.beginPath();
      cx.moveTo(originX + cos * inner, originY + sin * inner);
      cx.lineTo(originX + cos * outer, originY + sin * outer);
      cx.stroke();
    }
    cx.globalAlpha = 1;

    if (core() === "dot") {
      const dotBase = Math.max(2.5, box * 0.06);
      cx.beginPath();
      cx.arc(originX, originY, dotBase * (1.6 + 0.9 * breathe), 0, Math.PI * 2);
      cx.fillStyle = token("signal-soft");
      cx.fill();
      cx.beginPath();
      cx.arc(originX, originY, dotBase * (0.86 + 0.28 * breathe), 0, Math.PI * 2);
      cx.fillStyle = inkColor;
      cx.fill();
    } else if (animated) {
      // Icon/count cores breathe through a signal-line pulse ring instead of
      // the dot; static frames leave it off.
      cx.beginPath();
      cx.arc(originX, originY, coreRadius + (3 + 5 * breathe) * (box / 96), 0, Math.PI * 2);
      cx.strokeStyle = token("signal-line");
      cx.lineWidth = Math.max(1, box / 96);
      cx.stroke();
    }
  };

  return (
    <View
      testID={props.testID}
      accessible
      role="progressbar"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: percent(), text: valueText() }}
      style={{ width: frameSize(), height: frameSize(), position: "relative", alignItems: "center", justifyContent: "center", ...(props.style ?? {}) }}
    >
      <Canvas draw={draw} style={{ ...canvasFill, pointerEvents: "none" }} />
      <If when={core() === "icon"}>
        <View testID={props.testID ? `${props.testID}-icon` : undefined} style={{ alignItems: "center", justifyContent: "center" }}>
          <Icon name={props.icon ?? "activity"} size={iconSize()} tint={ink()} />
        </View>
      </If>
      <If when={core() === "count"}>
        <Text
          testID={props.testID ? `${props.testID}-count` : undefined}
          style={{
            fontSize: countFont(),
            lineHeight: Math.round(countFont() * 1.2),
            fontWeight: "600",
            color: token("foreground"),
            fontVariant: ["tabular-nums"],
            numberOfLines: 1,
          }}
        >
          {valueText()}
        </Text>
      </If>
    </View>
  );
}
