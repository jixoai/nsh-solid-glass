import { type JSX, signal, Text, token, View } from "nsh";
import { Button as BaseButton, Input as BaseInput } from "nsh/base";
import { Icon, type IconName } from "./Icon";
import { badge, control, corners, field, hovered, pane, panel, popover, pressed, primary, primaryDown, R, selected, text, toneInk } from "./materials";
import { MOTION, motion } from "./motion";
import { containerQuery } from "./container";
import { capsuleSelectedRadius, inCapsule } from "./capsule";
import { buttonContentHeight, buttonEndPadding, buttonLeftEnd, buttonRightEnd, hasButtonSlot, IconSlot, type ButtonIcon, type ButtonShape } from "./button-slots";

/** A card, the standard surface a demo sits on. */
export function Pane(props: { children?: JSX.Element; style?: object; onPress?: () => void }) {
  return (
    <View style={{ ...pane(), ...(props.style ?? {}) }} onPress={props.onPress}>
      {props.children}
    </View>
  );
}

/** The thinnest pane: a page column or a settings block. */
export function Panel(props: { children?: JSX.Element; style?: object; testID?: string }) {
  return <View testID={props.testID} style={{ ...panel(), ...(props.style ?? {}) }}>{props.children}</View>;
}

/** The thickest pane, for floating content shown inline in the gallery. */
export function PopoverPane(props: { children?: JSX.Element; style?: object }) {
  return <View style={{ ...popover(), ...(props.style ?? {}) }}>{props.children}</View>;
}

/** A button of the theme: primary (ink), secondary (clear glass), ghost, outline.
 * `icon`/`iconRight` take a Lucide name or a custom node (the same fixed icon
 * box as the kit's `Button`); `shape: "pill"` wears the pill's optical end
 * padding (`button-slots.tsx`). */
export function Btn(props: {
  label?: string;
  /** The head icon: a Lucide name or any custom node. */
  icon?: ButtonIcon;
  /** The tail icon: a Lucide name or any custom node. */
  iconRight?: ButtonIcon;
  accessibilityLabel?: string;
  kind?: "primary" | "secondary" | "ghost" | "outline";
  size?: "sm" | "md";
  /** `"control"` (default, 11 pt corner) or `"pill"` (`R.pill`). */
  shape?: ButtonShape;
  disabled?: boolean;
  selected?: boolean;
  onPress?: () => void;
  /** Pointer intent: the mouse came over the button (a shell rail row uses it
   * to preload a page chunk). No look or behaviour change. */
  onMouseEnter?: () => void;
  /** Keyboard-focus intent: the button or a view inside it took focus. */
  onFocusIn?: () => void;
  /** Test id for the button view (a lazy pane's Retry button). */
  testID?: string;
  style?: object;
  children?: JSX.Element;
}) {
  const kind = () => props.kind ?? "secondary";
  const shape = () => props.shape ?? "control";
  const m = () => {
    const sm = props.size === "sm";
    const fontSize = sm ? 12 : 14;
    const icon = sm ? 14 : 16;
    const padX = sm ? 10 : 14;
    const padY = sm ? 5 : 8;
    const content = buttonContentHeight(fontSize, icon);
    // The optical height: the real laid-out label line box plus the vertical
    // padding, rounded to whole points (sm 24, md 33) — what the padding lays
    // out — so the pill cap-centre rule (`height / 2 - iconSize / 2`) matches
    // the rendered box.
    return { fontSize, icon, padX, padY, content, height: Math.round(content + padY * 2) };
  };
  const endPad = () => {
    const metrics = m();
    const left = buttonLeftEnd({
      icon: hasButtonSlot(props.icon),
      label: hasButtonSlot(props.label),
      children: hasButtonSlot(props.children),
    });
    const right = buttonRightEnd({
      iconRight: hasButtonSlot(props.iconRight),
      label: hasButtonSlot(props.label),
      children: hasButtonSlot(props.children),
    });
    return {
      paddingLeft: buttonEndPadding(shape(), left, metrics.height, metrics.padX, metrics.content, metrics.icon),
      paddingRight: buttonEndPadding(shape(), right, metrics.height, metrics.padX, metrics.content, metrics.icon),
    };
  };
  const ink = () => (kind() === "primary" ? token("primary-foreground") : token("foreground"));
  const iconTestID = (slot: string) => (props.testID ? `${props.testID}-${slot}` : undefined);
  // Read tokens inside the JSX expressions: a component body runs once, so a
  // token read here would keep the appearance it mounted with.
  return (
    <BaseButton
      disabled={props.disabled}
      selected={props.selected}
      onPress={props.onPress}
      testID={props.testID}
      onMouseEnter={props.onMouseEnter ? () => props.onMouseEnter?.() : undefined}
      onFocusIn={props.onFocusIn}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      class={kind() === "ghost" ? "hover:bg-hover active:opacity-60 disabled:opacity-40" : "active:opacity-75 disabled:opacity-40"}
      style={[
        kind() === "primary"
          ? primary()
          : kind() === "secondary"
            ? control()
            : kind() === "outline"
              ? { ...corners(R.control), boxShadow: `inset 0 0 0 1px ${token("border")}`, ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow") }
              : { ...corners(R.control), ...motion(MOTION.base, MOTION.ease, "opacity, backgroundColor") },
        ...(props.selected ? [selected()] : []),
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          paddingVertical: m().padY,
          ...endPad(),
          ...corners(shape() === "pill" ? R.pill : R.control),
        },
        props.style ?? {},
        ...(inCapsule() ? [corners(capsuleSelectedRadius())] : []),
      ]}
    >
      {hasButtonSlot(props.icon) ? <IconSlot icon={props.icon as ButtonIcon} size={m().icon} tint={ink()} testID={iconTestID("icon")} /> : null}
      {props.children ?? (props.label ? <Text style={{ fontSize: m().fontSize, fontWeight: "500", color: ink() }}>{props.label}</Text> : null)}
      {hasButtonSlot(props.iconRight) ? <IconSlot icon={props.iconRight as ButtonIcon} size={m().icon} tint={ink()} testID={iconTestID("icon-right")} /> : null}
    </BaseButton>
  );
}

