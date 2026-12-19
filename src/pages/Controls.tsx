import { signal, Text, token, View } from "nsh";
import { t, type TranslationKey } from "nsh/i18n";
import { Link, Toggle, ToggleGroup, Toolbar, ToolbarGroup, ToolbarSeparator } from "nsh/base";
import { Btn, Chip, Demo, Divider, Pane, Section } from "../sg/ui";
import {
  GlassCheckbox,
  GlassField,
  GlassNumberInput,
  GlassOtpInput,
  GlassProgress,
  GlassRadio,
  GlassRadioGroup,
  GlassSlider,
  GlassSwitch,
} from "../sg/controls";
import { control, corners, hovered, selected } from "../sg/materials";
import { concentric, MOTION, motion } from "../sg/motion";
import { containerQuery } from "../sg/container";

const queryText = signal("");
const codeText = signal("");
const qty = signal(3);
const volume = signal(64);
const boldState = signal(true);
const italicState = signal(false);
const viewMode = signal("grid");

const plans: [string, TranslationKey, TranslationKey][] = [
  ["free", "controls.selection.planPersonal", "controls.selection.planPersonalDetail"],
  ["pro", "controls.selection.planProfessional", "controls.selection.planProfessionalDetail"],
  ["team", "controls.selection.planTeam", "controls.selection.planTeamDetail"],
];

const viewModes: [string, TranslationKey][] = [
  ["grid", "controls.slider.grid"],
  ["list", "controls.slider.list"],
  ["catalog", "controls.slider.catalog"],
];

/** Translate with percent parameters; the keys and their names are checked by nsh. */
const tr = (key: TranslationKey, params?: Record<string, string | number>) => t(key, (params ?? {}) as never);

