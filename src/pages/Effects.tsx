import { signal, Text, token, View, type JSX, type ViewStyle } from "nsh";
import { t } from "nsh/i18n";
import { Aurora, BlurText, BorderBeam, CountUp, Particles, SpotlightCard } from "../sg/kit/effects";
import { Button, Chip, Pane, Section, corners } from "../sg";
import { containerQuery } from "../sg/container";

function EffectCard(props: { title: string; detail: string; note?: string; right?: JSX.Element; children?: JSX.Element; style?: ViewStyle }) {
  return (
    <Pane style={{ flexGrow: 1, padding: 16, gap: 12, ...(props.style ?? {}) }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>{props.title}</Text>
          <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{props.detail}</Text>
        </View>
        {props.right}
      </View>
      {props.children}
      {props.note ? <Text style={{ fontSize: 11, lineHeight: 17, color: token("muted-foreground") }}>{props.note}</Text> : null}
    </Pane>
  );
}

function AuroraCard(props: { style?: ViewStyle }): JSX.Element {
  const paused = signal(false);
  return (
    <EffectCard
      style={props.style}
      title={t("effects.aurora.title")}
      detail={t("effects.aurora.detail")}
      note={t("effects.aurora.note")}
      right={<Button label={paused() ? t("effects.resume") : t("effects.pause")} variant="secondary" size="sm" onPress={() => paused.set(!paused())} />}
    >
      <View style={{ height: 180, width: "100%", ...corners(14), overflow: "hidden", backgroundColor: token("background") }}>
        <Aurora style={{ flex: 1 }} paused={paused()} testID="effects-aurora" />
      </View>
    </EffectCard>
  );
}

function ParticlesCard(props: { style?: ViewStyle }): JSX.Element {
  const paused = signal(false);
  const count = signal(56);
  return (
    <EffectCard
      style={props.style}
      title={t("effects.particles.title")}
      detail={t("effects.particles.detail")}
      note={t("effects.particles.note")}
      right={<Button label={paused() ? t("effects.resume") : t("effects.pause")} variant="secondary" size="sm" onPress={() => paused.set(!paused())} />}
    >
      <View style={{ height: 180, width: "100%", ...corners(14), overflow: "hidden", backgroundColor: token("field") }}>
        <Particles style={{ flex: 1 }} count={count()} paused={paused()} testID="effects-particles" />
      </View>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <Button label={t("effects.particles.fewer")} variant="outline" size="sm" onPress={() => count.set(Math.max(12, count() - 12))} />
        <Chip label={String(count())} tone="secondary" />
        <Button label={t("effects.particles.more")} variant="outline" size="sm" onPress={() => count.set(Math.min(120, count() + 12))} />
      </View>
    </EffectCard>
  );
}

function BeamCard(props: { style?: ViewStyle }): JSX.Element {
  const paused = signal(false);
  return (
    <EffectCard
      style={props.style}
      title={t("effects.beam.title")}
      detail={t("effects.beam.detail")}
      right={<Button label={paused() ? t("effects.resume") : t("effects.pause")} variant="secondary" size="sm" onPress={() => paused.set(!paused())} />}
    >
      <BorderBeam radius={14} paused={paused()} testID="effects-beam">
        <View style={{ paddingHorizontal: 18, paddingVertical: 20, gap: 4 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: token("foreground") }}>{t("effects.beam.frame")}</Text>
          <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{t("effects.beam.detail")}</Text>
        </View>
      </BorderBeam>
    </EffectCard>
  );
}

function CountCard(props: { style?: ViewStyle }): JSX.Element {
  const value = signal(1240);
  return (
    <EffectCard style={props.style} title={t("effects.count.title")} detail={t("effects.count.detail")} note={t("effects.count.note", { value: String(value()) })}>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 10 }}>
        <Text style={{ fontSize: 13, color: token("muted-foreground") }}>{t("effects.count.label")}</Text>
        <CountUp value={value()} separator="," style={{ fontSize: 38, fontWeight: "700", color: token("foreground") }} testID="effects-count" />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button label={t("effects.count.add")} variant="secondary" size="sm" onPress={() => value.set(value() + 137)} />
        <Button label={t("effects.count.reset")} variant="ghost" size="sm" onPress={() => value.set(1240)} />
      </View>
    </EffectCard>
  );
}

function BlurCard(props: { style?: ViewStyle }): JSX.Element {
  const replay = signal(0);
  return (
    <EffectCard
      style={props.style}
      title={t("effects.blur.title")}
      detail={t("effects.blur.detail")}
      right={<Button label={t("effects.replay")} variant="secondary" size="sm" icon="rotate-ccw" onPress={() => replay.set(replay() + 1)} />}
    >
      <View style={{ minHeight: 74, justifyContent: "center" }}>
        <BlurText text={t("effects.blur.text")} replayKey={replay()} testID="effects-blur-text" textStyle={{ fontSize: 20, lineHeight: 28, fontWeight: "650", color: token("foreground") }} />
      </View>
    </EffectCard>
  );
}

function SpotlightPanel(props: { style?: ViewStyle }): JSX.Element {
  return (
    <EffectCard style={props.style} title={t("effects.spotlight.title")} detail={t("effects.spotlight.detail")} note={t("effects.spotlight.note")}>
      <SpotlightCard style={{ width: "100%" }} testID="effects-spotlight">
        <View style={{ padding: 22, gap: 5 }}>
          <Text style={{ fontSize: 15, fontWeight: "600", color: token("foreground") }}>{t("effects.spotlight.cardTitle")}</Text>
          <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t("effects.spotlight.body")}</Text>
        </View>
      </SpotlightCard>
    </EffectCard>
  );
}

export function EffectsPage() {
  const q = containerQuery();
  const narrow = () => q.narrow(760);
  const cardStyle = (): ViewStyle => ({ flexBasis: narrow() ? "100%" : "46%", minWidth: narrow() ? 0 : 300 });
  return (
    <View style={{ gap: 22 }} onLayout={q.onLayout}>
      <View style={{ gap: 10 }}>
        <Text style={{ fontSize: 34, fontWeight: "800", letterSpacing: -0.8, color: token("foreground") }}>{t("effects.title")}</Text>
        <Text style={{ fontSize: 15, lineHeight: 23, color: token("muted-foreground"), maxWidth: 840 }}>{t("effects.intro")}</Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Chip label={t("effects.chips.runtime")} tone="outline" />
          <Chip label={t("effects.chips.canvas")} tone="secondary" />
          <Chip label={t("effects.chips.shader")} tone="secondary" />
          <Chip label={t("effects.chips.fallback")} tone="secondary" />
        </View>
      </View>

      <Section title={t("effects.sectionTitle")} detail={t("effects.attribution")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "stretch" }}>
          <AuroraCard style={cardStyle()} />
          <ParticlesCard style={cardStyle()} />
          <BeamCard style={cardStyle()} />
          <CountCard style={cardStyle()} />
          <BlurCard style={cardStyle()} />
          <SpotlightPanel style={cardStyle()} />
        </View>
      </Section>

      <Text style={{ fontSize: 11.5, lineHeight: 18, color: token("muted-foreground") }}>{t("effects.footer")}</Text>
    </View>
  );
}
