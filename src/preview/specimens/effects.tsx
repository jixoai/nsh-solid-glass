// Effects specimens: the ReactBits-inspired cross-platform effects kit.

import { type JSX, signal, Text, token, View } from "nsh";
import { t } from "nsh/i18n";
import { Aurora, BlurText, BorderBeam, CountUp, Particles, SpotlightCard } from "../../sg/kit/effects";
import { Btn } from "../../sg/ui";
import { LiveNote, type PreviewRenderer } from "./shared";

function AuroraSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <View style={{ height: 132, width: "100%" }}>
        <Aurora style={{ flex: 1 }} testID="preview-aurora" />
      </View>
      <LiveNote text={t("catalog.spec.effects.auroraNote")} />
    </View>
  );
}

function ParticlesSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <View style={{ height: 140, width: "100%", backgroundColor: token("field") }}>
        <Particles style={{ flex: 1 }} testID="preview-particles" />
      </View>
      <LiveNote text={t("catalog.spec.effects.particlesNote")} />
    </View>
  );
}

function BorderBeamSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <BorderBeam radius={14} testID="preview-border-beam">
        <View style={{ paddingHorizontal: 16, paddingVertical: 14 }}>
          <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{t("catalog.spec.effects.beamFrame")}</Text>
        </View>
      </BorderBeam>
      <LiveNote text={t("catalog.spec.effects.beamNote")} />
    </View>
  );
}

function CountUpSpecimen(): JSX.Element {
  const value = signal(1200);
  return (
    <View style={{ gap: 10, alignItems: "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
        <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("catalog.spec.effects.countLabel")}</Text>
        <CountUp value={value()} separator="," style={{ fontSize: 30, fontWeight: "700", color: token("foreground") }} testID="preview-count-up" />
      </View>
      <Btn label={t("catalog.spec.effects.countButton")} kind="secondary" size="sm" onPress={() => value.set(value() + 137)} />
      <LiveNote text={t("catalog.spec.effects.countNote", { value: String(value()) })} />
    </View>
  );
}

function BlurTextSpecimen(): JSX.Element {
  const replay = signal(0);
  return (
    <View style={{ gap: 10, alignItems: "flex-start" }}>
      <BlurText text={t("catalog.spec.effects.blurTextText")} replayKey={replay()} testID="preview-blur-text" />
      <Btn label={t("catalog.spec.blurReveal.reveal")} kind="secondary" size="sm" onPress={() => replay.set(replay() + 1)} />
    </View>
  );
}

function SpotlightCardSpecimen(): JSX.Element {
  return (
    <View style={{ gap: 10, width: "100%" }}>
      <SpotlightCard style={{ width: "100%" }} testID="preview-spotlight-card">
        <View style={{ padding: 16, gap: 4 }}>
          <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{t("catalog.spec.effects.spotlightTitle")}</Text>
          <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{t("catalog.spec.effects.spotlightBody")}</Text>
        </View>
      </SpotlightCard>
      <LiveNote text={t("catalog.spec.effects.spotlightNote")} />
    </View>
  );
}

export const effectsRenderers: Readonly<Record<string, PreviewRenderer>> = {
  Aurora: AuroraSpecimen,
  Particles: ParticlesSpecimen,
  BorderBeam: BorderBeamSpecimen,
  CountUp: CountUpSpecimen,
  BlurText: BlurTextSpecimen,
  SpotlightCard: SpotlightCardSpecimen,
};
