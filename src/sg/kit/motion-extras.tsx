// The motion half of the Solid Glass component kit: SmoothUI's reusable ideas
// rebuilt on nsh's own transition and shared-element engine.
//
// `NumberFlow` rolls each changed glyph through a clipped column, `BlurReveal`
// resolves a pane from blur and travel, `FluidHighlight` glides one clear-glass
// pane between tabs through `sharedElement`, and `MorphSwitch` crossfades its
// thumb icon while the thumb stretches under a press. All four read the shared
// `MOTION` tokens and honour the user's reduced-motion setting through
// `motion()` / `blurReveal()`; none of them carries app copy.

import { effect, signal, Text, token, View, type JSX, type TextStyle, type ViewStyle } from "nsh";
import { Switch, Tab as BaseTab, Tabs as BaseTabs } from "nsh/base";
import { Icon, type IconName } from "../Icon";
import { corners, hovered, knob, pressed, selected, well } from "../materials";
import { blurReveal, concentric, MOTION, motion } from "../motion";

/** The digits of a fixed-point number, without grouping. */
export function formatFixed(value: number, decimals = 0): string {
  const digits = Number.isFinite(value) ? value : 0;
  return digits.toFixed(Math.max(0, Math.floor(decimals)));
}

/** The width one glyph needs in a tabular-numeral column. */
function glyphWidth(glyph: string, size: number): number {
  if (glyph === "." || glyph === ",") return size * 0.3;
  if (glyph === "-" || glyph === "+") return size * 0.45;
  if (glyph === " ") return size * 0.3;
  return size * 0.62;
}

/** What `NumberFlow` takes. */
export type NumberFlowProps = {
  /** The number to show. A change rolls the changed glyphs. */
  value: number;
  /** Fixed decimal places. Default 0. */
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** The roll duration in ms. Default 300. */
  duration?: number;
  fontSize?: number;
  fontWeight?: "normal" | "bold" | number | `${number}`;
  fontFamily?: string;
  /** The text colour. Defaults to the theme's foreground. */
  color?: string;
  /** A fixed line height; by default 1.3 × the font size. */
  lineHeight?: number;
  /** Overrides on the glyph text, over the font props above. */
  textStyle?: TextStyle;
  /** The row's own layout. */
  style?: ViewStyle;
  testID?: string;
};

/**
 * A number whose changed digits roll up or down in clipped columns, as
 * SmoothUI's NumberFlow does. The value is the caller's; the previous glyphs
 * are held only while they slide out. Reduced motion places the new number at
 * once.
 */
export function NumberFlow(props: NumberFlowProps) {
  const shown = signal(formatFixed(props.value, props.decimals));
  const previous = signal(shown());
  const moving = signal(false);
  const up = signal(true);

  let lastText = shown();
  let lastValue = props.value;
  let timers: ReturnType<typeof setTimeout>[] = [];
  const clearTimers = () => {
    for (const timer of timers) clearTimeout(timer);
    timers = [];
  };

  effect(() => {
    const next = formatFixed(props.value, props.decimals);
    if (next === lastText) return;
    const prior = lastText;
    const rising = props.value > lastValue;
    lastText = next;
    lastValue = props.value;

    clearTimers();
    previous.set(prior);
    shown.set(next);
    up.set(rising);
    moving.set(false);

    const duration = motion(props.duration ?? 300, MOTION.float, "transform, opacity").transitionDuration;
    if (duration === 0) {
      previous.set(next);
      return clearTimers;
    }
    timers.push(setTimeout(() => moving.set(true), 16));
    timers.push(
      setTimeout(() => {
        previous.set(next);
        moving.set(false);
      }, duration + 16),
    );
    return clearTimers;
  });

  const size = () => props.fontSize ?? 24;
  const lineHeight = () => props.lineHeight ?? props.textStyle?.lineHeight ?? Math.round(size() * 1.3);
  const textStyle = (): TextStyle => ({
    fontSize: size(),
    fontWeight: props.fontWeight ?? "600",
    fontFamily: props.fontFamily,
    color: props.color ?? token("foreground"),
    lineHeight: lineHeight(),
    fontVariant: ["tabular-nums"],
    ...(props.textStyle ?? {}),
  });
  const width = (glyph: string) => glyphWidth(glyph, size());
  const outStyle = (): ViewStyle => ({
    opacity: moving() ? 0 : 1,
    translate: [0, moving() ? (up() ? -lineHeight() : lineHeight()) : 0],
    ...motion(props.duration ?? 300, MOTION.float, "transform, opacity"),
  });
  const inStyle = (): ViewStyle => ({
    opacity: moving() ? 1 : 0,
    translate: [0, moving() ? 0 : up() ? lineHeight() : -lineHeight()],
    ...motion(props.duration ?? 300, MOTION.float, "transform, opacity"),
  });
  const pairs = () => {
    const from = previous();
    const to = shown();
    const length = Math.max(from.length, to.length);
    const list: { from: string; to: string }[] = [];
    for (let index = 0; index < length; index++) list.push({ from: from[index] ?? "", to: to[index] ?? "" });
    return list;
  };

  return (
    <View
      accessible
      accessibilityLabel={`${props.prefix ?? ""}${shown()}${props.suffix ?? ""}`}
      testID={props.testID}
      style={{ flexDirection: "row", alignItems: "center", ...(props.style ?? {}) }}
    >
      <If when={Boolean(props.prefix)}>
        <Text style={textStyle()}>{props.prefix ?? ""}</Text>
      </If>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Each of={pairs()} key="index">
          {(pair) => (
            <View
              style={{
                width: width(pair().to || pair().from),
                height: lineHeight(),
                overflow: "hidden",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <If when={pair().from !== pair().to}>
                <View
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: width(pair().to || pair().from),
                    height: lineHeight(),
                    alignItems: "center",
                    justifyContent: "center",
                    ...outStyle(),
                  }}
                >
                  <Text style={textStyle()}>{pair().from}</Text>
                </View>
                <View
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: width(pair().to || pair().from),
                    height: lineHeight(),
                    alignItems: "center",
                    justifyContent: "center",
                    ...inStyle(),
                  }}
                >
                  <Text style={textStyle()}>{pair().to}</Text>
                </View>
              </If>
              <If when={pair().from === pair().to}>
                <Text style={textStyle()}>{pair().to}</Text>
              </If>
            </View>
          )}
        </Each>
      </View>
      <If when={Boolean(props.suffix)}>
        <Text style={textStyle()}>{props.suffix ?? ""}</Text>
      </If>
    </View>
  );
}