/** A badge: ink, clear glass, an empty frame, or a tint of failure. */
export function Chip(props: { label: string; tone?: "default" | "secondary" | "outline" | "destructive"; testID?: string }) {
  const tone = () => props.tone ?? "secondary";
  return (
    <View testID={props.testID} style={{ ...badge(tone()), maxWidth: "100%" }}>
      <Text style={{ flexShrink: 1, fontSize: 11, fontWeight: "500", color: tone() === "default" ? token("primary-foreground") : tone() === "destructive" ? toneInk("destructive") : token("secondary-foreground") }}>{props.label}</Text>
    </View>
  );
}

/** A text field of the theme. */
export function Field(props: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: IconName;
  disabled?: boolean;
  error?: string;
  style?: object;
}) {
  const focused = signal(false);
  const edge = () => {
    const light = `inset 0 1px 0 ${token("field-rim")}`;
    if (props.error) return `${light}, 0 0 0 1px ${token("destructive")}, 0 1px 2px ${token("glass-contact")}`;
    if (focused()) return `${light}, 0 0 0 1px ${token("focus-line")}, 0 1px 2px ${token("glass-contact")}`;
    return `${light}, 0 0 0 1px ${token("field-edge")}, 0 1px 2px ${token("glass-contact")}`;
  };
  return (
    <View
      style={{
        ...field(),
        boxShadow: edge(),
        ...motion(MOTION.base, MOTION.ease, "boxShadow"),
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        height: 36,
        paddingHorizontal: 12,
        ...(props.style ?? {}),
      }}
    >
      {props.icon ? <Icon name={props.icon} size={15} tint={token("muted-foreground")} /> : null}
      <BaseInput
        value={props.value}
        onChange={({ value }) => props.onChange(value)}
        placeholder={props.placeholder}
        disabled={props.disabled}
        onFocus={() => focused.set(true)}
        onBlur={() => focused.set(false)}
        style={{ flex: 1, height: 34, fontSize: 14, color: token("foreground"), placeholderColor: token("muted-foreground"), caretColor: token("brand"), selectionColor: token("brand-muted") }}
      />
    </View>
  );
}

