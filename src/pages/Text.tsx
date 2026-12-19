import { Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { Chip, Demo, Divider, Pane, Panel, Section } from "../sg/ui";
import { corners, toneInk } from "../sg/materials";
import { containerQuery } from "../sg/container";

type ScaleRow = {
  label: TranslationKey;
  sample: TranslationKey;
  size: number;
  weight: "450" | "600" | "650" | "750" | "800";
  tracking: number;
  meta: string;
};

const scale: ScaleRow[] = [
  { label: "text.scale.display", sample: "text.scale.sampleDisplay", size: 34, weight: "800", tracking: -0.8, meta: "800 · tracking -0.8" },
  { label: "text.scale.pageTitle", sample: "text.scale.samplePageTitle", size: 24, weight: "750", tracking: -0.4, meta: "750 · tracking -0.4" },
  { label: "text.scale.section", sample: "text.scale.sampleSection", size: 18, weight: "650", tracking: 0, meta: "650" },
  { label: "text.scale.cardTitle", sample: "text.scale.sampleCardTitle", size: 15, weight: "600", tracking: 0, meta: "600" },
  { label: "text.scale.body", sample: "text.scale.sampleBody", size: 13.5, weight: "450", tracking: 0, meta: "450 · line 20" },
  { label: "text.scale.caption", sample: "text.scale.sampleCaption", size: 11.5, weight: "450", tracking: 0, meta: "450" },
];

export function TextPage() {
  const q = containerQuery();
  const narrow = () => q.narrow(520);
  return (
    <View style={{ gap: 26 }} onLayout={q.onLayout}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>{t("text.title")}</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>{t("text.intro")}</Text>
      </View>

      <Section title={t("text.scale.title")} detail={t("text.scale.detail")}>
        <Pane style={{ padding: 20, gap: 14 }}>
          <Each of={scale}>
            {(row) => (
              <View style={{ flexDirection: narrow() ? "column" : "row", alignItems: narrow() ? "flex-start" : "baseline", gap: narrow() ? 2 : 16 }}>
                <Text style={{ width: narrow() ? "auto" : 110, fontSize: 11.5, color: token("muted-foreground") }}>{t(row().label)}</Text>
                <Text style={{ flex: narrow() ? undefined : 1, fontSize: row().size, fontWeight: row().weight, letterSpacing: row().tracking, color: token("foreground") }}>{t(row().sample)}</Text>
                <Text style={{ width: narrow() ? "auto" : 130, fontSize: 10.5, color: token("muted-foreground") }}>{row().meta}</Text>
              </View>
            )}
          </Each>
        </Pane>
      </Section>

      <Section title={t("text.colours.title")} detail={t("text.colours.detail")}>
        <View style={{ flexDirection: "row", gap: 14, flexWrap: "wrap" }}>
          <Demo title={t("text.colours.foreground")} detail={t("text.colours.foregroundDetail")} style={{ flexBasis: narrow() ? "100%" : "30%", flexGrow: 1 }}>
            <Text style={{ fontSize: 14, color: token("foreground") }}>{t("text.colours.primary")}</Text>
            <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("text.colours.secondary")}</Text>
            <Text style={{ fontSize: 12, color: token("link") }}>{t("text.colours.links")}</Text>
          </Demo>
          <Demo title={t("text.colours.semantic")} detail={t("text.colours.semanticDetail")} style={{ flexBasis: narrow() ? "100%" : "30%", flexGrow: 1 }}>
            <Text style={{ fontSize: 13, color: token("success") }}>{t("text.colours.success")}</Text>
            <Text style={{ fontSize: 13, color: token("status-interrupted") }}>{t("text.colours.warning")}</Text>
            <Text style={{ fontSize: 13, color: token("destructive") }}>{t("text.colours.destructive")}</Text>
          </Demo>
          <Demo title={t("text.colours.brand")} detail={t("text.colours.brandDetail")} style={{ flexBasis: narrow() ? "100%" : "30%", flexGrow: 1 }}>
            <Text style={{ fontSize: 13, color: toneInk("brand") }}>{t("text.colours.brandLabel")}</Text>
            <View style={{ backgroundColor: token("brand-muted"), ...corners(6), paddingHorizontal: 8, paddingVertical: 4, alignSelf: "flex-start" }}>
              <Text style={{ fontSize: 12, color: toneInk("brand") }}>{t("text.colours.brandChip")}</Text>
            </View>
          </Demo>
        </View>
      </Section>

      <Section title={t("text.truncation.title")} detail={t("text.truncation.detail")}>
        <Panel style={{ padding: 18, gap: 10 }}>
          <Text style={{ fontSize: 13, color: token("foreground"), numberOfLines: 1, textOverflow: "ellipsis" }}>{t("text.truncation.oneLine")}</Text>
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground"), numberOfLines: 2, textOverflow: "ellipsis" }}>{t("text.truncation.twoLine")}</Text>
          <Divider />
          <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{t("text.truncation.mixed")}</Text>
        </Panel>
      </Section>

      <Section title={t("text.code.title")} detail={t("text.code.detail")}>
        <Pane style={{ padding: 16, gap: 6 }}>
          <Text style={{ fontFamily: "monospace", fontSize: 12, lineHeight: 19, color: token("muted-foreground") }}>
            {"const pane = () => ({\n  backgroundColor: token(\"card\"),\n  backdropFilter: \"blur(26px) saturate(180%)\",\n  boxShadow: `inset 0 1px 0 ${token(\"glass-rim\")}, 0 0 0 1px ${token(\"glass-edge\")}`,\n});"}
          </Text>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <Chip label={t("text.code.chipMono")} tone="outline" />
            <Chip label={t("text.code.chipToken")} />
          </View>
        </Pane>
      </Section>
    </View>
  );
}
