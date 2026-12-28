// Solid Glass's own AI/agent components, traced from the pinned upstream
// solid-glass source (commit in `theme/solid-glass.lock.json`).
//
// The components in this module are the ones upstream ships beside its
// shadcn/ui base — the composer, tool-call steps, ask card, context ring,
// status glyph, turn status, task notices, tag, diff view and questionnaire —
// rebuilt as original nsh TSX. They are not React ports: no React code,
// class-name machinery or Tailwind runtime is used, and every surface is a
// Solid Glass material expressed through `token()`/`../materials`.
//
// The visual contract is upstream's own numbers, kept in one place below so
// `scripts/check-ai-parity.mjs` can prove they do not drift. The mapping and
// remaining gaps are recorded in `research/solid-glass-ai-parity.md`.
//
// Rules kept here, as in the rest of the kit:
// - colours come from `token()`, surfaces from `../materials`; no hex;
// - every radius is a superellipse through `corners()`, nested radii through
//   `concentric()`;
// - transitions use `motion()` and the shared `MOTION` vocabulary;
// - visible copy is a prop with an English default, never an i18n import.

import {
  Canvas,
  Scroll,
  computed,
  effect,
  keymap,
  reduceMotion,
  signal,
  Text,
  token,
  View,
  type Accessor,
  type CanvasRenderingContext2D,
  type JSX,
  type TextStyle,
  type ViewRef,
  type ViewStyle,
} from "nsh";
import { Input as BaseTextInput } from "nsh/base";
import { Icon, type IconName } from "../Icon";
import { surfaceStyle } from "../blur-gate";
import { BLUR, corners, hovered, pane, R, selected, toneInk } from "../materials";
import { concentric, MOTION, motion } from "../motion";
import { Button, GradientText, Spinner } from "./base";
import { compositionGate } from "./composition";
import { Popover } from "./overlays";

// ---------------------------------------------------------------------------
// The upstream geometry
// ---------------------------------------------------------------------------

/** `rounded-xl` in the pinned theme: `--radius` (14 px) × 1.4. */
const RADIUS_XL = 19.6;
/** `rounded-md`: `--radius` × 0.8. */
const RADIUS_MD = 11.2;
/** `rounded-sm`: `--radius` × 0.6. */
const RADIUS_SM = 8.4;

/** Upstream's `.glass-panel`: the thinnest pane. */
const glassPanelSurface = (style?: ViewStyle): ViewStyle => ({
  ...surfaceStyle(token("panel"), BLUR.pane),
  ...corners(RADIUS_MD),
  boxShadow: `inset 0 1px 0 ${token("glass-rim")}, 0 0 0 1px ${token("glass-edge")}, 0 1px 2px ${token("glass-contact")}`,
  ...motion(MOTION.slow, MOTION.ease, "backgroundColor, boxShadow"),
  ...(style ?? {}),
});

/** Upstream's `.glass-chosen` / `.glass-held`: the one selected state. */
const glassState = () => selected();

const focusRing = (): ViewStyle => ({ outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: 1 });

const mono = "ui-monospace, Menlo, monospace";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}

// ---------------------------------------------------------------------------
// Composer, ComposerFooter, ComposerFooterEnd, ComposerPick
// ---------------------------------------------------------------------------

export interface ComposerProps {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  onStop?: () => void;
  /** An IME composition started or ended: `true` while composing, `false`
   *  once the composition ends (committed or cancelled). */
  onCompositionChange?: (composing: boolean) => void;
  running?: boolean;
  placeholder?: string;
  /** A name for the textarea; the wrapper keeps the rest of the HTML props. */
  textareaProps?: {
    id?: string;
    accessibilityLabel?: string;
    accessibilityHint?: string;
  };
  /** What is offered before the text (an attach button). */
  leading?: JSX.Element;
  /** What is already attached (tags). */
  tags?: JSX.Element;
  /** Stands above the text (pictures going with the message). */
  above?: JSX.Element;
  /** Whether there is something to send; defaults to non-empty text. */
  canSubmit?: boolean;
  sendLabel?: string;
  stopLabel?: string;
  style?: ViewStyle;
  testID?: string;
}

/**
 * The line where a message is written: a pane of glass holding, on one line
 * that wraps, the leading control, the tags, the text and the mark that sends
 * it. Enter sends; Shift+Enter breaks the line (nsh's native submit
 * behaviour); with nothing to send the mark is dim, and while a turn runs it
 * is the quiet square that stops it. A submit that arrives while an IME
 * composition is active (or in the turn the composition ends) is refused:
 * nsh 0.11 consumes an Enter on an active composition natively, but a
 * programmatic submit or a send press would otherwise fire `onSubmit` before
 * the composed text is committed (see `composition.ts`).
 */
export function Composer(props: ComposerProps) {
  const ready = () => props.canSubmit ?? props.value.trim().length > 0;
  const stops = () => Boolean(props.running) && !ready();
  const composition = compositionGate((composing) => props.onCompositionChange?.(composing));
  // One memo per slot: a guard plus a render would construct the lazy child
  // twice on mount (issue 111).
  const above = computed(() => props.above);
  const submit = () => {
    if (composition.blocked()) return;
    if (!ready()) return;
    props.onSubmit?.(props.value);
  };
  return (
    <View
      testID={props.testID}
      style={{
        ...pane(),
        ...corners(RADIUS_XL),
        paddingTop: 8,
        paddingBottom: 8,
        paddingLeft: 8,
        paddingRight: 4,
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
        ...(props.style ?? {}),
      }}
    >
      <If when={Boolean(above())}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, paddingHorizontal: 4, paddingTop: 2, paddingBottom: 8 }}>{above()}</View>
      </If>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", gap: 4 }}>
        {props.leading}
        {props.tags}
        <View
          style={{
            flexDirection: "row",
            minWidth: 192,
            flex: 1,
            alignItems: "flex-end",
            gap: 4,
            marginLeft: props.tags ? 6 : 0,
            paddingLeft: !props.leading && !props.tags ? 6 : 0,
          }}
        >
          <BaseTextInput
            testID={props.textareaProps?.id}
            accessibilityLabel={props.textareaProps?.accessibilityLabel ?? props.placeholder}
            accessibilityHint={props.textareaProps?.accessibilityHint}
            multiline
            value={props.value}
            placeholder={props.placeholder}
            submitBehavior="submit"
            onChange={(event) => props.onValueChange(event.value)}
            onCompositionChange={composition.eventHandler}
            onSubmit={() => submit()}
            style={{
              flex: 1,
              minWidth: 0,
              maxHeight: 200,
              paddingVertical: 4,
              fontSize: 14,
              lineHeight: 24,
              color: token("foreground"),
              backgroundColor: "transparent",
              placeholderColor: token("muted-foreground"),
              outlineWidth: 0,
            }}
          />
          <View
            role="button"
            accessibilityLabel={stops() ? props.stopLabel ?? "Stop" : props.sendLabel ?? "Send"}
            accessibilityState={{ disabled: !stops() && !ready() }}
            disabled={!stops() && !ready()}
            hoverStyle={stops() || ready() ? hovered() : undefined}
            activeStyle={{ opacity: 0.72 }}
            focusVisibleStyle={focusRing()}
            onPress={stops() ? props.onStop : submit}
            style={{
              width: 32,
              height: 32,
              flexShrink: 0,
              alignItems: "center",
              justifyContent: "center",
              ...corners(RADIUS_MD),
              backgroundColor: "transparent",
              ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
            }}
          >
            <If when={stops()}>
              <View style={{ width: 10, height: 10, ...corners(2.5), backgroundColor: token("muted-foreground") }} />
            </If>
            <If when={!stops()}>
              <Icon name="arrow-up" size={16} tint={ready() ? token("foreground") : `color-mix(in oklch, ${token("muted-foreground")} 50%, transparent)`} />
            </If>
          </View>
        </View>
      </View>
    </View>
  );
}

