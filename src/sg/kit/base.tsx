// The Solid Glass kit: actions, display, forms and feedback.
//
// nsh/base is headless — it owns behaviour and exposes parts, and leaves every
// colour, size and radius to the app. This module draws those parts once, from
// the theme tokens, the materials and the motion tokens, so a consumer composes
// a styled control instead of rebuilding one.
//
// Rules kept here, for every component:
// - colours come from `token()` (no hex), surfaces from `../materials`;
// - every radius is a superellipse through `corners()`; a radius nested in a
//   pane goes through `concentric()`;
// - every state change carries `motion()`; popups use `popupMotion()` with
//   the native starting/ending styles;
// - copy is technical and overridable: labels arrive as props, never from an
//   i18n module.

import { computed, effect, keymap, Scroll, signal, split, Text, token, View, type JSX, type TextStyle, type ViewRef, type ViewStyle } from "nsh";
import {
  Avatar as BaseAvatar,
  AvatarGroup as BaseAvatarGroup,
  Button as BaseButton,
  Combobox as BaseCombobox,
  Input as BaseInput,
  type InputProps as BaseInputProps,
  Link as BaseLink,
  Select as BaseSelect,
  type SelectEntry as BaseSelectEntry,
  type SelectGroup as BaseSelectGroup,
  Table as BaseTable,
  TableBody as BaseTableBody,
  TableCaption as BaseTableCaption,
  TableCell as BaseTableCell,
  TableFooter as BaseTableFooter,
  TableHead as BaseTableHead,
  TableHeader as BaseTableHeader,
  TableRow as BaseTableRow,
  Toggle as BaseToggle,
  ToggleGroup as BaseToggleGroup,
} from "nsh/base";
import { GlassCheckbox, GlassNumberInput, GlassOtpInput, GlassProgress, GlassRadio, GlassRadioGroup, GlassShortcutInput, GlassSlider, GlassSwitch } from "../controls";
import { Icon, type IconName } from "../Icon";
import { buttonContentHeight, buttonEndPadding, buttonLeftEnd, buttonRightEnd, hasButtonSlot, IconSlot, type ButtonIcon, type ButtonShape } from "../button-slots";
export { opticalEndInset } from "../button-slots";
export type { ButtonIcon, ButtonShape } from "../button-slots";
import { badge, control, corners, field, hovered, pane, panel, popover, primary, R, selected, toneInk, toneToken } from "../materials";
import { concentric, MOTION, motion, POPUP_EXIT, POPUP_START, popupMotion } from "../motion";
import { capsuleSelectedRadius, inCapsule } from "../capsule";
import { glassTooltipBubble } from "../tooltip-bubble";

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

/** The three control sizes the kit's actions and fields scale through. */
export type ControlSize = "sm" | "md" | "lg";

/** A button's surface: ink, clear glass, an empty frame, a hover pane, or a tint of failure. */
export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive";

/** The transition every interactive surface in the kit carries. */
const interactive = () => motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity, transform");

/** The keyboard ring: an outline, so it never replaces a surface's shadow. */
const focusRing = (): ViewStyle => ({ outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: 1 });

/** A faded surface while the control refuses input. */
const disabledFade: ViewStyle = { opacity: 0.42 };

/** The press of a small control: it sits down a hair and dims. */
const pressDown = () => ({ opacity: 0.82, scale: 0.985, ...motion(MOTION.fast, MOTION.float, "opacity, transform") });

/** A destructive press dims less: its tinted ink has less contrast headroom. */
const destructiveDown = () => ({ opacity: 0.92, scale: 0.985, ...motion(MOTION.fast, MOTION.float, "opacity, transform") });

const buttonActive = (variant: ButtonVariant): ViewStyle => (variant === "destructive" ? destructiveDown() : pressDown());

const BUTTON_METRICS: Record<ControlSize, { height: number; paddingHorizontal: number; gap: number; fontSize: number; icon: number }> = {
  sm: { height: 28, paddingHorizontal: 10, gap: 5, fontSize: 12.5, icon: 14 },
  md: { height: 34, paddingHorizontal: 14, gap: 7, fontSize: 14, icon: 16 },
  lg: { height: 40, paddingHorizontal: 18, gap: 8, fontSize: 15, icon: 18 },
};

const ICON_BUTTON_METRICS: Record<ControlSize, { box: number; icon: number }> = {
  sm: { box: 26, icon: 14 },
  md: { box: 32, icon: 16 },
  lg: { box: 38, icon: 18 },
};

/** A tint of failure: 12% at rest, 18% under the pointer. The hue stays; the
 * heavier tint carries `toneInk("destructive")` through every state. */
function destructiveTint(percent: 12 | 18): ViewStyle {
  const rim = percent === 18 ? 32 : 26;
  const edge = percent === 18 ? 22 : 18;
  return {
    backgroundColor: `color-mix(in oklab, ${toneToken("destructive")} ${percent}%, transparent)`,
    boxShadow: `inset 0 1px 0 color-mix(in oklab, ${toneToken("destructive")} ${rim}%, transparent), inset 0 0 0 1px color-mix(in oklab, ${toneToken("destructive")} ${edge}%, transparent)`,
    ...corners(R.control),
    ...interactive(),
  };
}

/** A button's corner radius: the control radius, or a pill (`R.pill`). A pill's
 * optical ends use its effective cap radius (`height / 2`). */
function buttonRadius(shape: ButtonShape): number {
  return shape === "pill" ? R.pill : R.control;
}

/** The surface of a button variant, before layout. */
function buttonSurface(variant: ButtonVariant, isSelected: boolean): ViewStyle {
  if (variant === "primary") {
    if (isSelected) return { ...primary(), ...selected(), ...interactive() };
    return { ...primary(), ...interactive() };
  }
  if (variant === "secondary") {
    return isSelected ? { ...control(), ...selected(), ...interactive() } : { ...control(), ...interactive() };
  }
  if (variant === "outline") {
    return {
      backgroundColor: isSelected ? token("glass-state") : "transparent",
      boxShadow: isSelected
        ? `inset 0 1px 0 ${token("glass-state-rim")}, inset 0 0 0 1px ${token("glass-state-edge")}`
        : `inset 0 1px 0 ${token("glass-control-rim")}, inset 0 0 0 1px ${token("border")}`,
      ...corners(R.control),
      ...interactive(),
    };
  }
  if (variant === "destructive") {
    return isSelected ? { ...selected(), ...corners(R.control), ...interactive() } : destructiveTint(12);
  }
  return {
    backgroundColor: isSelected ? token("glass-state") : "transparent",
    boxShadow: isSelected ? `inset 0 0 0 1px ${token("glass-state-edge")}` : "inset 0 0 0 1px transparent",
    ...corners(R.control),
    ...interactive(),
  };
}

/** The ink of a button variant, through a token (semantic tones through `toneInk`). */
function buttonInk(variant: ButtonVariant, isSelected: boolean): string {
  if (variant === "primary" && !isSelected) return token("primary-foreground");
  if (variant === "destructive" && !isSelected) return toneInk("destructive");
  return token("foreground");
}

