import { Text, token, View } from "nsh";
import { Chip, Demo, Divider, Pane, Panel, Section } from "../sg/ui";
import { ink } from "../sg/materials";

const rows: [string, string, string, string][] = [
  ["macOS 14+ (AppKit)", "Fork-patched", "Stock nsh gives any positive radius one system blur material — radius ignored, maskImage dropped, and every pane tinted. Fork patches: a 25-line maskImage port (gradient masks ramp the blur), and the material at alpha 0.62 so the tint is light. A transparent Core Image backdrop was prototyped and measured but does not survive this host's compositing (child layers get only their parent's buffer; own-layer filters blur the window; scrolling transforms stop the capture).", "Ship with the fork patches; the transparent path needs host-level work."],
  ["Web (WASM)", "Exact", "CSS backdrop-filter, multi-layer box-shadow, gradients, filters — the closest to the source CSS.", "Ship. Also the fastest review channel."],
  ["Windows 10 1809+", "Yes", "Every filter and backdrop blur; not inside a view that has a filter or a 3D transform. Continuous corners are not drawn (circular only).", "Ship, with the exclusion documented."],
  ["iOS 15+", "Material", "A system blur material approximates the radius; Liquid Glass via glassEffect on iOS 26.", "Out of scope for this port."],
  ["Android 12+", "API 31+", "Backdrop blur from API 31; colour filters only below.", "Out of scope for this port."],
  ["Linux GTK 4.14+", "None", "No backdrop blur and no blend mode; the background colour still draws.", "Out of scope: the port targets macOS, Windows and web."],
  ["GPUI embed", "None", "No blur, no blend; colour filters and drop-shadow only.", "Out of scope."],
];

const runtimeExports = ["Accordion", "Slider", "NumberInput", "Toggle", "Toolbar", "Select", "Tree", "RichEditor", "Combobox", "DatePicker", "ColorPicker", "OtpInput"];

export function PlatformPage() {
  return (
    <View style={{ gap: 26 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>Platform Matrix</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>The material is native: what it can draw depends on the backend, not on a CSS polyfill.</Text>
      </View>

      <Section title="Backdrop blur" detail="The load-bearing capability. Without it the pane keeps its edge but loses the smoky depth.">
        <Panel style={{ padding: 4 }}>
          <Each of={rows}>
            {(row, i) => (
              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 14, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: i() === 0 ? 0 : 1, borderTopColor: token("border") }}>
                <View style={{ width: 160 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{row()[0]}</Text>
                </View>
                <View style={{ width: 104 }}>
                  <Chip label={row()[1]} tone={row()[1] === "None" ? "destructive" : row()[1] === "Exact" || row()[1] === "Yes" ? "default" : "secondary"} />
                </View>
                <Text style={{ flex: 1, fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{row()[2]}</Text>
                <Text style={{ width: 190, fontSize: 11.5, lineHeight: 18, color: token("muted-foreground") }}>{row()[3]}</Text>
              </View>
            )}
          </Each>
        </Panel>
      </Section>

      <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}>
        <Demo title="What survives everywhere" detail="Even with no blur, the identity is intact." style={{ flex: 1 }}>
          <Each of={["Rim, inner hairline, outer edge, contact and shade", "Three thicknesses: panel < card < popover", "A neutral grey film that lets the backdrop through", "One selected state across every control", "Gradients, masks, transform and transitions"]}>
            {(line) => (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ width: 16, height: 16, borderRadius: 5, alignItems: "center", justifyContent: "center", ...ink() }}>
                  <Text style={{ fontSize: 10, color: token("primary-foreground") }}>✓</Text>
                </View>
                <Text style={{ flex: 1, fontSize: 12.5, color: token("muted-foreground") }}>{line()}</Text>
              </View>
            )}
          </Each>
        </Demo>
        <Demo title="What is lost on Linux / GPUI" detail="A build there needs a second, opaque material." style={{ flex: 1 }}>
          <Each of={["Backdrop blur (frosted glass)", "Blend modes and the ambient light vignette", "The sense that a pane floats over content"]}>
            {(line) => (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ width: 16, height: 16, borderRadius: 5, alignItems: "center", justifyContent: "center", backgroundColor: token("destructive"), opacity: 0.85 }}>
                  <Text style={{ fontSize: 10, color: token("primary-foreground") }}>×</Text>
                </View>
                <Text style={{ flex: 1, fontSize: 12.5, color: token("muted-foreground") }}>{line()}</Text>
              </View>
            )}
          </Each>
        </Demo>
      </View>

      <Section title="Runtime coverage" detail="nsh 0.10.0 is the baseline; the release carries the full nsh/base set this gallery uses.">
        <Panel style={{ padding: 16, gap: 10 }}>
          <Text style={{ fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>
            This demo builds and tests against the published nsh 0.10.0 runtime (CLI 138a434). Its generated <Text style={{ fontFamily: "monospace", fontSize: 12 }}>nsh/base</Text> types declare 85 component exports — 80 const JSX components, 4 function JSX components (<Text style={{ fontFamily: "monospace", fontSize: 12 }}>Dialog</Text>, <Text style={{ fontFamily: "monospace", fontSize: 12 }}>Input</Text>, <Text style={{ fontFamily: "monospace", fontSize: 12 }}>NavPage</Text>, <Text style={{ fontFamily: "monospace", fontSize: 12 }}>NavStack</Text>) and the <Text style={{ fontFamily: "monospace", fontSize: 12 }}>AlertDialog</Text> module. There is no source-build-only delta.
          </Text>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
            <Each of={runtimeExports}>{(name) => <Chip label={name()} tone="outline" />}</Each>
          </View>
          <Divider />
          <Text style={{ fontSize: 11.5, color: token("muted-foreground") }}>The same page code compiles against the release runtime; no source build is needed.</Text>
        </Panel>
      </Section>

      <Section title="Recommendation for Center" detail="A rewrite decision, not a style decision.">
        <Pane style={{ padding: 18, gap: 8 }}>
          <Text style={{ fontSize: 13.5, lineHeight: 21, color: token("foreground") }}>
            The visual foundation is portable: macOS, web and Windows all keep the material; Linux needs an opaque variant. The cost is not the theme — it is the headless component layer plus the Electron shell APIs (tray, auto-launch, updater, deep links, IPC), which are a separate feasibility track.
          </Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
            <Chip label="style: feasible" tone="default" />
            <Chip label="Linux: fallback needed" tone="outline" />
            <Chip label="shell: separate audit" tone="secondary" />
          </View>
        </Pane>
      </Section>
    </View>
  );
}
