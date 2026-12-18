import { colorScheme, setColorScheme, Text, token, View } from "nsh";
import { Btn, Chip, Demo, Divider, Pane, Panel, PopoverPane, Section } from "../sg/ui";
import { control, field, ink, pane, panel, popover, primary, selected, well } from "../sg/materials";
import { nav } from "./registry";

const verdict = [
  ["Material system", "Ports", "Tokens, multi-layer shadows, inset rims, backdrop blur, gradients and masks all exist in nsh's native style model."],
  ["Theme delivery", "Ports 1:1", "nsh reads shadcn's cssVars theme files directly, oklch, alpha and color-mix included."],
  ["Selector layer", "Rewrite", "solid-glass.css paints components through CSS selectors and @apply. nsh has no CSS import: the same rules become a component layer over nsh/base."],
  ["Component skin", "Work", "nsh/base is headless by design. Every control's look is app-owned, so the theme must be applied part by part."],
  ["Backdrop blur", "Platform-bound", "Real CSS on web and Windows; a masked stack draws the blur alone at its exact radius on macOS and iOS; Android 12+ uses a system material. Linux/GTK and GPUI have no backdrop and use the opaque fallback."],
  ["Shell APIs", "Separate track", "Tray, auto-launch, updater, deep links and IPC are not part of the style question; they need their own nsh capability audit."],
];