/** The fill under the pointer: neutral glass, or a heavier tint of failure. */
function buttonHover(variant: ButtonVariant, isSelected: boolean): ViewStyle {
  if (variant === "primary") return { opacity: 0.94 };
  if (variant === "destructive") return isSelected ? selected() : destructiveTint(18);
  return selected();
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

export interface ButtonProps {
  label?: string;
  children?: JSX.Element;
  /** An arbitrary node before the icon slot (an avatar, a glyph, a counter). */
  leading?: JSX.Element;
  /** The head icon: a Lucide name (drawn through `Icon`) or any custom node
   * (drawn as-is in a fixed `metrics.icon` box). While `loading`, the spinner
   * still takes only this slot. */
  icon?: ButtonIcon;
  /** The tail icon: a Lucide name or any custom node (same fixed box). */
  iconRight?: ButtonIcon;
  /** An arbitrary node after the trailing icon slot (a shortcut, a badge). */
  trailing?: JSX.Element;
  /** A hint shown by the glass tooltip when the pointer rests on the button. */
  tooltip?: string;
  variant?: ButtonVariant;
  size?: ControlSize;
  /** The rounded shape: `"control"` (the 11 pt control radius, default) or
   * `"pill"` (`R.pill`; its ends take the optical pill padding). */
  shape?: ButtonShape;
  loading?: boolean;
  disabled?: boolean;
  selected?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  onPress?: () => void;
  /** The native button handle, for programmatic `focus()`/`blur()` (the HUD
   * consent bar focuses its default-deny button). */
  ref?: ViewRef | ((node: ViewRef) => void);
  style?: ViewStyle;
  testID?: string;
}

/**
 * The theme's button: a pressed pane that asks for the press (primary), a
 * small pane of clear glass (secondary), a frame (outline), a hover fill
 * (ghost) or a tint of failure (destructive). Loading swaps the leading icon
 * for a spinner and reports `busy` to screen readers.
 *
 * Slots render in this order: `leading`, `icon`, `label`, `children`,
 * `iconRight`, `trailing`. `icon`/`iconRight` take a Lucide name or a custom
 * node; `leading`/`trailing` take any node unwrapped. While `loading`, the
 * spinner takes the `icon` slot; the other slots (including `iconRight`) keep
 * rendering.
 *
 * Rounded-end optical padding (`button-slots.ts`): each horizontal end carries
 * `paddingLeft`/`paddingRight` instead of a flat `paddingHorizontal`. A control
 * end adds the corner wedge (`opticalEndInset(R.control, height, contentHeight)`);
 * a pill's icon end puts the icon centre on the cap centre
 * (`max(0, height / 2 - iconSize / 2)`) and its content end adds the cap wedge
 * (`base + opticalEndInset(height / 2, height, contentHeight)`); an empty end
 * keeps the base padding. `leading`/`trailing` are arbitrary nodes and take the
 * control-shaped rule on a pill too (a square custom node at a pill end must
 * inset itself and use `concentric(R.pill, pad)` radii).
 */
export function Button(props: ButtonProps) {
  const variant = () => props.variant ?? "secondary";
  const size = () => props.size ?? "md";
  const shape = () => props.shape ?? "control";
  const metrics = () => BUTTON_METRICS[size()];
  const isSelected = () => Boolean(props.selected);
  const ink = () => buttonInk(variant(), isSelected());
  const isBusy = () => Boolean(props.loading);
  // Per-end optical padding: computed from the slots that really render, so an
  // icon end aligns to the cap centre while a text end gets the corner wedge.
  const endPad = () => {
    const m = metrics();
    const content = buttonContentHeight(m.fontSize, m.icon);
    const left = buttonLeftEnd({
      leading: hasButtonSlot(props.leading),
      icon: hasButtonSlot(props.icon),
      loading: isBusy(),
      label: hasButtonSlot(props.label),
      children: hasButtonSlot(props.children),
    });
    const right = buttonRightEnd({
      trailing: hasButtonSlot(props.trailing),
      iconRight: hasButtonSlot(props.iconRight),
      label: hasButtonSlot(props.label),
      children: hasButtonSlot(props.children),
    });
    return {
      paddingLeft: buttonEndPadding(shape(), left, m.height, m.paddingHorizontal, content, m.icon),
      paddingRight: buttonEndPadding(shape(), right, m.height, m.paddingHorizontal, content, m.icon),
    };
  };
  const iconTestID = (slot: string) => (props.testID ? `${props.testID}-${slot}` : undefined);
  return (
    <BaseButton
      ref={props.ref}
      testID={props.testID}
      disabled={props.disabled}
      selected={props.selected}
      busy={props.loading}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityHint={props.accessibilityHint}
      tooltip={props.tooltip ? glassTooltipBubble({ content: props.tooltip, accessibilityLabel: props.tooltip }) : undefined}
      onPress={() => {
        if (props.loading) return;
        props.onPress?.();
      }}
      hoverStyle={buttonHover(variant(), isSelected())}
      activeStyle={buttonActive(variant())}
      disabledStyle={disabledFade}
      focusVisibleStyle={focusRing()}
      style={[
        buttonSurface(variant(), isSelected()),
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: metrics().gap,
          height: metrics().height,
          ...corners(buttonRadius(shape())),
          ...endPad(),
          ...(props.fullWidth ? { width: "100%" } : {}),
        },
        props.style ?? {},
        ...(inCapsule() ? [corners(capsuleSelectedRadius())] : []),
      ]}
    >
      {props.leading}
      <If when={isBusy()}>
        <Spinner size={size()} tint={ink()} decorative />
      </If>
      <If when={!isBusy() && hasButtonSlot(props.icon)}>
        <IconSlot icon={props.icon as ButtonIcon} size={metrics().icon} tint={ink()} testID={iconTestID("icon")} />
      </If>
      <If when={Boolean(props.label)}>
        <Text style={{ fontSize: metrics().fontSize, fontWeight: "500", color: ink() }}>{props.label ?? ""}</Text>
      </If>
      {props.children}
      <If when={hasButtonSlot(props.iconRight)}>
        <IconSlot icon={props.iconRight as ButtonIcon} size={metrics().icon} tint={ink()} testID={iconTestID("icon-right")} />
      </If>
      {props.trailing}
    </BaseButton>
  );
}

export interface IconButtonProps {
  /** The icon: a Lucide name or any custom node (drawn as-is in a fixed
   * `metrics.icon` box). */
  icon: ButtonIcon;
  accessibilityLabel: string;
  /** A hint shown by the glass tooltip when the pointer rests on the button. */
  tooltip?: string;
  variant?: ButtonVariant;
  size?: ControlSize;
  shape?: "square" | "circle";
  loading?: boolean;
  disabled?: boolean;
  selected?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
  testID?: string;
}

/** An icon-only button: a square pane, or a circle for a compact action. */
export function IconButton(props: IconButtonProps) {
  const variant = () => props.variant ?? "ghost";
  const size = () => props.size ?? "md";
  const metrics = () => ICON_BUTTON_METRICS[size()];
  const shape = () => props.shape ?? "square";
  const isSelected = () => Boolean(props.selected);
  const ink = () => buttonInk(variant(), isSelected());
  return (
    <BaseButton
      testID={props.testID}
      disabled={props.disabled}
      selected={props.selected}
      busy={props.loading}
      accessibilityLabel={props.accessibilityLabel}
      tooltip={props.tooltip ? glassTooltipBubble({ content: props.tooltip, accessibilityLabel: props.tooltip }) : undefined}
      onPress={() => {
        if (props.loading) return;
        props.onPress?.();
      }}
      hoverStyle={buttonHover(variant(), isSelected())}
      activeStyle={buttonActive(variant())}
      disabledStyle={disabledFade}
      focusVisibleStyle={focusRing()}
      style={[
        buttonSurface(variant(), isSelected()),
        {
          width: metrics().box,
          height: metrics().box,
          alignItems: "center",
          justifyContent: "center",
          ...(shape() === "circle" ? corners(R.pill) : corners(R.control)),
        },
        props.style ?? {},
        ...(inCapsule() ? [corners(capsuleSelectedRadius())] : []),
      ]}
    >
      <If when={Boolean(props.loading)}>
        <Spinner size={size()} tint={ink()} decorative />
      </If>
      <If when={!props.loading}>
        <IconSlot icon={props.icon} size={metrics().icon} tint={ink()} testID={props.testID ? `${props.testID}-icon` : undefined} />
      </If>
    </BaseButton>
  );
}

export type LinkTone = "default" | "muted" | "brand";

export interface LinkProps {
  href?: string;
  label?: string;
  children?: JSX.Element;
  tone?: LinkTone;
  disabled?: boolean;
  current?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  onPress?: () => void;
  style?: ViewStyle;
  testID?: string;
}

/** A link wearing the theme's ink: underlined, tinted by role, quieter while
 * disabled. Hover and press dip only slightly (0.94 / 0.92): the dimmed ink
 * stays within AA contrast headroom for all three tones in both schemes. */
export function Link(props: LinkProps) {
  const tone = () => props.tone ?? "default";
  const ink = () =>
    tone() === "brand" ? toneInk("brand") : tone() === "muted" ? token("muted-foreground") : token("foreground");
  return (
    <BaseLink
      testID={props.testID}
      href={props.href}
      disabled={props.disabled}
      current={props.current}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityHint={props.accessibilityHint}
      onPress={props.onPress}
      disabledStyle={disabledFade}
      style={{ flexDirection: "row", alignItems: "center", ...(props.style ?? {}) }}
    >
      <Text
        style={{ fontSize: 13.5, fontWeight: "500", color: ink(), textDecorationLine: "underline", textDecorationColor: ink(), ...motion(MOTION.fast, MOTION.ease, "opacity, color") }}
        hoverStyle={{ opacity: 0.94 }}
        activeStyle={{ opacity: 0.92 }}
      >
        {props.children ?? props.label ?? ""}
      </Text>
    </BaseLink>
  );
}

/** The gradients `GradientText` draws. Each preset is built from theme tokens
 * whose every stop clears WCAG AA as text on the page surfaces in both
 * schemes (`scripts/check-contrast.mjs` measures them):
 * - `brand`: brand ink → signal ink (the kit's two hues);
 * - `signal`: signal ink → brand ink;
 * - `foreground`: foreground → muted-foreground;
 * - `shimmer`: muted-foreground 35% → foreground 50% → muted-foreground 65%,
 *   upstream Solid Glass's `.status-shimmer` palette (static). */
export type GradientTextTone = "brand" | "signal" | "foreground" | "shimmer";

export interface GradientTextStyleOptions {
  tone?: GradientTextTone;
  /** The CSS angle of the linear gradient, in degrees (100 for shimmer). */
  angle?: number;
  /** Explicit stops from `token()` (at least two), overriding the tone preset. */
  stops?: readonly string[];
}

/** The stops of a tone, with their positions, in paint order. No hex and no
 * literal colour: every stop is a theme token or the shared readable-ink mix. */
function gradientTextStops(tone: GradientTextTone): string[] {
  if (tone === "shimmer") {
    return [`${token("muted-foreground")} 35%`, `${token("foreground")} 50%`, `${token("muted-foreground")} 65%`];
  }
  if (tone === "foreground") return [`${token("foreground")} 0%`, `${token("muted-foreground")} 100%`];
  if (tone === "signal") return [`${toneInk("signal")} 0%`, `${toneInk("brand")} 100%`];
  return [`${toneInk("brand")} 0%`, `${toneInk("signal")} 100%`];
}

/** The style of text whose ink is a gradient: `backgroundClip: "text"` with a
 * transparent colour, so nsh paints the gradient inside the glyphs (nsh
 * 0.11.0+). The gradient is static: nsh 0.11 has no `backgroundPosition` /
 * `backgroundSize`, no custom keyframes, and `transitionProperty` does not
 * animate `backgroundImage`, so upstream's 2.4 s shimmer sweep is a recorded
 * limitation; reduced motion is safe by construction. */
