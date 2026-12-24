// The normalized Solid Glass controls.
//
// nsh/base's controls are headless: they own behaviour and expose parts, and
// leave every colour, size and radius to the app. Pages used to redraw those
// parts one by one, which drifted (an uncentered radio row, a stepper whose
// buttons did not match its frame, OTP cells with no focus edge). This module
// draws them once, from the materials and motion tokens, so a page composes a
// control instead of rebuilding it.
//
// Every radius goes through `corners()`, every nested radius through
// `concentric()`, and every state change carries a transition.

import { platform, Text, token, View, type JSX, type ViewStyle } from "nsh";
import { Checkbox, Input, NumberInput, OtpInput, Progress, Radio, RadioGroup, ShortcutInput, Slider, Switch } from "nsh/base";
import { Icon, type IconName } from "./Icon";
import { control, corners, field, ink, knob, R, well } from "./materials";
import { concentric, MOTION, motion } from "./motion";

/** The one disabled face of the normalized controls: the same 55% dim the
 * kit's Input/Textarea/Select use (`opacity: props.disabled ? 0.55 : 1`),
 * applied once at the row, frame or root so parts never compound. Read inside
 * the JSX style binding so a signal-backed `disabled` follows after mount. */
const disabledOpacity = (disabled?: boolean) => (disabled ? 0.55 : 1);

/** The label of a control row. */
function ControlLabel(props: { text: string; size?: number; weight?: "400" | "450" | "500" | "600" }) {
  return <Text style={{ fontSize: props.size ?? 14, fontWeight: props.weight ?? "500", color: token("foreground") }}>{props.text}</Text>;
}

/** The one-line detail under a control row's label. */
function ControlDetail(props: { text: string; size?: number }) {
  return <Text style={{ fontSize: props.size ?? 12, color: token("muted-foreground") }}>{props.text}</Text>;
}

/**
 * A switch row: the label and its detail, the control trailing, centered on
 * the row. The track keeps its shape from `concentric()`: a 20 pt track with
 * 3 pt padding holds a 14 pt thumb whose radius is 7. A disabled row dims
 * label, detail and track together once at 55%; the top divider belongs to
 * labeled rows only (a bare, label-less switch paints none) and `first`
 * removes it for the row that opens a group. `accessibilityLabel` names a
 * bare or detail-only switch for screen readers and falls back to `label`.
 */
export function GlassSwitch(props: {
  label?: string;
  detail?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  first?: boolean;
  accessibilityLabel?: string;
}) {
  const on = () => props.checked;
  // A labeled settings row gets the divider; a bare control (no label or
  // detail) sits inline as a lone toggle and paints none.
  const hasCopy = () => Boolean(props.label || props.detail);
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 10,
        borderTopWidth: props.first || !hasCopy() ? 0 : 1,
        borderTopColor: token("border"),
        opacity: disabledOpacity(props.disabled),
        ...motion(MOTION.base, MOTION.ease, "colors, opacity"),
      }}
    >
      <If when={hasCopy()}>
        <View style={{ flex: 1, gap: 1 }}>
          <If when={Boolean(props.label)}>
            <ControlLabel text={props.label ?? ""} />
          </If>
          <If when={Boolean(props.detail)}>
            <ControlDetail text={props.detail ?? ""} />
          </If>
        </View>
      </If>
      <Switch
        checked={props.checked}
        disabled={props.disabled}
        onChange={({ checked }) => props.onChange(checked)}
        accessibilityLabel={props.accessibilityLabel ?? (props.label || undefined)}
        trackClass="hover:opacity-95 active:opacity-90"
        trackStyle={{
          width: 34,
          height: 20,
          padding: 3,
          ...corners(10),
          backgroundColor: on() ? token("primary") : token("field"),
          boxShadow: on()
            ? `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}, 0 0 0 1px ${token("primary-edge")}`
            : `inset 0 1px 2px ${token("well-shade")}, 0 1px 0 ${token("well-rim")}, 0 0 0 1px ${token("field-edge")}`,
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
        }}
        thumbClass="active:scale-95"
        thumbStyle={{
          width: 14,
          height: 14,
          ...corners(concentric(10, 3)),
          ...knob(),
          translate: [on() ? 14 : 0, 0],
          ...motion(MOTION.base, MOTION.float, "transform, boxShadow"),
        }}
      />
    </View>
  );
}

