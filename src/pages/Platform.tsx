import { Text, token, View } from "nsh";
import { Chip, Demo, Divider, Pane, Panel, Section } from "../sg/ui";
import { ink } from "../sg/materials";

const rows: [string, string, string, string][] = [
  ["macOS 14+ (AppKit)", "Exact", "A masked backdropFilter draws the blur alone, at its exact radius, without the system material's tint. Continuous (superellipse) corners are drawn natively. nsh 0.10 needs no fork patch.", "Ship."],
  ["Web (WASM)", "Exact", "CSS backdrop-filter, multi-layer box-shadow, gradients, filters — the closest to the source CSS. Continuous corners are drawn where the browser has CSS corner-shape (Chromium).", "Ship. Also the fastest review channel."],
  ["Windows 10 1809+", "Yes", "Every filter and backdrop blur, masked ramps included; not inside a view that has a filter or a 3D transform. Continuous corners are not drawn — circular corners of the same radius.", "Ship, with the exclusion documented."],
  ["iOS 15+", "Exact", "A masked backdropFilter draws the blur alone at its exact radius; continuous corners are native; Liquid Glass via glassEffect on iOS 26.", "Out of scope for this port; the docs claim exact masked blur."],
  ["Android 12+", "API 31+", "Backdrop blur from API 31 as a system material (the radius is approximated); continuous corners are native. Colour filters only below.", "Out of scope for this port."],
  ["Linux GTK 4.14+", "None", "No backdrop blur; maskImage is drawn and corners are continuous. The progressive ramp must use its opaque backgroundImage fallback here.", "Out of scope: the port targets macOS, Windows and web."],
  ["GPUI embed", "None", "No backdrop blur, no blend and no maskImage; colour filters and drop-shadow only. Continuous corners fall back to circular.", "Out of scope."],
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

      <Section title="Recommendation for a native app" detail="A rewrite decision, not a style decision.">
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