export function gradientTextStyle(options?: GradientTextStyleOptions): TextStyle {
  const tone = options?.tone ?? "brand";
  const stops = options?.stops && options.stops.length >= 2 ? options.stops : gradientTextStops(tone);
  const angle = options?.angle ?? (tone === "shimmer" ? 100 : 90);
  return {
    color: "transparent",
    backgroundImage: `linear-gradient(${angle}deg, ${stops.join(", ")})`,
    backgroundClip: "text",
  };
}

export interface GradientTextProps extends GradientTextStyleOptions {
  children?: JSX.Element;
  label?: string;
  fontSize?: number;
  fontWeight?: TextStyle["fontWeight"];
  lineHeight?: number;
  numberOfLines?: number;
  style?: TextStyle;
  testID?: string;
  accessibilityLabel?: string;
}

/** Text painted with a theme gradient clipped to its glyphs. The text stays
 * selectable and readable to assistive technologies; only the ink changes. */
export function GradientText(props: GradientTextProps) {
  return (
    <Text
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        ...gradientTextStyle({ tone: props.tone, angle: props.angle, stops: props.stops }),
        ...(props.fontSize !== undefined ? { fontSize: props.fontSize } : {}),
        ...(props.fontWeight !== undefined ? { fontWeight: props.fontWeight } : {}),
        ...(props.lineHeight !== undefined ? { lineHeight: props.lineHeight } : {}),
        ...(props.numberOfLines !== undefined ? { numberOfLines: props.numberOfLines } : {}),
        ...(props.style ?? {}),
      }}
    >
      {props.children ?? props.label ?? ""}
    </Text>
  );
}

export interface ToggleProps {
  pressed: boolean;
  onChange: (pressed: boolean) => void;
  label?: string;
  icon?: IconName;
  accessibilityLabel?: string;
  disabled?: boolean;
  size?: ControlSize;
  style?: ViewStyle;
  children?: JSX.Element;
  testID?: string;
}

/** One pressed button: the same glass pane while on, the hover pane under the pointer. */
export function Toggle(props: ToggleProps) {
  const metrics = () => BUTTON_METRICS[props.size ?? "md"];
  return (
    <BaseToggle
      testID={props.testID}
      pressed={props.pressed}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      onChange={({ pressed }) => props.onChange(pressed)}
      pressedStyle={selected()}
      hoverStyle={hovered()}
      disabledStyle={disabledFade}
      focusVisibleStyle={focusRing()}
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: metrics().gap,
          height: metrics().height,
          paddingHorizontal: metrics().paddingHorizontal,
          ...control(),
          ...corners(R.control),
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
        },
        props.style ?? {},
      ]}
    >
      <If when={Boolean(props.icon)}>
        <Icon name={props.icon ?? "check"} size={metrics().icon} tint={props.pressed ? token("foreground") : token("muted-foreground")} />
      </If>
      <If when={Boolean(props.label)}>
        <Text style={{ fontSize: metrics().fontSize, fontWeight: "500", color: token("foreground") }}>{props.label ?? ""}</Text>
      </If>
      {props.children}
    </BaseToggle>
  );
}

export interface ToggleOption {
  value: string;
  label: string;
  icon?: IconName;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export interface ToggleGroupProps {
  options: ToggleOption[];
  value: string | null;
  onChange: (value: string) => void;
  accessibilityLabel?: string;
  axis?: "horizontal" | "vertical";
  disabled?: boolean;
  style?: ViewStyle;
  testID?: string;
}

/**
 * A single selected option among pressed buttons: the frame is a pane of clear
 * glass with 3 pt of padding, and each option's radius is concentric with it.
 */
export function ToggleGroup(props: ToggleGroupProps) {
  return (
    <BaseToggleGroup
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      axis={props.axis}
      disabled={props.disabled}
      style={[
        {
          flexDirection: props.axis === "vertical" ? "column" : "row",
          gap: 2,
          padding: 3,
          alignSelf: "flex-start",
          ...control(),
          ...corners(R.control),
        },
        props.style ?? {},
      ]}
    >
      <Each of={props.options}>
        {(option) => (
          <BaseToggle
            pressed={props.value === option().value}
            disabled={option().disabled}
            accessibilityLabel={option().accessibilityLabel ?? option().label}
            onChange={() => props.onChange(option().value)}
            pressedStyle={selected()}
            hoverStyle={hovered()}
            disabledStyle={disabledFade}
            focusVisibleStyle={focusRing()}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              height: 26,
              paddingHorizontal: 10,
              ...corners(concentric(R.control, 3)),
              ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
            }}
          >
            <If when={Boolean(option().icon)}>
              <Icon name={option().icon ?? "check"} size={13} tint={token("muted-foreground")} />
            </If>
            <Text style={{ fontSize: 12.5, fontWeight: "500", color: token("foreground") }}>{option().label}</Text>
          </BaseToggle>
        )}
      </Each>
    </BaseToggleGroup>
  );
}

// ---------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------

export type BadgeTone = "default" | "secondary" | "outline" | "destructive" | "success" | "warning" | "info";

export interface BadgeProps {
  label?: string;
  children?: JSX.Element;
  tone?: BadgeTone;
  size?: "sm" | "md";
  dot?: boolean;
  icon?: IconName;
  style?: ViewStyle;
  testID?: string;
}

/** The tone's ink: semantic tones use the readable mix on their tint. */
function badgeInk(tone: BadgeTone): string {
  if (tone === "default") return token("primary-foreground");
  if (tone === "info") return toneInk("brand");
  if (tone === "destructive" || tone === "success" || tone === "warning") return toneInk(tone);
  if (tone === "outline") return token("foreground");
  return token("secondary-foreground");
}

/** The surface of a tone: the material recipe, or a tint mixed from the token. */
function badgeSurface(tone: BadgeTone, size: "sm" | "md"): ViewStyle {
  const pad = size === "sm" ? { paddingHorizontal: 8, paddingVertical: 2 } : { paddingHorizontal: 9, paddingVertical: 2.5 };
  const layout = { flexDirection: "row" as const, alignItems: "center" as const, gap: 4, ...corners(R.pill) };
  if (tone === "success" || tone === "warning" || tone === "info") {
    const tint = toneToken(tone === "info" ? "brand" : tone);
    return {
      ...layout,
      ...pad,
      backgroundColor: `color-mix(in oklab, ${tint} 13%, transparent)`,
      boxShadow: `inset 0 1px 0 color-mix(in oklab, ${tint} 30%, transparent), inset 0 0 0 1px color-mix(in oklab, ${tint} 18%, transparent)`,
      ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
    };
  }
  const material = badge(tone === "outline" ? "outline" : tone === "destructive" ? "destructive" : tone === "default" ? "default" : "secondary");
  return { ...material, ...layout, ...pad };
}

/** A small status word: ink, clear glass, an empty frame, or a tint of state. */
export function Badge(props: BadgeProps) {
  const tone = () => props.tone ?? "secondary";
  const size = () => props.size ?? "md";
  const ink = () => badgeInk(tone());
  return (
    <View testID={props.testID} style={[badgeSurface(tone(), size()), props.style ?? {}]}>
      <If when={Boolean(props.dot)}>
        <View style={{ width: 6, height: 6, ...corners(R.pill), backgroundColor: ink(), ...motion(MOTION.base, MOTION.ease, "backgroundColor") }} />
      </If>
      <If when={Boolean(props.icon)}>
        <Icon name={props.icon ?? "check"} size={size() === "sm" ? 11 : 12} tint={ink()} />
      </If>
      <If when={Boolean(props.label)}>
        <Text style={{ fontSize: size() === "sm" ? 10.5 : 11, fontWeight: "500", color: ink() }}>{props.label ?? ""}</Text>
      </If>
      {props.children}
    </View>
  );
}

export interface CardProps {
  children?: JSX.Element;
  selected?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: ViewStyle;
  testID?: string;
}

/** A card: the heaviest pane below a popup, with its parts laid out by the app. */
export function Card(props: CardProps) {
  return (
    <View
      testID={props.testID}
      onPress={props.onPress}
      accessibilityLabel={props.accessibilityLabel}
      activeStyle={props.onPress ? { opacity: 0.92 } : undefined}
      focusVisibleStyle={props.onPress ? focusRing() : undefined}
      style={[
        pane(),
        {
          flexDirection: "column",
          gap: 12,
          paddingVertical: 16,
          overflow: "hidden",
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
          ...(props.selected ? selected() : {}),
        },
        props.style ?? {},
      ]}
    >
      {props.children}
    </View>
  );
}

/** The head of a card: title, description, and an optional trailing action. */
export function CardHeader(props: { children?: JSX.Element; action?: JSX.Element; style?: ViewStyle }) {
  return (
    <View style={[{ flexDirection: "row", alignItems: "flex-start", gap: 10, paddingHorizontal: 16 }, props.style ?? {}]}>
      <View style={{ flex: 1, gap: 3 }}>{props.children}</View>
      {props.action}
    </View>
  );
}

/** A card's title. */
export function CardTitle(props: { children?: JSX.Element; style?: TextStyle; testID?: string }) {
  return (
    <Text testID={props.testID} style={[{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }, props.style ?? {}]}>
      {props.children}
    </Text>
  );
}

/** A card's one-line intent. */
export function CardDescription(props: { children?: JSX.Element; style?: TextStyle; testID?: string }) {
  return <Text testID={props.testID} style={[{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }, props.style ?? {}]}>{props.children}</Text>;
}

/** A card's body. */
export function CardContent(props: { children?: JSX.Element; style?: ViewStyle }) {
  return <View style={[{ flexDirection: "column", gap: 8, paddingHorizontal: 16 }, props.style ?? {}]}>{props.children}</View>;
}

