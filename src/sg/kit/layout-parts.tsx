// Small layout companions over nsh primitives: a ratio box, a drawer preset
// over the kit's Sheet, and the standalone Solid Glass scrollbar.

import { token, View, type JSX, type ViewStyle } from "nsh";
import { Scrollbar as BaseScrollbar, type ScrollbarProps as BaseScrollbarProps } from "nsh/base";
import { corners, R, SCROLLBAR_GUTTER } from "../materials";
import { MOTION, motion } from "../motion";
import { Sheet, type SheetProps } from "./overlays";

/** A width-constrained box with a fixed aspect ratio; the ratio is width / height. */
export interface AspectRatioProps {
  /** Width divided by height. Defaults to 1 (a square). Invalid values fall back to 1. */
  ratio?: number;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** Optional utility classes, merged with the ratio box's own layout. */
  class?: string;
  className?: string;
  classList?: Record<string, boolean>;
  testID?: string;
  style?: ViewStyle;
  children?: JSX.Element;
}

export function AspectRatio(props: AspectRatioProps) {
  const ratio = () => {
    const value = props.ratio ?? 1;
    return Number.isFinite(value) && value > 0 ? value : 1;
  };
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityHint={props.accessibilityHint}
      class={[props.class, props.className].filter(Boolean).join(" ") || undefined}
      classList={props.classList}
      style={[{ width: "100%", aspectRatio: ratio(), overflow: "hidden" }, props.style ?? {}]}
    >
      {props.children}
    </View>
  );
}

/** A Sheet preset anchored to a side edge; defaults to the right edge. */
export interface DrawerProps extends Omit<SheetProps, "side"> {
  side?: "left" | "right" | "bottom";
}

export function Drawer(props: DrawerProps) {
  return <Sheet {...props} side={props.side ?? "right"} />;
}

export type ScrollbarProps = BaseScrollbarProps;

const SG_SCROLLBAR_THUMB_CLASS = "opacity-35 hover:opacity-60 active:opacity-85";

/**
 * A Solid Glass scrollbar for a native Scroll/List you place it beside. It
 * follows the SG thumb recipe (a pill of muted ink that fades in) while the
 * native `Scrollbar` owns thumb geometry, drag, press-to-scroll and visibility;
 * placement defaults to the trailing edge of its axis and can be overridden
 * with `style`.
 *
 * The bar is an overlay: it must sit in a reserved gutter, not over content.
 * Give the target's scrolling content a trailing `SCROLLBAR_GUTTER` (12 pt) —
 * `paddingRight`/`paddingEnd` — or lay the Scroll and the bar out side by side
 * as `ScrollArea` does. A track that narrows the gutter with `style` must keep
 * the content's trailing padding at least as wide. Static
 * `Scrollbar.setTheme(...)` stays available from the native component.
 */
export const Scrollbar = Object.assign(
  function Scrollbar(props: ScrollbarProps) {
    return (
      <BaseScrollbar
        {...props}
        style={[
          props.axis === "horizontal"
            ? { position: "absolute", left: 2, right: 2, bottom: 2, height: SCROLLBAR_GUTTER - 2, padding: 1 }
            : { position: "absolute", top: 2, right: 2, bottom: 2, width: SCROLLBAR_GUTTER - 2, padding: 1 },
          props.style ?? {},
        ]}
        thumbClass={props.thumbClass ?? SG_SCROLLBAR_THUMB_CLASS}
        thumbStyle={[
          {
            ...corners(R.pill),
            backgroundColor: token("muted-foreground"),
            ...motion(MOTION.base, MOTION.ease, "backgroundColor, opacity"),
          },
          props.thumbStyle ?? {},
        ]}
      />
    );
  },
  { setTheme: BaseScrollbar.setTheme },
);
