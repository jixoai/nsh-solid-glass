// The Solid Glass colour family: the native ColorPicker's parts, drawn once.
//
// nsh/base owns the colour model (RGB/HSL/HSB/OKLCH, alpha, formatting, drag,
// keyboard and screen-reader behaviour) and exposes the panel, track, thumb,
// field and swatch as style slots. This module supplies those slots from the
// theme tokens and the materials, so a consumer composes a picker instead of
// rebuilding one.
//
// Rules kept here, for every part:
// - colours come from `token()` (no hex), surfaces from `../materials`;
// - every radius is a superellipse through `corners()`, nested radii through
//   `concentric()`;
// - every state change carries `motion()`;
// - copy, labels and content stay the app's props.

import { token, type StyleProp, type ViewStyle } from "nsh";
import {
  ColorArea as BaseColorArea,
  ColorEyeDropper as BaseColorEyeDropper,
  ColorField as BaseColorField,
  ColorPicker as BaseColorPicker,
  ColorSlider as BaseColorSlider,
  ColorSwatch as BaseColorSwatch,
  type ColorAreaProps as BaseColorAreaProps,
  type ColorEyeDropperProps as BaseColorEyeDropperProps,
  type ColorFieldProps as BaseColorFieldProps,
  type ColorPickerProps as BaseColorPickerProps,
  type ColorSliderProps as BaseColorSliderProps,
  type ColorSwatchProps as BaseColorSwatchProps,
} from "nsh/base";
import { corners, field, hovered, knob, R } from "../materials";
import { MOTION, motion } from "../motion";

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

/** A faded surface while the picker refuses input. */
const disabledFade: ViewStyle = { opacity: 0.42 };

/** The keyboard ring: an outline, so it never replaces a part's shadow. */
const focusRing = (): ViewStyle => ({ outlineWidth: 2, outlineColor: token("focus-line"), outlineOffset: 1 });

/** The press of a small control: it sits down a hair and dims. */
const pressDown = () => ({
  opacity: 0.82,
  scale: 0.985,
  ...motion(MOTION.fast, MOTION.float, "opacity, transform"),
});

/** The rim of a colour surface: a lit top edge and a hairline all round. */
const colourRim = () =>
  `inset 0 1px 0 ${token("glass-rim")}, inset 0 0 0 1px ${token("glass-edge")}, 0 1px 2px ${token("glass-contact")}`;

/** The thumb of an area or slider: a small knob that stays round. */
const thumbSurface = (fillThumb: boolean): ViewStyle => ({
  width: 16,
  height: 16,
  ...corners(R.pill),
  borderWidth: 2,
  borderColor: token("knob"),
  boxShadow: `0 1px 2px ${token("knob-shade")}`,
  ...(fillThumb ? {} : knob()),
  ...motion(MOTION.base, MOTION.float, "transform, boxShadow"),
});

// ---------------------------------------------------------------------------
// Picker
// ---------------------------------------------------------------------------

/** The props of `ColorPicker`: the native ones, unchanged. */
export type ColorPickerProps = BaseColorPickerProps;

/**
 * A colour picker: the colour its parts show and change. The picker has no
 * look of its own — nsh/base lays the parts out — so this wrapper only stacks
 * them vertically with the kit's gap and dims the whole group while disabled.
 *
 * `value`, `format`, `onChange` and `onChangeEnd` pass through untouched: the
 * app owns the colour, and a part's drag, keyboard step, field entry or
 * swatch press reports through the native callbacks.
 */
export function ColorPicker(props: ColorPickerProps) {
  return (
    <BaseColorPicker
      {...props}
      testID={props.testID}
      class={props.class}
      classList={props.classList}
      value={props.value}
      defaultValue={props.defaultValue}
      format={props.format}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityHint={props.accessibilityHint}
      onChange={props.onChange}
      onChangeEnd={props.onChangeEnd}
      style={[{ flexDirection: "column", gap: 10 }, props.style ?? {}]}
      disabledStyle={[disabledFade, props.disabledStyle ?? {}]}
    >
      {props.children}
    </BaseColorPicker>
  );
}

// ---------------------------------------------------------------------------
// Area
// ---------------------------------------------------------------------------

/** The props of `ColorArea`: the native ones, unchanged. */
export type ColorAreaProps = BaseColorAreaProps;