export function Overview() {
  return (
    <View style={{ gap: 26 }}>
      <View style={{ gap: 10 }}>
        <Text style={{ fontSize: 34, fontWeight: "800", letterSpacing: -0.8, color: token("foreground") }}>Solid Glass on NSH</Text>
        <Text style={{ fontSize: 15, lineHeight: 23, color: token("muted-foreground"), maxWidth: 820 }}>
          A working port, not a mockup. Everything below is drawn by nsh's native renderer — the same style model that would ship inside a native app. The material is the original solid-glass theme, transcribed to design tokens and a component layer.
        </Text>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Chip label="nsh 0.10.0" tone="outline" />
          <Chip label="macOS + web measured" tone="default" />
          <Chip label="all nsh platforms" tone="secondary" />
          <Chip label="dark is the designed state" tone="secondary" />
        </View>
      </View>

      <Section title="The material, live" detail="Same tokens, same edge recipe: rim + inner hairline + outer edge + contact shadow + shade.">
        <View style={{ height: 250, borderRadius: 16, overflow: "hidden", backgroundImage: "linear-gradient(120deg, #ff8a00 0%, #e52e71 32%, #7b2ff7 64%, #1fa2ff 100%)" }}>
          <View style={{ position: "absolute", left: 26, top: 34, width: 240, height: 150, padding: 14, ...panel() }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: token("foreground") }}>panel</Text>
            <Text style={{ fontSize: 11, color: token("muted-foreground"), marginTop: 3 }}>Thinnest. The page's colour is softened, not boosted.</Text>
          </View>
          <View style={{ position: "absolute", left: 292, top: 60, width: 250, height: 160, padding: 14, ...pane() }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: token("card-foreground") }}>card</Text>
            <Text style={{ fontSize: 11, color: token("muted-foreground"), marginTop: 3 }}>Thicker, more opaque. The finish is only at the edge.</Text>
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
            <Text style={{ fontSize: 11, color: token("muted-foreground"), marginTop: 3 }}>Thickest. Menus and dialogs wear this one.</Text>
            <View style={{ flexDirection: "row", gap: 6, marginTop: 10 }}>
              <View style={{ paddingHorizontal: 8, paddingVertical: 3, ...selected(), borderRadius: 999 }}>
                <Text style={{ fontSize: 10.5, color: token("foreground") }}>selected</Text>
              </View>
              <View style={{ paddingHorizontal: 8, paddingVertical: 3, ...ink(), borderRadius: 999 }}>
                <Text style={{ fontSize: 10.5, color: token("primary-foreground") }}>ink</Text>
              </View>
            </View>
          </View>
          <View style={{ position: "absolute", left: 806, top: 120, width: 176, height: 86, padding: 12, ...field() }}>
            <Text style={{ fontSize: 11, fontWeight: "600", color: token("foreground") }}>field / well</Text>
            <View style={{ height: 7, borderRadius: 999, ...well(), marginTop: 8 }}>
              <View style={{ width: "62%", height: 7, borderRadius: 999, ...ink() }} />
            </View>
          </View>
          <View style={{ position: "absolute", right: 20, bottom: 14 }}>
            <Text style={{ fontSize: 10.5, color: "rgba(255,255,255,0.85)" }}>colour behind the glass is a test rig, not part of the theme</Text>
          </View>
        </View>
      </Section>

      <View style={{ flexDirection: "row", gap: 16, alignItems: "flex-start" }}>
        <Pane style={{ flex: 1, padding: 20, gap: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: "600", color: token("card-foreground") }}>A pane is a pane</Text>
          <Text style={{ fontSize: 13, lineHeight: 20, color: token("muted-foreground") }}>
            Thinner than a card and a card is thinner than a popover; thicker is more opaque. The finish is only at the edge — the face is a translucent film: it softens what is behind it and lets its colour through.
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Btn label="Primary action" kind="primary" icon="download" />
            <Btn label="Secondary" kind="secondary" icon="refresh-cw" />
            <Btn label="Ghost" kind="ghost" icon="ellipsis" />
          </View>
        </Pane>
        <PopoverPane style={{ width: 330, padding: 18, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: "600", color: token("popover-foreground") }}>Popover</Text>
            <Chip label="thickest" tone="secondary" />
          </View>
          <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>Menus, dialogs and popovers share the same material, lifted further off the page.</Text>
          <Divider />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Chip label="default" tone="default" />
            <Chip label="secondary" />
            <Chip label="outline" tone="outline" />
            <Chip label="destructive" tone="destructive" />
          </View>
        </PopoverPane>
      </View>

      <Section title="Verdict" detail="What survives the port, what has to be rebuilt, and what is outside the style question.">
        <Panel style={{ padding: 4 }}>
          <Each of={verdict}>
            {(row, i) => (
              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 14, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: i() === 0 ? 0 : 1, borderTopColor: token("border") }}>
                <View style={{ width: 132 }}>
                  <Text style={{ fontSize: 13, fontWeight: "600", color: token("foreground") }}>{row()[0]}</Text>
                </View>
                <View style={{ width: 108 }}>
                  <Chip label={row()[1]} tone={row()[1] === "Ports" || row()[1] === "Ports 1:1" ? "default" : row()[1] === "Rewrite" || row()[1] === "Work" ? "secondary" : "outline"} />
                </View>
                <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{row()[2]}</Text>
              </View>
            )}
          </Each>
        </Panel>
      </Section>

      <Section title="What changes in the CSS" detail="The four mechanical translations that turn solid-glass.css into nsh code.">
        <View style={{ flexDirection: "row", gap: 14, flexWrap: "wrap" }}>
          <Demo title="Tokens → theme JSON" detail="shadcn cssVars, same values" style={{ flexBasis: "48%", flexGrow: 1 }}>
            <Text style={{ fontFamily: "monospace", fontSize: 11.5, lineHeight: 18, color: token("muted-foreground") }}>
              {"\"dark\": {\n  \"card\": \"oklch(0.31 0 0 / 46%)\",\n  \"glass-rim\": \"oklch(1 0 0 / 16%)\"\n}"}
            </Text>
          </Demo>
          <Demo title="Material → style object" detail="one function per pane thickness" style={{ flexBasis: "48%", flexGrow: 1 }}>
            <Text style={{ fontFamily: "monospace", fontSize: 11.5, lineHeight: 18, color: token("muted-foreground") }}>
              {"backgroundColor: token(\"card\"),\nbackdropFilter: \"blur(26px) saturate(180%)\",\nboxShadow: `inset 0 1px 0 ...`"}
            </Text>
          </Demo>
          <Demo title="Selectors → component layer" detail="data-slot rules become props" style={{ flexBasis: "48%", flexGrow: 1 }}>
            <Text style={{ fontSize: 12, lineHeight: 19, color: token("muted-foreground") }}>
              nsh/base controls are headless: a Switch has a track and a thumb, a Checkbox has an indicator. solid-glass's <Text style={{ fontFamily: "monospace", fontSize: 12 }}>[data-slot=…]</Text> rules become <Text style={{ fontFamily: "monospace", fontSize: 12 }}>trackStyle</Text>, <Text style={{ fontFamily: "monospace", fontSize: 12 }}>indicatorStyle</Text> and slots.
            </Text>
          </Demo>
          <Demo title="Pseudo-elements → views" detail="separators, marks, layers" style={{ flexBasis: "48%", flexGrow: 1 }}>
            <Text style={{ fontSize: 12, lineHeight: 19, color: token("muted-foreground") }}>
              <Text style={{ fontFamily: "monospace", fontSize: 12 }}>::before</Text> and <Text style={{ fontFamily: "monospace", fontSize: 12 }}>::after</Text> do not exist. A rule, a mark or an ambient light becomes a 1 pt View or a stacked gradient layer.
            </Text>
          </Demo>
        </View>
      </Section>

      <Section title="Platform matrix" detail="Where the glass is real; full matrix on the Platform page.">
        <Panel style={{ padding: 16, gap: 8 }}>
          <Each of={[
            ["macOS 14+ (AppKit)", "Masked backdropFilter at its exact radius (no material tint); masks ramp it. NSVisualEffectView via macos={{ backdrop }}; hidden title bar + native TitleBar. Continuous corners, every shadow, gradient and filter."],
            ["Web", "CSS backdrop-filter and box-shadow: the closest to the original CSS theme; continuous corners on Chromium. No window chrome: the app bar carries the safe-area inset."],
            ["Windows 10 1809+ / 11", "Every filter and backdrop blur, masked ramps included; circular corners of the same radius. Hidden title bar; caption buttons at the right; Win11 system blur through a transparent window."],
            ["iOS 15+", "Masked blur at its exact radius; ios={{ backdropMaterial }} picks the system material; Liquid Glass available on iOS 26; continuous corners. App bar + safe-area top."],
            ["Android 12+", "Backdrop blur from API 31 as a system material (radius approximated); continuous corners. App bar + system-bar/cutout insets."],
            ["Linux / GTK 4.14+", "No backdrop blur; maskImage and continuous corners are drawn. The progressive ramp uses its opaque tint; GTK places the window buttons by its decoration layout."],
            ["GPUI / TUI", "No blur, no maskImage and no blend on GPUI; circular corners. TUI draws cells. Both are embed targets with the opaque tint."],
            ["Window chrome", "Desktops hide the system title bar and draw nsh/base TitleBar: drag, double-click, traffic-light/caption room and full-screen reflow come from the runtime. Narrow windows collapse the rail to icons, then to a drawer; the content region is the only scroll."],
          ]}>
            {(row) => (
              <View style={{ flexDirection: "row", gap: 12 }}>
                <Text style={{ width: 170, fontSize: 12.5, fontWeight: "600", color: token("foreground") }}>{row()[0]}</Text>
                <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 19, color: token("muted-foreground") }}>{row()[1]}</Text>
              </View>
            )}
          </Each>
        </Panel>
      </Section>

      <Section title="Walk the demo" detail="Every nsh/base component, skinned; then the four Showcase screens.">
        <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
          <Btn label="Controls" kind="primary" onPress={() => nav.go("controls")} />
          <Btn label="Forms" onPress={() => nav.go("forms")} />
          <Btn label="Overlays" onPress={() => nav.go("overlays")} />
          <Btn label="Navigation" onPress={() => nav.go("navigation")} />
          <Btn label="Collections" onPress={() => nav.go("collections")} />
          <Btn label="Editors" onPress={() => nav.go("editors")} />
          <Btn label="Showcase · Store" onPress={() => nav.go("showcase-store")} />
        </View>
      </Section>
    </View>
  );
}