/** What `BlurReveal` takes. */
export type BlurRevealProps = {
  /** Whether the content is revealed. Default true: it reveals once it mounts. */
  visible?: boolean;
  /** Delay before the reveal starts, in ms. Ignored with reduced motion. */
  delay?: number;
  /** How far it travels and blurs. Default 14. */
  distance?: number;
  children?: JSX.Element;
  testID?: string;
  style?: ViewStyle;
};

/**
 * Reveals its children from a 14 pt blur, 14 pt of travel and a 0.992 scale,
 * resolving over the page timing on the float curve. It starts hidden on mount
 * so the first paint can be blurred, then springs to rest; `visible=false`
 * takes it back out and gated callers can reveal it later.
 */
export function BlurReveal(props: BlurRevealProps) {
  const shown = signal(false);
  effect(() => {
    if (!(props.visible ?? true)) {
      shown.set(false);
      return;
    }
    const timer = setTimeout(() => shown.set(true), 16);
    return () => clearTimeout(timer);
  });
  return (
    <View
      testID={props.testID}
      style={{
        ...blurReveal(shown(), props.distance ?? 14),
        transitionDelay: blurReveal(shown(), props.distance ?? 14).transitionDuration === 0 ? 0 : (props.delay ?? 0),
        ...(props.style ?? {}),
      }}
    >
      {props.children}
    </View>
  );
}

/** One entry of a `FluidHighlight`. */
export type FluidItem = {
  id: string;
  label: string;
  icon?: IconName;
  disabled?: boolean;
};

/** What `FluidHighlight` takes. */
export type FluidHighlightProps = {
  items: readonly FluidItem[];
  value: string;
  onChange: (id: string) => void;
  /** A row (the default) or a column. */
  orientation?: "horizontal" | "vertical";
  /** The shared-element key. Default `sg-fluid-highlight`; give each highlight
   * on one screen its own so two do not pair. */
  sharedKey?: string;
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
};

/**
 * A segmented list whose selected pane is one view, paired across items with
 * `sharedElement`: when the selection moves, the same clear-glass pane springs
 * from the old item's frame to the new one instead of disappearing and
 * reappearing. The core's tab list keeps the keyboard and screen-reader
 * semantics.
 */
