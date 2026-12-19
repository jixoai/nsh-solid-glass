import { colorScheme, setColorScheme, signal, Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { Icon } from "../../sg/Icon";
import { GlassField, GlassRadio, GlassRadioGroup, GlassSwitch } from "../../sg/controls";
import { Btn, Chip, Divider, Dot, Pane, Panel, Row, Section } from "../../sg/ui";
import { containerQuery } from "../../sg/container";

const channels: [string, TranslationKey, TranslationKey][] = [
  ["stable", "showcase.settings.stable", "showcase.settings.stableDetail"],
  ["beta", "showcase.settings.beta", "showcase.settings.betaDetail"],
  ["nightly", "showcase.settings.nightly", "showcase.settings.nightlyDetail"],
];

export function SettingsPage() {
  const q = containerQuery();
  const stacked = () => q.narrow(800);
  const autostart = signal(true);
  const minimized = signal(true);
  const telemetry = signal(false);
  const channel = signal("stable");
  const root = signal("~/Library/Application Support/SolidGlass/app");
  const saved = signal(false);

  return (
    <View style={{ gap: 16 }} onLayout={q.onLayout}>
      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 24, fontWeight: "750", letterSpacing: -0.4, color: token("foreground") }}>{t("showcase.settings.title")}</Text>
        <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{t("showcase.settings.subtitle")}</Text>
      </View>

      <View style={{ flexDirection: "row", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
        <View style={{ flex: 1, minWidth: stacked() ? 0 : 420, ...(stacked() ? { flexBasis: "100%" } : {}), gap: 14 }}>
          <Pane style={{ padding: 18, gap: 4 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 6 }}>
              <Icon name="sun" size={16} tint={token("foreground")} />
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>{t("showcase.settings.appearance")}</Text>
              <View style={{ flex: 1 }} />
              <Chip label={colorScheme() === "dark" ? t("shell.dark") : t("shell.light")} tone="outline" />
            </View>
            <Row first label={t("showcase.settings.followSystem")} detail={t("showcase.settings.followSystemDetail")}>
              <Btn
                kind="secondary"
                size="sm"
                label={colorScheme() === "dark" ? t("showcase.settings.switchToLight") : t("showcase.settings.switchToDark")}
                onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")}
              />
            </Row>
            <Row label={t("showcase.settings.material")} detail={t("showcase.settings.materialDetail")}>
              <Chip label={t("showcase.settings.materialChip")} />
            </Row>
          </Pane>

          <Pane style={{ padding: 18, gap: 4 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 6 }}>
              <Icon name="sunrise" size={16} tint={token("foreground")} />
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>{t("showcase.settings.startup")}</Text>
            </View>
            <GlassSwitch label={t("showcase.settings.launchAtLogin")} detail={t("showcase.settings.launchAtLoginDetail")} checked={autostart()} onChange={autostart.set} first />
            <GlassSwitch label={t("showcase.settings.launchMinimized")} detail={t("showcase.settings.launchMinimizedDetail")} checked={minimized()} onChange={minimized.set} />
          </Pane>

          <Pane style={{ padding: 18, gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Icon name="refresh-cw" size={16} tint={token("foreground")} />
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>{t("showcase.settings.updateChannel")}</Text>
            </View>
            <GlassRadioGroup accessibilityLabel={t("showcase.settings.updateChannel")}>
              <Each of={channels}>
                {(row) => (
                  <GlassRadio
                    label={t(row()[1])}
                    detail={t(row()[2])}
                    checked={channel() === row()[0]}
                    onChange={() => channel.set(row()[0])}
                  />
                )}
              </Each>
            </GlassRadioGroup>
            <Divider />
            <GlassSwitch
              label={t("showcase.settings.telemetry")}
              detail={t("showcase.settings.telemetryDetail")}
              checked={telemetry()}
              onChange={telemetry.set}
              first
            />
          </Pane>
        </View>

        <View style={{ width: stacked() ? "100%" : 360, minWidth: 0, gap: 14 }}>
          <Panel style={{ padding: 18, gap: 10 }}>
            <Text style={{ fontSize: 15, fontWeight: "600", color: token("foreground") }}>{t("showcase.settings.dataRoot")}</Text>
            <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>{t("showcase.settings.dataRootDetail")}</Text>
            <GlassField value={root()} onChange={(v) => root.set(v)} placeholder={t("showcase.settings.dataRootPlaceholder")} icon="folder-input" accessibilityLabel={t("showcase.settings.dataRoot")} />
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              <Btn kind="secondary" size="sm" label={t("showcase.settings.chooseFolder")} icon="folder-input" />
              <Btn kind="ghost" size="sm" label={t("showcase.settings.revealInFinder")} icon="external-link" />
            </View>
          </Panel>

          <Panel style={{ padding: 18, gap: 10 }}>
            <Text style={{ fontSize: 15, fontWeight: "600", color: token("foreground") }}>{t("showcase.settings.diagnostics")}</Text>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("showcase.settings.appVersion")}</Text>
              <Text style={{ fontSize: 12, color: token("foreground") }}>0.1.12</Text>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("showcase.settings.runtimePlatform")}</Text>
              <Text style={{ fontSize: 12, color: token("foreground") }}>{t("showcase.settings.platformValue")}</Text>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("showcase.settings.catalogSync")}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Dot tone="ok" />
                <Text style={{ fontSize: 12, color: token("foreground") }}>{t("showcase.settings.justNow")}</Text>
              </View>
            </View>
            <Divider />
            <Btn kind="secondary" size="sm" label={t("showcase.settings.openLogs")} icon="file-text" />
            <Btn kind="ghost" size="sm" label={t("showcase.settings.exportDiagnostics")} icon="upload" />
          </Panel>

          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            <Btn kind="primary" label={saved() ? t("showcase.settings.saved") : t("showcase.settings.save")} icon="check" onPress={() => saved.set(true)} />
            <Btn kind="ghost" label={t("showcase.settings.reset")} onPress={() => saved.set(false)} />
          </View>
        </View>
      </View>

      <Section title={t("showcase.settings.sectionTitle")} detail={t("showcase.settings.sectionDetail")}>
        <Panel style={{ padding: 14, flexDirection: "row", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <Chip label={t("showcase.detail.material.panel")} tone="outline" />
          <Text style={{ flex: 1, minWidth: 0, fontSize: 12, color: token("muted-foreground") }}>{t("showcase.settings.sectionNote")}</Text>
        </Panel>
      </Section>
    </View>
  );
}
