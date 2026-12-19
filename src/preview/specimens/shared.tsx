// Shared plumbing for the live specimens: one renderer per catalog entry, a
// live readout under each bay, and the glass trigger that anchored overlays use.
//
// Renderers read `variantId` / `state` once at mount; the panel remounts the
// selected renderer when the scenario changes, so a renderer owns its signals
// from there.

import { type JSX, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { Icon, type IconName } from "../../sg/Icon";
import { control, corners, hovered, pressed } from "../../sg/materials";
import { MOTION, motion } from "../../sg/motion";
import type { PreviewStateId } from "../manifest";

export type PreviewRendererProps = {
  readonly variantId: string;
  readonly state: PreviewStateId;
};

export type PreviewRenderer = (props: PreviewRendererProps) => JSX.Element;

/** A one-line live readout under a specimen, so an interaction is visible. */
export function LiveNote(props: { text: string; tone?: "muted" | "ok" | "bad" }) {
  const tone = props.tone ?? "muted";
  const color = () => (tone === "bad" ? token("destructive") : token("muted-foreground"));
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View
        style={{
          width: 7,
          height: 7,
          ...corners(999),
          backgroundColor: tone === "bad" ? token("destructive") : tone === "ok" ? token("success") : token("muted-foreground"),
        }}
      />
      <Text style={{ fontSize: 11.5, lineHeight: 17, color: color() }}>{props.text}</Text>
    </View>
  );
}

/** The error line under a field: a destructive icon and the reason. */
export function ErrorLine(props: { text: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Icon name="circle-x" size={12} tint={token("destructive")} />
      <Text style={{ flex: 1, fontSize: 11.5, color: token("destructive") }}>{props.text}</Text>
    </View>
  );
}

/** A clear-glass press target for overlay triggers (a Popover attaches to it). */
export function Trigger(props: { label: string; icon?: IconName; testID?: string; onPress?: () => void; disabled?: boolean }) {
  return (
    <View
      role="button"
      focusable={!props.disabled}
      testID={props.testID}
      accessibilityLabel={props.label}
      accessibilityState={{ disabled: props.disabled }}
      onPress={props.disabled ? undefined : props.onPress}
      hoverStyle={props.disabled ? undefined : hovered()}
      activeStyle={props.disabled ? undefined : pressed}
      style={{
        ...control(),
        alignSelf: "flex-start",
        height: 34,
        paddingHorizontal: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 7,
        opacity: props.disabled ? 0.45 : 1,
        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow"),
      }}
    >
      <Icon name={props.icon ?? "settings"} size={15} tint={token("foreground")} />
      <Text style={{ fontSize: 13, fontWeight: "500", color: token("foreground") }}>{props.label}</Text>
    </View>
  );
}

/** A block-level note row used by composite specimens. */
export function SpecimenColumn(props: { children?: JSX.Element; gap?: number }) {
  return <View style={{ gap: props.gap ?? 12, alignItems: "stretch" }}>{props.children}</View>;
}

/** The common "disabled" note; a renderer can pass a more specific one. */
export function disabledNote(): string {
  return t("catalog.spec.common.disabled");
}

/** The common "live" note. */
export function liveNote(): string {
  return t("catalog.spec.common.live");
}