/** The line under the composer rather than in it. */
export function ComposerFooter(props: { children?: JSX.Element; style?: ViewStyle; testID?: string }) {
  return (
    <View
      testID={props.testID}
      style={{
        marginTop: 4,
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        flexWrap: "wrap",
        rowGap: 4,
        paddingRight: 9,
        paddingLeft: 10,
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

/** The right-hand cluster of a composer footer; `ComposerFooter` pushes it
 * over with `margin: auto` (upstream's `[&>[data-slot=composer-footer-end]]`). */
export function ComposerFooterEnd(props: { children?: JSX.Element; style?: ViewStyle; testID?: string }) {
  return (
    <View testID={props.testID} style={{ flexDirection: "row", alignItems: "center", gap: 2, marginLeft: "auto", flexGrow: 1, flexShrink: 1, minWidth: 0, maxWidth: "100%", ...(props.style ?? {}) }}>
      {props.children}
    </View>
  );
}

export interface ComposerPickOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
  /** The option refuses presses and keyboard roving skips it. */
  disabled?: boolean;
}

export interface ComposerPickProps<T extends string> {
  label: string;
  value: T;
  options: ComposerPickOption<T>[];
  onValueChange: (value: T) => void;
  /** What the trigger says; defaults to the chosen option's label. */
  shown?: string;
  align?: "start" | "end";
  style?: ViewStyle;
  testID?: string;
}

/** A choice among a few, shown as its current value: a 24 pt glass tag that
 * opens a menu upward. Held lit while the menu is open, like every control
 * with a popup. While the popup has focus, ArrowDown/ArrowUp and Home/End
 * move between the enabled options (clamped at the ends), Enter/Space choose
 * the focused option and Escape closes it back to the trigger. */
export function ComposerPick<T extends string>(props: ComposerPickProps<T>) {
  const open = signal(false);
  const active = signal<string | null>(null);
  const triggerFocused = signal(false);
  const inside = signal(false);
  const refs = new Map<string, ViewRef>();
  const current = () => props.options.find((option) => option.value === props.value);
  const explained = () => props.options.some((option) => option.hint);
  const enabledValues = () => props.options.filter((option) => !option.disabled).map((option) => option.value);
  const focusValue = (value: T | undefined) => {
    if (value === undefined) return;
    active.set(value);
    refs.get(value)?.focus();
  };
  const move = (step: 1 | -1) => {
    const values = enabledValues();
    if (values.length === 0) return;
    const at = active();
    const index = at === null ? -1 : values.indexOf(at as T);
    if (index < 0) {
      focusValue(step > 0 ? values[0] : values[values.length - 1]);
      return;
    }
    focusValue(values[Math.max(0, Math.min(values.length - 1, index + step))]);
  };
  const choose = (option: ComposerPickOption<T>) => {
    if (option.disabled) return;
    props.onValueChange(option.value);
    active.set(null);
    open.set(false);
  };
  const chooseActive = () => {
    const value = active();
    if (value === null) return;
    const option = props.options.find((candidate) => candidate.value === value);
    if (option) choose(option);
  };
  // Roving keys follow Listbox's keymap pattern: bound while the popup is
  // open and the trigger or an option has the focus. `forFocus` lets Enter
  // and Space choose the focused option once, before its own press.
  effect(() => {
    if (!open() || (!triggerFocused() && !inside())) return;
    const off: Array<() => void> = [];
    try {
      off.push(keymap.bind("down", () => move(1), { when: "always", forFocus: true }));
      off.push(keymap.bind("up", () => move(-1), { when: "always", forFocus: true }));
      off.push(keymap.bind("home", () => focusValue(enabledValues()[0]), { when: "always", forFocus: true }));
      off.push(keymap.bind("end", () => focusValue(enabledValues()[enabledValues().length - 1]), { when: "always", forFocus: true }));
    } catch {
      // Invalid bindings leave the popup press-only; nothing else breaks.
    }
    return () => {
      for (const stop of off) stop();
    };
  });
  effect(() => {
    if (!open() || active() === null) return;
    const off: Array<() => void> = [];
    try {
      off.push(keymap.bind("enter", chooseActive, { when: "always", forFocus: true }));
      off.push(keymap.bind("space", chooseActive, { when: "always", forFocus: true }));
    } catch {
      // Invalid bindings leave the option press-only; nothing else breaks.
    }
    return () => {
      for (const stop of off) stop();
    };
  });
  return (
    <Popover
      testID={props.testID}
      open={open()}
      onOpenChange={(next) => {
        if (!next) {
          active.set(null);
          inside.set(false);
        }
        open.set(next);
      }}
      placement="top"
      align={props.align ?? "end"}
      offset={6}
      popupStyle={{ width: explained() ? 288 : undefined, minWidth: explained() ? 0 : 144, padding: 4, gap: 2 }}
      trigger={
        <View
          role="button"
          accessibilityLabel={props.label}
          accessibilityState={{ expanded: open() }}
          onFocus={() => triggerFocused.set(true)}
          onBlur={() => triggerFocused.set(false)}
          hoverStyle={{ backgroundColor: `color-mix(in oklch, ${token("foreground")} 12%, transparent)` }}
          focusVisibleStyle={focusRing()}
          onPress={() => open.set(!open())}
          style={{
            height: 24,
            flexDirection: "row",
            alignItems: "center",
            gap: 4,
            paddingHorizontal: 6,
            ...corners(RADIUS_SM),
            ...(open() ? glassState() : {}),
            ...(props.style ?? {}),
          }}
        >
          <Text style={{ maxWidth: 160, numberOfLines: 1, fontSize: 12, lineHeight: 16, color: token("muted-foreground") }}>
            {props.shown ?? current()?.label ?? ""}
          </Text>
          <View style={{ rotate: 90, opacity: 0.6 }}>
            <Icon name="chevron-right" size={12} tint={token("muted-foreground")} />
          </View>
        </View>
      }
    >
      <View
        onFocusIn={() => inside.set(true)}
        onFocusOut={() => {
          inside.set(false);
          active.set(null);
        }}
        style={{ width: "100%", gap: 10 }}
      >
        <Text style={{ fontSize: 11, lineHeight: 15, fontWeight: "500", color: token("muted-foreground"), paddingHorizontal: 6, paddingVertical: 4 }}>{props.label}</Text>
        <Each of={props.options}>
          {(option) => {
            const entry = option();
            return (
              <View
                ref={(node) => {
                  if (node) refs.set(entry.value, node);
                  else refs.delete(entry.value);
                }}
                role="button"
                testID={props.testID ? `${props.testID}-option-${entry.value}` : undefined}
                focusable={!entry.disabled}
                disabled={entry.disabled}
                accessibilityLabel={entry.label}
                accessibilityState={{ selected: entry.value === props.value, disabled: Boolean(entry.disabled) }}
                hoverStyle={entry.disabled ? undefined : hovered()}
                focusVisibleStyle={focusRing()}
                onFocus={() => active.set(entry.value)}
                onBlur={() => {
                  if (active() === entry.value) active.set(null);
                }}
                onPress={() => choose(entry)}
                style={{
                  paddingHorizontal: 6,
                  paddingVertical: entry.hint ? 6 : 4,
                  gap: 2,
                  ...corners(RADIUS_SM),
                  ...(entry.disabled ? { opacity: 0.55 } : {}),
                  ...(entry.value === props.value || active() === entry.value ? glassState() : {}),
                }}
              >
                <Text style={{ fontSize: 13, lineHeight: 18, color: token("foreground") }}>{entry.label}</Text>
                <If when={Boolean(entry.hint)}>
                  <Text style={{ fontSize: 12, lineHeight: 16, color: token("muted-foreground") }}>{entry.hint ?? ""}</Text>
                </If>
              </View>
            );
          }}
        </Each>
      </View>
    </Popover>
  );
}

// ---------------------------------------------------------------------------
// StatusGlyph, RollingNumber, TurnStatus
// ---------------------------------------------------------------------------

export type Activity = "thinking" | "searching" | "running" | "writing" | "compacting";

/** One of the three points: where it is in a 16 by 16 box, how bright, how
 * large. */
export type GlyphDot = { x: number; y: number; o: number; s: number };

/** Where the three points are at a time in seconds. A figure made of several
 * taken in turn carries them as `parts`. */
export type Figure = ((t: number) => GlyphDot[]) & { parts?: Figure[] };

const TAU = Math.PI * 2;
const cycle = (t: number, period: number) => (((t % period) + period) % period) / period;
const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const easeOut = (u: number) => 1 - Math.pow(1 - u, 3);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix = (a: GlyphDot[], b: GlyphDot[], k: number): GlyphDot[] =>
  a.map((dot, i) => ({
    x: lerp(dot.x, b[i].x, k),
    y: lerp(dot.y, b[i].y, k),
    o: lerp(dot.o, b[i].o, k),
    s: lerp(dot.s, b[i].s, k),
  }));

const CORNERS = [
  { x: 8, y: 2.6 },
  { x: 13, y: 11.4 },
  { x: 3, y: 11.4 },
];
const SQUARE = [
  { x: 3.5, y: 3.5 },
  { x: 12.5, y: 3.5 },
  { x: 12.5, y: 12.5 },
  { x: 3.5, y: 12.5 },
];

const EYE = 15;
function seen(x: number, y: number, z: number): GlyphDot {
  const scale = EYE / (EYE - z);
  return { x: 8 + x * scale, y: 8.3 + y * scale, o: 0.3 + 0.7 * ((z + 5) / 10), s: 0.72 + 0.5 * ((z + 5) / 10) };
}
function tilted(x: number, y: number, z: number, aboutX: number, aboutZ: number) {
  const y1 = y * Math.cos(aboutX) - z * Math.sin(aboutX);
  const z1 = y * Math.sin(aboutX) + z * Math.cos(aboutX);
  return [x * Math.cos(aboutZ) - y1 * Math.sin(aboutZ), x * Math.sin(aboutZ) + y1 * Math.cos(aboutZ), z1] as const;
}

const spin: Figure = (t) => {
  const u = cycle(t, 2.6);
  const turn = TAU * easeInOut(u) - TAU / 4;
  return [0, 1, 2].map((i) => {
    const angle = turn + (i * TAU) / 3;
    return { x: 8 + 4.7 * Math.cos(angle), y: 8.4 + 4.7 * Math.sin(angle), o: 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(TAU * (u - i / 3))), s: 1 };
  });
};

const ring: Figure = (t) =>
  [0, 1, 2].map((i) => {
    const angle = TAU * (t / 2.4) + (i * TAU) / 3;
    return seen(...tilted(5.2 * Math.cos(angle), 5.2 * Math.sin(angle), 0, 1.15, -0.35));
  });

const atom: Figure = (t) =>
  [0, 1, 2].map((i) => {
    const angle = TAU * (t / 2.1) + i * 2.1;
    return seen(...tilted(5 * Math.cos(angle), 5 * Math.sin(angle), 0, 1.2, (i * TAU) / 6));
  });

const tumble: Figure = (t) => {
  const about = TAU * (t / 3);
  return CORNERS.map((corner) => {
    const x = corner.x - 8;
    const y = corner.y - 8.3;
    const [lx, ly, lz] = tilted(x, y, 0, 0.45, 0);
    return seen(lx * Math.cos(about) + lz * Math.sin(about), ly, -lx * Math.sin(about) + lz * Math.cos(about));
  });
};

const lap: Figure = (t) =>
  [0, 1, 2].map((i) => {
    const p = cycle(t - i * 0.26, 2.6) * 4;
    const side = Math.floor(p) % 4;
    const along = easeInOut(p - Math.floor(p));
    const from = SQUARE[side];
    const to = SQUARE[(side + 1) % 4];
    return { x: lerp(from.x, to.x, along), y: lerp(from.y, to.y, along), o: [1, 0.6, 0.3][i], s: 1 };
  });

const circuit: Figure = (t) =>
  [0, 1, 2].map((i) => {
    const p = cycle(t - i * 0.26, 2.6) * 4;
    const side = Math.floor(p) % 4;
    const along = easeInOut(p - Math.floor(p));
    const from = SQUARE[side];
    const to = SQUARE[(side + 1) % 4];
    const dot = seen(...tilted(lerp(from.x, to.x, along) - 8, lerp(from.y, to.y, along) - 8, 0, 1.05, 0.3));
    return { ...dot, o: dot.o * [1, 0.7, 0.45][i] };
  });

function inTurn(figures: Figure[], hold: number, change = 0.7): Figure {
  const whole: Figure = (t) => {
    const at = cycle(t, hold * figures.length) * figures.length;
    const index = Math.floor(at) % figures.length;
    const into = (at - Math.floor(at)) * hold - (hold - change);
    const now = figures[index](t);
    return into <= 0 ? now : mix(now, figures[(index + 1) % figures.length](t), easeInOut(into / change));
  };
  whole.parts = figures;
  return whole;
}

const wave: Figure = (t) =>
  [0, 1, 2].map((i) => {
    const phase = cycle(t - i * 0.16, 1.3);
    const lift = phase < 0.5 ? Math.sin(Math.PI * (phase / 0.5)) : 0;
    return { x: 3.5 + 4.5 * i, y: 9 - 3 * lift, o: 0.45 + 0.55 * lift, s: 1 };
  });

const sweep: Figure = (t) =>
  [0, 1, 2].map((i) => {
    const phase = cycle(t - i * 0.2, 1.5);
    const lit = Math.sin(Math.PI * Math.min(phase / 0.6, 1));
    return { x: 3.5 + 4.5 * i, y: 8, o: 0.35 + 0.65 * lit, s: 0.85 + 0.4 * lit };
  });

const reach: Figure = (t) =>
  [0, 1, 2].map((i) => {
    const p = cycle(t - i * 0.66, 2);
    const out = easeOut(p);
    const far = { x: 8 + (CORNERS[i].x - 8) * 1.25, y: 8 + (CORNERS[i].y - 8) * 1.25 };
    return { x: lerp(8, far.x, out), y: lerp(8, far.y, out), o: p < 0.18 ? p / 0.18 : 1 - (p - 0.18) / 0.82, s: 0.6 + 0.4 * out };
  });

const gather: Figure = (t) => {
  const p = cycle(t, 1.9);
  const k = p < 0.15 ? 0 : p < 0.5 ? easeInOut((p - 0.15) / 0.35) : p < 0.62 ? 1 : 1 - easeInOut((p - 0.62) / 0.38);
  return CORNERS.map((corner) => ({ x: lerp(corner.x, 8, k), y: lerp(corner.y, 8, k), o: 1, s: 1 + 0.15 * k }));
};

const FIGURES: Record<Activity, Figure> = {
  thinking: inTurn([spin, ring, atom, tumble], 4.5),
  writing: inTurn([wave, sweep], 4),
  searching: reach,
  running: inTurn([lap, circuit], 5.2),
  compacting: gather,
};

/** Every figure on its own, with the activity it belongs to: a page that
 * shows them all can name each one. */
export const STATUS_FIGURES: { activity: Activity; name: string; figure: Figure }[] = (
  [
    ["thinking", ["spin", "ring", "atom", "tumble"]],
    ["writing", ["wave", "sweep"]],
    ["searching", ["reach"]],
    ["running", ["lap", "circuit"]],
    ["compacting", ["gather"]],
  ] as const
).flatMap(([activity, names]) => (FIGURES[activity].parts ?? [FIGURES[activity]]).map((figure, i) => ({ activity, name: names[i], figure })));

/** The radius of one point in the mark's 16 pt box. */
const GLYPH_RADIUS = 1.7;

export interface StatusGlyphProps {
  activity?: Activity;
  /** One figure alone instead of the activity's own. */
  figure?: Figure;
  size?: number;
  tint?: string;
  style?: ViewStyle;
  testID?: string;
}

/** The sign that a turn is going: three points of light making a figure for
 * each kind of work. With reduced motion the points hold the figure's opening
 * pose. Upstream's SVG is rebuilt on a Canvas so it draws on every nsh
 * backend, including a terminal. */
export function StatusGlyph(props: StatusGlyphProps) {
  const phase = signal(0);
  effect(() => {
    if (reduceMotion()) {
      phase.set(0);
      return;
    }
    let frame = 0;
    const began = performance.now();
    const step = (now: number) => {
      phase.set((now - began) / 1000);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      if (frame) cancelAnimationFrame(frame);
    };
  });
  const size = () => props.size ?? 16;
  const draw = (cx: CanvasRenderingContext2D, { width, height }: { width: number; height: number }) => {
    cx.clearRect(0, 0, width, height);
    const figure = props.figure ?? FIGURES[props.activity ?? "thinking"];
    const dots = figure(reduceMotion() ? 0 : phase());
    const k = width / 16;
    cx.fillStyle = props.tint ?? token("foreground");
    for (const dot of dots) {
      const radius = GLYPH_RADIUS * dot.s * k;
      if (radius <= 0) continue;
      cx.globalAlpha = clamp(dot.o, 0, 1);
      cx.beginPath();
      cx.arc(dot.x * k, dot.y * k, radius, 0, TAU);
      cx.fill();
    }
    cx.globalAlpha = 1;
  };
  return (
    <View testID={props.testID} style={{ width: size(), height: size(), flexShrink: 0, overflow: "visible", ...(props.style ?? {}) }}>
      <Canvas draw={draw} style={{ width: size(), height: size() }} />
    </View>
  );
}

/** A count that climbs to its new value instead of jumping: 350 ms of digits
 * ticking, or the value at once under reduced motion. */
export function RollingNumber(props: { value: number; style?: TextStyle; testID?: string }) {
  const shown = signal(props.value);
  let current = props.value;
  effect(() => {
    const target = props.value;
    if (current === target) return;
    if (reduceMotion()) {
      current = target;
      shown.set(target);
      return;
    }
    const from = current;
    let frame = 0;
    const began = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - began) / 350);
      const next = Math.round(from + (target - from) * t);
      current = next;
      shown.set(next);
      if (t < 1) frame = requestAnimationFrame(step);
      else current = target;
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  });
  return (
    <Text testID={props.testID} style={{ fontVariant: ["tabular-nums"], ...(props.style ?? {}) }}>
      {shown().toLocaleString()}
    </Text>
  );
}

