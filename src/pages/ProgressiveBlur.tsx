import { platform, Scroll, signal, Text, token, View } from "nsh";
import { Icon, type IconName } from "../sg/Icon";
import { Btn, Chip, Demo, Divider, Pane, Section } from "../sg/ui";
import { control, field, panel, R, selected } from "../sg/materials";
import { buildRows, ProgressiveBlur, type PBDirection, type PBMode } from "../sg/progressive-blur";
import { barSurface } from "../sg/materials";

/** Monospace, for the readouts. */
const mono = "monospace";

/** How far each ramp reaches from its edge, in points. */
const HEADER_DEPTH = 112;
const DOCK_DEPTH = 112;

/** 30 rows, so a scroll under the ramp actually moves content. */
const ROWS: number[] = Array.from({ length: 30 }, (_, i) => i);

/** A cycling set of theme accents, so the rows are not one flat colour. */
const TONES = ["brand", "status-done", "status-interrupted", "success", "link", "destructive"] as const;

const DOCK: { icon: IconName; label: string }[] = [
  { icon: "sparkles", label: "Home" },
  { icon: "blocks", label: "Apps" },
  { icon: "download", label: "Updates" },
  { icon: "settings", label: "Settings" },
];

/** A colourful hero: one gradient across a face, built from theme tokens. */
function Hero(props: { title: string; detail: string }) {
  return (
    <View
      style={{
        height: 176,
        justifyContent: "flex-end",
        padding: 18,
        gap: 5,
        backgroundImage: `linear-gradient(118deg, ${token("brand")} 0%, ${token("status-done")} 48%, ${token("status-interrupted")} 100%)`,
      }}
    >
      <Text style={{ fontSize: 21, fontWeight: "800", letterSpacing: -0.3, color: token("brand-foreground") }}>{props.title}</Text>
      <Text style={{ fontSize: 12.5, color: token("brand-foreground"), opacity: 0.92 }}>{props.detail}</Text>
    </View>
  );
}

/** The scrollable body: a gradient hero, then rows of text. */
function Body(props: { rows?: number }) {
  const rows = ROWS.slice(0, props.rows ?? ROWS.length);
  return (
    <View>
      <Hero title="Solid Glass · progressive blur" detail="A gradient hero and 30 rows. Scroll them under the ramp." />
      <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
        <Each of={rows}>
          {(i) => (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9, borderTopWidth: i() === 0 ? 0 : 1, borderTopColor: token("border") }}>
              <View style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: token(TONES[i() % TONES.length]) }} />
              <Text style={{ flex: 1, fontSize: 12.5, color: token("foreground") }}>{`Row ${i() + 1} · the quick brown fox jumps over the lazy dog`}</Text>
              <Text style={{ fontSize: 10.5, color: token("muted-foreground"), fontFamily: mono }}>{`#${String(i() + 1).padStart(2, "0")}`}</Text>
            </View>
          )}
        </Each>
      </View>
    </View>
  );
}

/** A framed stage: a fixed frame the body scrolls inside. */
const stage = () => ({
  backgroundColor: token("field"),
  boxShadow: `inset 0 1px 0 ${token("field-rim")}, 0 0 0 1px ${token("border")}`,
  borderRadius: R.control,
  overflow: "hidden" as const,
});

/** A row of options; `isOn` and `press` come from the page's signals. */
function OptionRow(props: { values: readonly string[]; prefix: string; isOn: (v: string) => boolean; press: (v: string) => void }) {
  return (
    <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
      <Each of={props.values}>
        {(value) => (
          <Btn
            size="sm"
            kind={props.isOn(value()) ? "primary" : "secondary"}
            label={value()}
            accessibilityLabel={`${props.prefix} ${value()}`}
            onPress={() => props.press(value())}
          />
        )}
      </Each>
    </View>
  );
}

