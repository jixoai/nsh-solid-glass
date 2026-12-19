import { signal, Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { Tab, Tabs } from "nsh/base";
import { Icon } from "../../sg/Icon";
import { GlassProgress } from "../../sg/controls";
import { Btn, Chip, Divider, Dot, Pane, Panel, Section } from "../../sg/ui";
import { control, corners, hovered, ink, pressed, R, selected } from "../../sg/materials";
import { MOTION, motion } from "../../sg/motion";
import { containerQuery } from "../../sg/container";
import { componentList, kindLabel } from "./data";

const changelog: [string, TranslationKey][] = [
  ["2.0.0", "showcase.detail.changelog.c200"],
  ["1.9.0", "showcase.detail.changelog.c190"],
  ["1.8.2", "showcase.detail.changelog.c182"],
];

const infoRows: [TranslationKey, string, TranslationKey?, boolean?][] = [
  ["showcase.detail.info.installLocation", "~/Library/Application Support/SolidGlass/Omni", undefined, true],
  ["showcase.detail.info.channel", "", "showcase.detail.info.channelValue"],
  ["showcase.detail.info.arch", "Apple Silicon / x86_64 / Windows x64"],
  ["showcase.detail.info.deps", "", "showcase.detail.info.depsValue"],
];

const permissionRows: [TranslationKey, TranslationKey][] = [
  ["showcase.detail.permissions.microphone", "showcase.detail.permissions.microphoneDetail"],
  ["showcase.detail.permissions.screen", "showcase.detail.permissions.screenDetail"],
  ["showcase.detail.permissions.network", "showcase.detail.permissions.networkDetail"],
  ["showcase.detail.permissions.files", "showcase.detail.permissions.filesDetail"],
];

export function DetailPage() {
  const q = containerQuery();
  const stacked = () => q.narrow(800);
  const infoStack = () => q.narrow(420);
  const item = () => componentList()[1];
  const tab = signal("overview");
  const phase = signal<"idle" | "downloading" | "verifying" | "done">("idle");
  const progress = signal(0);

  const update = () => {
    if (phase() === "downloading") return;
    phase.set("downloading");
    progress.set(18);
    setTimeout(() => progress.set(72), 400);
    setTimeout(() => {
      progress.set(100);
      phase.set("verifying");
    }, 850);
    setTimeout(() => phase.set("done"), 1500);
  };

  return (
    <View style={{ gap: 16 }} onLayout={q.onLayout}>
      {/* Breadcrumb. */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
        <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("showcase.detail.crumbStore")}</Text>
        <Icon name="chevron-right" size={12} tint={token("muted-foreground")} />
        <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("showcase.detail.crumbDesktop")}</Text>
        <Icon name="chevron-right" size={12} tint={token("muted-foreground")} />
        <Text style={{ fontSize: 12, color: token("foreground") }}>{item().name}</Text>
      </View>

      <View style={{ flexDirection: stacked() ? "column" : "row", gap: 16, alignItems: stacked() ? "stretch" : "flex-start" }}>
        <View style={{ flex: 1, minWidth: 0, gap: 14 }}>
          <Pane style={{ padding: 20, gap: 14 }}>
            <View style={{ flexDirection: stacked() ? "column" : "row", alignItems: stacked() ? "stretch" : "center", gap: 14, flexWrap: "wrap" }}>
              <View style={{ ...control(), width: 62, height: 62, ...corners(16), alignItems: "center", justifyContent: "center" }}>
                <Icon name={item().icon} size={28} tint={token("foreground")} />
              </View>
              <View style={{ flex: stacked() ? undefined : 1, minWidth: 0, gap: 4 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <Text style={{ fontSize: 24, fontWeight: "750", letterSpacing: -0.4, color: token("card-foreground") }}>{item().name}</Text>
                  <Chip label={kindLabel(item().kind)} tone="outline" />
                  <Chip label={t("showcase.common.signed")} tone="secondary" />
                </View>
                <Text style={{ fontSize: 12.5, color: token("muted-foreground") }}>{item().publisher} · {item().size} · {item().categories.join(" / ")}</Text>
              </View>
              <View style={{ alignItems: stacked() ? "flex-start" : "flex-end", gap: 3 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <Dot tone="ok" />
                  <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("showcase.common.installed", { version: item().version })}</Text>
                </View>
                <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("showcase.store.latest", { version: item().latest })}</Text>
              </View>
            </View>

            <Text style={{ fontSize: 13.5, lineHeight: 21, color: token("muted-foreground") }}>{t("showcase.detail.summary")}</Text>

            <Tabs indicatorStyle={{ height: 2, ...corners(999), backgroundColor: token("foreground"), ...motion(MOTION.base, MOTION.float, "transform") }}>
              <View style={{ flexDirection: "row", gap: stacked() ? 12 : 18, flexWrap: "wrap" }}>
                <Each of={[["overview", "showcase.detail.tabOverview"], ["changelog", "showcase.detail.tabChangelog"], ["permissions", "showcase.detail.tabPermissions"]] as [string, TranslationKey][]}>
                  {(row) => (
                    <Tab
                      selected={tab() === row()[0]}
                      onPress={() => tab.set(row()[0])}
                      hoverStyle={tab() === row()[0] ? undefined : hovered()}
                      activeStyle={pressed}
                      style={{ paddingBottom: 9, ...motion(MOTION.base, MOTION.ease, "color") }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: tab() === row()[0] ? "600" : "450", color: tab() === row()[0] ? token("foreground") : token("muted-foreground") }}>{t(row()[1])}</Text>
                    </Tab>
                  )}
                </Each>
              </View>
            </Tabs>

            <If when={tab() === "overview"}>
              <View style={{ gap: 10 }}>
                <Each of={infoRows}>
                  {(row) => (
                    <View style={{ flexDirection: infoStack() ? "column" : "row", gap: infoStack() ? 2 : 12 }}>
                      <Text style={{ width: infoStack() ? "auto" : 90, fontSize: 12, lineHeight: 16, color: token("muted-foreground") }}>{t(row()[0])}</Text>
                      <Text
                        testID={row()[3] ? "detail-install-location" : undefined}
                        style={{
                          ...(infoStack() ? {} : { flex: 1 }),
                          minWidth: 0,
                          fontSize: 12.5,
                          lineHeight: 17,
                          color: token("foreground"),
                          ...(row()[3] ? { numberOfLines: 1, textOverflow: "ellipsis-middle" as const } : {}),
                        }}
                      >
                        {row()[2] ? t(row()[2] as TranslationKey) : row()[1]}
                      </Text>
                    </View>
                  )}
                </Each>
              </View>
            </If>

            <If when={tab() === "changelog"}>
              <View style={{ gap: 10 }}>
                <Each of={changelog}>
                  {(row, i) => (
                    <View style={{ gap: 3, paddingTop: i() === 0 ? 0 : 10, borderTopWidth: i() === 0 ? 0 : 1, borderTopColor: token("border") }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                        <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>v{row()[0]}</Text>
                        <If when={i() === 0}>
                          <Chip label={t("showcase.detail.latestChip")} tone="default" />
                        </If>
                      </View>
                      <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t(row()[1])}</Text>
                    </View>
                  )}
                </Each>
              </View>
            </If>

            <If when={tab() === "permissions"}>
              <View style={{ gap: 8 }}>
                <Each of={permissionRows}>
                  {(row) => (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <View style={{ width: 20, height: 20, ...corners(6), alignItems: "center", justifyContent: "center", ...ink() }}>
                        <Icon name="check" size={11} tint={token("primary-foreground")} stroke={3} />
                      </View>
                      <Text style={{ width: 140, fontSize: 12.5, fontWeight: "500", color: token("foreground") }}>{t(row()[0])}</Text>
                      <Text style={{ flex: 1, fontSize: 12, color: token("muted-foreground") }}>{t(row()[1])}</Text>
                    </View>
                  )}
                </Each>
              </View>
            </If>
          </Pane>
        </View>

        {/* The action pane: the same install state machine as the card. */}
        <Panel style={{ width: stacked() ? "100%" : 300, minWidth: 0, padding: 16, gap: 12 }}>
          <Text style={{ fontSize: 15, fontWeight: "600", color: token("foreground") }}>{t("showcase.detail.actionsTitle")}</Text>
          <View style={{ ...selected(), ...corners(R.control), padding: 12, gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Icon name="arrow-up" size={15} tint={token("foreground")} />
              <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{t("showcase.detail.availableUpdate", { version: item().latest })}</Text>
            </View>
            <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>{t("showcase.detail.updateHint")}</Text>
            <Btn
              kind="primary"
              label={phase() === "done" ? t("showcase.detail.updated") : phase() === "downloading" ? t("showcase.common.downloading") : phase() === "verifying" ? t("showcase.common.verifying") : t("showcase.common.install")}
              icon="download"
              disabled={phase() === "downloading" || phase() === "verifying"}
              onPress={update}
            />
            <If when={phase() !== "idle" && phase() !== "done"}>
              <GlassProgress value={progress()} label={t("showcase.common.installProgress", { name: item().name })} height={6} />
            </If>
          </View>
          <Btn kind="secondary" label={t("showcase.detail.open")} icon="play" />
          <Btn kind="ghost" label={t("showcase.detail.viewInBrowser")} icon="external-link" />
          <Divider />
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("showcase.detail.version")}</Text>
              <Text style={{ fontSize: 12, color: token("foreground") }}>{item().version} → {item().latest}</Text>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("showcase.detail.size")}</Text>
              <Text style={{ fontSize: 12, color: token("foreground") }}>{item().size}</Text>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("showcase.detail.publisher")}</Text>
              <Text style={{ fontSize: 12, color: token("foreground") }}>{item().publisher}</Text>
            </View>
          </View>
          <Divider />
          <Btn kind="ghost" label={t("showcase.detail.uninstall")} icon="trash" />
        </Panel>
      </View>

      <Section title={t("showcase.detail.sectionTitle")} detail={t("showcase.detail.sectionDetail")}>
        <Panel style={{ padding: 14, flexDirection: "row", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <Chip label={t("showcase.detail.material.pane")} />
          <Chip label={t("showcase.detail.material.panel")} />
          <Chip label={t("showcase.detail.material.control")} />
          <Chip label={t("showcase.detail.material.selected")} />
          <Chip label={t("showcase.detail.material.ink")} tone="default" />
          <Text style={{ flex: 1, minWidth: 0, fontSize: 12, color: token("muted-foreground") }}>{t("showcase.detail.sectionNote")}</Text>
        </Panel>
      </Section>
    </View>
  );
}
