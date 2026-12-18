import { signal, Text, token, View } from "nsh";
import { Checkbox, Link, NumberInput, OtpInput, Progress, Radio, RadioGroup, Slider, Switch, Toggle, ToggleGroup, Toolbar, ToolbarGroup, ToolbarSeparator } from "nsh/base";
import { Icon } from "../sg/Icon";
import { Btn, Chip, Demo, Divider, Field, Pane, Section } from "../sg/ui";
import { control, field, ink, knob, R, selected, well } from "../sg/materials";

const queryText = signal("");
const codeText = signal("");
const qty = signal(3);
const volume = signal(64);
const boldState = signal(true);
const italicState = signal(false);
const viewMode = signal("grid");

function SwitchRow(props: { label: string; detail: string; on: boolean; set: (v: boolean) => void; first?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderTopWidth: props.first ? 0 : 1, borderTopColor: token("border") }}>
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: "500", color: token("foreground") }}>{props.label}</Text>
        <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{props.detail}</Text>
      </View>
      <Switch
        checked={props.on}
        onChange={({ checked }) => props.set(checked)}
        accessibilityLabel={props.label}
        trackStyle={{
          width: 34,
          height: 20,
          borderRadius: 10,
          padding: 2,
          borderWidth: 1,
          borderColor: props.on ? token("primary-edge") : token("field-edge"),
          backgroundColor: props.on ? token("primary") : token("field"),
          boxShadow: props.on ? `inset 0 1px 0 ${token("primary-rim")}, inset 0 -1px 0 ${token("primary-under")}` : `inset 0 1px 2px ${token("well-shade")}`,
        }}
        thumbStyle={{ width: 14, height: 14, borderRadius: 7, ...knob(), translate: [props.on ? 13 : 0, 0] }}
      />
    </View>
  );
}

function Box(props: { checked: boolean; indeterminate?: boolean; label: string; detail?: string; onPress: () => void }) {
  const on = props.indeterminate || props.checked;
  return (
    <Checkbox
      checked={props.checked}
      indeterminate={props.indeterminate}
      onChange={() => props.onPress()}
      accessibilityLabel={props.label}
      style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}
      indicatorStyle={{ width: 17, height: 17, borderRadius: 4, alignItems: "center", justifyContent: "center", ...(on ? ink() : field()) }}
      indicator={on ? <Icon name={props.indeterminate ? "minus" : "check"} size={11} tint={token("primary-foreground")} stroke={3} /> : <View />}
    >
      <View style={{ gap: 0 }}>
        <Text style={{ fontSize: 13.5, color: token("foreground") }}>{props.label}</Text>
        {props.detail ? <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{props.detail}</Text> : null}
      </View>
    </Checkbox>
  );
}

