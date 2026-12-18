import { Text, token, View } from "nsh";
import { Chip, Demo, Divider, Pane, Panel, Section } from "../sg/ui";
import { corners, ink } from "../sg/materials";
import { PLATFORM_FACTS, documentedPlatforms, measuredPlatforms } from "./platform-facts";

const runtimeExports = ["Accordion", "Slider", "NumberInput", "Toggle", "Toolbar", "Select", "Tree", "RichEditor", "Combobox", "DatePicker", "ColorPicker", "OtpInput"];

const survives = [
  "Rim, inner hairline, outer edge, contact and shade",
  "Three thicknesses: panel < card < popover",
  "A neutral grey film that lets the backdrop through",
  "One selected state across every control",
  "Gradients, masks, transform and transitions",
  "Native window chrome: hidden title bar + TitleBar + safe areas",
];

const needsFallback = [
  "Backdrop blur (frosted glass) on Linux/GTK and GPUI",
  "Blend modes and the ambient light vignette where they are not drawn",
  "Continuous corners on Windows and GPUI (circular of the same radius)",
  "The sense that a pane floats over content without a blur behind it",
];

export function PlatformPage() {
  return (
    <View style={{ gap: 26 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>Platform Matrix</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>
          Every nsh platform: what the backend can draw, how the window chrome behaves, and the fallback that keeps the interface readable.
        </Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", paddingTop: 2 }}>
          <Chip label={`${PLATFORM_FACTS.length} targets`} tone="default" />
          <Chip label={`measured: ${measuredPlatforms.join(" + ")}`} tone="secondary" />
          <Chip label="documented: Windows · Linux · iOS · Android · GPUI · TUI" tone="outline" />
        </View>
      </View>

      <Section title="Capability matrix" detail="Blur, corners, window chrome/safe areas and the fallback, per target. Measured rows were run on this host; documented rows come from the nsh 0.10 types and docs.">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          <Each of={PLATFORM_FACTS}>
            {(fact) => (
              <View style={{ flexBasis: "48%", flexGrow: 1, minWidth: 320, ...(fact().scope === "embed" ? { backgroundColor: token("popover"), ...corners(14), borderCurve: "continuous", boxShadow: `0 0 0 1px ${token("popover-edge")}, 0 10px 26px -18px ${token("glass-shade")}` } : {}), padding: 4 }}>
                <Panel style={{ padding: 16, gap: 8 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                    <Text style={{ fontSize: 14, fontWeight: "600", color: token("foreground") }}>{fact().name}</Text>
                    <View style={{ flex: 1 }} />
                    <Chip label={fact().status === "measured" ? "measured" : "documented"} tone={fact().status === "measured" ? "default" : "outline"} />
                    <Chip label={fact().scope === "embed" ? "embed" : "app"} tone="secondary" />
                  </View>
                  <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
                    <Chip label={fact().blur} tone={fact().blurTone} />
                    <Chip label={fact().corners} tone="secondary" />
                  </View>
                  <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>{fact().blurDetail}</Text>
                  <Divider />
                  <View style={{ gap: 4 }}>
                    <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}><Text style={{ fontWeight: "600", color: token("foreground") }}>Window</Text> · {fact().chrome}</Text>
                    <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}><Text style={{ fontWeight: "600", color: token("foreground") }}>Safe areas</Text> · {fact().safe}</Text>
                    <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}><Text style={{ fontWeight: "600", color: token("foreground") }}>Fallback</Text> · {fact().fallback}</Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 2 }}>
                    <Text style={{ flex: 1, fontSize: 10.5, color: token("muted-foreground") }}>{fact().evidence}</Text>
                    <Text style={{ fontSize: 10.5, fontWeight: "600", color: fact().status === "measured" ? token("success") : token("muted-foreground") }}>{fact().verdict}</Text>
                  </View>
                </Panel>
              </View>
            )}
          </Each>
        </View>
      </Section>

      <View style={{ flexDirection: "row", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
        <Demo title="What survives everywhere" detail="Even with no blur, the identity is intact." style={{ flex: 1, minWidth: 300 }}>
          <Each of={survives}>
            {(line) => (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ width: 16, height: 16, ...corners(5), alignItems: "center", justifyContent: "center", ...ink() }}>
                  <Text style={{ fontSize: 10, color: token("primary-foreground") }}>✓</Text>
                </View>
                <Text style={{ flex: 1, fontSize: 12.5, color: token("muted-foreground") }}>{line()}</Text>
              </View>
            )}
          </Each>
        </Demo>
        <Demo title="What needs the opaque fallback" detail="Linux/GTK and GPUI cannot draw the blur; Windows keeps circular corners." style={{ flex: 1, minWidth: 300 }}>
          <Each of={needsFallback}>
            {(line) => (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ width: 16, height: 16, ...corners(5), alignItems: "center", justifyContent: "center", backgroundColor: token("destructive"), opacity: 0.85 }}>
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

      <Section title="Verification boundary" detail="What was run, and what was read.">
        <Pane style={{ padding: 18, gap: 8 }}>
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("foreground") }}>
            macOS and web are measured on this host with real windows, screenshots and command logs. Windows, Linux/GTK, iOS and Android are documented from the installed 0.10.0 type stubs and the nsh docs; they were not run here and are marked documented, not verified. GPUI and TUI are embedding targets: they host the same views, with no backdrop and no window chrome.
          </Text>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
            <Chip label={`measured: ${measuredPlatforms.join(" + ")}`} tone="default" />
            <Chip label={`documented: ${documentedPlatforms.join(", ")}`} tone="outline" />
            <Chip label="runtime 0.10.0" tone="secondary" />
          </View>
        </Pane>
      </Section>

      <Section title="Recommendation for a native app" detail="A rewrite decision, not a style decision.">
        <Pane style={{ padding: 18, gap: 8 }}>
          <Text style={{ fontSize: 13.5, lineHeight: 21, color: token("foreground") }}>
            The visual foundation is portable to every nsh platform: masked blur on macOS and iOS, CSS on the web and Windows, a system material on Android, and an opaque variant with the same edge recipe on Linux/GTK and GPUI. The window chrome is native too — hidden title bar, TitleBar drag and system-control room, safe-area-aware layout, and a rail that collapses instead of disappearing. The cost is not the theme: it is the headless component layer plus the shell APIs (tray, auto-launch, updater, deep links, IPC), which are a separate feasibility track.
          </Text>
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
            <Chip label="style: feasible" tone="default" />
            <Chip label="all nsh platforms" tone="secondary" />
            <Chip label="Linux/GPUI: opaque fallback" tone="outline" />
            <Chip label="shell: separate audit" tone="secondary" />
          </View>
        </Pane>
      </Section>
    </View>
  );
}