export function ProgressiveBlurPage() {
  // One set of controls drives the specimen and all three scenarios.
  const count = signal(8);
  const maxBlur = signal(16);
  const dir = signal<PBDirection>("top");
  // AppKit draws no `maskImage`, so a masked stack there collapses to a single
  // full-region blur; the band fallback is the macOS default. Web and iOS keep
  // the exact gradient masks.
  const mode = signal<PBMode>(platform.os === "macos" ? "band" : "mask");
  const onMask = signal(-1);

  const toggle = (k: number) => onMask.set(onMask() ^ (1 << k));
  const allOn = () => onMask() === -1;
  const sliceOn = (k: number) => ((onMask() >> k) & 1) === 1;

  // The stacks. The scenarios fix their own direction and depth; everything
  // else follows the controls.
  const specRows = () => buildRows({ count: count(), maxBlur: maxBlur(), dir: dir(), mode: mode(), depth: 180, onMask: onMask() });
  const headerRows = () => buildRows({ count: count(), maxBlur: maxBlur(), dir: "top", mode: mode(), depth: HEADER_DEPTH, onMask: onMask() });
  const dockRows = () => buildRows({ count: count(), maxBlur: maxBlur(), dir: "bottom", mode: mode(), depth: DOCK_DEPTH, onMask: onMask() });
  const vignetteRows = () => buildRows({ count: count(), maxBlur: maxBlur(), dir: "vignette", mode: mode(), depth: 180, onMask: onMask() });

  const reading = () => `${mode()} · ${count()} slices · max ${maxBlur()}px`;

  return (
    <View style={{ gap: 26 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 28, fontWeight: "750", letterSpacing: -0.5, color: token("foreground") }}>Progressive Blur</Text>
        <Text style={{ fontSize: 13.5, color: token("muted-foreground") }}>
          A stack of backdrop blurs whose masks ramp the blur from one edge inward. Scroll a colourful body under it: a header, a dock and an edge vignette, all drawn from the same stack.
        </Text>
        <View style={{ flexDirection: "row", gap: 8, paddingTop: 2 }}>
          <Chip label="backdropFilter" tone="outline" />
          <Chip label="maskImage" tone="outline" />
          <Chip label={`${count()} layers`} tone="secondary" />
          <Chip label={mode() === "band" ? "band fallback" : "gradient masks"} tone="outline" />
        </View>
      </View>

      <Section
        title="The stack"
        detail="Every slice is a full-region backdrop blur; the mask fades the strongest one in at the edge and lets the weakest reach the furthest."
        right={<Chip label={reading()} tone="secondary" />}
      >
        <Demo
          title="Specimen"
          detail={mode() === "band" ? "Band fallback: each slice is a shorter band at the strong edge (AppKit ignores maskImage)." : "Gradient masks: each slice is the whole region, the mask ramps its blur in."}
        >
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 20, flexWrap: "wrap", alignItems: "flex-start" }}>
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>LAYERS</Text>
                <OptionRow values={["3", "5", "8", "12"]} prefix="Layers" isOn={(v) => count() === Number(v)} press={(v) => count.set(Number(v))} />
              </View>
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>MAX BLUR</Text>
                <OptionRow values={["8", "16", "32", "64"]} prefix="Max blur" isOn={(v) => maxBlur() === Number(v)} press={(v) => maxBlur.set(Number(v))} />
              </View>
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>DIRECTION</Text>
                <OptionRow values={["top", "bottom", "left", "vignette"]} prefix="Direction" isOn={(v) => dir() === v} press={(v) => dir.set(v as PBDirection)} />
              </View>
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>RENDERING</Text>
                <OptionRow values={["mask", "band"]} prefix="Rendering" isOn={(v) => mode() === v} press={(v) => mode.set(v as PBMode)} />
              </View>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.6, color: token("muted-foreground") }}>SLICES</Text>
              <Each of={Array.from({ length: count() }, (_, i) => i)}>
                {(i) => (
                  <Btn
                    size="sm"
                    kind={sliceOn(i()) ? "secondary" : "ghost"}
                    selected={sliceOn(i())}
                    label={String(i() + 1)}
                    accessibilityLabel={`Slice ${i() + 1}`}
                    onPress={() => toggle(i())}
                  />
                )}
              </Each>
              <Btn size="sm" kind="ghost" icon="layers" label={allOn() ? "None" : "All"} accessibilityLabel="Toggle all slices" onPress={() => onMask.set(allOn() ? 0 : -1)} />
              <Text style={{ fontSize: 11, color: token("muted-foreground") }}>Turn a slice off: its band of the ramp disappears and a seam shows.</Text>
            </View>

            <View style={{ height: 300, ...stage() }}>
              <Scroll style={{ flex: 1 }}>
                <Body />
              </Scroll>
              <ProgressiveBlur rows={specRows} style={{ top: 0, left: 0, right: 0, bottom: 0 }} />
            </View>
          </View>

          <Divider />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Each of={specRows()} key="index">
              {(row) => (
                <View style={{ ...(row().meta.on ? selected() : control()), paddingHorizontal: 9, paddingVertical: 5, borderRadius: 9, gap: 2, opacity: row().meta.on ? 1 : 0.55 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: "600", color: token("foreground"), fontFamily: mono }}>{`blur ${row().meta.blur}px`}</Text>
                  <Text style={{ fontSize: 9.5, color: token("muted-foreground"), fontFamily: mono }}>{`reach ${row().meta.band} pt`}</Text>
                </View>
              )}
            </Each>
          </View>
        </Demo>
      </Section>

      <Section title="Three real scenarios" detail="A sticky header, a bottom dock and an edge vignette — the same stack, three directions, all over one scrollable body.">
        <Demo title="Sticky header" detail="The glass bar sits still; the body scrolls under a ramp that is strongest just below it.">
          <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch" }}>
            <View style={{ flex: 1, height: 420, ...stage() }}>
              <Scroll style={{ flex: 1 }}>
                <Body />
              </Scroll>
              {/* The curtain: strongest at its top, where it meets the bar. */}
              <ProgressiveBlur rows={headerRows} style={{ top: 58, left: 0, right: 0, height: HEADER_DEPTH }} />
              {/* The bar itself, above the curtain. */}
              <View
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 58,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  paddingHorizontal: 16,
                  ...barSurface("bottom"),
                  borderRadius: 0,
                }}
              >
                <Icon name="wind" size={15} tint={token("brand")} />
                <Text style={{ flex: 1, fontSize: 14, fontWeight: "600", color: token("foreground") }}>Catalog · Components</Text>
                <Chip label="48" tone="secondary" />
                <Icon name="search" size={15} tint={token("muted-foreground")} />
              </View>
            </View>
            <View style={{ width: 206, gap: 6 }}>
              <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>
                Scroll the pane. Rows fade in from behind the bar; the blur is strongest where the curtain meets it and clears over {HEADER_DEPTH} pt.
              </Text>
              <Text style={{ fontSize: 10.5, lineHeight: 16, color: token("muted-foreground"), fontFamily: mono }}>{`dir top · ${reading()}`}</Text>
            </View>
          </View>
        </Demo>

        <Demo title="Bottom dock" detail="The ramp is reversed: strongest at the dock's top edge, clearing upward.">
          <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch" }}>
            <View style={{ flex: 1, height: 420, ...stage() }}>
              <Scroll style={{ flex: 1 }}>
                <Body />
              </Scroll>
              <ProgressiveBlur rows={dockRows} style={{ bottom: 62, left: 0, right: 0, height: DOCK_DEPTH }} />
              <View
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: 62,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  paddingHorizontal: 14,
                  ...barSurface("top"),
                  borderRadius: 0,
                }}
              >
                <Each of={DOCK}>
                  {(item) => (
                    <View style={{ flex: 1, alignItems: "center", gap: 3, paddingVertical: 4 }}>
                      <Icon name={item().icon} size={17} tint={token("muted-foreground")} />
                      <Text style={{ fontSize: 9.5, color: token("muted-foreground") }}>{item().label}</Text>
                    </View>
                  )}
                </Each>
              </View>
            </View>
            <View style={{ width: 206, gap: 6 }}>
              <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>
                The same stack turned around: the body softens as it scrolls down toward the dock and clears above it.
              </Text>
              <Text style={{ fontSize: 10.5, lineHeight: 16, color: token("muted-foreground"), fontFamily: mono }}>{`dir bottom · ${reading()}`}</Text>
            </View>
          </View>
        </Demo>

        <Demo title="Edge vignette" detail="A radial ramp: blur at the rim, a clear centre where a card sits.">
          <View style={{ flexDirection: "row", gap: 14, alignItems: "stretch" }}>
            <View style={{ flex: 1, height: 300, ...stage() }}>
              <Scroll style={{ flex: 1 }}>
                <Body rows={12} />
              </Scroll>
              <ProgressiveBlur rows={vignetteRows} style={{ top: 0, left: 0, right: 0, bottom: 0 }} />
              <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
                <View style={{ ...selected(), paddingHorizontal: 22, paddingVertical: 14, borderRadius: R.card, gap: 2 }}>
                  <Text style={{ fontSize: 18, fontWeight: "800", color: token("foreground") }}>Clear centre</Text>
                  <Text style={{ fontSize: 11, color: token("muted-foreground") }}>radial gradient mask</Text>
                </View>
              </View>
            </View>
            <View style={{ width: 206, gap: 6 }}>
              <Text style={{ fontSize: 12, lineHeight: 18, color: token("muted-foreground") }}>
                A radial mask keeps the middle sharp and ramps the blur out to the rim, like a spotlight over a hero.
              </Text>
              <Text style={{ fontSize: 10.5, lineHeight: 16, color: token("muted-foreground"), fontFamily: mono }}>{`dir vignette · ${reading()}`}</Text>
            </View>
          </View>
        </Demo>
      </Section>

      <Section title="What each slice is" detail="The header stack, unrolled: the radius grows with the slice, its reach shrinks, and the mask does the rest.">
        <Pane style={{ padding: 16, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Icon name="info" size={14} tint={token("muted-foreground")} />
            <Text style={{ flex: 1, fontSize: 12, lineHeight: 17, color: token("muted-foreground") }}>
              Slice 1 is the weakest and reaches the furthest in; the last slice is the strongest and is confined to the edge band. They overlap by about one band, so the sum ramps instead of stepping.
            </Text>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Each of={headerRows()} key="index">
              {(row, i) => (
                <View style={{ ...panel(), paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, gap: 2, minWidth: 92, opacity: row().meta.on ? 1 : 0.5 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: "600", color: token("foreground"), fontFamily: mono }}>{`#${i() + 1} · ${row().meta.blur}px`}</Text>
                  <Text style={{ fontSize: 9.5, color: token("muted-foreground"), fontFamily: mono }}>{row().meta.on ? `reach ${row().meta.band} pt` : "off"}</Text>
                </View>
              )}
            </Each>
          </View>
          <Text style={{ fontSize: 11.5, lineHeight: 17, color: token("muted-foreground") }}>
            Rendering is <Text style={{ fontFamily: mono, fontSize: 11.5 }}>{mode()}</Text> on {platform.os}
            {platform.os === "macos" ? "; the band fallback is the AppKit default because maskImage is not drawn there" : ""}. The control above flips between the two so the difference is visible.
          </Text>
        </Pane>
      </Section>
    </View>
  );
}
