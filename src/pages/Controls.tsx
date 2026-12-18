import { signal, Text, token, View } from "nsh";
import { Link, Toggle, ToggleGroup, Toolbar, ToolbarGroup, ToolbarSeparator } from "nsh/base";
import { Btn, Chip, Demo, Divider, Field, Pane, Section } from "../sg/ui";
import {
  GlassCheckbox,
  GlassNumberInput,
  GlassOtpInput,
  GlassProgress,
  GlassRadio,
  GlassRadioGroup,
  GlassSlider,
  GlassSwitch,
} from "../sg/controls";
import { control, corners, selected } from "../sg/materials";
import { MOTION, motion } from "../sg/motion";

const queryText = signal("");
const codeText = signal("");
const qty = signal(3);
const volume = signal(64);
const boldState = signal(true);
const italicState = signal(false);
const viewMode = signal("grid");

const plans: [string, string, string][] = [
  ["free", "Personal", "One machine, community feed"],
  ["pro", "Professional", "Five machines, signed packages"],
  ["team", "Team", "Seat management and audit log"],
];

export function ControlsPage() {
  const wifi = signal(true);
  const push = signal(false);
  const analytics = signal(true);
  const plan = signal("pro");
  const readiness = signal(62);
  const checks = signal(["Catalog"]);

  const toggleCheck = (name: string) => checks.set(checks().includes(name) ? checks().filter((n) => n !== name) : [...checks(), name]);
  const allChecked = () => checks().length === 2;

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
        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
          <Pane style={{ flex: 1, minWidth: 300, padding: 18 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 6 }}>
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>Switch</Text>
              <Chip label="settings" />
            </View>
            <GlassSwitch first label="Wi-Fi" detail="Connected to glass-lab" checked={wifi()} onChange={wifi.set} />
            <GlassSwitch label="Push notifications" detail="Catalog changes and finished downloads" checked={push()} onChange={push.set} />
            <GlassSwitch label="Usage analytics" detail="Anonymous, helps prioritise components" checked={analytics()} onChange={analytics.set} />
          </Pane>

          <Pane style={{ flex: 1, minWidth: 300, padding: 18, gap: 6 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 4 }}>
              <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>Checkbox</Text>
              <Chip label="filter" />
            </View>
            <GlassCheckbox first label="Catalog" detail="What is published in the feed" checked={checks().includes("Catalog")} onChange={() => toggleCheck("Catalog")} />
            <GlassCheckbox label="Installer" detail="Versions and download channels" checked={checks().includes("Installer")} onChange={() => toggleCheck("Installer")} />
            <GlassCheckbox
              checked={allChecked()}
              indeterminate={checks().length > 0 && !allChecked()}
              label="All components"
              detail="Shows a partial selection"
              onChange={(checked) => checks.set(checked ? ["Catalog", "Installer"] : [])}
            />
          </Pane>
        </View>

        <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch", flexWrap: "wrap" }}>
          <Pane style={{ flex: 1, minWidth: 300, padding: 18, gap: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>Radio group</Text>
            <GlassRadioGroup accessibilityLabel="Plan">
              <Each of={plans}>
                {(row) => (
                  <GlassRadio
                    checked={plan() === row()[0]}
                    onChange={() => plan.set(row()[0])}
                    label={row()[1]}
                    detail={row()[2]}
                    current={
                      <If when={plan() === row()[0]}>
                        <Chip label="current" tone="default" />
                      </If>
                    }
                  />
                )}
              </Each>
            </GlassRadioGroup>
          </Pane>

          <Pane style={{ flex: 1, minWidth: 300, padding: 18, gap: 10 }}>
            <Text style={{ fontSize: 15, fontWeight: "600", color: token("card-foreground") }}>Progress</Text>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 13, color: token("foreground") }}>Release readiness</Text>
              <Text style={{ fontSize: 13, color: token("muted-foreground") }}>{readiness()}%</Text>
            </View>
            <GlassProgress value={readiness()} label="Release readiness" />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Btn kind="secondary" size="sm" label="Advance" onPress={() => readiness.set(Math.min(100, readiness() + 9))} />
              <Btn kind="ghost" size="sm" label="Reset" onPress={() => readiness.set(0)} />
            </View>
            <Divider />
            <Text style={{ fontSize: 13, color: token("foreground") }}>Indeterminate</Text>
            <GlassProgress indeterminate label="Indeterminate progress" indicatorStyle={{ width: "38%" }} />
          </Pane>
        </View>
      </Section>

      <Section title="Inputs" detail="Fields are clear glass to type on; their light line is the focus edge.">
        <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
          <Demo title="Text field" detail="Search, with a leading icon and a live value." style={{ flex: 1, minWidth: 300 }}>
            <Field value={queryText()} onChange={(v) => queryText.set(v)} placeholder="Search components / keywords" icon="search" />
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>Typing into a translucent field is still legible: the fill is 60% in light, 6% in dark.</Text>
          </Demo>
          <Demo title="Number input" detail="Quantities typed or stepped, held to a range." style={{ flex: 1, minWidth: 300 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 4 }}>
              <Text style={{ fontSize: 13, color: token("muted-foreground") }}>Quantity</Text>
              <GlassNumberInput value={qty()} onChange={(value) => qty.set(value ?? 1)} min={1} max={10} step={1} label="Quantity" width={44} />
              <Text style={{ fontSize: 12, color: token("muted-foreground") }}>1–10</Text>
            </View>
          </Demo>
        </View>

        <Demo title="One-time code" detail="Six cells in two groups; the system can autofill it.">
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16, flexWrap: "wrap" }}>
            <GlassOtpInput
              value={codeText()}
              onChange={codeText.set}
              label="One-time code"
              testID="controls-otp"
            />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text testID="controls-otp-readout" style={{ fontSize: 12, color: codeText().length === 6 ? token("success") : token("muted-foreground"), ...motion(MOTION.base, MOTION.ease, "color") }}>
                {codeText().length === 6 ? "Complete" : `${codeText().length} of 6`}
              </Text>
              <Btn kind="ghost" size="sm" icon="rotate-ccw" accessibilityLabel="Clear code" onPress={() => codeText.set("")} />
            </View>
          </View>
        </Demo>
      </Section>

      <Section title="Slider" detail="The track is a groove, the range is ink, the thumb is the brightest pane.">
        <View style={{ flexDirection: "row", gap: 14, flexWrap: "wrap" }}>
          <Pane style={{ flex: 1, minWidth: 300, padding: 18, gap: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 13, color: token("foreground") }}>Volume</Text>
              <Text style={{ fontSize: 13, color: token("muted-foreground") }}>{volume()}%</Text>
            </View>
            <GlassSlider value={volume()} onChange={volume.set} label="Volume" min={0} max={100} step={1} />
            <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>A 28 pt press area around a 6 pt rail.</Text>
          </Pane>
          <Pane style={{ flex: 1, minWidth: 300, padding: 18, gap: 8 }}>
            <Text style={{ fontSize: 13, color: token("foreground") }}>Bars and groups</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Toggle pressed={boldState()} onChange={({ pressed }) => boldState.set(pressed)} pressedStyle={selected()} style={{ ...control(), paddingHorizontal: 10, paddingVertical: 5 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: token("foreground") }}>B</Text>
              </Toggle>
              <Toggle pressed={italicState()} onChange={({ pressed }) => italicState.set(pressed)} pressedStyle={selected()} style={{ ...control(), paddingHorizontal: 10, paddingVertical: 5 }}>
                <Text style={{ fontSize: 13, fontStyle: "italic", color: token("foreground") }}>I</Text>
              </Toggle>
              <ToggleGroup style={{ flexDirection: "row", gap: 2, ...control(), padding: 3, ...corners(9) }}>
                <Each of={[["grid", "Grid"], ["list", "List"], ["catalog", "Catalog"]]}>
                  {(row) => (
                    <View
                      role="button"
                      onPress={() => viewMode.set(row()[0])}
                      style={{ paddingHorizontal: 9, paddingVertical: 4, ...corners(6), ...(viewMode() === row()[0] ? selected() : {}), ...motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow") }}
                    >
                      <Text style={{ fontSize: 12, color: token("foreground") }}>{row()[1]}</Text>
                    </View>
                  )}
                </Each>
              </ToggleGroup>
            </View>
            <Toolbar accessibilityLabel="Formatting" style={{ flexDirection: "row", alignItems: "center", gap: 4, ...control(), padding: 4, ...corners(9), alignSelf: "flex-start" }}>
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