/** A card's foot: the row of actions, right-aligned by default. */
export function CardFooter(props: { children?: JSX.Element; justify?: "start" | "center" | "end"; style?: ViewStyle }) {
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: props.justify === "start" ? "flex-start" : props.justify === "center" ? "center" : "flex-end",
          gap: 8,
          paddingHorizontal: 16,
        },
        props.style ?? {},
      ]}
    >
      {props.children}
    </View>
  );
}

export interface SeparatorProps {
  orientation?: "horizontal" | "vertical";
  label?: string;
  style?: ViewStyle;
}

/** A hairline in the theme's border, optionally broken by a small label. */
export function Separator(props: SeparatorProps) {
  if ((props.orientation ?? "horizontal") === "vertical") {
    return (
      <View
        style={[
          { width: 1, alignSelf: "stretch", minHeight: 16, backgroundColor: token("border"), ...motion(MOTION.slow, MOTION.ease, "backgroundColor") },
          props.style ?? {},
        ]}
      />
    );
  }
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: 10, width: "100%" }, props.style ?? {}]}>
      <View style={{ flex: 1, height: 1, backgroundColor: token("border") }} />
      <If when={Boolean(props.label)}>
        <Text style={{ fontSize: 11, color: token("muted-foreground") }}>{props.label ?? ""}</Text>
      </If>
      <View style={{ flex: 1, height: 1, backgroundColor: token("border") }} />
    </View>
  );
}

/** A key hint: a small pane of clear glass with the key's name. */
export function Kbd(props: { label: string; style?: ViewStyle }) {
  return (
    <View
      style={[
        { ...control(), ...corners(5), paddingHorizontal: 6, paddingVertical: 2, flexDirection: "row", alignItems: "center" },
        props.style ?? {},
      ]}
    >
      <Text style={{ fontSize: 11, fontWeight: "500", color: token("muted-foreground") }}>{props.label}</Text>
    </View>
  );
}

export type AvatarSize = "sm" | "md" | "lg" | "xl";

const AVATAR_SIZE: Record<AvatarSize, number> = { sm: 24, md: 32, lg: 40, xl: 52 };

/** The fallback part: the initials, sized to the avatar. Built inside the JSX
 * expression so a theme switch re-reads its tokens. */
function avatarFallback(box: number, radius = box / 2): TextStyle {
  return {
    width: box,
    height: box,
    alignItems: "center",
    justifyContent: "center",
    ...corners(radius),
    backgroundColor: token("glass-control"),
    color: token("foreground"),
    fontSize: Math.round(box * 0.36),
    fontWeight: "600",
  };
}

export interface AvatarProps {
  name?: string;
  src?: string;
  size?: AvatarSize;
  ring?: boolean;
  accessibilityLabel?: string;
  fallback?: JSX.Element;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

/** A person: the picture, or the initials nsh/base derives from the name. */
export function Avatar(props: AvatarProps) {
  const box = AVATAR_SIZE[props.size ?? "md"];
  const ring = Boolean(props.ring);
  const inset = ring ? 2 : 0;
  const inner = box - inset * 2;
  // A ring is a surface-coloured frame around the picture (the reference
  // AvatarGroup idiom), not a border drawn over the clipped picture.
  return (
    <View
      testID={props.testID}
      style={{
        width: box,
        height: box,
        padding: inset,
        ...corners(box / 2),
        ...(ring
          ? {
              backgroundColor: token("background"),
              backgroundImage: `linear-gradient(${token("card")}, ${token("card")})`,
            }
          : {}),
        ...motion(MOTION.slow, MOTION.ease, "backgroundColor, boxShadow"),
        ...(props.style ?? {}),
      }}
    >
      <BaseAvatar
        name={props.name}
        src={props.src}
        accessibilityLabel={props.accessibilityLabel ?? props.name}
        fallback={props.fallback}
        style={{
          width: "100%",
          height: "100%",
          overflow: "hidden",
          ...corners(concentric(box / 2, inset)),
          boxShadow: `inset 0 0 0 1px ${token("field-edge")}`,
          backgroundColor: token("glass-control"),
          ...motion(MOTION.slow, MOTION.ease, "boxShadow, backgroundColor"),
        }}
        fallbackStyle={avatarFallback(inner, concentric(box / 2, inset))}
      >
        {props.children}
      </BaseAvatar>
    </View>
  );
}

export interface AvatarPerson {
  name?: string;
  src?: string;
  accessibilityLabel?: string;
}

export interface AvatarGroupProps {
  people: AvatarPerson[];
  max?: number;
  total?: number;
  size?: AvatarSize;
  ring?: boolean;
  overlap?: number;
  accessibilityLabel?: string;
  overflowLabel?: string;
  style?: ViewStyle;
  testID?: string;
}

/**
 * A row of faces: the first `max` show, the rest become one count. The count
 * is an avatar-shaped pane, so the row keeps one silhouette.
 */
export function AvatarGroup(props: AvatarGroupProps) {
  const size = props.size ?? "md";
  const box = AVATAR_SIZE[size];
  const max = props.max ?? 3;
  const total = props.total ?? props.people.length;
  const shown = Math.min(props.people.length, max);
  const rest = Math.max(0, total - shown);
  const overlap = props.overlap ?? Math.round(box * 0.25);
  const ring = props.ring ?? true;
  const inset = ring ? 2 : 0;
  const inner = box - inset * 2;
  return (
    <BaseAvatarGroup
      testID={props.testID}
      limit={max}
      total={total}
      accessibilityLabel={props.accessibilityLabel}
      overflowAccessibilityLabel={props.overflowLabel ?? `${rest} more`}
      overflowStyle={{
        width: box,
        height: box,
        marginLeft: -overlap,
        padding: inset,
        alignItems: "center",
        justifyContent: "center",
        ...corners(box / 2),
        ...(ring
          ? {
              backgroundColor: token("background"),
              backgroundImage: `linear-gradient(${token("card")}, ${token("card")})`,
            }
          : {}),
      }}
      overflow={
        <View
          style={{
            width: inner,
            height: inner,
            alignItems: "center",
            justifyContent: "center",
            ...corners(concentric(box / 2, inset)),
            backgroundColor: token("glass-control"),
            boxShadow: `inset 0 0 0 1px ${token("field-edge")}`,
          }}
        >
          <Text style={{ fontSize: Math.round(inner * 0.32), fontWeight: "600", color: token("muted-foreground") }}>{`+${rest}`}</Text>
        </View>
      }
      style={[{ flexDirection: "row", alignItems: "center" }, props.style ?? {}]}
    >
      <Each of={props.people}>
        {(person, index) => (
          <View style={{ marginLeft: index() === 0 ? 0 : -overlap }}>
            <Avatar name={person().name} src={person().src} size={size} ring={ring} accessibilityLabel={person().accessibilityLabel ?? person().name} />
          </View>
        )}
      </Each>
    </BaseAvatarGroup>
  );
}

export interface SkeletonProps {
  width?: ViewStyle["width"];
  height?: ViewStyle["height"];
  radius?: number;
  style?: ViewStyle;
  testID?: string;
}

/** A placeholder in the shape of what is loading: a quiet pane that pulses. */
export function Skeleton(props: SkeletonProps) {
  return (
    <View
      testID={props.testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width: props.width ?? "100%",
          height: props.height ?? 12,
          ...corners(props.radius ?? 6),
          backgroundColor: token("hover-faint"),
          boxShadow: `inset 0 1px 0 ${token("glass-rim")}`,
          animationName: "pulse",
          animationDuration: MOTION.page * 5,
          animationTimingFunction: MOTION.easeInOut,
          animationIterationCount: "infinite",
        },
        props.style ?? {},
      ]}
    />
  );
}

export interface SpinnerProps {
  size?: ControlSize;
  tint?: string;
  accessibilityLabel?: string;
  /** A spinner that only repeats what its host already says (a busy button). */
  decorative?: boolean;
  style?: ViewStyle;
  testID?: string;
}

/** A native spinner: a ring with one lit quadrant, turned by the runtime. */
export function Spinner(props: SpinnerProps) {
  const box = () => (props.size === "sm" ? 13 : props.size === "lg" ? 22 : 17);
  return (
    <View
      testID={props.testID}
      accessible={!props.decorative}
      accessibilityElementsHidden={props.decorative}
      role={props.decorative ? undefined : "progressbar"}
      accessibilityLabel={props.decorative ? undefined : props.accessibilityLabel ?? "Loading"}
      style={[
        {
          width: box(),
          height: box(),
          ...corners(box() / 2),
          borderWidth: 2,
          borderColor: token("border"),
          borderTopColor: props.tint ?? token("muted-foreground"),
          animationName: "spin",
          animationDuration: MOTION.slow * 3,
          animationTimingFunction: MOTION.easeInOut,
          animationIterationCount: "infinite",
        },
        props.style ?? {},
      ]}
    />
  );
}

export type AlertTone = "default" | "info" | "success" | "warning" | "destructive";

export interface AlertProps {
  tone?: AlertTone;
  title: string;
  description?: string;
  icon?: IconName;
  action?: JSX.Element;
  children?: JSX.Element;
  accessibilityLabel?: string;
  style?: ViewStyle;
  testID?: string;
}

/** The tint, readable ink, icon and surface of an alert tone. */
function alertTone(tone: AlertTone): { tint: string; ink: string; icon: IconName } {
  if (tone === "success") return { tint: token("success"), ink: toneInk("success"), icon: "circle-check" };
  if (tone === "warning") return { tint: token("status-interrupted"), ink: toneInk("warning"), icon: "triangle-alert" };
  if (tone === "destructive") return { tint: token("destructive"), ink: toneInk("destructive"), icon: "triangle-alert" };
  if (tone === "info") return { tint: token("brand"), ink: toneInk("brand"), icon: "info" };
  return { tint: token("muted-foreground"), ink: token("muted-foreground"), icon: "info" };
}