/** 8 → "8s", 75 → "1m 15s", 3700 → "1h 1m". */
export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

/** Whole seconds since a moment, counted while the caller is mounted. */
export function useElapsed(since: number | undefined): Accessor<number> {
  const now = signal(Date.now());
  effect(() => {
    if (since === undefined) return;
    now.set(Date.now());
    const tick = setInterval(() => now.set(Date.now()), 1000);
    return () => clearInterval(tick);
  });
  return () => (since === undefined ? 0 : Math.max(0, Math.floor((now() - since) / 1000)));
}

export interface TurnStatusProps {
  activity?: Activity;
  figure?: Figure;
  /** What is being done, in a few words; omitted, only the glyph and figures show. */
  label?: string;
  /** When the turn began, in milliseconds since the epoch. */
  since?: number;
  /** Tokens written so far; the count climbs to each new value. */
  tokens?: number;
  /** Said after the line and apart from it (background tasks, say). */
  trailing?: JSX.Element;
  tokensLabel?: string;
  children?: JSX.Element;
  /** Opens the disclosure on mount, for a page that shows the step list. */
  defaultOpen?: boolean;
  style?: ViewStyle;
  testID?: string;
}

/**
 * Whether the caller wrote a `children` prop, without reading its lazy getter
 * (reading it constructs the subtree). nsh compiles JSX children to an own
 * accessor; an explicit `undefined`, `null` or `false` counts as none.
 */
