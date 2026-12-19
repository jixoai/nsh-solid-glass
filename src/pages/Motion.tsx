import { signal, Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { BlurReveal, Button, Demo, FluidHighlight, MorphSwitch, NumberFlow, Pane, Section, corners, type FluidItem } from "../sg";
import { containerQuery } from "../sg/container";

/** Translate with percent parameters; the keys and their names are checked by nsh. */
const tr = (key: TranslationKey, params?: Record<string, string | number>) => t(key, (params ?? {}) as never);

const fluidItems = (): FluidItem[] => [
  { id: "daily", label: t("kit.motion.fluidDaily"), icon: "sunrise" },
  { id: "weekly", label: t("kit.motion.fluidWeekly"), icon: "calendar-days" },
  { id: "monthly", label: t("kit.motion.fluidMonthly"), icon: "clock" },
];

/** The motion vocabulary and the four motion components, split from the kit
 * at the Owner's request so timing can be inspected as a first-class primitive. */
export function MotionPage() {
  const q = containerQuery();
  const stacked = () => q.narrow(680);
  const demoStyle = () => ({ flexBasis: stacked() ? ("100%" as const) : ("45%" as const), flexGrow: 1, minWidth: 0 });
  const score = signal(41);
  const revealed = signal(true);
  const fluid = signal("weekly");
  const morph = signal(false);
  let revealTimer: ReturnType<typeof setTimeout> | undefined;
  const replayReveal = () => {
    revealed.set(false);
    if (revealTimer) clearTimeout(revealTimer);
    revealTimer = setTimeout(() => revealed.set(true), 80);
  };
  const selectedFluid = () => fluidItems().find((item) => item.id === fluid())?.label ?? "";

  return (
    <View style={{ gap: 26 }} onLayout={q.onLayout}>
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>{t("pages.motion.title")}</Text>
        <Text style={{ fontSize: 13.5, lineHeight: 21, color: token("muted-foreground"), maxWidth: 820 }}>{t("motion.intro")}</Text>
      </View>

      <Section title={t("motion.sectionTitle")} detail={t("motion.sectionDetail")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "stretch" }}>
          <Demo title={t("kit.motion.numberTitle")} detail={t("kit.motion.numberDetail")} style={demoStyle()}>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
              <NumberFlow value={score()} fontSize={34} testID="kit-number-flow" />
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("kit.motion.score")}</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Button size="sm" variant="secondary" icon="minus" accessibilityLabel={t("kit.motion.decrease")} onPress={() => score.set(score() - 1)} />
              <Button size="sm" variant="secondary" icon="plus" accessibilityLabel={t("kit.motion.increase")} onPress={() => score.set(score() + 1)} />
            </View>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.motion.numberNote")}</Text>
          </Demo>

          <Demo title={t("kit.motion.revealTitle")} detail={t("kit.motion.revealDetail")} style={demoStyle()}>
            <BlurReveal visible={revealed()} testID="kit-blur-reveal">
              <Pane style={{ padding: 14, gap: 4 }}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: token("card-foreground") }}>{t("kit.motion.revealHeading")}</Text>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.motion.revealBody")}</Text>
              </Pane>
            </BlurReveal>
            <Button size="sm" variant="secondary" icon="rotate-ccw" label={t("kit.motion.replay")} onPress={replayReveal} />
          </Demo>

          <Demo title={t("kit.motion.fluidTitle")} detail={t("kit.motion.fluidDetail")} style={demoStyle()}>
            <FluidHighlight items={fluidItems()} value={fluid()} onChange={fluid.set} accessibilityLabel={t("kit.motion.fluidLabel")} />
            <Text testID="kit-fluid-readout" style={{ fontSize: 11.5, color: token("muted-foreground") }}>{tr("kit.motion.fluidShown", { range: selectedFluid() })}</Text>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.motion.fluidNote")}</Text>
          </Demo>

          <Demo title={t("kit.motion.morphTitle")} detail={t("kit.motion.morphDetail")} style={demoStyle()}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <MorphSwitch checked={morph()} onChange={morph.set} accessibilityLabel={t("kit.motion.morphLabel")} onIcon="sun" offIcon="moon" testID="kit-morph" />
              <Text testID="kit-morph-readout" style={{ fontSize: 12.5, color: token("foreground") }}>{morph() ? t("kit.motion.morphOn") : t("kit.motion.morphOff")}</Text>
            </View>
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("kit.motion.morphNote")}</Text>
          </Demo>
        </View>
      </Section>
    </View>
  );
}