/**
 * A message on a pane of glass with a tinted edge: what happened, why, and what
 * can be done about it. Screen readers hear the role of an alert.
 */
export function Alert(props: AlertProps) {
  const tone = () => props.tone ?? "default";
  const look = () => alertTone(tone());
  // The guard and the render share one memo, so the lazy action child is
  // constructed once rather than twice on mount (issue 111).
  const action = computed(() => props.action);
  return (
    <View
      testID={props.testID}
      role="alert"
      accessibilityLabel={props.accessibilityLabel}
      style={[
        pane(),
        {
          flexDirection: "row",
          alignItems: "flex-start",
          gap: 10,
          paddingHorizontal: 14,
          paddingVertical: 12,
          boxShadow: `inset 0 1px 0 ${token("glass-rim")}, 0 0 0 1px color-mix(in oklab, ${look().tint} 24%, ${token("glass-edge")}), 0 1px 2px ${token("glass-contact")}`,
          ...motion(MOTION.slow, MOTION.ease, "boxShadow, backgroundColor"),
        },
        props.style ?? {},
      ]}
    >
      <View
        style={{
          width: 22,
          height: 22,
          alignItems: "center",
          justifyContent: "center",
          ...corners(7),
          backgroundColor: `color-mix(in oklab, ${look().tint} 14%, transparent)`,
          boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${look().tint} 22%, transparent)`,
          ...motion(MOTION.slow, MOTION.ease, "backgroundColor, boxShadow"),
        }}
      >
        <Icon name={props.icon ?? look().icon} size={14} tint={look().ink} />
      </View>
      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
        <Text style={{ fontSize: 13.5, fontWeight: "600", color: token("foreground") }}>{props.title}</Text>
        <If when={Boolean(props.description)}>
          <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>{props.description ?? ""}</Text>
        </If>
        {props.children}
        <If when={Boolean(action())}>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>{action()}</View>
        </If>
      </View>
    </View>
  );
}

export interface EmptyProps {
  icon?: IconName;
  title: string;
  description?: string;
  action?: JSX.Element;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

/** The empty state of a list or a page: a quiet mark, what is missing, and the way out. */
export function Empty(props: EmptyProps) {
  const action = computed(() => props.action);
  return (
    <View
      testID={props.testID}
      style={[
        { flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 9, paddingHorizontal: 24, paddingVertical: 36 },
        props.style ?? {},
      ]}
    >
      <View
        style={{
          width: 44,
          height: 44,
          alignItems: "center",
          justifyContent: "center",
          ...control(),
          ...corners(22),
        }}
      >
        <Icon name={props.icon ?? "inbox"} size={20} tint={token("muted-foreground")} />
      </View>
      <Text style={{ fontSize: 15, fontWeight: "600", color: token("foreground"), textAlign: "center" }}>{props.title}</Text>
      <If when={Boolean(props.description)}>
        <Text style={{ maxWidth: 320, fontSize: 12.5, lineHeight: 18, color: token("muted-foreground"), textAlign: "center" }}>{props.description ?? ""}</Text>
      </If>
      {props.children}
      <If when={Boolean(action())}>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>{action()}</View>
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Table
// ---------------------------------------------------------------------------

export interface TableProps {
  children?: JSX.Element;
  accessibilityLabel?: string;
  scrollable?: boolean;
  minWidth?: number;
  style?: ViewStyle;
  testID?: string;
}

/** A table on a glass panel; `scrollable` wraps it in a horizontal scroll for narrow widths. */
export function Table(props: TableProps) {
  const table = (
    <BaseTable
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={[{ ...panel(), width: "100%", overflow: "hidden" }, props.style ?? {}]}
    >
      {props.children}
    </BaseTable>
  );
  if (!props.scrollable) return table;
  return (
    <Scroll horizontal style={{ width: "100%" }} contentStyle={{ minWidth: props.minWidth ?? 560 }}>
      {table}
    </Scroll>
  );
}

/** The head group of a table. */
export function TableHeader(props: { children?: JSX.Element; style?: ViewStyle }) {
  return (
    <BaseTableHeader
      style={[
        { backgroundColor: token("hover-faint"), borderBottomWidth: 1, borderBottomColor: token("border"), ...motion(MOTION.slow, MOTION.ease, "backgroundColor") },
        props.style ?? {},
      ]}
    >
      {props.children}
    </BaseTableHeader>
  );
}

/** The body group of a table. */
export function TableBody(props: { children?: JSX.Element; style?: ViewStyle }) {
  return <BaseTableBody style={props.style}>{props.children}</BaseTableBody>;
}

/** The foot group of a table. */
export function TableFooter(props: { children?: JSX.Element; style?: ViewStyle }) {
  return <BaseTableFooter style={[{ borderTopWidth: 1, borderTopColor: token("border") }, props.style ?? {}]}>{props.children}</BaseTableFooter>;
}

export interface TableRowProps {
  children?: JSX.Element;
  selected?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: ViewStyle;
  testID?: string;
}

/**
 * A row: cells side by side. The row keeps its border and selected pane; a
 * pressable view inside it carries the pointer states, so the row's cells stay
 * the table's own.
 */
export function TableRow(props: TableRowProps) {
  return (
    <BaseTableRow
      testID={props.testID}
      style={[
        {
          flexDirection: "row",
          alignItems: "stretch",
          borderBottomWidth: 1,
          borderBottomColor: token("border"),
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
        },
        props.style ?? {},
      ]}
    >
      <View
        accessible={Boolean(props.accessibilityLabel) || Boolean(props.onPress)}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityState={props.selected ? { selected: true } : undefined}
        onPress={props.onPress}
        hoverStyle={props.onPress ? hovered() : undefined}
        activeStyle={props.onPress ? pressDown() : undefined}
        selectedStyle={selected()}
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "stretch",
          ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity, transform"),
        }}
      >
        {props.children}
      </View>
    </BaseTableRow>
  );
}

export interface TableHeadProps {
  children?: JSX.Element;
  flex?: number;
  width?: ViewStyle["width"];
  align?: "start" | "end" | "center";
  style?: ViewStyle;
  testID?: string;
}

/** A column's heading cell. */
export function TableHead(props: TableHeadProps) {
  const children = computed(() => props.children);
  return (
    <BaseTableHead
      testID={props.testID}
      style={[
        {
          ...(props.width === undefined ? { flex: props.flex ?? 1 } : { width: props.width }),
          minWidth: 0,
          paddingHorizontal: 12,
          paddingVertical: 8,
          justifyContent: "center",
          alignItems: props.align === "end" ? "flex-end" : props.align === "center" ? "center" : "flex-start",
        },
        props.style ?? {},
      ]}
    >
      <If when={typeof children() === "string"}>
        <Text style={{ fontSize: 11, fontWeight: "600", color: token("muted-foreground") }}>{children() as string}</Text>
      </If>
      <If when={typeof children() !== "string"}>{children()}</If>
    </BaseTableHead>
  );
}

export interface TableCellProps {
  children?: JSX.Element;
  flex?: number;
  width?: ViewStyle["width"];
  align?: "start" | "end" | "center";
  style?: ViewStyle;
  testID?: string;
}

/** A data cell. */
export function TableCell(props: TableCellProps) {
  const children = computed(() => props.children);
  return (
    <BaseTableCell
      testID={props.testID}
      style={[
        {
          ...(props.width === undefined ? { flex: props.flex ?? 1 } : { width: props.width }),
          minWidth: 0,
          paddingHorizontal: 12,
          paddingVertical: 9,
          justifyContent: "center",
          alignItems: props.align === "end" ? "flex-end" : props.align === "center" ? "center" : "flex-start",
        },
        props.style ?? {},
      ]}
    >
      <If when={typeof children() === "string"}>
        <Text style={{ fontSize: 13, color: token("foreground") }}>{children() as string}</Text>
      </If>
      <If when={typeof children() !== "string"}>{children()}</If>
    </BaseTableCell>
  );
}

/** A table's caption, above the rows. */
export function TableCaption(props: { children?: JSX.Element; style?: ViewStyle }) {
  const children = computed(() => props.children);
  return (
    <BaseTableCaption style={[{ paddingHorizontal: 12, paddingVertical: 8 }, props.style ?? {}]}>
      <If when={typeof children() === "string"}>
        <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{children() as string}</Text>
      </If>
      <If when={typeof children() !== "string"}>{children()}</If>
    </BaseTableCaption>
  );
}

// ---------------------------------------------------------------------------
// Forms
// ---------------------------------------------------------------------------

export interface LabelProps {
  text?: string;
  children?: JSX.Element;
  required?: boolean;
  disabled?: boolean;
  error?: boolean;
  style?: ViewStyle;
}

/** A field's name, with the marks that change its meaning. */
export function Label(props: LabelProps) {
  const ink = () => (props.error ? toneInk("destructive") : props.disabled ? token("muted-foreground") : token("foreground"));
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: 3 }, props.style ?? {}]}>
      <Text style={{ fontSize: 12.5, fontWeight: "500", color: ink(), ...motion(MOTION.base, MOTION.ease, "color") }}>
        {props.children ?? props.text ?? ""}
      </Text>
      <If when={Boolean(props.required)}>
        <Text style={{ fontSize: 12.5, color: toneInk("destructive") }}>*</Text>
      </If>
    </View>
  );
}

export interface FormFieldProps {
  label?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  disabled?: boolean;
  children?: JSX.Element;
  style?: ViewStyle;
  testID?: string;
}

/** label + control + hint or error: the row every form field is built from. */
export function FormField(props: FormFieldProps) {
  return (
    <View testID={props.testID} style={[{ flexDirection: "column", gap: 6 }, props.style ?? {}]}>
      <If when={Boolean(props.label)}>
        <Label text={props.label ?? ""} required={props.required} disabled={props.disabled} error={Boolean(props.error)} />
      </If>
      {props.children}
      <If when={Boolean(props.error)}>
        <View accessibilityLiveRegion="polite" style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <Icon name="triangle-alert" size={12} tint={toneInk("destructive")} />
          <Text style={{ flex: 1, fontSize: 11.5, lineHeight: 16, color: toneInk("destructive") }}>{props.error ?? ""}</Text>
        </View>
      </If>
      <If when={!props.error && Boolean(props.hint)}>
        <Text style={{ fontSize: 11.5, lineHeight: 16, color: token("muted-foreground") }}>{props.hint ?? ""}</Text>
      </If>
    </View>
  );
}

/**
 * The host props each field binds itself: the frame receives `class`,
 * `classList` and `style`; everything else the wrapper does not read is
 * forwarded to the inner `nsh/base` Input (accessibility fields, state styles,
 * touch/host handlers and platform props) through `split`, so the type surface
 * never promises a prop that is dropped.
 */
const INPUT_OWN_PROPS = [
  "class",
  "classList",
  "style",
  "value",
  "defaultValue",
  "onChange",
  "onFocus",
  "onBlur",
  "placeholder",
  "disabled",
  "masked",
  "maxLength",
  "accessibilityLabel",
  "accessibilityState",
  "onSubmit",
  "testID",
  "icon",
  "trailing",
  "error",
  "invalid",
  "size",
] as const;

const TEXTAREA_OWN_PROPS = [
  "class",
  "classList",
  "style",
  "value",
  "defaultValue",
  "onChange",
  "onFocus",
  "onBlur",
  "placeholder",
  "disabled",
  "maxLength",
  "accessibilityLabel",
  "accessibilityState",
  "testID",
  "rows",
  "height",
  "autoGrow",
  "maxHeight",
  "error",
  "invalid",
  "onSubmit",
] as const;

/**
 * The `Input` wrapper's props: every `nsh/base` `Input` prop it passes through
 * (host props, accessibility fields, state styles, platform props) minus the
 * ones it binds itself and the multiline-only fields (`multiline`,
 * `onContentSizeChange`), which a single-line field does not promise.
 */
export interface InputProps
  extends Omit<
    BaseInputProps,
    | "children"
    | "style"
    | "value"
    | "defaultValue"
    | "onChange"
    | "onFocus"
    | "onBlur"
    | "placeholder"
    | "disabled"
    | "masked"
    | "maxLength"
    | "accessibilityLabel"
    | "onSubmit"
    | "testID"
    | "multiline"
    | "onContentSizeChange"
  > {
  /** The text (controlled). Omit it and use `defaultValue` for an uncontrolled field. */
  value?: string;
  /** The text at first while `value` is not set. */
  defaultValue?: string;
  onChange?: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  placeholder?: string;
  icon?: IconName;
  trailing?: JSX.Element;
  /** A failure message; also paints the destructive edge. */
  error?: string;
  /** The field is invalid, whether or not there is a message; merged with `error`. */
  invalid?: boolean;
  disabled?: boolean;
  size?: "sm" | "md";
  masked?: boolean;
  maxLength?: number;
  accessibilityLabel?: string;
  onSubmit?: (text: string) => void;
  testID?: string;
  style?: ViewStyle;
}

/** A single-line field: the glass frame, an optional leading mark, the input and a trailing slot.
 * Every other `nsh/base` Input host prop passes through (for example
 * `autoComplete="one-time-code"`, `keyboardType="numeric"`, `returnKeyType`,
 * `autoCapitalize`, `autoCorrect`, `autoFocus`, `readonly`, accessibility
 * hints/descriptions and platform host props). The controlled/edit props stay
 * bound through accessors so signal-backed values follow the app. */
export function Input(props: InputProps) {
  const [, rest] = split(props, INPUT_OWN_PROPS);
  const height = () => (props.size === "sm" ? 30 : 36);
  const font = () => (props.size === "sm" ? 13 : 14);
  const isInvalid = () => Boolean(props.invalid) || Boolean(props.error);
  const invalidEdge = () => ({ boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("destructive")}, 0 1px 2px ${token("glass-contact")}` });
  const edge = () => (isInvalid() ? invalidEdge() : { boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("focus-line")}, 0 1px 2px ${token("glass-contact")}` });
  // The caller's state survives; `invalid`/`error` adds the invalid flag on top.
  const a11yState = () => (isInvalid() ? { ...(props.accessibilityState ?? {}), invalid: true } : props.accessibilityState);
  return (
    <View
      testID={props.testID ? `${props.testID}-field` : undefined}
      class={props.class}
      classList={props.classList}
      style={[
        field(),
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          height: height(),
          paddingHorizontal: 11,
          opacity: props.disabled ? 0.55 : 1,
          ...(isInvalid() ? invalidEdge() : {}),
          ...motion(MOTION.base, MOTION.ease, "boxShadow, opacity, backgroundColor"),
        },
        props.style ?? {},
      ]}
      focusWithinStyle={edge()}
    >
      <If when={Boolean(props.icon)}>
        <Icon name={props.icon ?? "search"} size={15} tint={token("muted-foreground")} />
      </If>
      <BaseInput
        {...rest}
        testID={props.testID}
        value={props.value}
        defaultValue={props.defaultValue}
        onChange={({ value }) => props.onChange?.(value)}
        onFocus={() => props.onFocus?.()}
        onBlur={() => props.onBlur?.()}
        onSubmit={({ text }) => props.onSubmit?.(text)}
        placeholder={props.placeholder}
        disabled={props.disabled}
        masked={props.masked}
        maxLength={props.maxLength}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityState={a11yState()}
        style={{
          flex: 1,
          height: height() - 2,
          fontSize: font(),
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

/**
 * The `Textarea` wrapper's props: every `nsh/base` `Input` prop it passes
 * through (host props, accessibility fields, state styles, `onContentSizeChange`
 * and platform props) minus the ones it binds itself and `onSubmit`, which is
 * single-line behavior this multiline field does not forward.
 */
export interface TextareaProps
  extends Omit<
    BaseInputProps,
    | "children"
    | "style"
    | "multiline"
    | "value"
    | "defaultValue"
    | "onChange"
    | "onFocus"
    | "onBlur"
    | "placeholder"
    | "disabled"
    | "maxLength"
    | "accessibilityLabel"
    | "onSubmit"
    | "testID"
  > {
  /** The text (controlled). Omit it and use `defaultValue` for an uncontrolled field. */
  value?: string;
  /** The text at first while `value` is not set. */
  defaultValue?: string;
  onChange?: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  placeholder?: string;
  rows?: number;
  height?: number;
  autoGrow?: boolean;
  maxHeight?: number;
  /** A failure message; also paints the destructive edge. */
  error?: string;
  /** The field is invalid, whether or not there is a message; merged with `error`. */
  invalid?: boolean;
  disabled?: boolean;
  maxLength?: number;
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
}

/**
 * A multiline field. nsh/base's `Input` owns multiline text natively
 * (`multiline` and `onContentSizeChange`), so this is that input in the glass
 * field frame — no editor, no fake text view. Every other `nsh/base` Input host
 * prop passes through (`autoComplete`, `keyboardType`, `autoCapitalize`,
 * `autoCorrect`, return keys, accessibility hints/descriptions, platform host
 * props), while the controlled/edit props stay bound through accessors.
 */
export function Textarea(props: TextareaProps) {
  const [, rest] = split(props, TEXTAREA_OWN_PROPS as unknown as readonly (keyof TextareaProps)[]);
  const line = 20;
  const grow = signal(props.height ?? (props.rows ?? 4) * line + 16);
  const height = () => (props.autoGrow ? grow() : props.height ?? (props.rows ?? 4) * line + 16);
  const isInvalid = () => Boolean(props.invalid) || Boolean(props.error);
  const invalidEdge = () => ({ boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("destructive")}, 0 1px 2px ${token("glass-contact")}` });
  const edge = () => (isInvalid() ? invalidEdge() : { boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("focus-line")}, 0 1px 2px ${token("glass-contact")}` });
  const a11yState = () => (isInvalid() ? { ...(props.accessibilityState ?? {}), invalid: true } : props.accessibilityState);
  return (
    <View
      testID={props.testID ? `${props.testID}-field` : undefined}
      class={props.class}
      classList={props.classList}
      style={[
        field(),
        {
          height: height(),
          maxHeight: props.maxHeight ?? (props.autoGrow ? 320 : undefined),
          paddingHorizontal: 11,
          paddingVertical: 9,
          opacity: props.disabled ? 0.55 : 1,
          ...(isInvalid() ? invalidEdge() : {}),
          ...motion(MOTION.base, MOTION.ease, "boxShadow, opacity, backgroundColor"),
        },
        props.style ?? {},
      ]}
      focusWithinStyle={edge()}
    >
      <BaseInput
        {...rest}
        testID={props.testID}
        multiline
        value={props.value}
        defaultValue={props.defaultValue}
        onChange={({ value }) => props.onChange?.(value)}
        onFocus={() => props.onFocus?.()}
        onBlur={() => props.onBlur?.()}
        onContentSizeChange={({ size }) => {
          if (props.autoGrow) grow.set(Math.max(line + 18, Math.min(props.maxHeight ?? 320, size.height + 18)));
          props.onContentSizeChange?.({ size });
        }}
        placeholder={props.placeholder}
        disabled={props.disabled}
        maxLength={props.maxLength}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityState={a11yState()}
        style={{
          flex: 1,
          minHeight: 0,
          fontSize: 13.5,
          lineHeight: line,
          textAlignVertical: "top",
          color: token("foreground"),
          placeholderColor: token("muted-foreground"),
          caretColor: token("brand"),
          selectionColor: token("brand-muted"),
        }}
      />
    </View>
  );
}

export interface SelectItem {
  value: string;
  title: string;
  detail?: string;
  icon?: IconName;
  disabled?: boolean;
  /** Its section: adjacent items of one group show under a heading in `Select` and `Combobox`; `Select` always uses the kit's muted heading, while `Combobox` also accepts `groupStyle` and `renderGroup`. */
  group?: string | null;
}

/** A section heading as `Combobox`'s `renderGroup` draws it: its group title. */
export type SelectGroup = BaseSelectGroup;

export interface SelectProps {
  items: SelectItem[];
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  accessibilityLabel: string;
  error?: string;
  disabled?: boolean;
  size?: "sm" | "md";
  width?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  testID?: string;
  style?: ViewStyle;
  /** What the popup shows when the list has no matches; "No matches" by default. */
  empty?: JSX.Element;
}

/** One row of a Select or Combobox list: a mark, the title, its detail and the chosen tick. */
const optionClass = "group rounded-[8px] border border-transparent active:opacity-70 hover:bg-hover focus:bg-hover selected:bg-glass-state corner-squircle";

function OptionRow(props: { title: string; detail?: string; icon?: IconName }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 9, paddingVertical: 7 }}>
      <If when={Boolean(props.icon)}>
        <Icon name={props.icon ?? "info"} size={15} tint={token("muted-foreground")} />
      </If>
      <View style={{ flex: 1, gap: 1, minWidth: 0 }}>
        <Text style={{ fontSize: 13, color: token("foreground") }}>{props.title}</Text>
        <If when={Boolean(props.detail)}>
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{props.detail ?? ""}</Text>
        </If>
      </View>
      <View class="opacity-0 group-selected:opacity-100">
        <Icon name="check" size={14} tint={token("foreground")} />
      </View>
    </View>
  );
}

/** The glass field a Select's trigger wears, lit on its edge while open. */
function triggerSurface(open: boolean, error: boolean): ViewStyle {
  const edge = error ? token("destructive") : open ? token("focus-line") : token("field-edge");
  return {
    ...field(),
    boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${edge}, 0 1px 2px ${token("glass-contact")}`,
    ...motion(MOTION.base, MOTION.ease, "boxShadow, backgroundColor"),
  };
}

