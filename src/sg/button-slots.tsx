// Button icon slots and rounded-end optical padding.
//
// The internal module behind `Button`, `IconButton`, `Btn` and `LiquidButton`:
// - `ButtonIcon` = a Lucide name OR any custom node; the slot renders a string
//   through `Icon` and a custom node as-is inside a fixed `size × size` box
//   (centred, non-shrinking, pointer-transparent, so the host button keeps the
//   press);
// - `opticalEndInset` / `buttonEndPadding`: a rounded end pulls its edge
//   inward near the content's top/bottom edge. The video reference
//   (BV1CS27zREuP, "圆角按钮里的字为什么显挤？") measured it: in a 40 pt pill
//   (r = 20) a text block starts ≈ 2.1 pt inside the straight edge, so the text
//   end needs +2 pt (base 18 -> 20); an icon end instead puts the icon centre
//   on the cap centre: `height / 2 - iconSize / 2` (40/2 − 24/2 = 8 in the
//   video; our 40 pt lg with an 18 pt icon is 11). A control with the smaller
//   11 pt corner takes only the corner arc's own wedge (sm +1, md +0, lg +0 at
//   the kit's sizes). `leading`/`trailing` ends are arbitrary nodes and keep
//   the base padding + the same inset; a square custom node at a pill end has
//   to inset itself and use a `concentric(R.pill, pad)` radius (the video's
//   album-cover example).
//
//   The label sets no line height, so headless nsh 0.11.1 lays its single
//   line box out at ≈ font-size × 1.2 (measured with `app.layout`: 12.5 pt →
//   15, 14 pt → 16–17, 15 pt → 18); `BUTTON_LINE_HEIGHT` is that real factor,
//   not a styled line height.
//
// This module is internal (not exported from the barrel; `src/sg/kit/base.tsx`
// re-exports `opticalEndInset` and the `ButtonIcon`/`ButtonShape` types).

import { View, type JSX } from "nsh";
import { Icon, type IconName } from "./Icon";
import { R } from "./materials";

/** The real line-box multiple a kit label occupies in headless nsh 0.11.1
 * (`fontSize * 1.2`; the label Text sets no lineHeight), the block height the
 * optical inset measures against. */
export const BUTTON_LINE_HEIGHT = 1.2;

/** A button's rounded shape: the kit's control radius (11) or a pill
 * (`R.pill`; its ends are a half-circle cap of radius `height / 2`). */
export type ButtonShape = "control" | "pill";

/** An icon slot's value: a Lucide icon name, or any custom node drawn as-is in
 * the fixed icon box. */
export type ButtonIcon = IconName | JSX.Element;

/** What sits at a button's horizontal end (drives the optical padding). */
export type ButtonEndKind = "none" | "icon" | "content";

/** Whether a slot carries anything at all (undefined, null, false and the
 * empty string are absent; an element, a name or any other value is present). */
export function hasButtonSlot(node: unknown): boolean {
  return node !== undefined && node !== null && node !== false && node !== "";
}

/** The horizontal inset a rounded end takes away from the straight edge at
 * the content's top/bottom edge, in whole points.
 *
 * The end cap has radius `r' = min(radius, height / 2)`. The content block is
 * vertically centred; its top edge sits `top = (height - min(contentHeight, height)) / 2`
 * below the button's top. The corner arc's centre is at `(r', r')`, so the
 * distance from that centre down to the content's top edge is
 * `depth = max(0, r' - top)`; the arc's horizontal inset there is
 * `r' - sqrt(max(0, r'^2 - depth^2))`. For a pill (`r' = height / 2`) `depth`
 * is `min(contentHeight, height) / 2` — the video's
 * `r - sqrt(r^2 - (contentHalf)^2)`. Non-finite or non-positive inputs give 0;
 * the result rounds to whole points. */
export function opticalEndInset(radius: number, height: number, contentHeight: number): number {
  if (!Number.isFinite(radius) || !Number.isFinite(height) || !Number.isFinite(contentHeight)) return 0;
  if (radius <= 0 || height <= 0 || contentHeight <= 0) return 0;
  const cap = Math.min(radius, height / 2);
  const content = Math.min(contentHeight, height);
  const top = (height - content) / 2;
  const depth = Math.max(0, cap - top);
  const inset = cap - Math.sqrt(Math.max(0, cap * cap - depth * depth));
  return Math.round(inset);
}

/** The height the optical inset measures against: the taller of the label's
 * laid-out line box (`fontSize * 1.2`) and the icon box. */
export function buttonContentHeight(fontSize: number, iconSize: number): number {
  return Math.max(fontSize * BUTTON_LINE_HEIGHT, iconSize);
}

/** The left end's kind from its slot presence, in render order:
 * `leading` (a custom node) → icon/spinner → label/children → nothing. */
export function buttonLeftEnd(opts: { leading?: boolean; icon?: boolean; loading?: boolean; label?: boolean; children?: boolean }): ButtonEndKind {
  if (opts.leading) return "content";
  if (opts.loading || opts.icon) return "icon";
  if (opts.label || opts.children) return "content";
  return "none";
}

/** The right end's kind from its slot presence, in render order:
 * `trailing` (a custom node) → `iconRight` → label/children → nothing. */
export function buttonRightEnd(opts: { trailing?: boolean; iconRight?: boolean; label?: boolean; children?: boolean }): ButtonEndKind {
  if (opts.trailing) return "content";
  if (opts.iconRight) return "icon";
  if (opts.label || opts.children) return "content";
  return "none";
}

/** The horizontal padding for one end of a button.
 * - `none`: the base padding (an end with nothing in it keeps its square box);
 * - `pill` icon end: `max(0, height / 2 - iconSize / 2)` — the icon centre sits
 *   on the cap centre (an icon box is already inset by its own size);
 * - `pill` content end: `base + opticalEndInset(height / 2, height, contentHeight)`;
 * - control shape (either end): `base + opticalEndInset(R.control, height,
 *   contentHeight)` — the content wedge even on an icon-only end (the brief's
 *   simple rule; at md it lands on 14, the same as the cap-centre 17 - 8 = 9
 *   only for the pill: an md icon-only control is 14 + 16 + 14 = 44 pt). */
export function buttonEndPadding(shape: ButtonShape, kind: ButtonEndKind, height: number, basePad: number, contentHeight: number, iconSize: number): number {
  if (kind === "none") return basePad;
  if (shape === "pill") {
    if (kind === "icon") return Math.round(Math.max(0, height / 2 - iconSize / 2));
    return basePad + opticalEndInset(height / 2, height, contentHeight);
  }
  return basePad + opticalEndInset(R.control, height, contentHeight);
}

/** One icon slot: a Lucide name draws through `Icon` (same size and tint as
 * before); any custom node renders as-is inside a fixed `size × size` box,
 * centred, non-shrinking and pointer-transparent (the host button keeps the
 * press). A `testID` lands on the custom-node box (derived from the host's). */
export function IconSlot(props: { icon: ButtonIcon; size: number; tint: string; testID?: string }) {
  return (
    <If
      when={typeof props.icon === "string"}
      else={
        <View
          testID={props.testID}
          style={{
            width: props.size,
            height: props.size,
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            pointerEvents: "none",
          }}
        >
          {props.icon}
        </View>
      }
    >
      <Icon name={props.icon as IconName} size={props.size} tint={props.tint} />
    </If>
  );
}