function hasChildrenProp(props: { children?: JSX.Element }): boolean {
  const descriptor = Object.getOwnPropertyDescriptor(props, "children");
  if (descriptor === undefined) return false;
  if (typeof descriptor.get === "function") return true;
  return descriptor.value !== undefined && descriptor.value !== null && descriptor.value !== false;
}

/**
 * The open step list. Rendered only inside `TurnStatus`'s `open()` branch, so
 * a closed line builds no children and keeps their effects off; one computed
 * memo constructs them once per opening and disposes them on close (issue 111).
 */
function TurnStatusBody(props: { children?: JSX.Element }) {
  const children = computed(() => props.children);
  return <If when={Boolean(children())}>{children()}</If>;
}

/** The line a turn ends on while it is going: the glyph, what it is doing,
 * how long it has taken and how much it has written. Given children the line
 * opens to show them. */
export function TurnStatus(props: TurnStatusProps) {
  const open = signal(Boolean(props.defaultOpen));
  const elapsed = useElapsed(props.since);
  const opens = () => hasChildrenProp(props);
  const line = (
    <>
      <StatusGlyph activity={props.activity ?? "thinking"} figure={props.figure} tint={token("foreground")} style={{ opacity: 0.85 }} />
      <If when={Boolean(props.label)}>
        <GradientText label={props.label ?? ""} tone="shimmer" fontSize={12.5} lineHeight={18} numberOfLines={1} style={{ flexShrink: 1, minWidth: 0 }} />
      </If>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 0, opacity: 0.8 }}>
        <If when={elapsed() >= 1}>
          <Text style={{ fontVariant: ["tabular-nums"], fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>{formatDuration(elapsed())}</Text>
        </If>
        <If when={(props.tokens ?? 0) > 0}>
          <If when={elapsed() >= 1}>
            <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>·</Text>
          </If>
          <RollingNumber value={props.tokens ?? 0} style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }} />
          <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>{props.tokensLabel ?? "tokens"}</Text>
        </If>
      </View>
    </>
  );
  return (
    <View testID={props.testID} style={{ flexDirection: "column", gap: 6, ...(props.style ?? {}) }}>
      <View style={{ flexDirection: "row", height: 20, maxWidth: "100%", alignItems: "center", gap: 6 }}>
        <If when={opens()}>
          <View
            role="status"
            accessibilityLabel={props.label}
            accessibilityState={{ expanded: open() }}
            onPress={() => open.set(!open())}
            hoverStyle={{ opacity: 0.86 }}
            focusVisibleStyle={focusRing()}
            style={{ flexDirection: "row", width: "100%", maxWidth: "100%", minWidth: 0, alignItems: "center", gap: 8, ...motion(MOTION.base, MOTION.ease, "opacity") }}
          >
            {line}
            <View style={{ rotate: open() ? 90 : 0, ...motion(MOTION.base, MOTION.float, "transform") }}>
              <Icon name="chevron-right" size={14} tint={token("muted-foreground")} />
            </View>
          </View>
        </If>
        <If when={!opens()}>
          <View role="status" accessibilityLabel={props.label} style={{ flexDirection: "row", width: "100%", maxWidth: "100%", minWidth: 0, alignItems: "center", gap: 8 }}>
            {line}
          </View>
        </If>
        {props.trailing}
      </View>
      <If when={open()}>
        <TurnStatusBody>{props.children}</TurnStatusBody>
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// StepGroup, StepList, StepRow, OutputBlock
// ---------------------------------------------------------------------------

export interface Step {
  id: string;
  /** What the call did, in one line. */
  label: string;
  status: "running" | "done" | "error";
  /** What it was asked to do in full: a command, a query, a path. */
  detail?: string;
  /** What `detail` is called when the row is opened. */
  detailLabel?: string;
  output?: string;
  error?: string;
  /** A unified patch: the row then reads as a diff. */
  patch?: string;
}

export interface StepLabels {
  detail: string;
  output: string;
  error: string;
}

const defaultStepLabels: StepLabels = { detail: "Input", output: "Output", error: "Error" };

const stepLineStyle: ViewStyle = {
  flexDirection: "row",
  width: "100%",
  maxWidth: "100%",
  minWidth: 0,
  alignItems: "center",
  gap: 8,
  ...motion(MOTION.base, MOTION.ease, "opacity"),
};

/** A command or its output, in its own scroll box: the `glass-panel` pane,
 * a 28 pt label row and an 11.5 pt mono body. */
export function OutputBlock(props: { label: string; text: string; tone?: "error"; maxHeight?: number; style?: ViewStyle; testID?: string }) {
  return (
    <View testID={props.testID} style={glassPanelSurface({ overflow: "hidden", ...(props.style ?? {}) })}>
      <View style={{ borderBottomWidth: 1, borderBottomColor: `color-mix(in oklch, ${token("border")} 70%, transparent)`, paddingHorizontal: 12, paddingVertical: 4 }}>
        <Text style={{ fontSize: 11, lineHeight: 15, color: token("muted-foreground") }}>{props.label}</Text>
      </View>
      <Scroll style={{ maxHeight: props.maxHeight ?? 256 }} contentStyle={{ paddingHorizontal: 12, paddingVertical: 8 }}>
        <Text
          style={{
            fontFamily: mono,
            fontSize: 11.5,
            lineHeight: 18.4,
            color: props.tone === "error" ? toneInk("destructive") : token("foreground"),
          }}
        >
          {props.text}
        </Text>
      </Scroll>
    </View>
  );
}

/** One call on one line; opened, the call itself — or its diff, when it
 * changed a file. */
export function StepRow(props: { step: Step; labels?: Partial<StepLabels>; /** Overrides the row's accessible name (otherwise the step label). */ accessibilityLabel?: string; testID?: string }) {
  const open = signal(false);
  const words = () => ({ ...defaultStepLabels, ...(props.labels ?? {}) });
  const canOpen = () => Boolean(props.step.patch || props.step.detail || props.step.output || props.step.error);
  const stats = () => (props.step.patch ? patchStats(props.step.patch) : null);
  return (
    <View testID={props.testID} style={{ width: "100%", flexDirection: "column", gap: 6 }}>
      <View
        role="button"
        accessibilityLabel={props.accessibilityLabel ?? props.step.label}
        accessibilityState={{ expanded: canOpen() ? open() : undefined, disabled: !canOpen() }}
        disabled={!canOpen()}
        onPress={() => open.set(!open())}
        hoverStyle={{ opacity: 0.86 }}
        focusVisibleStyle={focusRing()}
        style={[stepLineStyle]}
      >
        <Text style={{ numberOfLines: 1, flexShrink: 1, minWidth: 0, fontSize: 12.5, lineHeight: 18, color: props.step.status === "running" ? token("foreground") : token("muted-foreground") }}>{props.step.label}</Text>
        <If when={Boolean(stats())}>
          <DiffStats added={stats()?.added ?? 0} removed={stats()?.removed ?? 0} />
        </If>
        <If when={canOpen()}>
          <View style={{ rotate: open() ? 90 : 0, flexShrink: 0, ...motion(MOTION.base, MOTION.float, "transform") }}>
            <Icon name="chevron-right" size={14} tint={token("muted-foreground")} />
          </View>
        </If>
      </View>
      <If when={open()}>
        <If when={Boolean(props.step.patch)}>
          <DiffView patch={props.step.patch ?? ""} />
        </If>
        <If when={!props.step.patch}>
          <View style={{ flexDirection: "column", gap: 6 }}>
            <If when={Boolean(props.step.detail)}>
              <OutputBlock label={props.step.detailLabel ?? words().detail} text={props.step.detail ?? ""} />
            </If>
            <If when={Boolean(props.step.error)}>
              <OutputBlock label={words().error} text={props.step.error ?? ""} tone="error" />
            </If>
            <If when={!props.step.error && Boolean(props.step.output)}>
              <OutputBlock label={words().output} text={props.step.output ?? ""} />
            </If>
          </View>
        </If>
      </If>
    </View>
  );
}

/** Calls as a list of what each one did: a `glass-panel` column, each row
 * inset 10 by 6. */
export function StepList(props: { steps: Step[]; labels?: Partial<StepLabels>; style?: ViewStyle; testID?: string }) {
  return (
    <View testID={props.testID} style={glassPanelSurface({ flexDirection: "column", ...(props.style ?? {}) })}>
      <Each of={props.steps}>
        {(step, index) => (
          <View style={{ width: "100%", paddingHorizontal: 10, paddingVertical: 6, borderTopWidth: index() === 0 ? 0 : 1, borderTopColor: token("border") }}>
            <StepRow step={step()} labels={props.labels} />
          </View>
        )}
      </Each>
    </View>
  );
}

function totalStats(steps: Step[]) {
  const patches = steps.flatMap((step) => (step.patch ? [patchStats(step.patch)] : []));
  if (patches.length === 0) return null;
  return patches.reduce((sum, stats) => ({ added: sum.added + stats.added, removed: sum.removed + stats.removed }));
}

export interface StepGroupProps {
  steps: Step[];
  /** The folded line; defaults to a count of the calls. */
  summary?: string;
  /** What screen readers call the disclosure; the summary line by default. */
  accessibilityLabel?: string;
  labels?: Partial<StepLabels>;
  /** i18n builders for the default summary line. */
  ranLabel?: (count: number) => string;
  runningLabel?: (count: number) => string;
  defaultOpen?: boolean;
  style?: ViewStyle;
  testID?: string;
}

/** A run of tool calls with nothing said between them: one line that opens to
 * the list, so a long run does not keep pushing the page down. */
export function StepGroup(props: StepGroupProps) {
  const open = signal(Boolean(props.defaultOpen));
  const running = () => props.steps.some((step) => step.status === "running");
  const stats = () => totalStats(props.steps);
  const summaryText = () =>
    props.summary ??
    (running()
      ? (props.runningLabel ?? ((count: number) => `Running ${count} steps`))(props.steps.length)
      : (props.ranLabel ?? ((count: number) => `Ran ${count} steps`))(props.steps.length));
  if (props.steps.length === 1 && !running()) return <StepRow step={props.steps[0]} labels={props.labels} accessibilityLabel={props.accessibilityLabel} />;
  return (
    <View testID={props.testID} style={{ width: "100%", flexDirection: "column", gap: 6, ...(props.style ?? {}) }}>
      <View
        role="button"
        accessibilityLabel={props.accessibilityLabel ?? summaryText()}
        accessibilityState={{ expanded: open() }}
        onPress={() => open.set(!open())}
        hoverStyle={{ opacity: 0.86 }}
        focusVisibleStyle={focusRing()}
        style={stepLineStyle}
      >
        <Text style={{ numberOfLines: 1, flexShrink: 1, minWidth: 0, fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>
          {summaryText()}
        </Text>
        <If when={Boolean(stats())}>
          <DiffStats added={stats()?.added ?? 0} removed={stats()?.removed ?? 0} />
        </If>
        <View style={{ rotate: open() ? 90 : 0, flexShrink: 0, ...motion(MOTION.base, MOTION.float, "transform") }}>
          <Icon name="chevron-right" size={14} tint={token("muted-foreground")} />
        </View>
      </View>
      <If when={open()}>
        <StepList steps={props.steps} labels={props.labels} />
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// AskCard
// ---------------------------------------------------------------------------

export interface AskCardProps {
  question: string;
  options?: string[];
  onAnswer?: (option: string) => void;
  eyebrow?: string;
  style?: ViewStyle;
  testID?: string;
}

/** A decision the agent has put to the user: the question and its choices as
 * buttons; without `onAnswer` the card stays as a record of what was asked. */
export function AskCard(props: AskCardProps) {
  const options = () => props.options ?? [];
  return (
    <View testID={props.testID} style={glassPanelSurface({ paddingHorizontal: 14, paddingVertical: 12, ...(props.style ?? {}) })}>
      <Text style={{ fontSize: 11.5, lineHeight: 16, color: toneInk("warning") }}>{props.eyebrow ?? "Needs your decision"}</Text>
      <Text style={{ marginTop: 4, fontSize: 14, lineHeight: 22.75, color: token("foreground") }}>{props.question}</Text>
      <If when={options().length > 0}>
        <View style={{ marginTop: 10, flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          <Each of={options()}>
            {(option) => (
              <View
                role="button"
                accessibilityLabel={option()}
                disabled={!props.onAnswer}
                onPress={() => props.onAnswer?.(option())}
                hoverStyle={{ backgroundColor: `color-mix(in oklch, ${token("foreground")} 12%, transparent)` }}
                focusVisibleStyle={focusRing()}
                style={{
                  height: 28,
                  paddingHorizontal: 10,
                  justifyContent: "center",
                  ...corners(RADIUS_SM),
                  ...glassState(),
                  ...(props.onAnswer ? {} : { opacity: 0.5 }),
                }}
              >
                <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("foreground") }}>{option()}</Text>
              </View>
            )}
          </Each>
        </View>
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// ContextRing
// ---------------------------------------------------------------------------

/** One thing the context is full of, and the colour it is drawn in. Upstream
 * takes a background class; nsh takes a token/colour value. */
export type ContextPart = { key: string; label: string; tokens: number; tint: string };

/** 168100 → "168.1k", 1000000 → "1M". */
export function compactTokens(n: number): string {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${+(n / 1_000).toFixed(1)}k`;
  return String(n);
}

const share = (tokens: number, window: number) => (window > 0 ? `${((tokens / window) * 100).toFixed(1)}%` : "—");

export interface ContextRingProps {
  used: number;
  window: number;
  parts?: ContextPart[];
  title?: string;
  note?: string;
  freeLabel?: string;
  style?: ViewStyle;
  testID?: string;
}

/** How full a model's context window is, as a 24 pt ring: blue while there is
 * room, amber from 70%, destructive from 90%; opened, it gives the numbers
 * and what the context is full of. */
export function ContextRing(props: ContextRingProps) {
  const detailed = signal(false);
  const fraction = () => (props.window > 0 ? Math.min(props.used / props.window, 1) : 0);
  const percent = () => Math.round(fraction() * 100);
  const tone = () => (fraction() >= 0.9 ? toneInk("destructive") : fraction() >= 0.7 ? toneInk("warning") : token("status-done"));
  const counted = () => (props.parts ?? []).reduce((sum, part) => sum + part.tokens, 0);
  const free = () => Math.max(props.window - Math.max(props.used, counted()), 0);
  const ring = (cx: CanvasRenderingContext2D, { width, height }: { width: number; height: number }) => {
    cx.clearRect(0, 0, width, height);
    const k = width / 16;
    const r = 6 * k;
    cx.lineWidth = 2 * k;
    cx.lineCap = "round";
    cx.strokeStyle = tone();
    cx.globalAlpha = 0.22;
    cx.beginPath();
    cx.arc(width / 2, height / 2, r, 0, TAU);
    cx.stroke();
    cx.globalAlpha = 1;
    cx.beginPath();
    cx.arc(width / 2, height / 2, r, -Math.PI / 2, -Math.PI / 2 + TAU * fraction());
    cx.stroke();
  };
  return (
    <Popover
      testID={props.testID}
      placement="top"
      align="end"
      offset={8}
      popupStyle={{ width: 288, minWidth: 0, padding: 12, gap: 8 }}
      trigger={
        <View
          role="button"
          accessibilityLabel={`${props.title ?? "Context window"} ${percent()}%`}
          hoverStyle={hovered()}
          focusVisibleStyle={focusRing()}
          style={{ width: 24, height: 24, alignItems: "center", justifyContent: "center", ...corners(RADIUS_SM), ...(props.style ?? {}) }}
        >
          <Canvas draw={ring} style={{ width: 14, height: 14 }} />
        </View>
      }
    >
      <View
        role="button"
        disabled={(props.parts ?? []).length === 0}
        accessibilityState={{ expanded: detailed() }}
        onPress={() => detailed.set(!detailed())}
        style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}
      >
        <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>{props.title ?? "Context window"}</Text>
        <Text style={{ fontVariant: ["tabular-nums"], fontSize: 12.5, lineHeight: 18, color: token("foreground") }}>
          {compactTokens(props.used)} / {compactTokens(props.window)} ({percent()}%)
        </Text>
        <If when={(props.parts ?? []).length > 0}>
          <View style={{ rotate: detailed() ? 0 : -90, alignSelf: "center", ...motion(MOTION.base, MOTION.float, "transform") }}>
            <Icon name="chevron-right" size={12} tint={token("muted-foreground")} />
          </View>
        </If>
      </View>
      <View style={{ height: 4, flexDirection: "row", gap: 1, overflow: "hidden", ...corners(R.pill), backgroundColor: token("secondary") }}>
        <If when={(props.parts ?? []).length > 0}>
          <Each of={props.parts ?? []}>
            {(part) => (
              <View style={{ height: "100%", width: `${props.window > 0 ? (part().tokens / props.window) * 100 : 0}%`, backgroundColor: part().tint }} />
            )}
          </Each>
        </If>
        <If when={(props.parts ?? []).length === 0}>
          <View style={{ height: "100%", width: `${fraction() * 100}%`, backgroundColor: tone() }} />
        </If>
      </View>
      <If when={detailed() && (props.parts ?? []).length > 0}>
        <View style={{ flexDirection: "column", gap: 4 }}>
          <Each of={[...(props.parts ?? []), { key: "free", label: props.freeLabel ?? "Free", tokens: free(), tint: token("secondary") }]}>
            {(part) => (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ width: 8, height: 8, flexShrink: 0, ...corners(2), backgroundColor: part().tint }} />
                <Text style={{ flex: 1, fontSize: 12, lineHeight: 17, color: token("foreground") }}>{part().label}</Text>
                <Text style={{ fontVariant: ["tabular-nums"], fontSize: 12, lineHeight: 17, color: token("muted-foreground") }}>{compactTokens(part().tokens)}</Text>
                <Text style={{ width: 44, textAlign: "right", fontVariant: ["tabular-nums"], fontSize: 12, lineHeight: 17, color: token("foreground") }}>{share(part().tokens, props.window)}</Text>
              </View>
            )}
          </Each>
        </View>
      </If>
      <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>
        {props.note ?? "How much of the window this conversation takes up. Earlier turns are compacted as it fills."}
      </Text>
    </Popover>
  );
}

// ---------------------------------------------------------------------------
// TaskNotice, DotLoader, Tag
// ---------------------------------------------------------------------------

export type NoticeStatus = "completed" | "failed" | "stopped";

export interface Notice {
  id: string;
  /** What ended, in a few words. */
  title: string;
  status: NoticeStatus;
  /** Said after the title, fainter: how long it ran, say. */
  note?: string;
}

/** News of something ending behind the conversation: 12.5 pt grey lines with
 * a 6 pt dot for how it went. */
export function TaskNotice(props: { notices: Notice[]; style?: ViewStyle; testID?: string }) {
  if (!props.notices.length) return null;
  return (
    <View testID={props.testID} style={{ flexDirection: "column", gap: 4, ...(props.style ?? {}) }}>
      <Each of={props.notices}>
        {(notice) => (
          <View style={{ flexDirection: "row", maxWidth: "100%", alignItems: "center", gap: 8 }}>
            <View
              style={{
                width: 6,
                height: 6,
                flexShrink: 0,
                ...corners(3),
                backgroundColor:
                  notice().status === "completed"
                    ? toneInk("success")
                    : notice().status === "failed"
                      ? toneInk("destructive")
                      : `color-mix(in oklch, ${token("muted-foreground")} 60%, transparent)`,
              }}
            />
            <Text style={{ numberOfLines: 1, flexShrink: 1, minWidth: 0, fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>
              {notice().title}
              <If when={Boolean(notice().note)}>
                <Text style={{ fontSize: 12.5, lineHeight: 18, color: `color-mix(in oklch, ${token("muted-foreground")} 70%, transparent)` }}>{` · ${notice().note ?? ""}`}</Text>
              </If>
            </Text>
          </View>
        )}
      </Each>
    </View>
  );
}

/** Three 3 pt dots flashing in sequence: the only thing that says "still
 * running" (status colour is reserved for stopped runs). */
export function DotLoader(props: { dotClassName?: string; tint?: string; style?: ViewStyle; testID?: string }) {
  const phase = signal(0);
  effect(() => {
    if (reduceMotion()) {
      phase.set(0);
      return;
    }
    let frame = 0;
    const began = performance.now();
    const step = (now: number) => {
      phase.set(((now - began) / 1200) % 1);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      if (frame) cancelAnimationFrame(frame);
    };
  });
  const opacity = (index: number) => {
    if (reduceMotion()) return 1;
    const p = (((phase() - index * 0.16) % 1) + 1) % 1;
    return p < 0.4 ? 0.25 + 0.75 * (p / 0.4) : 0.25 + 0.75 * (1 - (p - 0.4) / 0.6);
  };
  return (
    <View testID={props.testID} style={{ flexDirection: "row", alignItems: "center", gap: 2, ...(props.style ?? {}) }}>
      <Each of={[0, 1, 2]}>
        {(index) => (
          <View
            style={{
              width: 3,
              height: 3,
              ...corners(1.5),
              backgroundColor: props.tint ?? toneInk("running"),
              opacity: opacity(index()),
            }}
          />
        )}
      </Each>
    </View>
  );
}

export interface TagProps {
  icon?: IconName;
  /** 0–1 while something is on its way; left out once it has arrived. */
  progress?: number;
  /** What went wrong, said on hover; the tag turns to the colour of failure. */
  error?: string;
  armed?: boolean;
  onRemove?: () => void;
  removeLabel?: string;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

/** Something attached to what is being written: a 28 pt pane of clear glass
 * sized to its label; while `progress` runs, the tag itself is the bar; with
 * `armed` it is lit a step brighter for the next Backspace. */
export function Tag(props: TagProps) {
  const going = () => props.progress !== undefined && !props.error;
  const percent = () => Math.round((props.progress ?? 0) * 100);
  const children = computed(() => props.children);
  return (
    <View
      testID={props.testID}
      accessible
      accessibilityLabel={props.error}
      style={{
        position: "relative",
        height: 28,
        width: "fit-content",
        maxWidth: 176,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        overflow: "hidden",
        ...corners(RADIUS_SM),
        paddingLeft: 8,
        paddingRight: props.onRemove ? 4 : 8,
        ...(props.error ? { backgroundColor: token("glass-state"), boxShadow: `inset 0 1px 0 ${token("glass-rim")}, 0 0 0 1px ${token("glass-state-armed")}` } : glassState()),
        ...(props.style ?? {}),
      }}
    >
      <If when={going()}>
        <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: `${percent()}%`, backgroundColor: `color-mix(in oklch, ${token("primary")} 15%, transparent)` }} />
      </If>
      <View style={{ position: "relative", flexShrink: 0 }}>
        <If when={Boolean(props.error)}>
          <Icon name="x" size={14} tint={toneInk("destructive")} />
        </If>
        <If when={!props.error && going()}>
          <Spinner size="sm" decorative />
        </If>
        <If when={!props.error && !going() && Boolean(props.icon)}>
          <Icon name={props.icon ?? "file-text"} size={14} tint={token("muted-foreground")} />
        </If>
      </View>
      <View style={{ position: "relative", minWidth: 0, flexShrink: 1 }}>
        <If when={typeof children() === "string"}>
          <Text style={{ numberOfLines: 1, fontSize: 12, lineHeight: 16, color: props.error ? toneInk("destructive") : token("foreground") }}>{children()}</Text>
        </If>
        <If when={typeof children() !== "string"}>{children()}</If>
      </View>
      <If when={going()}>
        <Text style={{ position: "relative", minWidth: 28, flexShrink: 0, textAlign: "right", fontVariant: ["tabular-nums"], fontSize: 10, lineHeight: 14, color: token("muted-foreground") }}>{percent()}%</Text>
      </If>
      <If when={Boolean(props.onRemove)}>
        <View
          role="button"
          accessibilityLabel={props.removeLabel ?? "Remove"}
          onPress={props.onRemove}
          focusVisibleStyle={focusRing()}
          style={{ position: "relative", flexShrink: 0, padding: 2, ...corners(4) }}
        >
          <Icon name="x" size={12} tint={token("muted-foreground")} />
        </View>
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// DiffView, DiffStats
// ---------------------------------------------------------------------------

/** File headers and changed text can have the same prefix, even "+++ ". */
function patchLines(patch: string): string[] {
  const lines: string[] = [];
  let inHunk = false;
  let oldLines = 0;
  let newLines = 0;
  for (const line of patch.replace(/\n$/, "").split("\n")) {
    if (line.startsWith("diff --git ")) inHunk = false;
    const hunk = /^@@ -\d+(?:,(\d+))? \+\d+(?:,(\d+))? @@/.exec(line);
    if (hunk) {
      oldLines = Number(hunk[1] ?? 1);
      newLines = Number(hunk[2] ?? 1);
      inHunk = oldLines > 0 || newLines > 0;
    } else if (line.startsWith("@@")) {
      inHunk = true;
      oldLines = newLines = Infinity;
    } else if (!inHunk && /^(---|\+\+\+) /.test(line)) {
      continue;
    } else if (inHunk) {
      if (line.startsWith("-") || line.startsWith(" ")) oldLines--;
      if (line.startsWith("+") || line.startsWith(" ")) newLines--;
      if (oldLines <= 0 && newLines <= 0) inHunk = false;
    }
    lines.push(line);
  }
  return lines;
}

/** Lines added and removed by a unified patch, headers aside. */
export function patchStats(patch: string): { added: number; removed: number } {
  let added = 0;
  let removed = 0;
  for (const line of patchLines(patch)) {
    if (line.startsWith("+")) added++;
    else if (line.startsWith("-")) removed++;
  }
  return { added, removed };
}

/** The +n / −n pair a step row shows, 12 pt tabular. */
export function DiffStats(props: { added: number; removed: number; style?: ViewStyle; testID?: string }) {
  return (
    <View testID={props.testID} style={{ flexDirection: "row", flexShrink: 0, gap: 2, ...(props.style ?? {}) }}>
      <Text style={{ fontVariant: ["tabular-nums"], fontSize: 12, lineHeight: 17, color: toneInk("success") }}>{`+${props.added}`}</Text>
      <Text style={{ fontVariant: ["tabular-nums"], fontSize: 12, lineHeight: 17, color: toneInk("destructive") }}>{`−${props.removed}`}</Text>
    </View>
  );
}

/** A patch as a diff: hunks with added and removed lines coloured, headers
 * dropped, 11.5 pt mono. */
export function DiffView(props: { patch: string; maxHeight?: number; style?: ViewStyle; testID?: string }) {
  const lines = () => patchLines(props.patch);
  return (
    <Scroll
      testID={props.testID}
      style={glassPanelSurface({ maxHeight: props.maxHeight ?? 320, ...(props.style ?? {}) })}
      contentStyle={{ paddingVertical: 4 }}
    >
      <Each of={lines()}>
        {(line) => (
          <View
            style={{
              width: "fit-content",
              paddingHorizontal: 12,
              marginTop: line().startsWith("@@") ? 4 : 0,
              backgroundColor: line().startsWith("+")
                ? `color-mix(in oklch, ${token("success")} 10%, transparent)`
                : line().startsWith("-")
                  ? `color-mix(in oklch, ${token("destructive")} 10%, transparent)`
                  : undefined,
            }}
          >
            <Text
              style={{
                fontFamily: mono,
                fontSize: 11.5,
                lineHeight: 18.4,
                fontStyle: line().startsWith("...") ? "italic" : "normal",
                color: line().startsWith("+")
                  ? toneInk("success")
                  : line().startsWith("-")
                    ? toneInk("destructive")
                    : line().startsWith("@@") || line().startsWith("...")
                      ? token("muted-foreground")
                      : token("foreground"),
              }}
            >
              {line() || " "}
            </Text>
          </View>
        )}
      </Each>
    </Scroll>
  );
}

// ---------------------------------------------------------------------------
// AgentPanel, PanelRow (upstream `Panel`; renamed to avoid the public
// primitive `Panel` from ../ui)
// ---------------------------------------------------------------------------

export interface AgentPanelProps {
  title: string;
  /** Controls that already say what the panel is (a row of tabs) take the
   * title's place. */
  bar?: JSX.Element;
  actions?: JSX.Element;
  /** Without it the panel has no close button. */
  onClose?: () => void;
  closeLabel?: string;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

/** The thinnest pane a page is laid out in, upstream's `Panel`. It is exported
 * as `AgentPanel` because the public primitives already own `Panel`. */
export function AgentPanel(props: AgentPanelProps) {
  // `bar` feeds a style, a guard and a sibling guard; without one memo the
  // lazy child is built three times on mount (issue 111).
  const bar = computed(() => props.bar);
  return (
    <View testID={props.testID} accessibilityLabel={props.title} style={glassPanelSurface({ flexDirection: "column", minHeight: 0, overflow: "hidden", ...(props.style ?? {}) })}>
      <View
        style={{
          flexDirection: "row",
          height: 32,
          flexShrink: 0,
          alignItems: "center",
          gap: 2,
          paddingRight: 4,
          paddingLeft: bar() ? 4 : 10,
        }}
      >
        <If when={Boolean(bar())}>{bar()}</If>
        <If when={!bar()}>
          <Text style={{ flex: 1, numberOfLines: 1, fontSize: 12.5, lineHeight: 18, fontWeight: "500", color: token("foreground"), opacity: 0.9 }}>{props.title}</Text>
        </If>
        {props.actions}
        <If when={Boolean(props.onClose)}>
          <View
            role="button"
            accessibilityLabel={`${props.closeLabel ?? "Close"} ${props.title}`}
            onPress={props.onClose}
            hoverStyle={hovered()}
            focusVisibleStyle={focusRing()}
            style={{ width: 24, height: 24, alignItems: "center", justifyContent: "center", ...corners(RADIUS_SM) }}
          >
            <Icon name="x" size={14} tint={token("muted-foreground")} />
          </View>
        </If>
      </View>
      {props.children}
    </View>
  );
}

export interface PanelRowProps {
  chosen?: boolean;
  children?: JSX.Element;
  onPress?: () => void;
  style?: ViewStyle;
  testID?: string;
}

/** A row in a panel's list: lit under the pointer, clear glass when chosen;
 * 28 pt high, 12.5 pt text. */
export function PanelRow(props: PanelRowProps) {
  return (
    <View
      testID={props.testID}
      role="button"
      accessibilityState={{ selected: Boolean(props.chosen) }}
      onPress={props.onPress}
      hoverStyle={hovered()}
      focusVisibleStyle={focusRing()}
      style={{
        height: 28,
        width: "100%",
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 8,
        ...corners(RADIUS_SM),
        ...(props.chosen ? glassState() : {}),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Questionnaire
// ---------------------------------------------------------------------------

export function Questionnaire(props: { children?: JSX.Element; style?: ViewStyle; testID?: string }) {
  return (
    <View testID={props.testID} style={{ width: "100%", minWidth: 0, flexDirection: "column", gap: 16, ...(props.style ?? {}) }}>
      {props.children}
    </View>
  );
}

/** "Question 2 of 5": 12 pt medium muted, at least 84 pt wide. */
export function QuestionnaireProgress(props: { children?: JSX.Element; style?: TextStyle; testID?: string }) {
  return (
    <Text testID={props.testID} style={{ minHeight: 18, minWidth: 84, fontSize: 12, lineHeight: 18, fontWeight: "500", fontVariant: ["tabular-nums"], color: token("muted-foreground"), ...(props.style ?? {}) }}>
      {props.children}
    </Text>
  );
}

export function QuestionnaireItem(props: { children?: JSX.Element; style?: ViewStyle; testID?: string }) {
  return (
    <View testID={props.testID} style={{ flexDirection: "column", gap: 16, minWidth: 0, ...(props.style ?? {}) }}>
      {props.children}
    </View>
  );
}

export function QuestionnaireTitle(props: { children?: JSX.Element; style?: TextStyle; testID?: string }) {
  return (
    <Text testID={props.testID} style={{ fontSize: 16, lineHeight: 22, fontWeight: "500", color: token("foreground"), ...(props.style ?? {}) }}>
      {props.children}
    </Text>
  );
}

export function QuestionnaireDescription(props: { children?: JSX.Element; style?: TextStyle; testID?: string }) {
  return (
    <Text testID={props.testID} style={{ fontSize: 14, lineHeight: 20, color: token("muted-foreground"), ...(props.style ?? {}) }}>
      {props.children}
    </Text>
  );
}

export function QuestionnaireChoices(props: { children?: JSX.Element; style?: ViewStyle; testID?: string; accessibilityLabel?: string; role?: "group" | "radiogroup" }) {
  return (
    <View
      testID={props.testID}
      role={props.role ?? "group"}
      accessibilityLabel={props.accessibilityLabel}
      style={{ flexDirection: "column", gap: 8, minWidth: 0, ...(props.style ?? {}) }}
    >
      {props.children}
    </View>
  );
}

export interface QuestionnaireChoiceProps {
  children?: JSX.Element;
  checked?: boolean;
  /** radio draws a dot and a round indicator; checkbox draws a tick. */
  type?: "radio" | "checkbox";
  shortcut?: string;
  /** What screen readers call the choice; a string child is the default, so
   * element children pass their title here for a clean name. */
  accessibilityLabel?: string;
  onPress?: () => void;
  disabled?: boolean;
  style?: ViewStyle;
  testID?: string;
}

/** One answer: a 44 pt card (14 pt radius) that turns to clear glass when
 * chosen, with a 16 pt indicator and an optional shortcut. */
export function QuestionnaireChoice(props: QuestionnaireChoiceProps) {
  const checked = () => Boolean(props.checked);
  const radio = () => (props.type ?? "radio") === "radio";
  const children = computed(() => props.children);
  return (
    <View
      testID={props.testID}
      role={radio() ? "radio" : "checkbox"}
      accessibilityLabel={props.accessibilityLabel ?? (typeof children() === "string" ? (children() as string) : undefined)}
      accessibilityState={{ checked: checked(), disabled: Boolean(props.disabled) }}
      disabled={props.disabled}
      onPress={props.onPress}
      hoverStyle={props.disabled ? undefined : { backgroundColor: `color-mix(in oklch, ${token("muted")} 50%, transparent)` }}
      focusVisibleStyle={focusRing()}
      style={{
        minHeight: 44,
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        ...corners(R.card),
        borderWidth: 1,
        borderColor: checked() ? `color-mix(in oklch, ${token("primary")} 40%, transparent)` : token("input"),
        backgroundColor: checked() ? token("muted") : "transparent",
        ...(props.disabled ? { opacity: 0.5 } : {}),
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, borderColor"),
        ...(props.style ?? {}),
      }}
    >
      <View
        style={{
          width: 16,
          height: 16,
          flexShrink: 0,
          marginTop: 3,
          alignItems: "center",
          justifyContent: "center",
          ...corners(radio() ? 8 : 4),
          borderWidth: 1,
          borderColor: checked() ? token("primary") : token("input"),
          backgroundColor: checked() ? token("primary") : "transparent",
        }}
      >
        <If when={checked()}>
          <If when={radio()}>
            <View style={{ width: 8, height: 8, ...corners(4), backgroundColor: token("primary-foreground") }} />
          </If>
          <If when={!radio()}>
            <Icon name="check" size={14} tint={token("primary-foreground")} />
          </If>
        </If>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <If when={typeof children() === "string"}>
          <Text style={{ fontSize: 14, lineHeight: 18.2, color: token("foreground") }}>{children()}</Text>
        </If>
        <If when={typeof children() !== "string"}>{children()}</If>
      </View>
      <If when={Boolean(props.shortcut)}>
        <View style={{ width: 20, height: 20, flexShrink: 0, marginTop: 3, alignItems: "center", justifyContent: "center", ...corners(8), borderWidth: 1, borderColor: token("input"), backgroundColor: token("background") }}>
          <Text style={{ fontFamily: mono, fontSize: 10, lineHeight: 10, fontWeight: "500", color: token("muted-foreground") }}>{props.shortcut ?? ""}</Text>
        </View>
      </If>
    </View>
  );
}

export function QuestionnaireChoiceDescription(props: { children?: JSX.Element; style?: TextStyle; testID?: string }) {
  return (
    <Text testID={props.testID} style={{ fontSize: 14, lineHeight: 20, color: token("muted-foreground"), ...(props.style ?? {}) }}>
      {props.children}
    </Text>
  );
}

export interface QuestionnaireInputProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
  style?: ViewStyle;
  testID?: string;
}

/** A free-text answer under the choices: 44 pt tall at a phone width, 32 pt
 * on a desktop, 14 pt radius. */
export function QuestionnaireInput(props: QuestionnaireInputProps) {
  return (
    <View style={{ width: "100%", minWidth: 0, ...(props.style ?? {}) }}>
      <BaseTextInput
        testID={props.testID}
        accessibilityLabel={props.accessibilityLabel ?? props.placeholder}
        value={props.value}
        placeholder={props.placeholder}
        onChange={(event) => props.onChange?.(event.value)}
        style={{
          width: "100%",
          minWidth: 0,
          height: 44,
          minHeight: 44,
          paddingHorizontal: 10,
          paddingVertical: 4,
          fontSize: 16,
          color: token("foreground"),
          backgroundColor: "transparent",
          ...corners(R.card),
          borderWidth: 1,
          borderColor: token("input"),
          placeholderColor: token("muted-foreground"),
          outlineWidth: 0,
        }}
      />
    </View>
  );
}

export function QuestionnaireError(props: { children?: JSX.Element; style?: TextStyle; testID?: string }) {
  return (
    <Text testID={props.testID} style={{ marginTop: 8, fontSize: 14, lineHeight: 20, color: toneInk("destructive"), ...(props.style ?? {}) }}>
      {props.children}
    </Text>
  );
}

/** The action row: previous at the start, skip and next/submit at the end. */
export function QuestionnaireActions(props: { children?: JSX.Element; style?: ViewStyle; testID?: string }) {
  return (
    <View testID={props.testID} style={{ minHeight: 44, width: "100%", flexDirection: "row", alignItems: "center", gap: 8, ...(props.style ?? {}) }}>
      {props.children}
    </View>
  );
}

export interface QuestionnaireButtonProps {
  children?: JSX.Element;
  label?: string;
  onPress?: () => void;
  disabled?: boolean;
  variant?: "primary" | "outline" | "secondary" | "ghost" | "destructive";
  style?: ViewStyle;
  testID?: string;
}

function questionnaireButton(
  props: QuestionnaireButtonProps,
  fallback: string,
  align: "start" | "end",
  defaultVariant: "primary" | "outline",
) {
  return (
    <Button
      testID={props.testID}
      variant={props.variant ?? defaultVariant}
      size="md"
      disabled={props.disabled}
      onPress={props.onPress}
      label={props.label ?? fallback}
      style={{ height: 32, minHeight: 32, ...(align === "end" ? { marginLeft: "auto" } : {}), ...(props.style ?? {}) }}
    >
      {props.children}
    </Button>
  );
}

export function QuestionnairePrevious(props: QuestionnaireButtonProps) {
  return questionnaireButton(props, "Previous", "start", "outline");
}

export function QuestionnaireSkip(props: QuestionnaireButtonProps) {
  return questionnaireButton(props, "Skip", "end", "outline");
}

export function QuestionnaireNext(props: QuestionnaireButtonProps) {
  return questionnaireButton(props, "Next", "end", "primary");
}

export function QuestionnaireSubmit(props: QuestionnaireButtonProps) {
  return questionnaireButton(props, "Submit", "end", "primary");
}