/** One value from a list, on a glass trigger with a glass popup. */
export function Select(props: SelectProps) {
  const internalOpen = signal(false);
  const open = () => props.open ?? internalOpen();
  const height = () => (props.size === "sm" ? 30 : 36);
  const font = () => (props.size === "sm" ? 13 : 14);
  const chosen = () => props.items.find((item) => item.value === props.value);
  const trigger = (
    <View
      testID={props.testID}
      hoverStyle={hovered()}
      style={[
        triggerSurface(open(), Boolean(props.error)),
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
          height: height(),
          paddingHorizontal: 11,
          minWidth: 150,
          width: props.width ?? "100%",
          opacity: props.disabled ? 0.55 : 1,
        },
      ]}
    >
      <If when={Boolean(chosen()?.icon)}>
        <Icon name={chosen()?.icon ?? "info"} size={15} tint={token("muted-foreground")} />
      </If>
      <Text
        style={{
          flex: 1,
          numberOfLines: 1,
          fontSize: font(),
          color: chosen() ? token("foreground") : token("muted-foreground"),
        }}
      >
        {chosen()?.title ?? props.placeholder ?? "Select"}
      </Text>
      <View style={{ rotate: open() ? 180 : 0, ...motion(MOTION.base, MOTION.float, "transform") }}>
        <Icon name="chevron-down" size={14} tint={token("muted-foreground")} />
      </View>
    </View>
  );
  return (
    <BaseSelect
      items={props.items.map(({ value, title, disabled, group }) => ({ value, title, disabled, group }))}
      value={props.value}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      open={props.open}
      onOpenChange={({ open: next }) => {
        internalOpen.set(next);
        props.onOpenChange?.(next);
      }}
      onChange={({ value }) => props.onChange(value)}
      placement="bottom"
      align="start"
      offset={6}
      trigger={trigger}
      popupStyle={{ ...popover(), padding: 5, minWidth: 220, ...popupMotion() }}
      popupStartingStyle={POPUP_START}
      popupEndingStyle={POPUP_EXIT}
      itemClass={optionClass}
      groupStyle={comboboxGroupStyle()}
      renderItem={(entry) => {
        const item = props.items.find((candidate) => candidate.value === entry.value);
        return <OptionRow title={entry.title} detail={item?.detail} icon={item?.icon} />;
      }}
      empty={props.empty ?? <Text style={{ padding: 10, fontSize: 12.5, color: token("muted-foreground") }}>No matches</Text>}
      style={[{ alignSelf: "flex-start", width: props.width ?? "100%" }, props.style ?? {}]}
    />
  );
}