/**
 * The saturation/brightness plane: the native gradient panel clipped to a
 * continuous control radius with the glass rim, and a round knob thumb that
 * carries the knob material unless `fillThumb` paints it with the colour.
 *
 * A press or drag anywhere on the panel, and the arrow keys on the focused
 * thumb, keep reporting through the picker exactly as nsh/base defines.
 */
export function ColorArea(props: ColorAreaProps) {
  return (
    <BaseColorArea
      {...props}
      testID={props.testID}
      class={props.class}
      classList={props.classList}
      style={props.style}
      hoverStyle={props.hoverStyle}
      activeStyle={props.activeStyle}
      disabledStyle={[disabledFade, props.disabledStyle ?? {}]}
      focusVisibleStyle={props.focusVisibleStyle}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityHint={props.accessibilityHint}
      accessibilityDescription={props.accessibilityDescription}
      accessibilityDescribedBy={props.accessibilityDescribedBy}
      panelClass={props.panelClass}
      panelStyle={[{ ...corners(R.control), boxShadow: colourRim(), ...motion(MOTION.base, MOTION.ease, "boxShadow") }, props.panelStyle ?? {}]}
      thumbClass={props.thumbClass}
      thumbStyle={[thumbSurface(Boolean(props.fillThumb)), props.thumbStyle ?? {}]}
      fillThumb={props.fillThumb}
    />
  );
}

// ---------------------------------------------------------------------------
// Slider
// ---------------------------------------------------------------------------

/** The props of `ColorSlider`: the native ones, unchanged. */
export type ColorSliderProps = BaseColorSliderProps;

/**
 * One channel of the colour as a slider: a 6 pt continuous pill track with the
 * glass rim and a round knob thumb. The app's label names the channel so screen
 * readers hear the value; `checkerboardColor` is supplied for alpha sliders
 * when the app does not name one.
 *
 * The track keeps nsh/base's gradient and the thumb keeps the native
 * drag/keyboard/WAI-ARIA slider behaviour.
 */
export function ColorSlider(props: ColorSliderProps) {
  return (
    <BaseColorSlider
      {...props}
      testID={props.testID}
      class={props.class}
      classList={props.classList}
      style={[
        props.axis === "vertical"
          ? { width: 24, paddingVertical: 8, flexDirection: "column", alignItems: "center", justifyContent: "center" }
          : { height: 24, paddingHorizontal: 8, justifyContent: "center" },
        props.style ?? {},
      ]}
      hoverStyle={props.hoverStyle}
      activeStyle={props.activeStyle}
      disabledStyle={[disabledFade, props.disabledStyle ?? {}]}
      focusVisibleStyle={props.focusVisibleStyle}
      colorSpace={props.colorSpace}
      channel={props.channel}
      axis={props.axis}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityHint={props.accessibilityHint}
      accessibilityDescription={props.accessibilityDescription}
      accessibilityDescribedBy={props.accessibilityDescribedBy}
      trackClass={props.trackClass}
      trackStyle={[
        {
          ...(props.axis === "vertical" ? { width: 6, flex: 1 } : { height: 6 }),
          ...corners(R.pill),
          boxShadow: colourRim(),
          ...motion(MOTION.base, MOTION.ease, "boxShadow"),
        },
        props.trackStyle ?? {},
      ]}
      thumbClass={props.thumbClass}
      thumbStyle={[thumbSurface(Boolean(props.fillThumb)), props.thumbStyle ?? {}]}
      fillThumb={props.fillThumb}
      checkerboardColor={props.checkerboardColor ?? (props.channel === "alpha" ? token("border") : undefined)}
      checkerboardSize={props.checkerboardSize}
    />
  );
}

// ---------------------------------------------------------------------------
// Field
// ---------------------------------------------------------------------------

/** The props of `ColorField`: the native ones, unchanged. */
export type ColorFieldProps = BaseColorFieldProps;

/**
 * The colour (or one channel) as text: a Solid Glass field — the glass pane,
 * continuous control corners and the focus ring. Typing, `format`, `channel`,
 * `colorSpace`, `placeholder` and `accessibilityDescribedBy` all pass through;
 * the native input still accepts any colour form it documents.
 */
