// Motion specimens: the SmoothUI-inspired components in the kit.

import { type JSX, signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { BlurReveal, FluidHighlight, MorphSwitch, NumberFlow, type FluidItem } from "../../sg/kit/motion-extras";
import { Btn, Chip } from "../../sg/ui";
import { LiveNote, type PreviewRenderer, type PreviewRendererProps } from "./shared";

function NumberFlowSpecimen(): JSX.Element {
  const value = signal(1280);
  return (
    <View style={{ gap: 14, alignItems: "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 10 }}>
        <NumberFlow value={value()} prefix="$" suffix=" USD" fontSize={34} fontWeight="bold" testID="preview-number-flow" />
        <Chip label={t("catalog.spec.numberFlow.label")} tone="secondary" />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Btn label={t("catalog.spec.numberFlow.increment")} kind="secondary" size="sm" onPress={() => value.set(value() + 137)} />
        <Btn label={t("preview.spec.progress.reset")} kind="ghost" size="sm" onPress={() => value.set(1280)} />
      </View>
      <LiveNote text={t("catalog.spec.numberFlow.note")} />
    </View>
  );
}

function BlurRevealSpecimen(): JSX.Element {
  const visible = signal(true);
  return (
    <View style={{ gap: 14, alignItems: "flex-start" }}>
      <BlurReveal visible={visible()} testID="preview-blur-reveal">
        <View style={{ padding: 14, backgroundColor: token("glass-state"), minWidth: 280 }}>
          <Text style={{ fontSize: 13.5, lineHeight: 20, color: token("foreground") }}>{t("catalog.spec.blurReveal.content")}</Text>
        </View>
      </BlurReveal>
      <Btn label={t("catalog.spec.blurReveal.reveal")} kind="secondary" size="sm" onPress={() => visible.set(!visible())} />
      <LiveNote text={t("catalog.spec.blurReveal.note", { value: visible() ? t("catalog.spec.blurReveal.yes") : t("catalog.spec.blurReveal.no") })} />
    </View>
  );
}

type FluidOption = { readonly id: string; readonly key: "catalog.spec.fluidHighlight.alpha" | "catalog.spec.fluidHighlight.beta" | "catalog.spec.fluidHighlight.gamma"; readonly icon: "star" | "circle-check" | "info" };

const fluidOptions: readonly FluidOption[] = [
  { id: "alpha", key: "catalog.spec.fluidHighlight.alpha", icon: "star" },
  { id: "beta", key: "catalog.spec.fluidHighlight.beta", icon: "circle-check" },
  { id: "gamma", key: "catalog.spec.fluidHighlight.gamma", icon: "info" },
];

function FluidHighlightSpecimen(props: PreviewRendererProps): JSX.Element {
  const picked = signal("alpha");
  const items: FluidItem[] = fluidOptions.map((option) => ({ id: option.id, label: t(option.key), icon: option.icon }));
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <FluidHighlight
        items={items}
        value={picked()}
        onChange={(id) => picked.set(id)}
        orientation={props.variantId === "vertical" ? "vertical" : "horizontal"}
        accessibilityLabel={t("catalog.entry.FluidHighlight.name")}
        testID="preview-fluid-highlight"
      />
      <LiveNote text={t("catalog.spec.fluidHighlight.note", { value: picked() })} />
    </View>
  );
}

function MorphSwitchSpecimen(props: PreviewRendererProps): JSX.Element {
  const checked = signal(props.variantId === "on");
  const disabled = props.state === "disabled";
  return (
    <View style={{ gap: 12, alignItems: "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Text style={{ fontSize: 13.5, color: token("foreground") }}>{t("catalog.spec.morphSwitch.label")}</Text>
        <MorphSwitch
          checked={checked()}
          onChange={(next) => checked.set(next)}
          accessibilityLabel={t("catalog.spec.morphSwitch.label")}
          onIcon="moon"
          offIcon="sun"
          disabled={disabled}
          testID="preview-morph-switch"
        />
        <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{checked() ? t("catalog.spec.morphSwitch.on") : t("catalog.spec.morphSwitch.off")}</Text>
      </View>
      <LiveNote text={disabled ? t("catalog.spec.common.disabled") : t("catalog.spec.morphSwitch.note", { value: checked() ? t("catalog.spec.morphSwitch.on") : t("catalog.spec.morphSwitch.off") })} />
    </View>
  );
}

export const motionRenderers: Readonly<Record<string, PreviewRenderer>> = {
  NumberFlow: NumberFlowSpecimen,
  BlurReveal: BlurRevealSpecimen,
  FluidHighlight: FluidHighlightSpecimen,
  MorphSwitch: MorphSwitchSpecimen,
};