export function ControlsPage() {
  const q = containerQuery();
  const oneColumn = () => q.narrow(700);
  const fluid = { minWidth: 0, flexBasis: "100%" as const };
  const wifi = signal(true);
  const push = signal(false);
  const analytics = signal(true);
  const plan = signal("pro");
  const readiness = signal(62);
  const checks = signal(["Catalog"]);

  const toggleCheck = (name: string) => checks.set(checks().includes(name) ? checks().filter((n) => n !== name) : [...checks(), name]);
  const allChecked = () => checks().length === 2;

  return (
    <View style={{ gap: 26 }} onLayout={q.onLayout}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>{t("controls.title")}</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>{t("controls.intro")}</Text>
      </View>

      <Section title={t("controls.buttons.title")} detail={t("controls.buttons.detail")}>
        <Demo title={t("controls.buttons.demoTitle")} detail={t("controls.buttons.demoDetail")} right={<Chip label={t("controls.buttons.chip")} tone="outline" />}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <Btn label={t("controls.buttons.install")} kind="primary" icon="download" />
            <Btn label={t("controls.buttons.checkUpdates")} kind="secondary" icon="refresh-cw" />
            <Btn label={t("controls.buttons.outline")} kind="outline" icon="circle-check" />
            <Btn label={t("controls.buttons.ghost")} kind="ghost" icon="ellipsis" />
            <Btn label={t("controls.buttons.small")} kind="primary" size="sm" icon="plus" />
            <Btn label={t("controls.buttons.disabled")} kind="primary" disabled icon="lock" />
          </View>
          <Divider />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <Btn label={t("controls.buttons.selected")} kind="secondary" selected icon="check" />
            <Btn label={t("controls.buttons.unselected")} kind="secondary" icon="circle-check" />
            <Text style={{ flex: 1, minWidth: 0, fontSize: 12, color: token("muted-foreground") }}>{t("controls.buttons.selectedNote")}</Text>
          </View>
        </Demo>
      </Section>

      <Section title={t("controls.selection.title")} detail={t("controls.selection.detail")}>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch", flexWrap: "wrap" }}>
          <Pane style={{ flex: 1, minWidth: oneColumn() ? 0 : 300, ...(oneColumn() ? fluid : {}), padding: 18 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 6 }}>
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>{t("controls.selection.switchHeading")}</Text>
              <Chip label={t("controls.selection.switchChip")} />
            </View>
            <GlassSwitch first label={t("controls.selection.wifi")} detail={t("controls.selection.wifiDetail")} checked={wifi()} onChange={wifi.set} />
            <GlassSwitch label={t("controls.selection.push")} detail={t("controls.selection.pushDetail")} checked={push()} onChange={push.set} />
            <GlassSwitch label={t("controls.selection.analytics")} detail={t("controls.selection.analyticsDetail")} checked={analytics()} onChange={analytics.set} />
          </Pane>

          <Pane style={{ flex: 1, minWidth: oneColumn() ? 0 : 300, ...(oneColumn() ? fluid : {}), padding: 18, gap: 6 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 4 }}>
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>{t("controls.selection.checkboxHeading")}</Text>
              <Chip label={t("controls.selection.checkboxChip")} />
            </View>
            <GlassCheckbox first label={t("controls.selection.catalog")} detail={t("controls.selection.catalogDetail")} checked={checks().includes("Catalog")} onChange={() => toggleCheck("Catalog")} />
            <GlassCheckbox label={t("controls.selection.installer")} detail={t("controls.selection.installerDetail")} checked={checks().includes("Installer")} onChange={() => toggleCheck("Installer")} />
            <GlassCheckbox
              checked={allChecked()}
              indeterminate={checks().length > 0 && !allChecked()}
              label={t("controls.selection.allComponents")}
              detail={t("controls.selection.allComponentsDetail")}
              onChange={(checked) => checks.set(checked ? ["Catalog", "Installer"] : [])}
            />
          </Pane>
        </View>

        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch", flexWrap: "wrap" }}>
          <Pane style={{ flex: 1, minWidth: oneColumn() ? 0 : 300, ...(oneColumn() ? fluid : {}), padding: 18, gap: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>{t("controls.selection.radioHeading")}</Text>
            <GlassRadioGroup accessibilityLabel={t("controls.selection.radioLabel")}>
              <Each of={plans}>
                {(row) => (
                  <GlassRadio
                    checked={plan() === row()[0]}
                    onChange={() => plan.set(row()[0])}
                    label={t(row()[1])}
                    detail={t(row()[2])}
                    current={
                      <If when={plan() === row()[0]}>
                        <Chip label={t("controls.selection.current")} tone="default" />
                      </If>
                    }
                  />
                )}
              </Each>
            </GlassRadioGroup>
          </Pane>

          <Pane style={{ flex: 1, minWidth: oneColumn() ? 0 : 300, ...(oneColumn() ? fluid : {}), padding: 18, gap: 10 }}>
            <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>{t("controls.selection.progressHeading")}</Text>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 13, color: token("foreground") }}>{t("controls.selection.readiness")}</Text>
              <Text style={{ fontSize: 13, color: token("muted-foreground") }}>{readiness()}%</Text>
            </View>
            <GlassProgress value={readiness()} label={t("controls.selection.readiness")} />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Btn kind="secondary" size="sm" label={t("controls.selection.advance")} onPress={() => readiness.set(Math.min(100, readiness() + 9))} />
              <Btn kind="ghost" size="sm" label={t("controls.selection.reset")} onPress={() => readiness.set(0)} />
            </View>
            <Divider />
            <Text style={{ fontSize: 13, color: token("foreground") }}>{t("controls.selection.indeterminate")}</Text>
            <GlassProgress indeterminate label={t("controls.selection.indeterminateLabel")} indicatorStyle={{ width: "38%" }} />
          </Pane>
        </View>
      </Section>

      <Section title={t("controls.inputs.title")} detail={t("controls.inputs.detail")}>
        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch", flexWrap: "wrap" }}>
          <Demo title={t("controls.inputs.textTitle")} detail={t("controls.inputs.textDetail")} style={{ flex: 1, minWidth: oneColumn() ? 0 : 300, ...(oneColumn() ? fluid : {}) }}>
            <GlassField value={queryText()} onChange={(v) => queryText.set(v)} placeholder={t("controls.inputs.searchPlaceholder")} icon="search" accessibilityLabel={t("controls.inputs.searchPlaceholder")} />
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("controls.inputs.textNote")}</Text>
          </Demo>
          <Demo title={t("controls.inputs.numberTitle")} detail={t("controls.inputs.numberDetail")} style={{ flex: 1, minWidth: oneColumn() ? 0 : 300, ...(oneColumn() ? fluid : {}) }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 4 }}>
              <Text style={{ fontSize: 13, color: token("muted-foreground") }}>{t("controls.inputs.quantity")}</Text>
              <GlassNumberInput value={qty()} onChange={(value) => qty.set(value ?? 1)} min={1} max={10} step={1} label={t("controls.inputs.quantity")} decrementLabel={tr("controls.inputs.decreaseQuantity", { label: t("controls.inputs.quantity") })} incrementLabel={tr("controls.inputs.increaseQuantity", { label: t("controls.inputs.quantity") })} width={44} />
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{t("controls.inputs.range")}</Text>
            </View>
          </Demo>
        </View>

        <Demo title={t("controls.inputs.otpTitle")} detail={t("controls.inputs.otpDetail")}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16, flexWrap: "wrap" }}>
            <GlassOtpInput value={codeText()} onChange={codeText.set} label={t("controls.inputs.otpLabel")} testID="controls-otp" />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, width: 128 }}>
              <Text testID="controls-otp-readout" style={{ flex: 1, fontSize: 12, fontWeight: codeText().length === 6 ? "600" : "400", color: codeText().length === 6 ? token("foreground") : token("muted-foreground"), numberOfLines: 1, ...motion(MOTION.base, MOTION.ease, "color") }}>
                {codeText().length === 6 ? t("controls.inputs.complete") : tr("controls.inputs.ofSix", { count: codeText().length })}
              </Text>
              <Btn kind="ghost" size="sm" icon="rotate-ccw" accessibilityLabel={t("controls.inputs.clearCode")} onPress={() => codeText.set("")} />
            </View>
          </View>
        </Demo>
      </Section>

      <Section title={t("controls.slider.title")} detail={t("controls.slider.detail")}>
        <View style={{ flexDirection: "row", gap: 14, flexWrap: "wrap" }}>
          <Pane style={{ flex: 1, minWidth: oneColumn() ? 0 : 300, ...(oneColumn() ? fluid : {}), padding: 18, gap: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 13, color: token("foreground") }}>{t("controls.slider.volume")}</Text>
              <Text style={{ fontSize: 13, color: token("muted-foreground") }}>{volume()}%</Text>
            </View>
            <GlassSlider value={volume()} onChange={volume.set} label={t("controls.slider.volume")} min={0} max={100} step={1} />
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{t("controls.slider.rail")}</Text>
          </Pane>
          <Pane style={{ flex: 1, minWidth: oneColumn() ? 0 : 300, ...(oneColumn() ? fluid : {}), padding: 18, gap: 8 }}>
            <Text style={{ fontSize: 13, color: token("foreground") }}>{t("controls.slider.bars")}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Toggle pressed={boldState()} onChange={({ pressed }) => boldState.set(pressed)} pressedStyle={selected()} style={{ ...control(), paddingHorizontal: 10, paddingVertical: 5 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: token("foreground") }}>B</Text>
              </Toggle>
              <Toggle pressed={italicState()} onChange={({ pressed }) => italicState.set(pressed)} pressedStyle={selected()} style={{ ...control(), paddingHorizontal: 10, paddingVertical: 5 }}>
                <Text style={{ fontSize: 13, fontStyle: "italic", color: token("foreground") }}>I</Text>
              </Toggle>
              <ToggleGroup style={{ flexDirection: "row", gap: 2, ...control(), padding: 3, ...corners(9) }}>
                <Each of={viewModes}>
                  {(row) => (
                    <View
                      role="button"
                      onPress={() => viewMode.set(row()[0])}
                      hoverStyle={viewMode() === row()[0] ? undefined : hovered()}
                      style={{
                        paddingHorizontal: 9,
                        paddingVertical: 4,
                        ...corners(concentric(9, 3)),
                        ...(viewMode() === row()[0] ? selected() : {}),
                        ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow, opacity"),
                      }}
                    >
                      <Text style={{ fontSize: 12, color: token("foreground") }}>{t(row()[1])}</Text>
                    </View>
                  )}
                </Each>
              </ToggleGroup>
            </View>
            <Toolbar accessibilityLabel={t("controls.slider.formatting")} style={{ flexDirection: "row", alignItems: "center", gap: 4, ...control(), padding: 4, ...corners(9), alignSelf: "flex-start" }}>
              <ToolbarGroup style={{ flexDirection: "row", gap: 4 }}>
                <Btn kind="ghost" size="sm" icon="link" style={{ ...corners(concentric(9, 4)) }} onPress={() => {}} />
                <Btn kind="ghost" size="sm" icon="list" style={{ ...corners(concentric(9, 4)) }} onPress={() => {}} />
                <Btn kind="ghost" size="sm" icon="image" style={{ ...corners(concentric(9, 4)) }} onPress={() => {}} />
              </ToolbarGroup>
              <ToolbarSeparator style={{ width: 1, height: 18, backgroundColor: token("border"), marginHorizontal: 3 }} />
              <Link href="https://nsh.dev" style={{ paddingHorizontal: 6 }}>
                <Text style={{ fontSize: 12, color: token("link") }}>nsh.dev</Text>
              </Link>
            </Toolbar>
          </Pane>
        </View>
      </Section>
    </View>
  );
}