export function FluidHighlight(props: FluidHighlightProps) {
  return (
    <BaseTabs
      orientation={props.orientation ?? "horizontal"}
      accessibilityLabel={props.accessibilityLabel}
      testID={props.testID}
      style={{
        flexDirection: (props.orientation ?? "horizontal") === "vertical" ? "column" : "row",
        alignItems: "center",
        gap: 2,
        paddingTop: 3,
        paddingBottom: 3,
        paddingLeft: 3,
        paddingRight: 3,
        alignSelf: "flex-start",
        ...corners(12),
        ...well(),
        ...(props.style ?? {}),
      }}
    >
      <Each of={props.items} key={(item) => item.id}>
        {(item) => (
          <BaseTab
            selected={props.value === item().id}
            disabled={item().disabled}
            onPress={() => props.onChange(item().id)}
            accessibilityLabel={item().label}
            hoverStyle={props.value === item().id || item().disabled ? undefined : hovered()}
            activeStyle={pressed}
            style={{
              position: "relative",
              height: 32,
              paddingHorizontal: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              ...corners(concentric(12, 3)),
              opacity: item().disabled ? 0.45 : 1,
              ...motion(MOTION.base, MOTION.ease, "opacity"),
            }}
          >
            <If when={props.value === item().id}>
              <View
                sharedElement={props.sharedKey ?? "sg-fluid-highlight"}
                sharedTransition={MOTION.spring}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  ...corners(concentric(12, 3)),
                  ...selected(),
                }}
              />
            </If>
            <If when={Boolean(item().icon)}>
              <Icon
                name={item().icon ?? "circle-check"}
                size={14}
                tint={props.value === item().id ? token("foreground") : token("muted-foreground")}
              />
            </If>
            <Text
              style={{
                fontSize: 13,
                fontWeight: props.value === item().id ? "600" : "450",
                color: props.value === item().id ? token("foreground") : token("muted-foreground"),
                ...motion(MOTION.base, MOTION.ease, "color"),
              }}
            >
              {item().label}
            </Text>
          </BaseTab>
        )}
      </Each>
    </BaseTabs>
  );
}

/** What `MorphSwitch` takes. */
export type MorphSwitchProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The accessible name of what the switch turns on. */
  accessibilityLabel: string;
  accessibilityHint?: string;
  /** The thumb glyph while on. Default `check`. */
  onIcon?: IconName;
  /** The thumb glyph while off. Default `x`. */
  offIcon?: IconName;
  disabled?: boolean;
  width?: number;
  height?: number;
  testID?: string;
};

/**
 * A switch whose thumb carries the state: the on and off glyphs crossfade and
 * turn into place, while the thumb stretches a little under the press. The
 * track and thumb use the same glass recipes as the normalized switch.
 */
export function MorphSwitch(props: MorphSwitchProps) {
  const height = () => props.height ?? 24;
  const width = () => props.width ?? 44;
  const inset = 3;
  const thumb = () => height() - inset * 2;
  const travel = () => width() - inset * 2 - thumb();
  return (
    <Switch
      checked={props.checked}
      disabled={props.disabled}
      onChange={({ checked }) => props.onChange(checked)}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityHint={props.accessibilityHint}
      testID={props.testID}
      trackClass="hover:opacity-95 active:opacity-90 disabled:opacity-40"
      trackStyle={{
        width: width(),
        height: height(),
        padding: inset,
        ...corners(height() / 2),
        backgroundColor: props.checked ? token("primary") : token("field"),
        boxShadow: props.checked
          ? `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}, 0 0 0 1px ${token("primary-edge")}`
          : `inset 0 1px 2px ${token("well-shade")}, 0 1px 0 ${token("well-rim")}, 0 0 0 1px ${token("field-edge")}`,
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
      }}
      thumbClass="active:scale-x-110"
      thumbStyle={{
        width: thumb(),
        height: thumb(),
        ...corners(concentric(height() / 2, inset)),
        ...knob(),
        translate: [props.checked ? travel() : 0, 0],
        ...motion(MOTION.base, MOTION.float, "transform, boxShadow"),
      }}
      thumb={
        <View style={{ width: thumb(), height: thumb(), alignItems: "center", justifyContent: "center" }}>
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              alignItems: "center",
              justifyContent: "center",
              opacity: props.checked ? 1 : 0,
              scale: props.checked ? 1 : 0.5,
              rotate: props.checked ? 0 : -90,
              ...motion(MOTION.base, MOTION.float, "opacity, transform"),
            }}
          >
            <Icon name={props.onIcon ?? "check"} size={12} stroke={3} tint={token("primary-foreground")} />
          </View>
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              alignItems: "center",
              justifyContent: "center",
              opacity: props.checked ? 0 : 1,
              scale: props.checked ? 0.5 : 1,
              rotate: props.checked ? 90 : 0,
              ...motion(MOTION.base, MOTION.float, "opacity, transform"),
            }}
          >
            <Icon name={props.offIcon ?? "x"} size={12} stroke={3} tint={token("muted-foreground")} />
          </View>
        </View>
      }
    />
  );
}