export function ControlsPage() {
  const wifi = signal(true);
  const push = signal(false);
  const analytics = signal(true);
  const plan = signal("pro");
  const readiness = signal(62);
  const checks = signal(["Catalog", "Installer"]);

  const toggleCheck = (name: string) => checks.set(checks().includes(name) ? checks().filter((n) => n !== name) : [...checks(), name]);

  return (
    <View style={{ gap: 26 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>Controls</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>nsh/base controls are headless: each specimen below is the same behaviour with Solid Glass applied to its parts.</Text>
      </View>

      <Section title="Buttons" detail="Primary is a solid ink pane; secondary is clear glass; ghost is text only.">
        <Demo title="Kinds and sizes" detail="Light along the top edge, shade along the bottom, a hairline all round." right={<Chip label="Button" tone="outline" />}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <Btn label="Install" kind="primary" icon="download" />
            <Btn label="Check updates" kind="secondary" icon="refresh-cw" />
            <Btn label="Outline" kind="outline" icon="circle-check" />
            <Btn label="Ghost" kind="ghost" icon="ellipsis" />
            <Btn label="Small" kind="primary" size="sm" icon="plus" />
            <Btn label="Disabled" kind="primary" disabled icon="lock" />
          </View>
          <Divider />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Btn label="Selected" kind="secondary" selected icon="check" />
            <Btn label="Unselected" kind="secondary" icon="circle-check" />
            <Text style={{ fontSize: 12, color: token("muted-foreground") }}>The selected state is the same small pane of clear glass everywhere.</Text>
          </View>
        </Demo>
      </Section>

      <Section title="Selection controls" detail="Switches, checkboxes and radios keep their border: the light line is the border's top edge.">
        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
          <Pane style={{ flex: 1, padding: 18 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 6 }}>
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>Switch</Text>
              <Chip label="settings" />
            </View>
            <SwitchRow first label="Wi-Fi" detail="Connected to glass-lab" on={wifi()} set={wifi.set} />
            <SwitchRow label="Push notifications" detail="Catalog changes and finished downloads" on={push()} set={push.set} />
            <SwitchRow label="Usage analytics" detail="Anonymous, helps prioritise components" on={analytics()} set={analytics.set} />
          </Pane>

          <Pane style={{ flex: 1, padding: 18, gap: 6 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 4 }}>
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>Checkbox</Text>
              <Chip label="filter" />
            </View>
            <Box checked={checks().includes("Catalog")} label="Catalog" detail="What is published in the feed" onPress={() => toggleCheck("Catalog")} />
            <Box checked={checks().includes("Installer")} label="Installer" detail="Versions and download channels" onPress={() => toggleCheck("Installer")} />
            <Box checked={false} indeterminate={checks().length > 0 && checks().length < 3} label="All components" detail="Shows a partial selection" onPress={() => checks.set(checks().length === 2 ? [] : ["Catalog", "Installer"])} />
          </Pane>
        </View>

        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch" }}>
          <Pane style={{ flex: 1, padding: 18, gap: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>Radio group</Text>
            <RadioGroup style={{ gap: 4 }}>
              <Each of={[["free", "Personal", "One machine, community feed"], ["pro", "Professional", "Five machines, signed packages"], ["team", "Team", "Seat management and audit log"]]}>
                {(row) => (
                  <Radio checked={plan() === row()[0]} onChange={() => plan.set(row()[0])} accessibilityLabel={row()[1]} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}>
                    <View style={{ width: 17, height: 17, borderRadius: 999, alignItems: "center", justifyContent: "center", ...(plan() === row()[0] ? ink() : field()) }}>
                      <If when={plan() === row()[0]}>
                        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: token("primary-foreground") }} />
                      </If>
                    </View>
                    <View style={{ flex: 1, gap: 0 }}>
                      <Text style={{ fontSize: 13.5, fontWeight: "500", color: token("foreground") }}>{row()[1]}</Text>
                      <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>{row()[2]}</Text>
                    </View>
                    <If when={plan() === row()[0]}>
                      <Chip label="current" tone="default" />
                    </If>
                  </Radio>
                )}
              </Each>
            </RadioGroup>
          </Pane>

          <Pane style={{ flex: 1, padding: 18, gap: 10 }}>
            <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>Progress</Text>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 13, color: token("foreground") }}>Release readiness</Text>
              <Text style={{ fontSize: 13, color: token("muted-foreground") }}>{readiness()}%</Text>
            </View>
            <Progress value={readiness()} accessibilityLabel="Release readiness" style={{ height: 8 }} trackStyle={{ height: 8, borderRadius: 999, ...well() }} indicatorStyle={{ height: 8, borderRadius: 999, ...ink() }} />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Btn kind="secondary" size="sm" label="Advance" onPress={() => readiness.set(Math.min(100, readiness() + 9))} />
              <Btn kind="ghost" size="sm" label="Reset" onPress={() => readiness.set(0)} />
            </View>
            <Divider />
            <Text style={{ fontSize: 13, color: token("foreground") }}>Indeterminate</Text>
            <Progress indeterminate accessibilityLabel="Indeterminate progress" style={{ height: 8 }} trackStyle={{ height: 8, borderRadius: 999, ...well() }} indicatorStyle={{ height: 8, borderRadius: 999, ...ink(), width: "38%" }} />
          </Pane>
        </View>
      </Section>

      <Section title="Inputs" detail="Fields are clear glass to type on; their light line is the focus edge.">
        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
          <Demo title="Text field" detail="Search, with a leading icon and a live value." style={{ flex: 1 }}>
            <Field value={queryText()} onChange={(v) => queryText.set(v)} placeholder="Search components / keywords" icon="search" />
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>Typing into a translucent field is still legible: the fill is 60% in light, 6% in dark.</Text>
          </Demo>
          <Demo title="Number input" detail="Quantities typed or stepped, held to a range." style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <NumberInput
                value={qty()}
                onChange={({ value }) => qty.set(value ?? 0)}
                min={1}
                max={10}
                step={1}
                accessibilityLabel="Quantity"
                inputStyle={{ width: 76, height: 36, paddingHorizontal: 10, fontSize: 14, color: token("foreground"), backgroundColor: token("field"), borderRadius: R.control, boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("field-edge")}` }}
                decrementButtonStyle={{ width: 30, height: 30, alignItems: "center", justifyContent: "center", ...control() }}
                incrementButtonStyle={{ width: 30, height: 30, alignItems: "center", justifyContent: "center", ...control() }}
                decrementButton={<Icon name="minus" size={14} tint={token("foreground")} />}
                incrementButton={<Icon name="plus" size={14} tint={token("foreground")} />}
              />
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>1–10</Text>
            </View>
          </Demo>
        </View>

        <Demo title="One-time code" detail="Six cells in two groups; the system can autofill it.">
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <OtpInput
              length={6}
              groups={2}
              value={codeText()}
              onChange={({ value }) => codeText.set(value)}
              accessibilityLabel="One-time code"
              cellStyle={{ width: 34, height: 40, alignItems: "center", justifyContent: "center", ...field(), fontSize: 17, fontWeight: "600", color: token("foreground") }}
              groupStyle={{ flexDirection: "row", gap: 6 }}
            />
            <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{codeText().length === 6 ? "Complete" : `${codeText().length} of 6`}</Text>
          </View>
        </Demo>
      </Section>

      <Section title="Slider" detail="The track is a groove, the range is ink, the thumb is the brightest pane.">
        <View style={{ flexDirection: "row", gap: 14 }}>
          <Pane style={{ flex: 1, padding: 18, gap: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 13, color: token("foreground") }}>Volume</Text>
              <Text style={{ fontSize: 13, color: token("muted-foreground") }}>{volume()}%</Text>
            </View>
            <Slider
              value={volume()}
              onChange={({ value }) => volume.set(value as number)}
              min={0}
              max={100}
              step={1}
              accessibilityLabel="Volume"
              style={{ height: 28 }}
              trackStyle={{ height: 28, justifyContent: "center" }}
              indicatorStyle={{ height: 6, borderRadius: 3, ...well() }}
              rangeStyle={{ height: 6, borderRadius: 3, ...ink() }}
              thumbStyle={{ width: 16, height: 16, borderRadius: 8, ...knob() }}
            />
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>A 28 pt press area around a 6 pt rail.</Text>
          </Pane>
          <Pane style={{ flex: 1, padding: 18, gap: 8 }}>
            <Text style={{ fontSize: 13, color: token("foreground") }}>Bars and groups</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Toggle pressed={boldState()} onChange={({ pressed }) => boldState.set(pressed)} pressedStyle={selected()} style={{ ...control(), paddingHorizontal: 10, paddingVertical: 5 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: token("foreground") }}>B</Text>
              </Toggle>
              <Toggle pressed={italicState()} onChange={({ pressed }) => italicState.set(pressed)} pressedStyle={selected()} style={{ ...control(), paddingHorizontal: 10, paddingVertical: 5 }}>
                <Text style={{ fontSize: 13, fontStyle: "italic", color: token("foreground") }}>I</Text>
              </Toggle>
              <ToggleGroup style={{ flexDirection: "row", gap: 2, ...control(), padding: 3, borderRadius: 9 }}>
                <Each of={[["grid", "Grid"], ["list", "List"], ["catalog", "Catalog"]]}>
                  {(row) => (
                    <View role="button" onPress={() => viewMode.set(row()[0])} style={{ paddingHorizontal: 9, paddingVertical: 4, borderRadius: 6, ...(viewMode() === row()[0] ? selected() : {}) }}>
                      <Text style={{ fontSize: 12, color: token("foreground") }}>{row()[1]}</Text>
                    </View>
                  )}
                </Each>
              </ToggleGroup>
            </View>
            <Toolbar accessibilityLabel="Formatting" style={{ flexDirection: "row", alignItems: "center", gap: 4, ...control(), padding: 4, borderRadius: 9, alignSelf: "flex-start" }}>
              <ToolbarGroup style={{ flexDirection: "row", gap: 4 }}>
                <Btn kind="ghost" size="sm" icon="link" onPress={() => {}} />
                <Btn kind="ghost" size="sm" icon="list" onPress={() => {}} />
                <Btn kind="ghost" size="sm" icon="image" onPress={() => {}} />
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
