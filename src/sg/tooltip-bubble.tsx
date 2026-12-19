// The glass hint bubble, shared by the Tooltip component and the `tooltip`
// prop on controls. A control attaches the bubble to its own host, so the hint
// adds no layout view between the control and the surface it sits on.
//
// This module is internal to the public layer: `src/sg/index.ts` does not
// export it, and `overlays.tsx` and `base.tsx` are its only callers.

import { Text, View, token, type JSX, type ViewStyle } from "nsh";
import { Tooltip as BaseTooltip, type Align, type Placement } from "nsh/base";
import { corners, popover } from "./materials";
import { POPUP_EXIT, POPUP_START, popupMotion } from "./motion";

/** The fields a glass tooltip bubble takes. */
export type GlassTooltipBubbleProps = {
  /** The hint: text, or any element. */
  content: string | JSX.Element;
  /** What screen readers call the bubble; the content by default. */
  accessibilityLabel?: string;
  /** Controlled open; omit to let the native tooltip own it. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  placement?: Placement;
  align?: Align;
  offset?: number;
  delay?: number;
  disabled?: boolean;
  /** Extra style for the bubble, after the glass surface. */
  style?: ViewStyle;
};

/** One glass bubble for an element's `tooltip` prop. */
export function glassTooltipBubble(props: GlassTooltipBubbleProps): JSX.Element {
  return (
    <BaseTooltip
      open={props.open ?? null}
      onOpenChange={(event) => props.onOpenChange?.(event.open)}
      placement={props.placement ?? "top"}
      align={props.align}
      offset={props.offset ?? 8}
      delay={props.delay}
      disabled={props.disabled}
      style={[
        {
          ...popover(),
          ...corners(8),
          paddingHorizontal: 10,
          paddingVertical: 6,
          maxWidth: 280,
          ...popupMotion(),
          ...(props.style ?? {}),
        },
      ]}
      startingStyle={POPUP_START}
      endingStyle={POPUP_EXIT}
    >
      <View accessible accessibilityLabel={props.accessibilityLabel}>
        <If when={typeof props.content === "string"}>
          <Text style={{ fontSize: 12, color: token("popover-foreground") }}>{props.content as string}</Text>
        </If>
        <If when={typeof props.content !== "string"}>{props.content as JSX.Element}</If>
      </View>
    </BaseTooltip>
  );
}