export function ColorField(props: ColorFieldProps) {
  return (
    <BaseColorField
      {...props}
      testID={props.testID}
      class={props.class}
      classList={props.classList}
      style={[
        {
          ...field(),
          height: 34,
          paddingHorizontal: 10,
        },
        props.style ?? {},
      ]}
      hoverStyle={props.hoverStyle}
      activeStyle={props.activeStyle}
      disabledStyle={[disabledFade, props.disabledStyle ?? {}]}
      focusStyle={props.focusStyle}
      focusVisibleStyle={[focusRing(), props.focusVisibleStyle ?? {}]}
      channel={props.channel}
      colorSpace={props.colorSpace}
      format={props.format}
      disabled={props.disabled}
      placeholder={props.placeholder}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityHint={props.accessibilityHint}
      accessibilityDescription={props.accessibilityDescription}
      accessibilityDescribedBy={props.accessibilityDescribedBy}
    />
  );
}

// ---------------------------------------------------------------------------
// Swatch
// ---------------------------------------------------------------------------

/** The props of `ColorSwatch`: the native ones, unchanged. */
export type ColorSwatchProps = BaseColorSwatchProps;

/** The side of a swatch before the app overrides it. */
const SWATCH_SIZE = 24;

/**
 * A colour as a fill: a 24 pt square with a continuous 6 pt corner, a border
 * and the glass edge. With `color` a press picks it in the picker; without
 * one it previews the picker's colour and takes no press.
 *
 * `selectedStyle` adds the heavier selected ring; the swatch's own fill, its
 * checkerboard and `onPress` stay the native ones.
 */
export function ColorSwatch(props: ColorSwatchProps) {
  return (
    <BaseColorSwatch
      {...props}
      testID={props.testID}
      class={props.class}
      classList={props.classList}
      style={[
        {
          width: SWATCH_SIZE,
          height: SWATCH_SIZE,
          ...corners(6),
          borderWidth: 1,
          borderColor: token("border"),
          ...motion(MOTION.base, MOTION.ease, "borderColor, transform"),
        },
        props.style ?? {},
      ]}
      hoverStyle={props.hoverStyle}
      activeStyle={props.activeStyle ?? pressDown()}
      disabledStyle={[disabledFade, props.disabledStyle ?? {}]}
      focusVisibleStyle={[focusRing(), props.focusVisibleStyle ?? {}]}
      color={props.color}
      disabled={props.disabled}
      selectedStyle={[
        {
          borderWidth: 2,
          borderColor: token("foreground"),
          ...motion(MOTION.base, MOTION.ease, "borderColor, boxShadow"),
        },
        props.selectedStyle ?? {},
      ]}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityHint={props.accessibilityHint}
      accessibilityDescription={props.accessibilityDescription}
      accessibilityDescribedBy={props.accessibilityDescribedBy}
      checkerboardColor={props.checkerboardColor}
      checkerboardSize={props.checkerboardSize}
      onPress={props.onPress}
    >
      {props.children}
    </BaseColorSwatch>
  );
}

// ---------------------------------------------------------------------------
// Eyedropper
// ---------------------------------------------------------------------------

/** The props of `ColorEyeDropper`: the native ones, unchanged. */
export type ColorEyeDropperProps = BaseColorEyeDropperProps;

/**
 * The system's colour sampler as a glass button: a 34 pt field-sized square
 * with continuous control corners, the hover pane and a press travel. The
 * content (an icon or label) is the app's, and `onPick` reports the colour
 * the platform picked, which the surrounding picker adopts.
 *
 * Where the platform has no eyedropper nsh/base disables it; `disabled:hidden`
 * still hides it there.
 */
export function ColorEyeDropper(props: ColorEyeDropperProps) {
  return (
    <BaseColorEyeDropper
      {...props}
      testID={props.testID}
      class={props.class}
      classList={props.classList}
      style={[
        {
          ...field(),
          width: 34,
          height: 34,
          alignItems: "center",
          justifyContent: "center",
        },
        props.style ?? {},
      ]}
      hoverStyle={[hovered(), props.hoverStyle ?? {}]}
      activeStyle={[pressDown(), props.activeStyle ?? {}]}
      disabledStyle={[disabledFade, props.disabledStyle ?? {}]}
      focusVisibleStyle={[focusRing(), props.focusVisibleStyle ?? {}]}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityHint={props.accessibilityHint}
      accessibilityDescription={props.accessibilityDescription}
      accessibilityDescribedBy={props.accessibilityDescribedBy}
      onPick={props.onPick}
    >
      {props.children}
    </BaseColorEyeDropper>
  );
}
