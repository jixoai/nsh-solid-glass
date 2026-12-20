import { effect, signal, Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { Btn, Chip, Demo, Divider, Pane, Panel, PopoverPane, Section } from "../sg/ui";
import { control, corners, field, ink, pane, panel, popover, primary, selected, well } from "../sg/materials";
import { blurReveal } from "../sg/motion";
import { containerQuery } from "../sg/container";
import { nav } from "./registry";

type VerdictTone = "default" | "secondary" | "outline";

const verdict: { label: TranslationKey; value: TranslationKey; detail: TranslationKey; tone: VerdictTone }[] = [
  {
    label: "overview.verdict.material.label",
    value: "overview.verdict.material.value",
    detail: "overview.verdict.material.detail",
    tone: "default",
  },
  {
    label: "overview.verdict.theme.label",
    value: "overview.verdict.theme.value",
    detail: "overview.verdict.theme.detail",
    tone: "default",
  },
  {
    label: "overview.verdict.selectors.label",
    value: "overview.verdict.selectors.value",
    detail: "overview.verdict.selectors.detail",
    tone: "secondary",
  },
  {
    label: "overview.verdict.skin.label",
    value: "overview.verdict.skin.value",
    detail: "overview.verdict.skin.detail",
    tone: "secondary",
  },
  {
    label: "overview.verdict.blur.label",
    value: "overview.verdict.blur.value",
    detail: "overview.verdict.blur.detail",
    tone: "outline",
  },
  {
    label: "overview.verdict.shell.label",
    value: "overview.verdict.shell.value",
    detail: "overview.verdict.shell.detail",
    tone: "outline",
  },
];

const matrix: { label: TranslationKey; body: TranslationKey }[] = [
  { label: "overview.matrix.macos.label", body: "overview.matrix.macos.body" },
  { label: "overview.matrix.web.label", body: "overview.matrix.web.body" },
  { label: "overview.matrix.windows.label", body: "overview.matrix.windows.body" },
  { label: "overview.matrix.ios.label", body: "overview.matrix.ios.body" },
  { label: "overview.matrix.android.label", body: "overview.matrix.android.body" },
  { label: "overview.matrix.linux.label", body: "overview.matrix.linux.body" },
  { label: "overview.matrix.gpui.label", body: "overview.matrix.gpui.body" },
  { label: "overview.matrix.chrome.label", body: "overview.matrix.chrome.body" },
];

const monoInline = { fontFamily: "monospace", fontSize: 12 };

export function Overview() {
  // The test-rig hero resolves in once, then stays: opacity and filter only
  // (no layout travel), so the page transition keeps its own rhythm.
  const shown = signal(false);
  effect(() => shown.set(true));
  const q = containerQuery();
  const compact = () => q.narrow(720);
  // The desktop rig is a fixed scene: its right-most pane ends at 806 + 176 =
  // 982 pt. Below that the column of panes takes over, otherwise the popover
  // and field would be clipped off the hero's right edge (720–982 pt band).
  const heroCompact = () => q.narrow(990);
  // The rig label sits on a bright gradient (orange/pink/purple/blue). A bare
  // white caption fails contrast (~2.1:1 on the orange stop); a neutral glass
  // pill in the theme's own background/foreground tokens clears 4.5:1 in both
  // schemes (worst case ~11:1 light, ~13:1 dark over the gradient stops).
  const rigLabel = () => (
    <View testID="overview-hero-rig" style={{ alignSelf: "flex-start", maxWidth: "100%", paddingHorizontal: 8, paddingVertical: 3, ...corners(999), backgroundColor: `color-mix(in oklab, ${token("background")} 78%, transparent)` }}>
      <Text style={{ fontSize: 10.5, color: token("foreground") }}>{t("overview.material.rig")}</Text>
    </View>
  );

  return (
    <View style={{ gap: 26 }} onLayout={q.onLayout}>
      <View style={{ gap: 10 }}>
        <Text style={{ fontSize: 34, fontWeight: "800", letterSpacing: -0.8, color: token("foreground") }}>{t("overview.title")}</Text>
        <Text style={{ fontSize: 15, lineHeight: 23, color: token("muted-foreground"), maxWidth: 820 }}>{t("overview.intro")}</Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Chip label={t("overview.chips.runtime")} tone="outline" />
          <Chip label={t("overview.chips.measured")} tone="default" />
          <Chip label={t("overview.chips.platforms")} tone="secondary" />
          <Chip label={t("overview.chips.dark")} tone="secondary" />
        </View>
      </View>

      <Section title={t("overview.material.title")} detail={t("overview.material.detail")}>
        <View style={{ height: heroCompact() ? undefined : 250, ...corners(16), overflow: "hidden", backgroundImage: "linear-gradient(120deg, #ff8a00 0%, #e52e71 32%, #7b2ff7 64%, #1fa2ff 100%)", ...blurReveal(shown(), 0) }}>
          <If when={heroCompact()}>
            {/* The rig's fixed scene becomes one column of the same panes, so
                the hero reads at phone widths instead of clipping the card,
                popover and field off the right edge. */}
            <View style={{ padding: 12, gap: 8 }}>
              <View testID="overview-hero-panel" style={{ padding: 12, ...panel() }}>
                <Text style={{ fontSize: 12, fontWeight: "600", color: token("foreground") }}>panel</Text>
                <Text style={{ fontSize: 11, color: token("muted-foreground"), marginTop: 3 }}>{t("overview.material.panelDetail")}</Text>
              </View>
              <View testID="overview-hero-card" style={{ padding: 12, ...pane() }}>
                <Text style={{ fontSize: 12, fontWeight: "600", color: token("card-foreground") }}>card</Text>
                <Text style={{ fontSize: 11, color: token("muted-foreground"), marginTop: 3 }}>{t("overview.material.cardDetail")}</Text>
                <View style={{ flexDirection: "row", gap: 7, marginTop: 8, flexWrap: "wrap" }}>
                  <View style={{ paddingHorizontal: 10, paddingVertical: 5, ...primary() }}>
                    <Text style={{ fontSize: 11, fontWeight: "500", color: token("primary-foreground") }}>primary</Text>
                  </View>
                  <View style={{ paddingHorizontal: 10, paddingVertical: 5, ...control() }}>
                    <Text style={{ fontSize: 11, color: token("foreground") }}>control</Text>
                  </View>
                </View>
              </View>
              <View testID="overview-hero-popover" style={{ padding: 12, ...popover() }}>
                <Text style={{ fontSize: 12, fontWeight: "600", color: token("popover-foreground") }}>popover</Text>
                <Text style={{ fontSize: 11, color: token("muted-foreground"), marginTop: 3 }}>{t("overview.material.popoverDetail")}</Text>
                <View style={{ flexDirection: "row", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                  <View style={{ paddingHorizontal: 8, paddingVertical: 3, ...selected(), ...corners(999) }}>
                    <Text style={{ fontSize: 10.5, color: token("foreground") }}>selected</Text>
                  </View>
                  <View style={{ paddingHorizontal: 8, paddingVertical: 3, ...ink(), ...corners(999) }}>
                    <Text style={{ fontSize: 10.5, color: token("primary-foreground") }}>ink</Text>
                  </View>
                </View>
              </View>
              <View testID="overview-hero-field" style={{ padding: 12, ...field() }}>
                <Text style={{ fontSize: 11, fontWeight: "600", color: token("foreground") }}>field / well</Text>
                <View style={{ height: 7, ...corners(999), ...well(), marginTop: 8 }}>
                  <View style={{ width: "62%", height: 7, ...corners(999), ...ink() }} />
                </View>
              </View>
              <View style={{ flexDirection: "row", justifyContent: "flex-start", paddingHorizontal: 2 }}>{rigLabel()}</View>
            </View>
          </If>
          <If when={!heroCompact()}>
            <View style={{ position: "absolute", left: 26, top: 34, width: 240, height: 150, padding: 14, ...panel() }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: token("foreground") }}>panel</Text>
              <Text style={{ fontSize: 11, color: token("muted-foreground"), marginTop: 3 }}>{t("overview.material.panelDetail")}</Text>
            </View>
            <View style={{ position: "absolute", left: 292, top: 60, width: 250, height: 160, padding: 14, ...pane() }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: token("card-foreground") }}>card</Text>
              <Text style={{ fontSize: 11, color: token("muted-foreground"), marginTop: 3 }}>{t("overview.material.cardDetail")}</Text>
              <View style={{ flexDirection: "row", gap: 7, marginTop: 10 }}>
                <View style={{ paddingHorizontal: 10, paddingVertical: 5, ...primary() }}>
                  <Text style={{ fontSize: 11, fontWeight: "500", color: token("primary-foreground") }}>primary</Text>
                </View>
                <View style={{ paddingHorizontal: 10, paddingVertical: 5, ...control() }}>
                  <Text style={{ fontSize: 11, color: token("foreground") }}>control</Text>
                </View>
              </View>
            </View>
            <View style={{ position: "absolute", left: 578, top: 36, width: 230, height: 140, padding: 14, ...popover() }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: token("popover-foreground") }}>popover</Text>
              <Text style={{ fontSize: 11, color: token("muted-foreground"), marginTop: 3 }}>{t("overview.material.popoverDetail")}</Text>
              <View style={{ flexDirection: "row", gap: 6, marginTop: 10 }}>
                <View style={{ paddingHorizontal: 8, paddingVertical: 3, ...selected(), ...corners(999) }}>
                  <Text style={{ fontSize: 10.5, color: token("foreground") }}>selected</Text>
                </View>
                <View style={{ paddingHorizontal: 8, paddingVertical: 3, ...ink(), ...corners(999) }}>
                  <Text style={{ fontSize: 10.5, color: token("primary-foreground") }}>ink</Text>
                </View>
              </View>
            </View>
            <View style={{ position: "absolute", left: 806, top: 120, width: 176, height: 86, padding: 12, ...field() }}>
              <Text style={{ fontSize: 11, fontWeight: "600", color: token("foreground") }}>field / well</Text>
              <View style={{ height: 7, ...corners(999), ...well(), marginTop: 8 }}>
                <View style={{ width: "62%", height: 7, ...corners(999), ...ink() }} />
              </View>
            </View>
            <View style={{ position: "absolute", right: 20, bottom: 14, flexDirection: "row" }}>{rigLabel()}</View>
          </If>
        </View>
      </Section>

      <View style={{ flexDirection: compact() ? "column" : "row", gap: 16, alignItems: "stretch" }}>
        <Pane style={{ flex: 1, minWidth: 0, padding: 20, gap: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: "600", color: token("card-foreground") }}>{t("overview.pane.title")}</Text>
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>{t("overview.pane.body")}</Text>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            <Btn label={t("overview.pane.primaryAction")} kind="primary" icon="download" />
            <Btn label={t("overview.pane.secondary")} kind="secondary" icon="refresh-cw" />
            <Btn label={t("overview.pane.ghost")} kind="ghost" icon="ellipsis" />
          </View>
        </Pane>
        <PopoverPane style={{ width: compact() ? "100%" : 330, minWidth: 0, padding: 18, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: "600", color: token("popover-foreground") }}>{t("overview.popover.title")}</Text>
            <Chip label={t("overview.popover.chip")} tone="secondary" />
          </View>
          <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{t("overview.popover.body")}</Text>
          <Divider />
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            <Chip label="default" tone="default" />
            <Chip label="secondary" />
            <Chip label="outline" tone="outline" />
            <Chip label="destructive" tone="destructive" />
          </View>
        </PopoverPane>
      </View>

      <Section title={t("overview.verdict.title")} detail={t("overview.verdict.detail")}>
        <Panel style={{ padding: 4 }}>
          <Each of={verdict}>
            {(row, i) => (
              <View style={{ flexDirection: compact() ? "column" : "row", alignItems: "flex-start", gap: compact() ? 6 : 14, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: i() === 0 ? 0 : 1, borderTopColor: token("border") }}>
                <View style={{ width: compact() ? undefined : 132 }}>
                  <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{t(row().label)}</Text>
                </View>
                <View style={{ width: compact() ? undefined : 108 }}>
                  <Chip label={t(row().value)} tone={row().tone} />
                </View>
                <Text style={{ flex: 1, minWidth: 0, fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t(row().detail)}</Text>
              </View>
            )}
          </Each>
        </Panel>
      </Section>

      <Section title={t("overview.changes.title")} detail={t("overview.changes.detail")}>
        <View style={{ flexDirection: "row", gap: 14, flexWrap: "wrap" }}>
          <Demo title={t("overview.changes.tokensTitle")} detail={t("overview.changes.tokensDetail")} style={{ flexBasis: compact() ? "100%" : "48%", flexGrow: 1 }}>
            <Text style={{ fontFamily: "monospace", fontSize: 11.5, lineHeight: 18, color: token("muted-foreground") }}>
              {"\"dark\": {\n  \"card\": \"oklch(0.31 0 0 / 46%)\",\n  \"glass-rim\": \"oklch(1 0 0 / 16%)\"\n}"}
            </Text>
          </Demo>
          <Demo title={t("overview.changes.materialTitle")} detail={t("overview.changes.materialDetail")} style={{ flexBasis: compact() ? "100%" : "48%", flexGrow: 1 }}>
            <Text style={{ fontFamily: "monospace", fontSize: 11.5, lineHeight: 18, color: token("muted-foreground") }}>
              {"backgroundColor: token(\"card\"),\nbackdropFilter: \"blur(26px) saturate(180%)\",\nboxShadow: `inset 0 1px 0 ...`"}
            </Text>
          </Demo>
          <Demo title={t("overview.changes.selectorsTitle")} detail={t("overview.changes.selectorsDetail")} style={{ flexBasis: compact() ? "100%" : "48%", flexGrow: 1 }}>
            <Text style={{ fontSize: 12, lineHeight: 19, color: token("muted-foreground") }}>
              {t("overview.changes.selectorsPre")} <Text style={monoInline}>[data-slot=…]</Text> {t("overview.changes.selectorsMid")}{" "}
              <Text style={monoInline}>trackStyle</Text>, <Text style={monoInline}>indicatorStyle</Text> {t("overview.changes.selectorsPost")}
            </Text>
          </Demo>
          <Demo title={t("overview.changes.pseudoTitle")} detail={t("overview.changes.pseudoDetail")} style={{ flexBasis: compact() ? "100%" : "48%", flexGrow: 1 }}>
            <Text style={{ fontSize: 12, lineHeight: 19, color: token("muted-foreground") }}>
              <Text style={monoInline}>::before</Text> {t("overview.changes.pseudoAnd")} <Text style={monoInline}>::after</Text> {t("overview.changes.pseudoPost")}
            </Text>
          </Demo>
        </View>
      </Section>

      <Section title={t("overview.matrix.title")} detail={t("overview.matrix.detail")}>
        <Panel style={{ padding: 16, gap: 8 }}>
          <Each of={matrix}>
            {(row) => (
              <View style={{ flexDirection: compact() ? "column" : "row", gap: compact() ? 2 : 12 }}>
                <Text style={{ width: compact() ? undefined : 170, fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{t(row().label)}</Text>
                <Text style={{ flex: 1, minWidth: 0, fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{t(row().body)}</Text>
              </View>
            )}
          </Each>
        </Panel>
      </Section>

      <Section title={t("overview.walk.title")} detail={t("overview.walk.detail")}>
        <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
          <Btn label={t("pages.controls.title")} kind="primary" onPress={() => nav.go("controls")} />
          <Btn label={t("pages.forms.title")} onPress={() => nav.go("forms")} />
          <Btn label={t("pages.overlays.title")} onPress={() => nav.go("overlays")} />
          <Btn label={t("pages.navigation.title")} onPress={() => nav.go("navigation")} />
          <Btn label={t("pages.collections.title")} onPress={() => nav.go("collections")} />
          <Btn label={t("pages.editors.title")} onPress={() => nav.go("editors")} />
          <Btn label={t("pages.showcase-store.title")} onPress={() => nav.go("showcase-store")} />
        </View>
      </Section>
    </View>
  );
}
