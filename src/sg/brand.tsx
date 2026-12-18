// The brand mark: Solid Glass's own tile, drawn from theme tokens.
//
// It is the same edge recipe as a material — a graphite pane with a bright top
// rim, an inner hairline, a dark outer edge and a contact shadow — carrying an
// inset clear-glass pane and a smaller, thicker pane inside it. The mark is
// native Views only, so it follows light/dark and a brand override without a
// bitmap, and reads at 24–32 pt in a sidebar or a title bar.
//
// The app icon (`assets/icon.svg`) is the same drawing at 1024 px.

import { colorScheme, token, View } from "nsh";
import { corners } from "./materials";

/** The graphite of the tile: dark in both appearances, so the mark is stable. */
function tileFill(): string {
  return colorScheme() === "dark" ? token("popover") : `color-mix(in oklab, ${token("foreground")} 82%, ${token("background")})`;
}

/** The clear-glass pane: a bright film in light, a faint one on the dark tile. */
function paneFill(): string {
  return colorScheme() === "dark"
    ? `color-mix(in oklab, ${token("knob")} 12%, transparent)`
    : `color-mix(in oklab, ${token("knob")} 46%, transparent)`;
}

/** The inner pane: thicker, so it holds a little more light. */
function innerFill(): string {
  return colorScheme() === "dark"
    ? `color-mix(in oklab, ${token("knob")} 22%, transparent)`
    : `color-mix(in oklab, ${token("knob")} 68%, transparent)`;
}

/** A Solid Glass tile at any size: the brand mark of both layouts. */
export function GlassMark(props: { size?: number; testID?: string }) {
  const size = props.size ?? 28;
  const radius = Math.round(size * 0.26);
  const inset = Math.round(size * 0.235);
  const pane = size - inset * 2;
  const paneRadius = Math.max(2, Math.round(pane * 0.24));
  const innerInset = Math.max(2, Math.round(pane * 0.24));
  const inner = pane - innerInset * 2;
  const innerRadius = Math.max(1, Math.round(inner * 0.26));

  return (
    <View
      testID={props.testID}
      accessible={false}
      style={{
        width: size,
        height: size,
        ...corners(radius),
        backgroundColor: tileFill(),
        boxShadow: `inset 0 ${Math.max(1, Math.round(size * 0.03))}px 0 ${token("glass-rim")}, inset 0 0 0 1px ${token("glass-inner")}, 0 0 0 1px ${token("glass-edge")}, 0 1px 2px ${token("glass-contact")}`,
      }}
    >
      <View
        style={{
          position: "absolute",
          left: inset,
          top: inset,
          width: pane,
          height: pane,
          ...corners(paneRadius),
          backgroundColor: paneFill(),
          boxShadow: `inset 0 1px 0 ${token("glass-rim")}, inset 0 0 0 1px color-mix(in oklab, ${token("knob")} 30%, transparent), 0 1px 2px ${token("glass-shade")}`,
        }}
      >
        <View
          style={{
            position: "absolute",
            left: innerInset,
            top: innerInset,
            width: inner,
            height: inner,
            ...corners(innerRadius),
            backgroundColor: innerFill(),
            boxShadow: `inset 0 1px 0 ${token("knob")}, inset 0 -1px 0 ${token("glass-edge")}, 0 1px 2px ${token("glass-shade")}`,
          }}
        />
      </View>
    </View>
  );
}
