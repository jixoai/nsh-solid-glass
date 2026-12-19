import { Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { Icon } from "../sg/Icon";
import { Chip, Demo, Divider, Pane, Panel, Section } from "../sg/ui";
import { concentric } from "../sg/motion";
import { containerQuery } from "../sg/container";
import { corners, ink } from "../sg/materials";
import { PLATFORM_FACTS, platformFacts, documentedPlatforms, measuredPlatforms } from "./platform-facts";

const runtimeExports = ["Accordion", "Slider", "NumberInput", "Toggle", "Toolbar", "Select", "Tree", "RichEditor", "Combobox", "DatePicker", "ColorPicker", "OtpInput"];

const survives: TranslationKey[] = [
  "platform.survives.rim",
  "platform.survives.thickness",
  "platform.survives.grey",
  "platform.survives.state",
  "platform.survives.gradients",
  "platform.survives.chrome",
];

const needsFallback: TranslationKey[] = [
  "platform.fallback.blur",
  "platform.fallback.blend",
  "platform.fallback.corners",
  "platform.fallback.float",
];

const mono = { fontFamily: "monospace", fontSize: 12 };

export function PlatformPage() {
  const q = containerQuery();
  const stacked = () => q.narrow(700);
  const stackEvidence = () => q.narrow(420);
  return (
    <View style={{ gap: 26 }} onLayout={q.onLayout}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>{t("platform.title")}</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>{t("platform.intro")}</Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", paddingTop: 2 }}>
          <Chip label={t("platform.chips.targets", { count: PLATFORM_FACTS.length })} tone="default" />
          <Chip label={t("platform.chips.measured", { list: measuredPlatforms.join(" + ") })} tone="secondary" />
          <Chip label={t("platform.chips.documented")} tone="outline" />
        </View>
      </View>

      <Section title={t("platform.matrix.title")} detail={t("platform.matrix.detail")}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          <Each of={platformFacts()}>
            {(fact) => (
              <View
                style={{
                  flexBasis: stacked() ? "100%" : "48%",
                  flexGrow: 1,
                  minWidth: stacked() ? 0 : 320,
                  ...(fact().scope === "embed" ? { backgroundColor: token("popover"), ...corners(14), boxShadow: `0 0 0 1px ${token("popover-edge")}, 0 10px 26px -18px ${token("glass-shade")}` } : {}),
                  padding: 4,
                }}
              >
                <Panel style={{ padding: 16, gap: 8, ...(fact().scope === "embed" ? { ...corners(concentric(14, 4)) } : {}) }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                    <Text style={{ fontSize: 14, fontWeight: "600", color: token("foreground") }}>{fact().name}</Text>
                    <View style={{ flex: 1 }} />
                    <Chip label={fact().status === "measured" ? t("platform.status.measured") : t("platform.status.documented")} tone={fact().status === "measured" ? "default" : "outline"} />
                    <Chip label={fact().scope === "embed" ? t("platform.scope.embed") : t("platform.scope.app")} tone="secondary" />
                  </View>
                  <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                    <Chip label={fact().blur} tone={fact().blurTone} />
                    <Chip label={fact().corners} tone="secondary" />
                  </View>
                  <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{fact().blurDetail}</Text>
                  <Divider />
                  <View style={{ gap: 4 }}>
                    <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}><Text style={{ fontWeight: "600", color: token("foreground") }}>{t("platform.labels.window")}</Text> · {fact().chrome}</Text>
                    <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}><Text style={{ fontWeight: "600", color: token("foreground") }}>{t("platform.labels.safeAreas")}</Text> · {fact().safe}</Text>
                    <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}><Text style={{ fontWeight: "600", color: token("foreground") }}>{t("platform.labels.fallback")}</Text> · {fact().fallback}</Text>
                  </View>
                  <View
                    testID={`platform-evidence-${fact().id}`}
                    style={{
                      flexDirection: stackEvidence() ? "column" : "row",
                      alignItems: stackEvidence() ? "flex-start" : "center",
                      gap: 6,
                      paddingTop: 2,
                      flexWrap: stackEvidence() ? "nowrap" : "wrap",
                    }}
                  >
                    <Text testID={`platform-evidence-${fact().id}-text`} style={{ ...(stackEvidence() ? {} : { flex: 1 }), minWidth: 0, fontSize: 10.5, color: token("muted-foreground") }}>{fact().evidence}</Text>
                    <Text style={{ fontSize: 10.5, fontWeight: "600", color: fact().status === "measured" ? token("success") : token("muted-foreground") }}>{fact().verdict}</Text>
                  </View>
                </Panel>
              </View>
            )}
          </Each>
        </View>
      </Section>

      <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
        <Demo title={t("platform.survives.title")} detail={t("platform.survives.detail")} style={{ flex: 1, minWidth: stacked() ? 0 : 300 }}>
          <Each of={survives}>
            {(line) => (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ width: 16, height: 16, ...corners(5), alignItems: "center", justifyContent: "center", ...ink() }}>
                  <Icon name="check" size={10} stroke={3} tint={token("primary-foreground")} />
                </View>
                <Text style={{ flex: 1, fontSize: 12.5, color: token("muted-foreground") }}>{t(line())}</Text>
              </View>
            )}
          </Each>
        </Demo>
        <Demo title={t("platform.fallback.title")} detail={t("platform.fallback.detail")} style={{ flex: 1, minWidth: stacked() ? 0 : 300 }}>
          <Each of={needsFallback}>
            {(line) => (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ width: 16, height: 16, ...corners(5), alignItems: "center", justifyContent: "center", backgroundColor: token("destructive"), opacity: 0.85 }}>
                  <Icon name="x" size={10} stroke={3} tint={token("primary-foreground")} />
                </View>
                <Text style={{ flex: 1, fontSize: 12.5, color: token("muted-foreground") }}>{t(line())}</Text>
              </View>
            )}
          </Each>
        </Demo>
      </View>

      <Section title={t("platform.runtime.title")} detail={t("platform.runtime.detail")}>
        <Panel style={{ padding: 16, gap: 10 }}>
          <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>
            {t("platform.runtime.pre")}{" "}
            <Text style={mono}>nsh/base</Text>{" "}
            {t("platform.runtime.types")}
            <Text style={mono}>Dialog</Text>{t("platform.runtime.comma")}
            <Text style={mono}>Input</Text>{t("platform.runtime.comma")}
            <Text style={mono}>NavPage</Text>{t("platform.runtime.comma")}
            <Text style={mono}>NavStack</Text>
            {t("platform.runtime.afterList")}{" "}
            <Text style={mono}>AlertDialog</Text>
            {t("platform.runtime.afterModule")}
          </Text>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
            <Each of={runtimeExports}>{(name) => <Chip label={name()} tone="outline" />}</Each>
          </View>
          <Divider />
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("platform.runtime.footer")}</Text>
        </Panel>
      </Section>

      <Section title={t("platform.verification.title")} detail={t("platform.verification.detail")}>
        <Pane style={{ padding: 18, gap: 8 }}>
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("foreground") }}>{t("platform.verification.body")}</Text>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
            <Chip label={t("platform.verification.measured", { list: measuredPlatforms.join(" + ") })} tone="default" />
            <Chip label={t("platform.verification.documented", { list: documentedPlatforms.join(", ") })} tone="outline" />
            <Chip label={t("platform.verification.runtime")} tone="secondary" />
          </View>
        </Pane>
      </Section>

      <Section title={t("platform.recommendation.title")} detail={t("platform.recommendation.detail")}>
        <Pane style={{ padding: 18, gap: 8 }}>
          <Text style={{ fontSize: 13.5, lineHeight: 21, color: token("foreground") }}>{t("platform.recommendation.body")}</Text>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
            <Chip label={t("platform.recommendation.feasible")} tone="default" />
            <Chip label={t("platform.recommendation.platforms")} tone="secondary" />
            <Chip label={t("platform.recommendation.linux")} tone="outline" />
            <Chip label={t("platform.recommendation.shell")} tone="secondary" />
          </View>
        </Pane>
      </Section>
    </View>
  );
}