/** A checkbox row: a 17 pt indicator tile, the check or minus mark, then the
 * label and detail, centered on one line. A disabled row dims indicator and
 * text together once at 55%. */
export function GlassCheckbox(props: {
  label: string;
  detail?: string;
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  first?: boolean;
}) {
  const on = () => props.checked || Boolean(props.indeterminate);
  return (
    <Checkbox
      checked={props.checked}
      indeterminate={props.indeterminate}
      disabled={props.disabled}
      onChange={({ checked }) => props.onChange(checked)}
      accessibilityLabel={props.label}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingVertical: 8,
        minHeight: 34,
        borderTopWidth: props.first ? 0 : 1,
        borderTopColor: token("border"),
        opacity: disabledOpacity(props.disabled),
        ...motion(MOTION.base, MOTION.ease, "colors, opacity"),
      }}
      indicatorClass="hover:opacity-90 active:opacity-80"
      indicatorStyle={{
        width: 17,
        height: 17,
        alignItems: "center",
        justifyContent: "center",
        // The unchecked tile keeps a visible edge in both themes: 42% of the
        // foreground over the field makes the boundary legible on dark cards.
        ...(on()
          ? ink()
          : {
              ...field(),
              boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px color-mix(in oklab, ${token("foreground")} 42%, transparent), 0 1px 2px ${token("glass-contact")}`,
            }),
        // field() carries the control radius; put the concentric tile radius
        // after it so checked and unchecked share the same rounded square.
        ...corners(concentric(5, 1)),
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
      }}
      indicator={
        on() ? (
          <View style={{ opacity: 1, scale: 1, ...motion(MOTION.fast, MOTION.float, "opacity, transform") }}>
            <Icon name={props.indeterminate ? "minus" : "check"} size={11} stroke={3} tint={token("primary-foreground")} />
          </View>
        ) : (
          <View style={{ opacity: 0, scale: 0.7, ...motion(MOTION.fast, MOTION.float, "opacity, transform") }} />
        )
      }
    >
      <View style={{ flex: 1, gap: 1 }}>
        <ControlLabel text={props.label} size={13.5} />
        <If when={Boolean(props.detail)}>
          <ControlDetail text={props.detail ?? ""} size={11.5} />
        </If>
      </View>
    </Checkbox>
  );
}

/** One radio row: a ring and a centered dot, the label and detail, an optional
 * trailing slot (a "current" chip). The ring and the text sit on one center
 * line — the old row aligned its ring to the top of a two-line label. A
 * disabled radio dims ring, dot, label and detail together once at 55%. */
export function GlassRadio(props: {
  label: string;
  detail?: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  current?: JSX.Element;
}) {
  const showRing = platform.idiom !== "terminal";
  return (
    <Radio
      checked={props.checked}
      disabled={props.disabled}
      onChange={() => props.onChange()}
      accessibilityLabel={props.label}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        minHeight: 34,
        paddingVertical: 7,
        opacity: disabledOpacity(props.disabled),
        ...motion(MOTION.base, MOTION.ease, "opacity, colors"),
      }}
    >
      <If when={showRing}>
        <View
          style={{
            width: 18,
            height: 18,
            alignItems: "center",
            justifyContent: "center",
            ...corners(R.pill),
            ...(props.checked ? ink() : field()),
            ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
          }}
        >
          <View
            style={{
              width: 7,
              height: 7,
              ...corners(concentric(9, 5)),
              backgroundColor: token("primary-foreground"),
              opacity: props.checked ? 1 : 0,
              scale: props.checked ? 1 : 0.4,
              ...motion(MOTION.base, MOTION.float, "opacity, transform"),
            }}
          />
        </View>
      </If>
      <View style={{ flex: 1, gap: 0, minWidth: 0 }}>
        <ControlLabel text={props.label} size={13.5} />
        <If when={Boolean(props.detail)}>
          <ControlDetail text={props.detail ?? ""} size={11.5} />
        </If>
      </View>
      {props.current}
    </Radio>
  );
}

/** The set around `GlassRadio`s: one name for screen readers, a small gap.
 * The group has no disabled frame of its own; each disabled `GlassRadio`
 * dims its own row through the shared disabled rule. */
export function GlassRadioGroup(props: { accessibilityLabel?: string; axis?: "horizontal" | "vertical"; children?: JSX.Element }) {
  return (
    <RadioGroup accessibilityLabel={props.accessibilityLabel} axis={props.axis} style={{ gap: 2 }}>
      {props.children}
    </RadioGroup>
  );
}

/** The frame of a field: the clear-glass pane plus the edge its focus lights.
 * `focused` is for a caller that owns the focus itself; `GlassField` uses
 * `focusWithinStyle` instead. */
export function glassFieldStyle(options?: { focused?: boolean; error?: boolean }): ViewStyle {
  const edge = options?.error ? token("destructive") : options?.focused ? token("focus-line") : token("field-edge");
  return {
    ...field(),
    boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${edge}, 0 1px 2px ${token("glass-contact")}`,
    ...motion(MOTION.base, MOTION.ease, "boxShadow, opacity"),
  };
}

/** The focus ring of the frame, lit on the outer line as Forms' TextField does. */
function fieldFocus(error?: boolean): ViewStyle {
  return {
    boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${error ? token("destructive") : token("focus-line")}, 0 1px 2px ${token("glass-contact")}`,
  };
}

/** A text field: the frame, an optional leading icon, the input and a trailing
 * slot. Focus lights the outer line; an error replaces it. A disabled frame
 * dims the icon, input and trailing slot together once at 55%. */
export function GlassField(props: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: IconName;
  disabled?: boolean;
  error?: string;
  trailing?: JSX.Element;
  accessibilityLabel?: string;
  style?: ViewStyle;
}) {
  return (
    <View
      style={{
        ...glassFieldStyle({ error: Boolean(props.error) }),
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        height: 36,
        paddingHorizontal: 12,
        opacity: disabledOpacity(props.disabled),
        ...(props.style ?? {}),
      }}
      focusWithinStyle={fieldFocus(Boolean(props.error))}
    >
      <If when={Boolean(props.icon)}>
        <Icon name={props.icon ?? "search"} size={15} tint={token("muted-foreground")} />
      </If>
      <Input
        value={props.value}
        onChange={({ value }) => props.onChange(value)}
        placeholder={props.placeholder}
        disabled={props.disabled}
        accessibilityLabel={props.accessibilityLabel}
        style={{
          flex: 1,
          height: 34,
          fontSize: 14,
          color: token("foreground"),
          placeholderColor: token("muted-foreground"),
          caretColor: token("brand"),
          selectionColor: token("brand-muted"),
        }}
      />
      {props.trailing}
    </View>
  );
}

/** A shortcut recorder: the shared glass field around nsh/base's headless
 * recorder. Focus (a click or Tab) starts recording; the next key with its
 * modifiers becomes the value, shown as menus show it (`⌃⇧T` on Apple
 * platforms, `Ctrl+Shift+T` elsewhere); Escape stops recording, Backspace
 * clears it, and Tab moves on. The base owns that behaviour and suspends the
 * app's shortcuts while recording; this wrapper draws it with
 * `glassFieldStyle()` so the edge lights `focus-line` while it records, an
 * empty value shows the placeholder in muted ink, and a disabled field dims
 * once at 55%. `onChange` follows the kit's string shape: the keystroke text
 * `nsh/keymap` writes (`"ctrl+shift+t"`), or `""` when cleared. */
export function GlassShortcutInput(props: {
  /** The shortcut (controlled), a keystroke as `nsh/keymap` writes it; `""` for none. */
  value?: string;
  /** The shortcut at first, while `value` is not set. */
  defaultValue?: string;
  /** A recorded shortcut, or `""` when cleared. */
  onChange?: (value: string) => void;
  /** What it shows while it holds no shortcut; "Record shortcut" by default. */
  placeholder?: string;
  disabled?: boolean;
  /** What screen readers say for it: the command the shortcut runs. */
  accessibilityLabel?: string;
  onFocus?: () => void;
  onBlur?: () => void;
  testID?: string;
  style?: ViewStyle;
}) {
  return (
    <ShortcutInput
      testID={props.testID}
      value={props.value ?? null}
      defaultValue={props.defaultValue ?? null}
      placeholder={props.placeholder ?? "Record shortcut"}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      onChange={({ value }) => props.onChange?.(value)}
      onFocus={() => props.onFocus?.()}
      onBlur={() => props.onBlur?.()}
      class="truncate text-[14px] leading-5 text-foreground data-empty:text-muted-foreground"
      style={{
        ...glassFieldStyle(),
        flexDirection: "row",
        alignItems: "center",
        height: 36,
        paddingHorizontal: 12,
        opacity: disabledOpacity(props.disabled),
        ...(props.style ?? {}),
      }}
      focusStyle={{
        ...fieldFocus(false),
        ...motion(MOTION.base, MOTION.ease, "boxShadow, opacity"),
      }}
    />
  );
}

/** A quantity: one framed field with the decrement, the number and the
 * increment inside it. The stepper buttons are 28 pt, concentric with the
 * 11 pt frame (radius 8), and dim when the value cannot go further. Disabled
 * dims the whole frame and its content once at 55% (matching Input), without
 * compounding the spent dim. */
export function GlassNumberInput(props: {
  value: number | null;
  onChange: (value: number | null) => void;
  label: string;
  /** What screen readers call the step buttons; defaults to English "Decrease/Increase <label>". */
  decrementLabel?: string;
  incrementLabel?: string;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  width?: number;
  style?: ViewStyle;
}) {
  const atMin = () => props.value !== null && props.min !== undefined && props.value <= props.min;
  const atMax = () => props.value !== null && props.max !== undefined && props.value >= props.max;
  const buttonStyle = (spent: boolean): ViewStyle => ({
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    ...corners(concentric(R.control, 3)),
    ...control(),
    // Disabled is the frame's single 0.55 fade; keep min/max dimming only while enabled.
    opacity: props.disabled ? 1 : spent ? 0.38 : 1,
    ...motion(MOTION.base, MOTION.ease, "opacity, boxShadow, backgroundColor"),
  });
  return (
    <NumberInput
      value={props.value}
      onChange={({ value }) => props.onChange(value)}
      min={props.min}
      max={props.max}
      step={props.step}
      disabled={props.disabled}
      accessibilityLabel={props.label}
      style={{
        ...glassFieldStyle(),
        flexDirection: "row",
        alignItems: "center",
        gap: 2,
        height: 36,
        padding: 3,
        alignSelf: "flex-start",
        opacity: disabledOpacity(props.disabled),
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
        ...(props.style ?? {}),
      }}
      focusWithinStyle={fieldFocus(false)}
      inputStyle={{
        width: props.width ?? 52,
        height: 30,
        fontSize: 14,
        fontWeight: "600",
        textAlign: "center",
        color: token("foreground"),
        backgroundColor: "transparent",
        placeholderColor: token("muted-foreground"),
        caretColor: token("brand"),
        selectionColor: token("brand-muted"),
      }}
      decrementButtonStyle={buttonStyle(atMin())}
      incrementButtonStyle={buttonStyle(atMax())}
      decrementButton={
        <View accessible accessibilityLabel={props.decrementLabel ?? `Decrease ${props.label}`} style={{ width: "100%", height: "100%", alignItems: "center", justifyContent: "center" }}>
          <Icon name="minus" size={14} tint={token("foreground")} />
        </View>
      }
      incrementButton={
        <View accessible accessibilityLabel={props.incrementLabel ?? `Increase ${props.label}`} style={{ width: "100%", height: "100%", alignItems: "center", justifyContent: "center" }}>
          <Icon name="plus" size={14} tint={token("foreground")} />
        </View>
      }
    />
  );
}

/** A one-time code: six cells in two groups of three, a focus edge on the cell
 * that takes the next digit, the filled cells a pane of clear glass, and a
 * blinking caret. `onComplete` fires when the last cell fills. A disabled row
 * dims every cell, group and the caret together once at 55%. */
export function GlassOtpInput(props: {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  label: string;
  length?: number;
  groups?: number;
  disabled?: boolean;
  testID?: string;
}) {
  return (
    <OtpInput
      testID={props.testID}
      length={props.length ?? 6}
      groups={props.groups ?? 2}
      value={props.value}
      disabled={props.disabled}
      onChange={({ value }) => props.onChange(value)}
      onComplete={({ value }) => props.onComplete?.(value)}
      accessibilityLabel={props.label}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        opacity: disabledOpacity(props.disabled),
        ...motion(MOTION.base, MOTION.ease, "opacity"),
      }}
      cellClass="rounded-[10px] border border-field-edge bg-field text-foreground transition-colors duration-150 focus:border-focus-line focus:ring-2 focus:ring-focus-line data-filled:border-glass-inner data-filled:bg-card corner-squircle"
      cellStyle={{ width: 36, height: 42, alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: "600" }}
      groupStyle={{ flexDirection: "row", gap: 6 }}
      caretStyle={{ width: 2, height: 20, ...corners(1), backgroundColor: token("foreground") }}
    />
  );
}

/** The full-width, left-origin indicator style for a determinate value: nsh
 * animates transforms, so the track width stays fixed and `scaleX` carries the
 * step; an indeterminate bar keeps the runtime's own animated width. */
export function progressIndicatorStyle(value?: number, indeterminate?: boolean): ViewStyle {
  const ratio = Math.max(0, Math.min(1, Number.isFinite(value ?? 0) ? (value ?? 0) / 100 : 0));
  if (indeterminate) return {};
  return { width: "100%", transformOrigin: "left center", scale: [ratio, 1] };
}

/** A progress track: a groove and an ink indicator that steps smoothly to each
 * new value. The runtime sets the indicator's width to the value; the kit instead
 * keeps it full-width and animates `scaleX` from the left, because nsh's native
 * transition vocabulary animates transforms (not layout width). */
export function GlassProgress(props: {
  value?: number;
  indeterminate?: boolean;
  label: string;
  height?: number;
  trackStyle?: ViewStyle;
  indicatorStyle?: ViewStyle;
  testID?: string;
}) {
  const height = props.height ?? 8;
  const step = () => progressIndicatorStyle(props.value, props.indeterminate);
  return (
    <Progress
      value={props.value}
      indeterminate={props.indeterminate}
      accessibilityLabel={props.label}
      testID={props.testID}
      style={{ height }}
      trackStyle={{ height, overflow: "hidden", ...corners(R.pill), ...well(), ...(props.trackStyle ?? {}) }}
      indicatorStyle={{
        height,
        ...corners(R.pill),
        ...ink(),
        ...step(),
        ...motion(MOTION.medium, MOTION.float, "transform, backgroundColor, boxShadow"),
        ...(props.indicatorStyle ?? {}),
      }}
    />
  );
}

/** A slider: a 28 pt press area around a 6 pt groove, an ink range and the
 * brightest knob, all with the shared motion. A disabled root dims the groove,
 * range and thumb together once at 55%. */
export function GlassSlider(props: {
  value: number;
  onChange: (value: number) => void;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
}) {
  return (
    <Slider
      value={props.value}
      onChange={({ value }) => props.onChange(value as number)}
      min={props.min}
      max={props.max}
      step={props.step}
      disabled={props.disabled}
      accessibilityLabel={props.label}
      style={{
        height: 28,
        opacity: disabledOpacity(props.disabled),
        ...motion(MOTION.base, MOTION.ease, "opacity"),
      }}
      trackStyle={{ height: 28, justifyContent: "center" }}
      indicatorStyle={{ height: 6, ...corners(3), ...well(), ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow") }}
      rangeStyle={{ height: 6, ...corners(3), ...ink(), ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow") }}
      thumbStyle={{ width: 16, height: 16, ...corners(8), ...knob(), ...motion(MOTION.base, MOTION.float, "transform, boxShadow") }}
    />
  );
}