/** A section heading inside a page. */
export function Section(props: { title: string; detail?: string; right?: JSX.Element; children?: JSX.Element }) {
  const q = containerQuery();
  const stacked = () => q.narrow(520);
  return (
    <View style={{ gap: 10 }} onLayout={q.onLayout}>
      <View style={{ flexDirection: stacked() ? "column" : "row", alignItems: stacked() ? "stretch" : "flex-end", gap: stacked() ? 4 : 10, flexWrap: stacked() ? "nowrap" : "wrap" }}>
        <Text style={{ fontSize: 19, fontWeight: "600", color: text.title() }}>{props.title}</Text>
        {props.detail ? <Text style={{ flex: stacked() ? undefined : 1, width: stacked() ? "100%" : undefined, minWidth: 0, fontSize: 13, color: text.muted() }}>{props.detail}</Text> : null}
        {props.right ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{props.right}</View> : null}
      </View>
      {props.children}
    </View>
  );
}

/** A demo card: title, one-line intent, and the specimen. */
export function Demo(props: { title: string; detail?: string; right?: JSX.Element; children?: JSX.Element; style?: object }) {
  const q = containerQuery();
  return (
    <Pane style={{ padding: 18, gap: 12, ...(props.style ?? {}) }}>
      <View
        onLayout={q.onLayout}
        style={{ flexDirection: q.narrow(360) ? "column" : "row", alignItems: q.narrow(360) ? "stretch" : "center", gap: 10, flexWrap: q.narrow(360) ? "nowrap" : "wrap" }}
      >
        <View style={{ flex: q.narrow(360) ? undefined : 1, minWidth: 0, gap: 2 }}>
          <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>{props.title}</Text>
          {props.detail ? <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{props.detail}</Text> : null}
        </View>
        {props.right}
      </View>
      {props.children}
    </Pane>
  );
}

/** A hairline that follows the theme's border. */
export function Divider(props: { style?: object }) {
  return <View style={{ height: 1, backgroundColor: token("border"), ...motion(MOTION.slow, MOTION.ease, "backgroundColor"), ...(props.style ?? {}) }} />;
}

/** A keyboard hint: the kit's one Kbd, re-exported here for the existing
 * `../sg/ui` imports in the demo pages. */
export { Kbd } from "./kit/base";

/** A status dot, in the theme's semantic colours. */
export function Dot(props: { tone?: "ok" | "warn" | "bad" | "muted" | "busy"; testID?: string }) {
  const tone = () => props.tone ?? "muted";
  return (
    <View
      testID={props.testID}
      style={{
        width: 7,
        height: 7,
        ...corners(999),
        ...motion(MOTION.base, MOTION.ease, "backgroundColor"),
        backgroundColor: tone() === "ok" ? toneInk("success") : tone() === "warn" ? toneInk("warning") : tone() === "bad" ? toneInk("destructive") : tone() === "busy" ? toneInk("running") : token("muted-foreground"),
      }}
    />
  );
}

/** A row of a settings block: label, description, trailing control. */
export function Row(props: { label: string; detail?: string; first?: boolean; children?: JSX.Element }) {
  const q = containerQuery();
  const narrow = () => q.narrow(300);
  return (
    <View
      onLayout={q.onLayout}
      style={{
        flexDirection: narrow() ? "column" : "row",
        alignItems: narrow() ? "stretch" : "center",
        gap: 12,
        flexWrap: narrow() ? "nowrap" : "wrap",
        paddingVertical: 11,
        borderTopWidth: props.first ? 0 : 1,
        borderTopColor: token("border"),
      }}
    >
      <View style={{ width: narrow() ? undefined : 0, flexGrow: narrow() ? undefined : 1, flexShrink: 1, minWidth: 0, gap: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: "500", color: token("foreground") }}>{props.label}</Text>
        {props.detail ? <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{props.detail}</Text> : null}
      </View>
      {props.children}
    </View>
  );
}

/** The selected-state swatch, useful on the landing page. */
export function Swatch(props: { label: string; style: object; caption?: string }) {
  return (
    <View style={{ gap: 6, alignItems: "center" }}>
      <View style={{ width: 92, height: 56, ...props.style }} />
      <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{props.label}</Text>
    </View>
  );
}

export { selected, pressed };