export interface ComboboxProps {
  items: SelectItem[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  accessibilityLabel: string;
  multiple?: boolean;
  cleanable?: boolean;
  error?: string;
  disabled?: boolean;
  size?: "sm" | "md";
  width?: number;
  emptyLabel?: string;
  testID?: string;
  inputTestID?: string;
  style?: ViewStyle;
  /** Controlled query (what the input shows; omit for the input's own). */
  query?: string;
  /** The query at first / on each opening while `query` is not set. */
  defaultQuery?: string;
  /** The user typed in the input: the next query. Set `query` to follow it. */
  onQueryChange?: (query: string) => void;
  /** Filter the items by title locally (default true). Off, `items` shows as given (a host answers the query itself). */
  filterable?: boolean;
  /** A search is under way: the list is busy and the empty state is hidden. */
  loading?: boolean;
  /** Controlled open state (the list shows while true; omit to let the combobox own it). */
  open?: boolean;
  /** The list opened or closed (a press on the trigger, a choice, a press outside, Escape, typing…). */
  onOpenChange?: (open: boolean) => void;
  /** Focus the input once shown. */
  autoFocus?: boolean;
  /** Free-text commit: Enter pressed in the input itself with a query that matches no enabled item calls this with the typed query and closes the list. Focus in a caller `prefix`/`suffix` control keeps that control's own Enter. Without it Enter commits nothing; an exact match still chooses the item. */
  commitQuery?: (query: string) => void;
  /** Alias of `commitQuery` (when both are given, `commitQuery` wins). */
  onEnter?: (query: string) => void;
  /** What shows before the input. With `multiple` the chosen chips still render beside it (to the right of this prefix); without them the prefix content is all there is. */
  prefix?: JSX.Element;
  /** What shows after the clear and trigger buttons, at the field's end (the `nsh/base` order). */
  suffix?: JSX.Element;
  /** Draw each row from the item (`SelectItem` with `group`/`detail`/`icon`); the default `OptionRow` applies when absent. */
  renderItem?: (item: SelectItem) => JSX.Element;
  /** Draw each section heading; the muted group heading applies when absent. */
  renderGroup?: (group: SelectGroup) => JSX.Element;
  /** The style of each section heading (the kit's muted heading). */
  groupStyle?: TextStyle;
}

/** The kit's section heading: muted, small caps and inset like the rows. */
function comboboxGroupStyle(): TextStyle {
  return {
    fontSize: 10.5,
    fontWeight: "600",
    letterSpacing: 0.5,
    color: token("muted-foreground"),
    paddingHorizontal: 9,
    paddingTop: 8,
    paddingBottom: 3,
  };
}

/**
 * One or several values from a searchable list: the input is the field, the
 * list a glass popup. The kit forwards the list's metadata (`group`, `detail`,
 * `icon`), the controlled query (`query`/`onQueryChange`/`defaultQuery`), the
 * list's `filterable`/`loading`/`open`/`onOpenChange`/`autoFocus`, caller
 * `prefix`/`suffix` slots and `renderItem`/`renderGroup`/`groupStyle`.
 *
 * Free-text commit: `commitQuery` (or `onEnter`) runs when Enter is pressed in
 * the combobox input itself (focus in a caller `prefix`/`suffix` control keeps
 * that control's own Enter) with a non-empty query and no enabled item the list
 * could choose for it (no local title match, or no host item with
 * `filterable={false}`); it receives the typed query and the list closes (the
 * wrapper does not write `value` or the controlled `query`; the host does in
 * the callback). With a choosable match, Enter keeps the base choice. Without
 * either callback Enter commits nothing. With `filterable={false}` and
 * `commitQuery`, pass only the suggestions for the current query: any enabled
 * item makes Enter choose the highlighted row instead of committing.
 */
export function Combobox(props: ComboboxProps) {
  const height = () => (props.size === "sm" ? 30 : 36);
  const font = () => (props.size === "sm" ? 13 : 14);
  const edge = () =>
    props.error
      ? { boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("destructive")}, 0 1px 2px ${token("glass-contact")}` }
      : { boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("focus-line")}, 0 1px 2px ${token("glass-contact")}` };
  const chosen = (value: string) => props.items.find((item) => item.value === value);
  // The kit tracks the list's open state even when the host controls it, so a
  // free-text commit can close the list itself and report the change once.
  // `open` is always passed to the base (so the host's `open` prop can stay
  // controlled by either side); disabling hides the list without a close
  // report, so the kit's own state follows it back to closed.
  const internalOpen = signal(false);
  // Seeded with the initial `defaultQuery`: a list mounted open starts its own
  // query there (the base reports no change for it). The effect below keeps the
  // shadow in step whenever the list is closed, so later changes are followed.
  const internalQuery = signal(props.defaultQuery ?? "");
  // Host focus-within and focus inside the caller's prefix/suffix controls: the
  // base input owns Enter only while the host is focused and no slot is.
  const hostFocused = signal(false);
  const slotFocus = signal(0);
  const inputFocused = () => hostFocused() && slotFocus() === 0;
  const open = () => props.open ?? internalOpen();
  const query = () => props.query ?? internalQuery();
  const closeList = () => {
    if (props.open === undefined) internalOpen.set(false);
    props.onOpenChange?.(false);
  };
  // A disabled combobox hides its list without reporting a close; an
  // uncontrolled open state follows so re-enabling does not reopen it, and the
  // query shadow returns to `defaultQuery` as for any close.
  effect(() => {
    if (props.open !== undefined || !props.disabled) return;
    if (internalOpen()) internalOpen.set(false);
  });
  // The base combobox restores its own query to `defaultQuery` whenever the
  // list closes (without reporting a query change) and starts each opening
  // from it, whichever side controls `open`; keep the kit's query shadow in
  // step while no query is controlled so a later Enter does not act on the
  // previous query. Tracks `defaultQuery` while the list is closed.
  effect(() => {
    if (props.query !== undefined) return;
    if (open()) return;
    const fallback = props.defaultQuery ?? "";
    if (internalQuery() !== fallback) internalQuery.set(fallback);
  });
  // Enter commits a free-text query only when the list has no enabled item the
  // base combobox could choose for the current query: a match (local filtering)
  // or any host-provided item (`filterable={false}`) keeps the base Enter
  // choice, so an exact or partial suggestion still chooses through the list.
  // The binding lives while the input itself has focus and runs before the
  // view's own Enter handler; it is bound inside the effect, so reading the
  // callback prop here re-runs it when the host swaps or drops the handler,
  // and the handler resolves the callback again at press time. Without a
  // commit hook nothing is bound. keymap removes the binding with the effect
  // that owns it (no second cleanup).
  effect(() => {
    if (!inputFocused() || !open()) return;
    const commit = props.commitQuery ?? props.onEnter;
    if (!commit || props.disabled) return;
    const raw = query();
    if (raw.trim().length === 0) return;
    const folded = raw.toLowerCase();
    const choosable = props.items.some((item) => !item.disabled && (props.filterable === false || item.title.toLowerCase().includes(folded)));
    if (choosable) return;
    keymap.bind(
      "enter",
      () => {
        const run = props.commitQuery ?? props.onEnter;
        if (!run) return;
        run(query());
        closeList();
      },
      { when: "always", overFocused: true },
    );
  });
  // The open list binds Enter itself (a `forFocus` view binding of the base
  // listbox) and would choose the highlighted row from a caller prefix/suffix
  // control too. While focus is inside a slot and the list is open, a newer
  // passing-through binding stands in front of it for the same key so the slot
  // control keeps its own Enter (a focused button presses, a text field
  // submits).
  effect(() => {
    if (props.disabled || slotFocus() === 0 || !open()) return;
    keymap.bind("enter", () => {}, { when: "always", overFocused: true, forFocus: true, passThrough: true });
  });
  const itemOf = (entry: BaseSelectEntry): SelectItem => {
    const item = props.items.find((candidate) => candidate.value === entry.value);
    return { value: entry.value, title: entry.title, detail: item?.detail, icon: item?.icon, disabled: entry.disabled, group: entry.group };
  };
  return (
    <BaseCombobox
      testID={props.testID}
      inputTestID={props.inputTestID}
      items={props.items.map(({ value, title, disabled, group }) => ({ value, title, disabled, group }))}
      value={props.value}
      multiple={props.multiple}
      cleanable={props.cleanable}
      placeholder={props.placeholder}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      onChange={({ value }) => props.onChange(value)}
      query={props.query}
      defaultQuery={props.defaultQuery}
      onQueryChange={({ query: next }) => {
        if (props.query === undefined) internalQuery.set(next);
        props.onQueryChange?.(next);
      }}
      filterable={props.filterable}
      loading={props.loading}
      open={props.open ?? internalOpen()}
      onOpenChange={({ open: next }) => {
        if (props.open === undefined) internalOpen.set(next);
        props.onOpenChange?.(next);
      }}
      autoFocus={props.autoFocus}
      onFocusIn={() => hostFocused.set(true)}
      onFocusOut={() => {
        // Focus left the field (or a focused slot element was swapped out, which
        // fires no focus-out on the slot view itself): the slot count resets so
        // a later return to the input is not blocked by a stale count.
        hostFocused.set(false);
        slotFocus.set(0);
      }}
      placement="bottom"
      align="start"
      offset={6}
      style={[
        field(),
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          height: height(),
          paddingHorizontal: 9,
          width: props.width ?? "100%",
          opacity: props.disabled ? 0.55 : 1,
          ...motion(MOTION.base, MOTION.ease, "boxShadow, opacity, backgroundColor"),
        },
        props.style ?? {},
      ]}
      focusWithinStyle={edge()}
      inputStyle={{
        flex: 1,
        minWidth: 0,
        height: height() - 2,
        fontSize: font(),
        color: token("foreground"),
        placeholderColor: token("muted-foreground"),
        caretColor: token("brand"),
        selectionColor: token("brand-muted"),
      }}
      triggerButton={
        <View style={{ width: 24, height: 24, alignItems: "center", justifyContent: "center", ...corners(concentric(R.control, 4)), ...control() }}>
          <Icon name="chevron-down" size={13} tint={token("muted-foreground")} />
        </View>
      }
      clearButton={
        <View style={{ width: 22, height: 22, alignItems: "center", justifyContent: "center", ...corners(concentric(R.control, 4)) }}>
          <Icon name="x" size={12} tint={token("muted-foreground")} />
        </View>
      }
      clearButtonAccessibilityLabel="Clear"
      prefix={
        <If when={Boolean(props.prefix) || Boolean(props.multiple && props.value.length > 0)}>
          <View onFocusIn={() => slotFocus.update((count) => count + 1)} onFocusOut={() => slotFocus.update((count) => Math.max(0, count - 1))} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            {props.prefix}
            <If when={Boolean(props.multiple && props.value.length > 0)}>
              <Each of={props.value}>
                {(value) => (
                  <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 6, paddingVertical: 1.5, ...corners(R.pill), backgroundColor: token("glass-state"), boxShadow: `inset 0 0 0 1px ${token("glass-state-edge")}` }}>
                    <Text style={{ fontSize: 10.5, fontWeight: "500", color: token("foreground") }}>{chosen(value())?.title ?? value()}</Text>
                  </View>
                )}
              </Each>
            </If>
          </View>
        </If>
      }
      suffix={
        Boolean(props.suffix) ? (
          <View onFocusIn={() => slotFocus.update((count) => count + 1)} onFocusOut={() => slotFocus.update((count) => Math.max(0, count - 1))} style={{ flexDirection: "row", alignItems: "center" }}>
            {props.suffix}
          </View>
        ) : undefined
      }
      popupStyle={{ ...popover(), padding: 5, minWidth: 240, ...popupMotion() }}
      popupStartingStyle={POPUP_START}
      popupEndingStyle={POPUP_EXIT}
      itemClass={optionClass}
      listStyle={{ gap: 1 }}
      groupStyle={props.groupStyle ?? comboboxGroupStyle()}
      renderItem={(entry) => {
        const item = itemOf(entry);
        // The base renderer is always passed so its custom-row path owns each
        // row; the caller's `renderItem` (or the kit's default `OptionRow`) is
        // chosen inside a reactive If, so swapping the prop while the list is
        // open updates the rows without another render of the list.
        return (
          <If when={Boolean(props.renderItem)} else={<OptionRow title={entry.title} detail={item.detail} icon={item.icon} />}>
            {props.renderItem ? props.renderItem(item) : <OptionRow title={entry.title} detail={item.detail} icon={item.icon} />}
          </If>
        );
      }}
      renderGroup={(group) => (
        <If when={Boolean(props.renderGroup)} else={<Text>{group.title}</Text>}>
          {props.renderGroup ? props.renderGroup(group) : <Text>{group.title}</Text>}
        </If>
      )}
      empty={<Text style={{ padding: 10, fontSize: 12.5, color: token("muted-foreground") }}>{props.emptyLabel ?? "No matches"}</Text>}
    />
  );
}

// ---------------------------------------------------------------------------
// Normalized selection controls, under their clean names
// ---------------------------------------------------------------------------

/** The switch row, aliased under its plain name. */
export const Switch = GlassSwitch;
/** The checkbox row, aliased under its plain name. */
export const Checkbox = GlassCheckbox;
/** The radio row, aliased under its plain name. */
export const Radio = GlassRadio;
/** The radio set, aliased under its plain name. */
export const RadioGroup = GlassRadioGroup;
/** The stepper, aliased under its plain name. */
export const NumberInput = GlassNumberInput;
/** The one-time-code field, aliased under its plain name. */
export const OtpInput = GlassOtpInput;
/** The shortcut recorder, aliased under its plain name. */
export const ShortcutInput = GlassShortcutInput;
/** The slider, aliased under its plain name. */
export const Slider = GlassSlider;
/** The progress track, aliased under its plain name. */
export const Progress = GlassProgress;
